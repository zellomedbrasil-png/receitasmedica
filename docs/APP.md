# App do paciente · app.receitas.site

App do paciente em `/app` e painel da equipe em `/app/equipe`. Em `app.receitas.site` o app abre na raiz (`src/app/base.ts`).

## Dois modos
- **Demonstração**: sem as variáveis do Supabase. Dados de exemplo no navegador (`localStorage`), qualquer código de 6 números entra, botão "Ver como Médico/Atendente" no painel.
- **Banco**: com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Login de verdade, dados no Supabase, atualização em tempo real.

As telas usam a mesma interface de ações (`src/app/acoes.ts`): `acoesDemo` ou `acoesBanco` (`src/app/banco.ts`).

## Escopo do lançamento (Dr. Roberto, 22/12/2026)
- Receita emitida fora do app, na **Memed** ou na **Mevo** (sem integração por API). O médico registra "receita enviada" (plataforma, data, observação, PDF opcional) ou "não renovada" (data e motivo).
- Link do Google Meet criado fora e enviado pelo WhatsApp. O painel tem o botão do WhatsApp do paciente e "Marquei: link enviado".
- Pagamento sem gateway: o paciente reserva, o pedido fica "aguardando pagamento", o app abre o WhatsApp da clínica. A equipe marca "Pago" e só então a consulta é confirmada. Sem pagamento em 2 horas, o horário volta a ficar livre. Para ligar o Asaas depois: `src/app/pagamentos.ts`.
- Só a consulta avulsa de R$ 39, de **renovação** ou **consulta nova** (quem ainda não tem tratamento ou tem um quadro novo). Plano de R$ 29 aparece como "em breve".
- **Plantão (31/12/2026), substitui a escolha de horário:** depois das perguntas vem a tela de pagamento (Pix e cartão da InfinitePay de `src/lib/pagamento.ts`, "Dr. Roberto Arcanjo (Online)" piscando no horário de atendimento, avaliações reais do Trustpilot e "Tirar dúvidas com a atendente"). O único caminho adiante é "Já paguei: anexar comprovante". Na tela seguinte o paciente anexa foto ou PDF (bucket privado `comprovantes`, pasta do paciente), o app chama `pedir_plantao` e abre o WhatsApp da secretária com a mensagem pronta (o link não leva anexo). O pedido fica "aguardando pagamento" sem prazo; no painel, "Ver comprovante" e "Marcar pago". Telas em `src/app/paciente/Plantao.tsx`. Fora do horário aparece "Atendimento a partir das 10h" com o dia (texto provisório).
- **Praticidade (31/12/2026, público de 50 a 65 anos):** uma pergunta por tela (as duas do antidepressivo ficam juntas, para ninguém deixar de ver a segunda); letra base de 18px; remédio novo exige tocar em "para quê", sem opção pré-marcada; "Copiar código Pix" em destaque e QR Code recolhido. O andamento fica em `localStorage` por até 24 horas (`src/app/paciente/rascunho.ts`), só no aparelho, e é apagado ao enviar o pedido ou sair da conta.
- **Comunidade (31/12/2026):** feed de saúde em `/app/comunidade`, com botão no início e página de cada publicação, que abre sem login pelo link compartilhado. A equipe escreve no painel (aba Comunidade) e só o médico aprova, devolve ou tira do ar; mudar o texto de uma publicação a retira do ar até nova aprovação. Banco: `20261231120000_comunidade.sql` (tabela `publicacoes`, visão pública `publicacoes_publicas`, funções `salvar_publicacao` e `decidir_publicacao`, bucket público `comunidade`). Os seis primeiros textos (`src/app/comunidade/modelos.ts`) entram na fila de aprovação. Regras de conteúdo em `publicacoes.ts`. "Salvar" fica só no aparelho. Sem comentários públicos: dúvida vai para o WhatsApp da clínica.
- **Design (31/12/2026):** a base é a home do site oficial. Componentes em `src/app/ui.tsx` (`Sobretitulo`, `Titulo`, `Moldura`, `Destaque`) e regras em `src/app/tema-site.css`: título peso 700 com letras juntas, linha pequena verde acima, cartão translúcido de borda fina e um só botão cheio por tela; o resto é texto com seta ou linha com ícone. Versão minimalista do mesmo dia: botão em pílula (50px o principal, 46px os outros), área de toque mínima de 44px, ícone de traço fino, fio de luz no cartão de destaque e na aba aberta, brilho que atravessa o botão ao tocar (desligado para quem pede menos movimento). O texto de leitura não diminuiu. Para voltar ao visual anterior, reverter o commit desta versão (o anterior é o 753ee61).
- **Painel da equipe (31/12/2026):** mesma identidade do site e do app (`tema-site.css`), com o que é só do painel em `src/app/equipe/equipe.css`. Celular: menu embaixo, conta no alto, conversa e atendimento em tela cheia, lista e ficha do paciente uma por vez. Tablet (768px): trilho de ícones. Computador (1024px): menu completo. Toque mínimo de 44px até 1023px. A agenda esconde os horários que já passaram. Só o visual mudou: ações, permissões e banco são os mesmos.
- Atendimento de segunda a sexta, 10h às 20h, horário de Fortaleza (`AGENDA` em `src/app/dados.ts`; o banco confere em `validar_horario`).

## Regra de remédios (22/12/2026, mudada em 31/12/2026)
- Receita azul (B) e amarela (A): desde 31/12/2026 podem ser renovadas no app, com avaliação. Não travam mais; o painel avisa o médico que o item exige Notificação de Receita (numeração da Vigilância Sanitária e plataforma integrada ao SNCR, RDC Anvisa 1.000/2025). Detecção em `src/app/regras.ts` (`exigeNotificacao`).
- Antidepressivo e outros controlados de receita branca: renovação com avaliação. A triagem pergunta piora do humor e pensamentos de se machucar. Se sim, o fluxo para, mostra SAMU 192 e CVV 188 e manda um alerta à equipe.
- Antibiótico: não é renovação. Vai para a consulta nova (`/nova-consulta`, tipo `consulta`), que pergunta queixa, início, febre, alergias e sinais de alarme.
- O assistente também manda alerta quando o paciente escreve algo sobre se machucar.
- Alertas são mensagens que começam com `ALERTA:` (`PREFIXO_ALERTA`). Aparecem em vermelho no topo do painel até alguém marcar "Já falei com o paciente". O paciente não os vê no chat.

## Banco (Supabase)
- Projeto `receitas-site` (São Paulo). O `supabase/schema.sql` já foi aplicado uma vez: não rodar de novo.
- Mudanças vão em `supabase/migrations/`, cada uma rodada **uma vez** no SQL Editor, na ordem: `20261222080000_acessos_e_protecao.sql`, depois `20261231090000_plantao_comprovante.sql` (comprovante no pedido, função `pedir_plantao` e bucket `comprovantes`), depois `20261231120000_comunidade.sql`.
- O que ela garante:
  - nenhum registro clínico pode ser apagado (DELETE e TRUNCATE bloqueados em todas as tabelas; remédio vira "parei de usar");
  - só o médico registra receita e "não renovada";
  - a atendente vê, pelas views `equipe_agenda`, `equipe_contatos` e `equipe_entregas`, só nome, contato, horário, status e entrega, sem CPF, triagem nem remédios;
  - o paciente só vê os próprios dados;
  - o PDF fica no bucket privado `receitas`, com link temporário de 5 minutos.
- Testes de acesso: `supabase/tests/testar_acessos.py` roda a migração num Postgres local com um esboço do Supabase (`supabase_stub.sql`) e confere paciente, atendente, médico e anônimo.
- Opcional: com `pg_cron`, agendar `select public.expirar_reservas();` a cada 5 minutos. Sem ele, o app chama a função a cada minuto enquanto está aberto.

### Equipe
1. Em Authentication > Users, criar o usuário (e-mail e senha).
2. No SQL Editor: `insert into public.equipe (usuario_id, nome, papel, crm) values ('<id do usuário>', 'Dr. Roberto Arcanjo', 'medico', 'CRM-CE 26.155');` (papel `atendente` para a atendente, sem CRM).

## Variáveis na Vercel
| Nome | Valor | Observação |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://ukyiangndsnccvlenhud.supabase.co` | pública |
| `VITE_SUPABASE_ANON_KEY` | chave anon (Settings > API) | pública por desenho; a proteção é o RLS |
| `VITE_LOGIN_CANAL` | `whatsapp` | só quando ligar a entrada por WhatsApp |

Nunca colocar a `service_role` nem chave de pagamento em variável `VITE_`: elas vão para o navegador.

## Entrada do paciente
- Lançamento: código de 6 números por e-mail (Supabase Auth, `signInWithOtp`). WhatsApp é obrigatório no cadastro.
- Para o e-mail funcionar em produção:
  1. Authentication > Providers > Email ligado.
  2. Authentication > Email Templates > Magic Link: usar `{{ .Token }}` no texto (é o código).
  3. SMTP próprio (Settings > Authentication > SMTP): Hostinger, `smtp.hostinger.com`, porta 465, usuário `contato@receitas.site`. O remetente padrão do Supabase tem limite baixo e é só para teste.
  4. SPF, DKIM e DMARC do domínio configurados na Hostinger.
  5. URL Configuration: Site URL `https://app.receitas.site`.
  6. Revisar o limite de e-mails por hora (Rate Limits) e a validade do código.
- Entrada por WhatsApp (depois): Phone provider com Twilio (WhatsApp) e `VITE_LOGIN_CANAL=whatsapp`.

## Fornecedores que o app usa
Vercel (hospedagem), Supabase (banco, login, arquivos, tempo real), Hostinger (e-mail, se configurado como SMTP), WhatsApp (links `wa.me`), Google Meet (fora do app), Memed e Mevo (fora do app). Twilio só se a entrada por WhatsApp for ligada.
