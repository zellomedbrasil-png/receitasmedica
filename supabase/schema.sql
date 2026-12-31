-- Banco do app do paciente (app.receitas.site) no Supabase (Postgres).
-- Espelha os tipos de src/app/dados.ts. Rodar uma vez no SQL Editor do projeto.
--
-- Regras de acesso (RLS):
--   * paciente: só lê e altera o que é dele (auth.uid() = pacientes.usuario_id);
--   * equipe (tabela equipe): lê e altera tudo;
--   * receita, consulta e pagamento só são criados pela equipe ou pelo servidor
--     (funções em /api com a service role), nunca pelo navegador do paciente.
-- Prontuário: nada é apagado; guarde por no mínimo 20 anos (Res. CFM 1.821/2007).

create extension if not exists "pgcrypto";

create table public.equipe (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  papel text not null check (papel in ('medico', 'atendente')),
  crm text
);

create or replace function public.eh_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.equipe where usuario_id = auth.uid());
$$;

create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid unique references auth.users (id) on delete set null,
  nome text not null,
  whatsapp text not null unique,          -- só dígitos, com DDD
  email text,
  nascimento date not null,
  cpf text not null unique,
  alergias text not null default '',
  consentimento_telemedicina boolean not null default false,
  consentimento_em timestamptz,
  lembrete_whatsapp boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.medicamentos (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  nome text not null,
  posologia text not null default '',
  condicao text not null default '',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  tipo text not null default 'renovacao' check (tipo in ('renovacao', 'consulta')),
  medicamento_ids uuid[] not null default '{}',
  triagem jsonb not null,                 -- {controladoOuAntibiotico, sintomaNovo, mudouDose, observacao}
  pagamento text not null check (pagamento in ('plano', 'avulsa')),
  status text not null default 'agendado' check (status in ('agendado', 'receita_emitida', 'nao_renovado', 'cancelado')),
  motivo_nao_renovado text,
  criado_em timestamptz not null default now()
);

create table public.consultas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  pedido_id uuid not null unique references public.pedidos (id),
  inicio timestamptz not null,
  meet_link text not null default '',
  google_event_id text,
  status text not null default 'agendada' check (status in ('agendada', 'realizada', 'cancelada')),
  medico_id uuid references public.equipe (usuario_id)
);
-- Um horário só pode ter uma consulta ativa.
create unique index consultas_horario_unico on public.consultas (inicio) where status = 'agendada';

create table public.receitas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  pedido_id uuid references public.pedidos (id),
  medico_id uuid not null references public.equipe (usuario_id),
  emitida_em timestamptz not null default now(),
  validade_dias int not null check (validade_dias between 1 and 365),
  itens jsonb not null,                   -- [{nome, posologia, quantidade}]
  orientacoes text not null default '',
  codigo text not null unique,
  pdf_assinado_url text,                  -- PDF com assinatura ICP-Brasil (plataforma de prescrição)
  prescricao_externa_id text              -- id na plataforma de prescrição
);

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  de text not null check (de in ('paciente', 'assistente', 'equipe')),
  texto text not null,
  acoes text[],
  lida_pela_equipe boolean not null default false,
  em timestamptz not null default now()
);

create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  titulo text not null,
  texto text not null,
  rota text,
  lida boolean not null default false,
  em timestamptz not null default now()
);

create table public.assinaturas (
  paciente_id uuid primary key references public.pacientes (id),
  plano text check (plano in ('mensal')),
  status text not null default 'sem_plano' check (status in ('ativa', 'cancelada', 'sem_plano', 'inadimplente')),
  desde timestamptz,
  proxima_cobranca date,
  cartao_final text,
  gateway_cliente_id text,                -- cliente no gateway de pagamento
  gateway_assinatura_id text
);

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes (id),
  valor numeric(10, 2) not null,
  descricao text not null,
  metodo text not null check (metodo in ('cartao', 'pix')),
  status text not null check (status in ('pago', 'pendente', 'estornado')),
  gateway_cobranca_id text unique,
  em timestamptz not null default now()
);

-- Paciente logado -> id do paciente.
create or replace function public.meu_paciente_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.pacientes where usuario_id = auth.uid();
$$;

-- RLS
alter table public.equipe enable row level security;
alter table public.pacientes enable row level security;
alter table public.medicamentos enable row level security;
alter table public.pedidos enable row level security;
alter table public.consultas enable row level security;
alter table public.receitas enable row level security;
alter table public.mensagens enable row level security;
alter table public.notificacoes enable row level security;
alter table public.assinaturas enable row level security;
alter table public.pagamentos enable row level security;

create policy equipe_le_equipe on public.equipe for select using (public.eh_equipe());

-- Equipe: acesso total às tabelas clínicas.
do $$
declare t text;
begin
  foreach t in array array['pacientes','medicamentos','pedidos','consultas','receitas','mensagens','notificacoes','assinaturas','pagamentos'] loop
    execute format('create policy equipe_tudo on public.%I for all using (public.eh_equipe()) with check (public.eh_equipe())', t);
  end loop;
end $$;

-- Paciente: só o que é dele.
create policy paciente_le on public.pacientes for select using (usuario_id = auth.uid());
create policy paciente_cria on public.pacientes for insert with check (usuario_id = auth.uid());
create policy paciente_altera on public.pacientes for update using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

create policy paciente_meds on public.medicamentos for all using (paciente_id = public.meu_paciente_id()) with check (paciente_id = public.meu_paciente_id());

create policy paciente_le_pedidos on public.pedidos for select using (paciente_id = public.meu_paciente_id());
create policy paciente_le_consultas on public.consultas for select using (paciente_id = public.meu_paciente_id());
create policy paciente_le_receitas on public.receitas for select using (paciente_id = public.meu_paciente_id());
create policy paciente_le_assinatura on public.assinaturas for select using (paciente_id = public.meu_paciente_id());
create policy paciente_le_pagamentos on public.pagamentos for select using (paciente_id = public.meu_paciente_id());

create policy paciente_le_msgs on public.mensagens for select using (paciente_id = public.meu_paciente_id());
create policy paciente_envia_msg on public.mensagens for insert with check (paciente_id = public.meu_paciente_id() and de = 'paciente');

create policy paciente_notif on public.notificacoes for select using (paciente_id = public.meu_paciente_id());
create policy paciente_marca_notif on public.notificacoes for update using (paciente_id = public.meu_paciente_id()) with check (paciente_id = public.meu_paciente_id());

-- Pedido + consulta são criados juntos por uma função (confere horário livre e pagamento no servidor).
-- Verificação pública da receita (QR Code): só os campos necessários, sem CPF.
create or replace function public.verificar_receita(p_codigo text)
returns table (paciente_iniciais text, emitida_em timestamptz, validade_dias int, itens jsonb)
language sql stable security definer set search_path = public as $$
  select regexp_replace(p.nome, '(\S)\S*\s+(?=\S)', '\1. ', 'g'), r.emitida_em, r.validade_dias, r.itens
  from public.receitas r join public.pacientes p on p.id = r.paciente_id
  where r.codigo = p_codigo;
$$;
grant execute on function public.verificar_receita(text) to anon;

-- Tempo real para chat e avisos.
alter publication supabase_realtime add table public.mensagens, public.notificacoes, public.consultas;
