-- Comunidade (Dr. Roberto, 31/12/2026): "Equipe escreve, eu aprovo".
--
-- A equipe escreve e envia; só o médico publica. O paciente (e quem abre o link
-- compartilhado, sem login) lê apenas o que está publicado, pela visão
-- publicacoes_publicas, sem autor nem histórico. Toda gravação passa pelas funções
-- abaixo; nada é apagado: o que sai do ar fica como "arquivada".
--
-- Rodar uma vez no SQL Editor, depois de 20261231090000_plantao_comprovante.sql.
begin;

create table public.publicacoes (
  id uuid primary key default gen_random_uuid(),
  tema text not null check (tema in ('Saúde', 'Medicamentos', 'Notícias')),
  titulo text not null check (char_length(titulo) between 5 and 80),
  resumo text not null check (char_length(resumo) between 10 and 240),
  topicos text[] not null default '{}' check (cardinality(topicos) <= 8),
  final text not null default '' check (char_length(final) <= 500),
  fonte_nome text not null default '',
  fonte_url text not null default '' check (fonte_url = '' or fonte_url ~ '^https?://[^\s]+$'),
  capa text not null default 'pressao' check (capa in ('pressao', 'guardar', 'receita', 'descarte', 'antibiotico', 'controlado')),
  imagem_path text check (imagem_path ~ '^[0-9a-f-]{36}\.jpg$'),
  status text not null default 'rascunho' check (status in ('rascunho', 'aguardando', 'devolvida', 'publicada', 'arquivada')),
  versao int not null default 1,
  motivo text not null default '',
  autor_id uuid references auth.users (id),
  autor_nome text not null default '',
  criado_em timestamptz not null default now(),
  aprovado_por uuid references auth.users (id),
  publicado_em timestamptz
);
create index publicacoes_status on public.publicacoes (status, publicado_em desc);

alter table public.publicacoes enable row level security;
revoke all on public.publicacoes from anon, authenticated;
revoke delete, truncate on public.publicacoes from service_role;
grant select on public.publicacoes to authenticated;
create policy equipe_le_publicacoes on public.publicacoes for select using (public.eh_equipe());

create view public.publicacoes_publicas as
  select id, tema, titulo, resumo, topicos, final, fonte_nome, fonte_url, capa, imagem_path, publicado_em
  from public.publicacoes where status = 'publicada';
revoke all on public.publicacoes_publicas from anon, authenticated;
grant select on public.publicacoes_publicas to anon, authenticated;

-- Escrever ou corrigir. p_enviar manda para a aprovação do médico.
create function public.salvar_publicacao(p_id uuid, p_dados jsonb, p_enviar boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pub public.publicacoes;
  novo uuid;
  tops text[] := array(select trim(t) from jsonb_array_elements_text(coalesce(p_dados -> 'topicos', '[]')) t where trim(t) <> '');
begin
  if not public.eh_equipe() then raise exception 'Só a equipe escreve na Comunidade.' using errcode = '42501'; end if;
  if p_enviar and (coalesce(trim(p_dados ->> 'fonteNome'), '') = '' or coalesce(trim(p_dados ->> 'fonteUrl'), '') = '') then
    raise exception 'Informe a fonte e o link antes de enviar.' using errcode = 'P0001';
  end if;
  if p_id is null then
    insert into public.publicacoes (tema, titulo, resumo, autor_id, autor_nome)
      values (p_dados ->> 'tema', trim(p_dados ->> 'titulo'), trim(p_dados ->> 'resumo'), auth.uid(),
              coalesce((select nome from public.equipe where usuario_id = auth.uid()), ''))
      returning id into novo;
  else
    select * into pub from public.publicacoes where id = p_id for update;
    if pub.id is null then raise exception 'Publicação não encontrada.' using errcode = 'P0001'; end if;
    if pub.status in ('publicada', 'arquivada') and not public.eh_medico() then
      raise exception 'Esta publicação já foi aprovada. Só o médico altera.' using errcode = '42501';
    end if;
    novo := pub.id;
  end if;
  -- Qualquer mudança no texto tira a publicação do ar até nova aprovação.
  update public.publicacoes set
    tema = p_dados ->> 'tema', titulo = trim(p_dados ->> 'titulo'), resumo = trim(p_dados ->> 'resumo'), topicos = tops,
    final = coalesce(trim(p_dados ->> 'final'), ''), fonte_nome = coalesce(trim(p_dados ->> 'fonteNome'), ''),
    fonte_url = coalesce(trim(p_dados ->> 'fonteUrl'), ''), capa = coalesce(p_dados ->> 'capa', 'pressao'),
    imagem_path = nullif(p_dados ->> 'imagem', ''),
    status = case when p_enviar then 'aguardando' else 'rascunho' end,
    motivo = case when p_enviar then '' else motivo end,
    versao = versao + 1, aprovado_por = null, publicado_em = null
    where id = novo;
  return novo;
end $$;

-- Decisão do médico. p_versao garante que ele aprova exatamente o texto que leu.
create function public.decidir_publicacao(p_id uuid, p_versao int, p_acao text, p_motivo text default '') returns void
language plpgsql security definer set search_path = public as $$
declare pub public.publicacoes;
begin
  if not public.eh_medico() then raise exception 'Só o médico decide o que é publicado.' using errcode = '42501'; end if;
  select * into pub from public.publicacoes where id = p_id for update;
  if pub.id is null then raise exception 'Publicação não encontrada.' using errcode = 'P0001'; end if;
  if pub.versao <> p_versao then raise exception 'O texto mudou depois que você abriu. Leia de novo antes de decidir.' using errcode = 'P0001'; end if;
  if p_acao = 'publicar' and pub.status = 'aguardando' then
    update public.publicacoes set status = 'publicada', motivo = '', aprovado_por = auth.uid(), publicado_em = now() where id = p_id;
  elsif p_acao = 'devolver' and pub.status = 'aguardando' then
    if coalesce(trim(p_motivo), '') = '' then raise exception 'Diga o que precisa mudar.' using errcode = 'P0001'; end if;
    update public.publicacoes set status = 'devolvida', motivo = trim(p_motivo) where id = p_id;
  elsif p_acao = 'tirar' and pub.status = 'publicada' then
    update public.publicacoes set status = 'arquivada' where id = p_id;
  else
    raise exception 'Esta publicação não está nessa etapa.' using errcode = 'P0001';
  end if;
end $$;

revoke all on function public.salvar_publicacao(uuid, jsonb, boolean), public.decidir_publicacao(uuid, int, text, text) from public, anon;
grant execute on function public.salvar_publicacao(uuid, jsonb, boolean), public.decidir_publicacao(uuid, int, text, text) to authenticated;

-- Imagens: leitura aberta (aparecem no link compartilhado), envio só da equipe. Ninguém troca nem apaga.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('comunidade', 'comunidade', true, 3145728, array['image/jpeg'])
      on conflict (id) do nothing;
    execute $p$create policy comunidade_equipe_envia on storage.objects for insert to authenticated
      with check (bucket_id = 'comunidade' and public.eh_equipe())$p$;
  end if;
end $$;

-- @MODELOS@ (gerado de src/app/comunidade/modelos.ts) Primeiros textos: entram na fila, só aparecem se o médico aprovar.
insert into public.publicacoes (tema, titulo, resumo, topicos, final, fonte_nome, fonte_url, capa, status, autor_nome) values
  ('Saúde', 'Como medir a pressão em casa', 'Cinco minutos de descanso antes já fazem diferença no número que aparece no aparelho.', array['Descanse sentado por 5 minutos, com a bexiga vazia.','Nos 30 minutos antes, evite café, cigarro, bebida alcoólica e exercício.','Encoste as costas, descruze as pernas e apoie o braço na mesa, na altura do coração.','Fique parado e sem conversar durante a medida.','Espere 1 minuto e meça de novo. Anote os números com data e hora.'], 'Leve as anotações para a consulta. Não mude a dose do remédio por conta própria. Com dor no peito, falta de ar ou fraqueza de um lado do corpo, ligue 192 (SAMU).', 'Sociedade Brasileira de Cardiologia, diretriz de medida da pressão em casa', 'https://www.scielo.br/j/abc/a/TLqZC6DRBP6MV8RTxWVBqCM/?format=pdf&lang=pt', 'pressao', 'aguardando', 'Modelo'),
  ('Notícias', 'Receita azul e amarela agora pode ser eletrônica', 'Desde 30 de setembro de 2026, a Anvisa permite emitir essas receitas também por via eletrônica.', array['A receita em papel continua valendo.','A versão eletrônica passa pelo SNCR, o sistema nacional que controla essas receitas.','A farmácia pode conferir a numeração e registrar o uso da receita nesse sistema.'], 'A mudança é na forma de emitir. O remédio controlado continua dependendo da avaliação do médico.', 'Anvisa, nova etapa do SNCR', 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/inicio-de-nova-etapa-do-sncr-o-que-muda-a-partir-de-30-de-setembro', 'controlado', 'aguardando', 'Modelo'),
  ('Medicamentos', 'Banheiro e cozinha não são lugar de remédio', 'Calor e umidade podem estragar o remédio antes do vencimento.', array['Prefira um armário no quarto ou na sala, longe do sol.','Deixe na embalagem original, que mostra a validade.','Só guarde na geladeira se a bula ou a embalagem pedir.','Mantenha fora do alcance de crianças e animais.'], '', 'Conselho Federal de Farmácia', 'https://site.cff.org.br/noticia/Noticias-gerais/17/10/2023/g1-fabio-porchat-gera-debate-nas-redes-sociais-medicamento-se-guarda-no-banheiro-ou-na-cozinha-', 'guardar', 'aguardando', 'Modelo'),
  ('Medicamentos', 'Confira se a receita digital é verdadeira', 'O governo federal tem um site que confere a assinatura eletrônica do documento.', array['Entre em validar.iti.gov.br pelo celular ou computador.','Leia o QR Code ou envie o PDF da receita.','O site verifica quem assinou e se o arquivo foi alterado.'], 'Guarde o PDF original. Foto ou impressão não leva a assinatura eletrônica junto.', 'Instituto Nacional de Tecnologia da Informação (ITI)', 'https://www.gov.br/pt-br/servicos/realizar-validacao-de-assinaturas-eletronicas-validar', 'receita', 'aguardando', 'Modelo'),
  ('Saúde', 'Sobrou antibiótico? Não guarde para a próxima vez', 'Usar sem avaliação ajuda as bactérias a ficarem mais resistentes.', array['Use só com receita, na dose, no horário e pelo tempo indicados.','Melhorou antes do fim? Não pare sem falar com o médico.','Antibiótico não trata gripe nem resfriado, que são causados por vírus.','Não divida o remédio com outra pessoa.'], '', 'Ministério da Saúde, pela Agência Gov', 'https://agenciagov.ebc.com.br/noticias/202511/ministerio-da-saude-alerta-para-a-conscientizacao-sobre-a-resistencia-aos-antimicrobianos', 'antibiotico', 'aguardando', 'Modelo'),
  ('Medicamentos', 'Remédio vencido não vai no lixo nem no vaso', 'Farmácias que participam da coleta recebem remédios vencidos ou que você não usa mais.', array['Separe o que venceu ou não usa mais, com a embalagem.','Pergunte na farmácia perto de você se ela tem o coletor.','Coloque no coletor de remédios vencidos ou em desuso.'], 'Agulhas e seringas não vão nesse coletor. Pergunte no posto de saúde como descartar.', 'Decreto federal nº 10.388/2020', 'https://planalto.gov.br/ccivil_03/_ato2019-2022/2020/Decreto/D10388.htm', 'descarte', 'aguardando', 'Modelo');

commit;
