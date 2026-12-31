# receitas.site · código

Site do receitas.site: renovação de receita por telemedicina e e-book. Também hospeda as páginas do laudo de fralda geriátrica (`/fralda`, `/funil`), que pertencem a outro negócio no cofre. Vite + React 18 + TypeScript + Tailwind + shadcn/ui, SPA com React Router. Hospedado na Vercel: **push na `main` publica no ar em 1 a 2 minutos.**

## Onde está o resto
Este repositório é só o código. Estratégia, marca, COPs e especificação das páginas ficam no cofre do Agency-Machine:
- Negócio: `C:/Users/1/Agency-Machine/02-Projetos/Receitas-Site/CLAUDE.md` (leia as regras do dono antes de mexer em texto)
- Projeto: `C:/Users/1/Agency-Machine/02-Projetos/Receitas-Site/P.OF-Receitas-Site/`
- Página por página: `.../P.OF-Receitas-Site/3-Estrategia/Funis/<funil>/Paginas/`
- Copy aprovada, quando existir: `.../P.OF-Receitas-Site/4-Entregas/Paginas/` (entra palavra por palavra)
- **`/fralda` e `/funil`:** negócio `C:/Users/1/Agency-Machine/02-Projetos/Fralda-Geriatrica/` (projeto `P.OF-Laudo-Fralda`). Leia as regras de lá antes de mexer nessas páginas.

## Rotas
| Rota | Arquivo | Observação |
|---|---|---|
| `/` | `src/pages/IndexV2.tsx` | home atual, com a VSL no hero |
| `/sem-video` | `src/pages/IndexV2.tsx` (`video={false}`) | home sem a VSL, teste A/B (noindex) |
| `/v3` | `src/pages/LandingV3.tsx` | LP nova do consultor, sem vídeo, teste A/B (noindex) |
| `/v3-video` | `src/pages/LandingV3.tsx` (`video`) | LP nova com a VSL no hero, teste A/B (noindex) |
| `/quiz` | `src/pages/Quiz.tsx` | quiz de elegibilidade; regras em `src/lib/elegibilidade.ts` |
| `/fralda` | `src/pages/Fralda.tsx` | laudo de fralda (negócio Fralda-Geriatrica) |
| `/funil` | `src/pages/Funil.tsx` | funil da fralda (negócio Fralda-Geriatrica) |
| `/ebook` | `src/pages/Ebook.tsx` | venda do e-book; preço e link de compra em `src/lib/ebook.ts` |
| `/pagamento` | `src/pages/Pagamento.tsx` | consulta avulsa, Pix e cartão (noindex); códigos em `src/lib/pagamento.ts` |
| `/app` | `src/app/paciente/PacienteApp.tsx` | app do paciente (noindex). Sem variáveis do Supabase roda em demonstração (dados no navegador); com elas, usa o banco. Em `app.receitas.site` abre na raiz; ver `docs/APP.md` |
| `/app/equipe` | `src/app/equipe/EquipeApp.tsx` | painel da equipe médica (noindex), mesmo esquema de demonstração ou banco |
| `/membros` | `src/pages/Membros.tsx` | noindex |
| `/benzo`, `/pressao` | PDFs em `public/guias/` | guias para pacientes; o endereço abre o PDF direto, por `rewrites` no `vercel.json` (não funciona no `npm run dev`) |
| `/privacidade`, `/termos`, `/reembolso` | `src/pages/Legal.tsx` | texto do dono em `src/content/*.md`, palavra por palavra; ao mudar, atualizar a data da versão |

`/v1` e `/v-b` saíram do ar em 22/12/2026 e redirecionam para `/` (`vercel.json`).

`/fralda` e `/funil` estão com a venda suspensa desde 22/12/2026: o código e as rotas continuam aqui, mas o `vercel.json` redireciona para `/`. Para religar, apagar as duas linhas de `redirects` e devolver `/fralda` ao `public/sitemap.xml` e ao `public/llms.txt`. `/membros` continua no ar para quem já comprou.

Tags de medição e anúncio (GTM) só carregam com consentimento: `src/lib/consentimento.ts`. Não recolocar o GTM no `index.html`. No app do paciente (`/app` e `app.receitas.site`) elas nunca carregam e o aviso não aparece; link do site para o app deve ser `<a href>`, não `<Link>`.

Rota nova: registrar em `src/App.tsx` acima da rota `*`, chamar `useSeo` (`src/lib/seo.ts`) na página e, se for pública, incluir em `public/sitemap.xml`. Variação de teste (v2, v3): `noindex: true` e canonical `https://receitas.site/`.

## Comandos
`npm install` · `npm run dev` (http://localhost:8080) · `npm run build` · `npm run lint` · `npm test`

## Regras que não mudam (CFM)
- Toda página pública mostra o responsável técnico: Dr. Roberto Arcanjo, CRM-CE 26.155.
- Nunca "grátis" para serviço médico (a fralda é gratuita pelo programa; o laudo é pago).
- Sem promessa de resultado ou prazo garantido; sem "especialista"; sem "regulamentado pelo CFM" (use "conforme a Res. CFM 2.314/2022").
- Remédios (Dr. Roberto, 22/12/2026): nunca receita azul (B) ou amarela (A). Antidepressivos e outros controlados de receita branca, e antibióticos, só com avaliação na consulta e sem prometer receita; antibiótico é consulta nova, não renovação.

## Como trabalhar
- Mudança pequena e aprovada: commit e push na `main`, com o ok do dono.
- Teste ou variação: branch própria. O push gera uma prévia na Vercel com link no GitHub.
- Rode `npm run build` antes de qualquer push.
- Não reintroduzir nada do Lovable (`lovable-tagger`, `.lovable/`, imagens hospedadas no Lovable).
