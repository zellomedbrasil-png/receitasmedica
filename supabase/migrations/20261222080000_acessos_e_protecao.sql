-- Migração 1 sobre o schema.sql (commit 4222a73), já aplicado no projeto receitas-site.
-- Rodar UMA vez no SQL Editor do Supabase (ou `supabase db push`).
--
-- O que faz:
--   1. Proíbe apagar registros clínicos, para qualquer usuário (inclusive remédios pelo paciente).
--   2. Separa acessos: paciente (só o dele), atendente (agenda, suporte e entrega) e médico
--      (tudo; só ele registra e altera receitas).
--   3. Fluxo do lançamento (22/12/2026): paciente reserva o horário, o pedido fica "aguardando
--      pagamento" por 2 horas, a equipe marca "pago" e a consulta é confirmada. Link do Meet e
--      receita digital ficam fora do app; o médico só registra "receita enviada" (com PDF
--      assinado opcional) ou "não renovada".
--   4. Agenda: seg a sex, 10h às 20h, sem feriados nacionais, com horários fechados pelo médico.

begin;

-- ─────────────────────────────────────────────────────────────
-- Papéis
-- ─────────────────────────────────────────────────────────────
create or replace function public.papel_equipe() returns text
language sql stable security definer set search_path = public as $$
  select papel from public.equipe where usuario_id = auth.uid();
$$;
create or replace function public.eh_medico() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel_equipe() = 'medico', false);
$$;

-- ─────────────────────────────────────────────────────────────
-- Ajustes de estrutura para o fluxo do lançamento
-- ─────────────────────────────────────────────────────────────
-- Pedido: reserva aguardando pagamento → agendado (pago) → receita enviada / não renovada.
alter table public.pedidos drop constraint if exists pedidos_status_check;
update public.pedidos set status = 'receita_enviada' where status = 'receita_emitida';
alter table public.pedidos alter column status set default 'aguardando_pagamento';
alter table public.pedidos add constraint pedidos_status_check
  check (status in ('aguardando_pagamento', 'agendado', 'receita_enviada', 'nao_renovado', 'cancelado', 'expirado'));
alter table public.pedidos add column if not exists reservado_ate timestamptz;
alter table public.pedidos add column if not exists pago_em timestamptz;
alter table public.pedidos add column if not exists concluido_em timestamptz;

-- Consulta: "reservada" segura o horário enquanto o pagamento não é confirmado.
alter table public.consultas drop constraint if exists consultas_status_check;
alter table public.consultas add constraint consultas_status_check
  check (status in ('reservada', 'agendada', 'realizada', 'cancelada', 'expirada'));
alter table public.consultas alter column status set default 'reservada';
alter table public.consultas add column if not exists link_enviado_em timestamptz; -- link do Meet enviado pelo WhatsApp
drop index if exists public.consultas_horario_unico;
create unique index consultas_horario_unico on public.consultas (inicio) where status in ('reservada', 'agendada');

-- Receita: emitida fora do app. Aqui fica só o registro do envio e o PDF assinado (opcional).
alter table public.receitas alter column validade_dias drop not null;
alter table public.receitas alter column itens set default '[]'::jsonb;
alter table public.receitas alter column codigo drop not null;
alter table public.receitas add column if not exists enviada_em timestamptz;
alter table public.receitas add column if not exists observacao text not null default '';
alter table public.receitas add column if not exists pdf_path text; -- caminho no Storage (bucket privado "receitas")
alter table public.receitas add column if not exists plataforma text check (plataforma in ('memed', 'mevo')); -- onde a receita foi emitida (sem integração por API)
update public.receitas set enviada_em = emitida_em where enviada_em is null;

-- Pagamento: ligado ao pedido; forma combinada pelo WhatsApp até o gateway entrar.
alter table public.pagamentos add column if not exists pedido_id uuid references public.pedidos (id);
alter table public.pagamentos drop constraint if exists pagamentos_metodo_check;
alter table public.pagamentos alter column metodo drop not null;
alter table public.pagamentos add constraint pagamentos_metodo_check check (metodo is null or metodo in ('pix', 'cartao', 'outro'));
alter table public.pagamentos add column if not exists confirmado_por uuid references public.equipe (usuario_id);

-- Verificação pública por QR Code saiu do app (a receita é verificada na plataforma externa).
drop function if exists public.verificar_receita(text);

-- ─────────────────────────────────────────────────────────────
-- 1. Nada clínico é apagado
-- ─────────────────────────────────────────────────────────────
create or replace function public.impedir_exclusao() returns trigger
language plpgsql as $$
begin
  raise exception 'Registros clínicos não podem ser apagados (%). Desative ou cancele em vez de apagar.', tg_table_name
    using errcode = '42501';
end $$;

do $$
declare t text;
begin
  foreach t in array array['equipe','pacientes','medicamentos','pedidos','consultas','receitas','mensagens','notificacoes','assinaturas','pagamentos'] loop
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke delete, truncate on public.%I from authenticated', t);
    execute format('drop trigger if exists impedir_exclusao on public.%I', t);
    execute format('create trigger impedir_exclusao before delete on public.%I for each row execute function public.impedir_exclusao()', t);
    execute format('drop trigger if exists impedir_truncate on public.%I', t);
    execute format('create trigger impedir_truncate before truncate on public.%I for each statement execute function public.impedir_exclusao()', t);
  end loop;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Agenda: horários fechados pelo médico
-- ─────────────────────────────────────────────────────────────
create table if not exists public.agenda_bloqueios (
  inicio timestamptz primary key,
  criado_por uuid references public.equipe (usuario_id),
  criado_em timestamptz not null default now()
);
alter table public.agenda_bloqueios enable row level security;
revoke all on public.agenda_bloqueios from anon;
drop policy if exists equipe_bloqueios on public.agenda_bloqueios;
create policy equipe_bloqueios on public.agenda_bloqueios for all using (public.eh_equipe()) with check (public.eh_equipe());

-- ─────────────────────────────────────────────────────────────
-- 2. Acessos por papel
-- ─────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['pacientes','medicamentos','pedidos','consultas','receitas','mensagens','notificacoes','assinaturas','pagamentos'] loop
    execute format('drop policy if exists equipe_tudo on public.%I', t);
  end loop;
end $$;
drop policy if exists equipe_le_equipe on public.equipe;
drop policy if exists paciente_meds on public.medicamentos;
drop policy if exists paciente_envia_msg on public.mensagens;

create policy equipe_le_equipe on public.equipe for select using (public.eh_equipe());

-- pacientes: paciente (políticas do schema) + médico. Atendente usa a visão equipe_contatos.
create policy medico_pacientes on public.pacientes for all using (public.eh_medico()) with check (public.eh_medico());

-- medicamentos: paciente lê, inclui e altera os dele (sem apagar); médico tudo.
create policy paciente_le_meds on public.medicamentos for select using (paciente_id = public.meu_paciente_id());
create policy paciente_inclui_meds on public.medicamentos for insert with check (paciente_id = public.meu_paciente_id());
create policy paciente_altera_meds on public.medicamentos for update using (paciente_id = public.meu_paciente_id()) with check (paciente_id = public.meu_paciente_id());
create policy medico_meds on public.medicamentos for all using (public.eh_medico()) with check (public.eh_medico());

-- pedidos (têm a triagem): só o paciente dono e o médico. Atendente usa a visão equipe_agenda.
create policy medico_pedidos on public.pedidos for all using (public.eh_medico()) with check (public.eh_medico());

-- consultas (sem dado clínico): equipe lê. Mudanças passam pelas funções abaixo.
create policy equipe_le_consultas on public.consultas for select using (public.eh_equipe());

-- receitas: só o médico registra, lê e altera. Atendente vê só a entrega (visão equipe_entregas).
create policy medico_le_receitas on public.receitas for select using (public.eh_medico());
create policy medico_cria_receitas on public.receitas for insert with check (public.eh_medico() and medico_id = auth.uid());
create policy medico_altera_receitas on public.receitas for update using (public.eh_medico()) with check (public.eh_medico());

-- mensagens: paciente envia na conversa dele (e a resposta automática do assistente);
-- equipe lê, responde e marca como lida.
create policy paciente_envia_msg on public.mensagens for insert
  with check (paciente_id = public.meu_paciente_id() and de in ('paciente', 'assistente'));
create policy equipe_le_msgs on public.mensagens for select using (public.eh_equipe());
create policy equipe_envia_msg on public.mensagens for insert with check (public.eh_equipe() and de = 'equipe');
create policy equipe_marca_msg on public.mensagens for update using (public.eh_equipe()) with check (public.eh_equipe());

-- notificações: equipe lê e cria avisos ao paciente.
create policy equipe_le_notif on public.notificacoes for select using (public.eh_equipe());
create policy equipe_cria_notif on public.notificacoes for insert with check (public.eh_equipe());

-- assinaturas e pagamentos: equipe lê (suporte). Mudanças só pelas funções ou pelo servidor (gateway).
create policy equipe_le_assinaturas on public.assinaturas for select using (public.eh_equipe());
create policy equipe_le_pagamentos on public.pagamentos for select using (public.eh_equipe());

-- ─────────────────────────────────────────────────────────────
-- Travas por campo (valem para todos os papéis, menos o servidor)
-- ─────────────────────────────────────────────────────────────
create or replace function public.travar_campos() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  medico boolean := public.eh_medico();
  equipe boolean := public.eh_equipe();
begin
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  if tg_table_name = 'pacientes' then
    if new.id <> old.id or new.usuario_id is distinct from old.usuario_id or new.criado_em <> old.criado_em then
      raise exception 'Campo não pode ser alterado.' using errcode = '42501';
    end if;
    if not medico and (new.nome <> old.nome or new.cpf <> old.cpf or new.nascimento <> old.nascimento or new.whatsapp <> old.whatsapp) then
      raise exception 'Nome, CPF, nascimento e WhatsApp só são corrigidos pela equipe médica.' using errcode = '42501';
    end if;

  elsif tg_table_name = 'medicamentos' then
    if new.paciente_id <> old.paciente_id or new.criado_em <> old.criado_em then
      raise exception 'Campo não pode ser alterado.' using errcode = '42501';
    end if;

  elsif tg_table_name = 'receitas' then
    if new.paciente_id <> old.paciente_id or new.pedido_id is distinct from old.pedido_id or new.emitida_em <> old.emitida_em or new.medico_id <> old.medico_id then
      raise exception 'Registro de receita: paciente, pedido, data de registro e médico não mudam.' using errcode = '42501';
    end if;

  elsif tg_table_name = 'mensagens' then
    if new.texto <> old.texto or new.de <> old.de or new.paciente_id <> old.paciente_id or new.em <> old.em then
      raise exception 'Mensagem enviada não pode ser editada.' using errcode = '42501';
    end if;

  elsif tg_table_name = 'notificacoes' then
    if not equipe and (new.titulo <> old.titulo or new.texto <> old.texto or new.paciente_id <> old.paciente_id) then
      raise exception 'Só é possível marcar o aviso como lido.' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['pacientes','medicamentos','receitas','mensagens','notificacoes'] loop
    execute format('drop trigger if exists travar_campos on public.%I', t);
    execute format('create trigger travar_campos before update on public.%I for each row execute function public.travar_campos()', t);
  end loop;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Visões para o atendente (só o necessário). Filtradas pela equipe.
-- ─────────────────────────────────────────────────────────────
create or replace view public.equipe_contatos as
  select p.id, p.nome, p.whatsapp, p.email, p.criado_em
  from public.pacientes p
  where public.eh_equipe();

create or replace view public.equipe_agenda as
  select c.id as consulta_id, c.pedido_id, c.paciente_id, c.inicio, c.status as consulta_status, c.link_enviado_em,
         pe.status as pedido_status, pe.tipo, pe.pagamento, pe.criado_em as pedido_em, pe.reservado_ate, pe.pago_em, pe.concluido_em,
         pe.motivo_nao_renovado, p.nome as paciente_nome, p.whatsapp
  from public.consultas c
  join public.pedidos pe on pe.id = c.pedido_id
  join public.pacientes p on p.id = c.paciente_id
  where public.eh_equipe();

create or replace view public.equipe_entregas as
  select r.id as receita_id, r.paciente_id, r.pedido_id, p.nome as paciente_nome, p.whatsapp, r.plataforma, r.enviada_em, r.pdf_path
  from public.receitas r
  join public.pacientes p on p.id = r.paciente_id
  where public.eh_equipe();

revoke all on public.equipe_contatos, public.equipe_agenda, public.equipe_entregas from anon;
grant select on public.equipe_contatos, public.equipe_agenda, public.equipe_entregas to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 3. Agenda, reserva e pagamento
-- ─────────────────────────────────────────────────────────────
-- Reserva sem pagamento vale 2 horas. Depois disso o horário volta a ficar livre.
create or replace function public.expirar_reservas() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with vencidos as (
    update public.pedidos set status = 'expirado', concluido_em = now()
    where status = 'aguardando_pagamento' and reservado_ate < now()
    returning id
  )
  update public.consultas set status = 'expirada' where pedido_id in (select id from vencidos) and status = 'reservada';
  get diagnostics n = row_count;
  update public.pagamentos set status = 'estornado'
    where status = 'pendente' and pedido_id in (select id from public.pedidos where status = 'expirado');
  return n;
end $$;

create or replace function public.validar_horario(p_inicio timestamptz, p_ignorar uuid default null) returns void
language plpgsql stable security definer set search_path = public as $$
declare
  local timestamp := p_inicio at time zone 'America/Fortaleza';
  hhmm int := extract(hour from local)::int * 100 + extract(minute from local)::int;
begin
  if p_inicio < now() + interval '60 minutes' then
    raise exception 'Escolha um horário com pelo menos 1 hora de antecedência.' using errcode = 'P0001';
  end if;
  if extract(isodow from local) > 5 then
    raise exception 'Atendimento só de segunda a sexta.' using errcode = 'P0001';
  end if;
  if hhmm < 1000 or hhmm > 1930 or extract(minute from local)::int not in (0, 30) or extract(second from local) <> 0 then
    raise exception 'Atendimento das 10h às 20h, em horários de 30 minutos.' using errcode = 'P0001';
  end if;
  if to_char(local, 'MM-DD') in ('01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25') then
    raise exception 'Não há atendimento em feriado nacional.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.agenda_bloqueios where inicio = p_inicio) then
    raise exception 'Horário indisponível.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.consultas where inicio = p_inicio and status in ('reservada', 'agendada') and id is distinct from p_ignorar) then
    raise exception 'Horário já ocupado. Escolha outro.' using errcode = 'P0001';
  end if;
end $$;

-- Horários ocupados ou fechados (sem dado de paciente), para o app mostrar só os livres.
create or replace function public.horarios_ocupados(p_de timestamptz, p_ate timestamptz)
returns setof timestamptz
language sql stable security definer set search_path = public as $$
  select c.inicio from public.consultas c join public.pedidos pe on pe.id = c.pedido_id
    where c.inicio between p_de and p_ate
      and (c.status = 'agendada' or (c.status = 'reservada' and pe.reservado_ate > now()))
  union
  select inicio from public.agenda_bloqueios where inicio between p_de and p_ate;
$$;

create or replace function public.avisar(p_paciente uuid, p_titulo text, p_texto text, p_rota text default null) returns void
language sql security definer set search_path = public as $$
  insert into public.notificacoes (paciente_id, titulo, texto, rota) values (p_paciente, p_titulo, p_texto, p_rota);
$$;

create or replace function public.quando(p timestamptz) returns text
language sql immutable as $$
  select to_char(p at time zone 'America/Fortaleza', 'DD/MM "às" HH24:MI');
$$;

-- Paciente reserva o horário. O pedido fica aguardando pagamento por 2 horas.
-- p_pagamento: 'avulsa' no lançamento; 'plano' fica pronto para quando a assinatura (Asaas) entrar.
-- p_tipo: 'renovacao' (remédios de uso contínuo) ou 'consulta' (quadro novo, ex.: avaliar antibiótico;
-- nesse caso a lista de remédios pode vir vazia e a triagem traz sintomas, início, febre e alergias).
create or replace function public.reservar_consulta(
  p_medicamento_ids uuid[], p_triagem jsonb, p_inicio timestamptz, p_pagamento text default 'avulsa', p_tipo text default 'renovacao'
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pac uuid := public.meu_paciente_id();
  usadas int;
  ped uuid;
  con uuid;
begin
  if pac is null then raise exception 'Faça o cadastro antes de marcar.' using errcode = '42501'; end if;
  perform public.expirar_reservas();
  if p_tipo not in ('renovacao', 'consulta') then raise exception 'Tipo de consulta inválido.' using errcode = 'P0001'; end if;
  if p_tipo = 'renovacao' and coalesce(array_length(p_medicamento_ids, 1), 0) = 0 then raise exception 'Escolha pelo menos um remédio.' using errcode = 'P0001'; end if;
  if p_tipo = 'consulta' and coalesce(trim(p_triagem ->> 'sintomas'), '') = '' then raise exception 'Conte os sintomas para o médico.' using errcode = 'P0001'; end if;
  if exists (select 1 from unnest(coalesce(p_medicamento_ids, '{}')) m where not exists (
      select 1 from public.medicamentos where id = m and paciente_id = pac and ativo)) then
    raise exception 'Remédio inválido.' using errcode = 'P0001';
  end if;
  if p_pagamento not in ('avulsa', 'plano') then raise exception 'Forma de pagamento inválida.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.pedidos where paciente_id = pac and status in ('aguardando_pagamento', 'agendado')) then
    raise exception 'Você já tem uma consulta reservada ou marcada.' using errcode = 'P0001';
  end if;
  perform public.validar_horario(p_inicio);

  if p_pagamento = 'plano' then
    if not exists (select 1 from public.assinaturas where paciente_id = pac and status = 'ativa') then
      raise exception 'Plano não está ativo.' using errcode = 'P0001';
    end if;
    select count(*) into usadas from public.pedidos pe join public.consultas c on c.pedido_id = pe.id
      where pe.paciente_id = pac and pe.pagamento = 'plano' and pe.status in ('agendado', 'receita_enviada', 'nao_renovado')
        and date_trunc('month', c.inicio at time zone 'America/Fortaleza') = date_trunc('month', p_inicio at time zone 'America/Fortaleza');
    if usadas >= 1 then raise exception 'A teleconsulta do plano deste mês já foi usada.' using errcode = 'P0001'; end if;
  end if;

  insert into public.pedidos (paciente_id, tipo, medicamento_ids, triagem, pagamento, status, reservado_ate)
    values (pac, p_tipo, coalesce(p_medicamento_ids, '{}'), p_triagem, p_pagamento,
            case when p_pagamento = 'plano' then 'agendado' else 'aguardando_pagamento' end,
            case when p_pagamento = 'plano' then null else now() + interval '2 hours' end)
    returning id into ped;
  insert into public.consultas (paciente_id, pedido_id, inicio, status)
    values (pac, ped, p_inicio, case when p_pagamento = 'plano' then 'agendada' else 'reservada' end)
    returning id into con;

  if p_pagamento = 'avulsa' then
    insert into public.pagamentos (paciente_id, pedido_id, valor, descricao, status) values (pac, ped, 39, 'Consulta avulsa', 'pendente');
    insert into public.mensagens (paciente_id, de, texto, acoes) values (pac, 'assistente',
      'Horário reservado para ' || public.quando(p_inicio) || '. Para confirmar, combine o pagamento de R$ 39 com a clínica pelo WhatsApp em até 2 horas. Depois disso o horário é liberado.',
      array['consultas']);
    perform public.avisar(pac, 'Horário reservado: falta o pagamento', public.quando(p_inicio) || '. Combine pelo WhatsApp em até 2 horas.', '/consultas/' || con);
  else
    perform public.avisar(pac, 'Teleconsulta marcada', public.quando(p_inicio), '/consultas/' || con);
  end if;
  return con;
end $$;

-- Equipe confirma o pagamento combinado pelo WhatsApp. Só então a consulta fica marcada.
create or replace function public.confirmar_pagamento(p_pedido uuid, p_metodo text default 'pix') returns void
language plpgsql security definer set search_path = public as $$
declare pe public.pedidos; c public.consultas;
begin
  if not public.eh_equipe() then raise exception 'Só a equipe confirma pagamento.' using errcode = '42501'; end if;
  if p_metodo not in ('pix', 'cartao', 'outro') then raise exception 'Forma de pagamento inválida.' using errcode = 'P0001'; end if;
  perform public.expirar_reservas();
  select * into pe from public.pedidos where id = p_pedido for update;
  if pe.id is null then raise exception 'Pedido não encontrado.' using errcode = 'P0001'; end if;
  select * into c from public.consultas where pedido_id = pe.id for update;
  if pe.status = 'expirado' then
    -- Pagou depois das 2 horas: confirma só se o horário ainda estiver livre.
    perform public.validar_horario(c.inicio, c.id);
  elsif pe.status <> 'aguardando_pagamento' then
    raise exception 'Este pedido não está aguardando pagamento.' using errcode = 'P0001';
  end if;
  update public.pedidos set status = 'agendado', pago_em = now(), reservado_ate = null, concluido_em = null where id = pe.id;
  update public.consultas set status = 'agendada' where id = c.id;
  update public.pagamentos set status = 'pago', metodo = p_metodo, confirmado_por = auth.uid()
    where pedido_id = pe.id and status in ('pendente', 'estornado');
  insert into public.mensagens (paciente_id, de, texto, acoes) values (pe.paciente_id, 'equipe',
    'Pagamento confirmado! Sua teleconsulta está marcada para ' || public.quando(c.inicio) || '. O link do Google Meet chega pelo seu WhatsApp antes do horário.',
    array['consultas']);
  perform public.avisar(pe.paciente_id, 'Consulta confirmada', public.quando(c.inicio), '/consultas/' || c.id);
end $$;

create or replace function public.remarcar_consulta(p_consulta uuid, p_inicio timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare c public.consultas;
begin
  select * into c from public.consultas where id = p_consulta;
  if c.id is null or not (c.paciente_id = public.meu_paciente_id() or public.eh_equipe()) then
    raise exception 'Consulta não encontrada.' using errcode = '42501';
  end if;
  if c.status not in ('reservada', 'agendada') then raise exception 'Só consultas reservadas ou marcadas podem ser remarcadas.' using errcode = 'P0001'; end if;
  perform public.validar_horario(p_inicio, c.id);
  update public.consultas set inicio = p_inicio, link_enviado_em = null where id = c.id;
  perform public.avisar(c.paciente_id, 'Consulta remarcada', public.quando(p_inicio), '/consultas/' || c.id);
end $$;

create or replace function public.cancelar_consulta(p_consulta uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c public.consultas;
begin
  select * into c from public.consultas where id = p_consulta;
  if c.id is null or not (c.paciente_id = public.meu_paciente_id() or public.eh_equipe()) then
    raise exception 'Consulta não encontrada.' using errcode = '42501';
  end if;
  if c.status not in ('reservada', 'agendada') then raise exception 'Esta consulta não está marcada.' using errcode = 'P0001'; end if;
  update public.consultas set status = 'cancelada' where id = c.id;
  update public.pedidos set status = 'cancelado', concluido_em = now() where id = c.pedido_id;
end $$;

-- Equipe registra que mandou o link do Meet pelo WhatsApp do paciente.
create or replace function public.registrar_link_enviado(p_consulta uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_equipe() then raise exception 'Só a equipe.' using errcode = '42501'; end if;
  update public.consultas set link_enviado_em = now() where id = p_consulta and status = 'agendada';
  if not found then raise exception 'Consulta não está marcada.' using errcode = 'P0001'; end if;
end $$;

-- Só o médico registra a conduta: receita enviada (plataforma externa) ou não renovada.
create or replace function public.registrar_receita_enviada(p_pedido uuid, p_plataforma text, p_enviada_em timestamptz, p_observacao text default '', p_pdf_path text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare pe public.pedidos; rx uuid;
begin
  if not public.eh_medico() then raise exception 'Só o médico registra a receita.' using errcode = '42501'; end if;
  if p_plataforma is null or p_plataforma not in ('memed', 'mevo') then raise exception 'Informe onde a receita foi emitida: Memed ou Mevo.' using errcode = 'P0001'; end if;
  select * into pe from public.pedidos where id = p_pedido;
  if pe.id is null or pe.status <> 'agendado' then raise exception 'Pedido não está com consulta marcada.' using errcode = 'P0001'; end if;
  if p_pdf_path is not null and p_pdf_path not like pe.paciente_id::text || '/%' then
    raise exception 'PDF fora da pasta do paciente.' using errcode = 'P0001';
  end if;
  insert into public.receitas (paciente_id, pedido_id, medico_id, plataforma, enviada_em, observacao, pdf_path)
    values (pe.paciente_id, pe.id, auth.uid(), p_plataforma, coalesce(p_enviada_em, now()), coalesce(p_observacao, ''), p_pdf_path) returning id into rx;
  update public.pedidos set status = 'receita_enviada', concluido_em = coalesce(p_enviada_em, now()) where id = pe.id;
  update public.consultas set status = 'realizada', medico_id = auth.uid() where pedido_id = pe.id;
  insert into public.mensagens (paciente_id, de, texto, acoes) values (pe.paciente_id, 'equipe',
    'Sua receita foi enviada em ' || to_char(coalesce(p_enviada_em, now()) at time zone 'America/Fortaleza', 'DD/MM') ||
    ' pela ' || case p_plataforma when 'memed' then 'Memed' else 'Mevo' end || ', no seu WhatsApp ou e-mail.' || case when p_pdf_path is not null then ' Uma cópia em PDF também está na aba Receitas.' else '' end,
    array['receitas']);
  perform public.avisar(pe.paciente_id, 'Receita enviada', 'Confira seu WhatsApp ou e-mail.', '/receitas');
  return rx;
end $$;

-- Médico anexa ou troca o PDF assinado depois.
create or replace function public.anexar_pdf_receita(p_receita uuid, p_pdf_path text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.receitas;
begin
  if not public.eh_medico() then raise exception 'Só o médico anexa a receita.' using errcode = '42501'; end if;
  select * into r from public.receitas where id = p_receita;
  if r.id is null then raise exception 'Receita não encontrada.' using errcode = 'P0001'; end if;
  if p_pdf_path not like r.paciente_id::text || '/%' then raise exception 'PDF fora da pasta do paciente.' using errcode = 'P0001'; end if;
  update public.receitas set pdf_path = p_pdf_path where id = r.id;
  perform public.avisar(r.paciente_id, 'PDF da receita disponível', 'A cópia assinada está na aba Receitas.', '/receitas');
end $$;

create or replace function public.nao_renovar(p_pedido uuid, p_motivo text, p_data timestamptz default now()) returns void
language plpgsql security definer set search_path = public as $$
declare pe public.pedidos;
begin
  if not public.eh_medico() then raise exception 'Só o médico registra a conduta.' using errcode = '42501'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Informe o motivo.' using errcode = 'P0001'; end if;
  update public.pedidos set status = 'nao_renovado', motivo_nao_renovado = p_motivo, concluido_em = coalesce(p_data, now())
    where id = p_pedido and status = 'agendado' returning * into pe;
  if pe.id is null then raise exception 'Pedido não está com consulta marcada.' using errcode = 'P0001'; end if;
  update public.consultas set status = 'realizada', medico_id = auth.uid() where pedido_id = pe.id;
  insert into public.mensagens (paciente_id, de, texto) values (pe.paciente_id, 'equipe', 'Orientação do médico após a consulta: ' || p_motivo);
  perform public.avisar(pe.paciente_id, 'Orientação do médico', p_motivo, '/consultas');
end $$;

-- Mensagem da equipe digitada no chat gera aviso ao paciente.
create or replace function public.avisar_msg_equipe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.de = 'equipe' and new.acoes is null then
    perform public.avisar(new.paciente_id, 'Nova mensagem da equipe', left(new.texto, 140), '/assistente');
  end if;
  return new;
end $$;
drop trigger if exists avisar_msg_equipe on public.mensagens;
create trigger avisar_msg_equipe after insert on public.mensagens for each row execute function public.avisar_msg_equipe();

-- Cadastro novo: cria a assinatura vazia e as boas-vindas.
create or replace function public.ao_cadastrar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.assinaturas (paciente_id) values (new.id) on conflict do nothing;
  insert into public.mensagens (paciente_id, de, texto, acoes) values (new.id, 'assistente',
    'Boas-vindas, ' || split_part(new.nome, ' ', 1) || '! Eu sou o assistente do receitas.site. Por aqui você pede a renovação da receita, reserva o horário da teleconsulta e acompanha tudo.',
    array['renovar', 'ajuda']);
  perform public.avisar(new.id, 'Conta criada', 'Seu cadastro está pronto. Quando quiser, peça a renovação da sua receita.', '/renovar');
  return new;
end $$;
drop trigger if exists ao_cadastrar on public.pacientes;
create trigger ao_cadastrar after insert on public.pacientes for each row execute function public.ao_cadastrar();

-- Permissões das funções: internas fechadas; as do app só com login.
revoke execute on function public.validar_horario(timestamptz, uuid), public.avisar(uuid, text, text, text),
  public.impedir_exclusao(), public.travar_campos(), public.avisar_msg_equipe(), public.ao_cadastrar()
  from public, anon, authenticated;
revoke execute on function public.reservar_consulta(uuid[], jsonb, timestamptz, text, text), public.confirmar_pagamento(uuid, text),
  public.remarcar_consulta(uuid, timestamptz), public.cancelar_consulta(uuid), public.registrar_link_enviado(uuid),
  public.registrar_receita_enviada(uuid, text, timestamptz, text, text), public.anexar_pdf_receita(uuid, text),
  public.nao_renovar(uuid, text, timestamptz), public.horarios_ocupados(timestamptz, timestamptz), public.expirar_reservas()
  from public, anon;
grant execute on function public.reservar_consulta(uuid[], jsonb, timestamptz, text, text), public.confirmar_pagamento(uuid, text),
  public.remarcar_consulta(uuid, timestamptz), public.cancelar_consulta(uuid), public.registrar_link_enviado(uuid),
  public.registrar_receita_enviada(uuid, text, timestamptz, text, text), public.anexar_pdf_receita(uuid, text),
  public.nao_renovar(uuid, text, timestamptz), public.horarios_ocupados(timestamptz, timestamptz), public.expirar_reservas(),
  public.papel_equipe() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- PDF assinado: bucket privado "receitas", pasta = id do paciente.
-- (Só roda no Supabase, onde existe o schema storage.)
-- ─────────────────────────────────────────────────────────────
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('receitas', 'receitas', false, 5242880, array['application/pdf'])
      on conflict (id) do nothing;
    execute $p$create policy receitas_medico_envia on storage.objects for insert to authenticated
      with check (bucket_id = 'receitas' and public.eh_medico())$p$;
    execute $p$create policy receitas_medico_troca on storage.objects for update to authenticated
      using (bucket_id = 'receitas' and public.eh_medico())$p$;
    execute $p$create policy receitas_equipe_le on storage.objects for select to authenticated
      using (bucket_id = 'receitas' and public.eh_equipe())$p$;
    execute $p$create policy receitas_paciente_le on storage.objects for select to authenticated
      using (bucket_id = 'receitas' and (storage.foldername(name))[1] = public.meu_paciente_id()::text)$p$;
  end if;
end $$;

alter publication supabase_realtime add table public.agenda_bloqueios, public.receitas, public.pedidos, public.pagamentos;

commit;

-- Opcional (recomendado): liberar reservas vencidas a cada 5 minutos com pg_cron.
-- No Supabase: Database > Extensions > ative pg_cron e rode:
--   select cron.schedule('expirar-reservas', '*/5 * * * *', 'select public.expirar_reservas()');
-- Sem o pg_cron o app também libera: as funções de reserva e o painel chamam expirar_reservas().
