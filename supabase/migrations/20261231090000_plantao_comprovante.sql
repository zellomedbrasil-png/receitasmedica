-- Atendimento de plantão com comprovante (Dr. Roberto, 31/12/2026).
--
-- O paciente não escolhe mais horário: responde as perguntas, paga (Pix ou cartão
-- da InfinitePay), anexa o comprovante e avisa a secretária pelo WhatsApp. O médico
-- de plantão inicia a consulta. A equipe confere o comprovante e marca "Pago".
--
-- Rodar uma vez no SQL Editor, depois de 20261222080000_acessos_e_protecao.sql.
begin;

alter table public.pedidos add column if not exists comprovante_path text;
alter table public.pedidos add column if not exists comprovante_em timestamptz;

-- Pedido de plantão: a consulta começa "agora" (fila do plantão), sem validar
-- grade de horários. Com comprovante anexado, o pedido não expira sozinho:
-- fica aguardando a equipe conferir o pagamento.
create or replace function public.pedir_plantao(
  p_medicamento_ids uuid[], p_triagem jsonb, p_tipo text, p_comprovante_path text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pac uuid := public.meu_paciente_id();
  ped uuid;
  con uuid;
begin
  if pac is null then raise exception 'Faça o cadastro antes de pedir a consulta.' using errcode = '42501'; end if;
  perform public.expirar_reservas();
  if p_tipo not in ('renovacao', 'consulta') then raise exception 'Tipo de consulta inválido.' using errcode = 'P0001'; end if;
  if p_tipo = 'renovacao' and coalesce(array_length(p_medicamento_ids, 1), 0) = 0 then raise exception 'Escolha pelo menos um remédio.' using errcode = 'P0001'; end if;
  if p_tipo = 'consulta' and coalesce(trim(p_triagem ->> 'sintomas'), '') = '' then raise exception 'Conte os sintomas para o médico.' using errcode = 'P0001'; end if;
  if exists (select 1 from unnest(coalesce(p_medicamento_ids, '{}')) m where not exists (
      select 1 from public.medicamentos where id = m and paciente_id = pac and ativo)) then
    raise exception 'Remédio inválido.' using errcode = 'P0001';
  end if;
  if coalesce(p_comprovante_path, '') = '' or split_part(p_comprovante_path, '/', 1) <> pac::text then
    raise exception 'Anexe o comprovante de pagamento.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.pedidos where paciente_id = pac and status in ('aguardando_pagamento', 'agendado')) then
    raise exception 'Você já tem uma consulta em andamento.' using errcode = 'P0001';
  end if;

  insert into public.pedidos (paciente_id, tipo, medicamento_ids, triagem, pagamento, status, reservado_ate, comprovante_path, comprovante_em)
    values (pac, p_tipo, coalesce(p_medicamento_ids, '{}'), p_triagem, 'avulsa', 'aguardando_pagamento', null, p_comprovante_path, now())
    returning id into ped;
  insert into public.consultas (paciente_id, pedido_id, inicio, status)
    values (pac, ped, now(), 'reservada')
    returning id into con;
  insert into public.pagamentos (paciente_id, pedido_id, valor, descricao, status) values (pac, ped, 39, 'Consulta avulsa', 'pendente');
  insert into public.mensagens (paciente_id, de, texto, acoes) values (pac, 'assistente',
    'Recebemos o seu comprovante. Assim que a equipe conferir o pagamento, o médico de plantão inicia a sua consulta pelo WhatsApp.',
    array['consultas']);
  perform public.avisar(pac, 'Comprovante recebido', 'A equipe confere o pagamento e o médico de plantão chama você pelo WhatsApp.', '/consultas/' || con);
  return con;
end $$;

-- A atendente confere o comprovante pela visão da agenda.
create or replace view public.equipe_agenda as
  select c.id as consulta_id, c.pedido_id, c.paciente_id, c.inicio, c.status as consulta_status, c.link_enviado_em,
         pe.status as pedido_status, pe.tipo, pe.pagamento, pe.criado_em as pedido_em, pe.reservado_ate, pe.pago_em, pe.concluido_em,
         pe.motivo_nao_renovado, p.nome as paciente_nome, p.whatsapp,
         pe.comprovante_path, pe.comprovante_em
  from public.consultas c
  join public.pedidos pe on pe.id = c.pedido_id
  join public.pacientes p on p.id = c.paciente_id
  where public.eh_equipe();

revoke all on function public.pedir_plantao(uuid[], jsonb, text, text) from public, anon;
grant execute on function public.pedir_plantao(uuid[], jsonb, text, text) to authenticated;

-- Comprovantes: bucket privado, pasta = id do paciente. Paciente envia e vê os dele;
-- equipe vê todos. Ninguém apaga (registro do pagamento).
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('comprovantes', 'comprovantes', false, 10485760,
              array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
      on conflict (id) do nothing;
    execute $p$create policy comprovantes_paciente_envia on storage.objects for insert to authenticated
      with check (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = public.meu_paciente_id()::text)$p$;
    execute $p$create policy comprovantes_paciente_le on storage.objects for select to authenticated
      using (bucket_id = 'comprovantes' and (storage.foldername(name))[1] = public.meu_paciente_id()::text)$p$;
    execute $p$create policy comprovantes_equipe_le on storage.objects for select to authenticated
      using (bucket_id = 'comprovantes' and public.eh_equipe())$p$;
  end if;
end $$;

commit;

-- Textos do plantão: confirmação de pagamento sem horário marcado e boas-vindas sem "reservar horário".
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
    case when pe.comprovante_path is not null
      then 'Pagamento confirmado! Você está na fila do médico de plantão, que chama você pelo WhatsApp do cadastro com o link do Google Meet.'
      else 'Pagamento confirmado! Sua teleconsulta está marcada para ' || public.quando(c.inicio) || '. O link do Google Meet chega pelo seu WhatsApp antes do horário.' end,
    array['consultas']);
  perform public.avisar(pe.paciente_id, case when pe.comprovante_path is not null then 'Pagamento confirmado' else 'Consulta confirmada' end,
    case when pe.comprovante_path is not null then 'O médico de plantão chama você pelo WhatsApp.' else public.quando(c.inicio) end, '/consultas/' || c.id);
end $$;


create or replace function public.ao_cadastrar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.assinaturas (paciente_id) values (new.id) on conflict do nothing;
  insert into public.mensagens (paciente_id, de, texto, acoes) values (new.id, 'assistente',
    'Boas-vindas, ' || split_part(new.nome, ' ', 1) || '! Eu sou o assistente do receitas.site. Por aqui você pede a renovação da receita, paga a teleconsulta e acompanha tudo.',
    array['renovar', 'ajuda']);
  perform public.avisar(new.id, 'Conta criada', 'Seu cadastro está pronto. Quando quiser, peça a renovação da sua receita.', '/renovar');
  return new;
end $$;
