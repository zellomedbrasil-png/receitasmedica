# App do paciente · app.receitas.site

## O que já existe (demonstração)
Código em `src/app/`. Hoje os dados ficam no navegador (`src/app/dados.ts`), para validar telas e fluxo.

- **Paciente** (`/app` no site, raiz em `app.receitas.site`): entrada por WhatsApp + código, cadastro em 3 passos (dados, remédios, consentimento de telemedicina e LGPD), início com a receita atual e o prazo, renovação em 4 passos (remédios, triagem, horário, pagamento), sala de espera com teste de câmera e botão do Google Meet, receitas com QR Code e envio pelo WhatsApp, chat com assistente e equipe, avisos, assinatura (plano, cartão, pagamentos, cancelar), perfil com letra maior e lembrete, ajuda e app instalável no celular.
- **Verificação pública** (`/verificar/<código>`): página que a farmácia abre pelo QR Code.
- **Equipe** (`/equipe`): hoje, agenda, atendimento (triagem, link do Meet, emitir receita ou não renovar), pacientes com histórico e mensagens.
- **Banco pronto para ligar**: `supabase/schema.sql` (tabelas, índices e regras de acesso por paciente/equipe). Testado num Postgres 16 local.

## Subdomínio
`src/app/base.ts` detecta `app.` no endereço e abre o app na raiz. O mesmo projeto da Vercel serve os dois endereços; falta só ligar o domínio:
1. Vercel > projeto `receitas-site` > Settings > Domains > adicionar `app.receitas.site`.
2. No DNS do domínio: `CNAME app -> cname.vercel-dns.com`.

## O que falta para virar produção
| Peça | Proposta | Precisa de |
|---|---|---|
| Banco e login | Supabase (região São Paulo), login por código no WhatsApp | conta Supabase; para o código no WhatsApp, um provedor (Twilio ou API oficial do WhatsApp) |
| Cobrança | Asaas: assinatura recorrente no cartão e Pix, webhooks em `/api` | conta Asaas aprovada, chave de API |
| Receita digital | plataforma de prescrição com ICP-Brasil (Memed ou similar), aberta dentro do atendimento | conta do médico na plataforma e certificado digital |
| Teleconsulta | Google Agenda cria o evento com link do Meet ao marcar | Google Workspace e autorização da agenda |
| Lembretes | WhatsApp 24 h e 1 h antes, e 15 dias antes de a receita vencer | o mesmo provedor de WhatsApp |
| Regras | nº de renovações do plano (`PLANO.renovacoesIncluidas`), horários de atendimento (`AGENDA`), Termos e Política de privacidade | decisão do Dr. Roberto |

Variáveis de ambiente previstas (Vercel): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `WHATSAPP_TOKEN`.
