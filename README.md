# receitas.site

Plataforma de telemedicina para renovação de receitas médicas de uso contínuo, com receita digital assinada em ICP-Brasil. Também emite laudo médico para retirada de fralda geriátrica pela Farmácia Popular e vende o e-book "O Código da Farmácia".

Site: https://receitas.site
Responsável técnico: Dr. Roberto Arcanjo — CRM-CE 26.155

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS + shadcn/ui (Radix)
- React Router (SPA)
- Framer Motion
- Google Tag Manager (GTM-5QZF57J6 e GTM-TWLN2TMD) e Meta Pixel

## Rotas

| Rota | Página | Arquivo |
|---|---|---|
| `/` | Home (renovação de receita) | `src/pages/IndexV2.tsx` |
| `/v-b` | Variante B da home (teste A/B) | `src/pages/IndexVB.tsx` |
| `/v1` | Home antiga | `src/pages/Index.tsx` |
| `/fralda` | Laudo para fralda geriátrica | `src/pages/Fralda.tsx` |
| `/funil` | Funil da fralda | `src/pages/Funil.tsx` |
| `/ebook` | E-book O Código da Farmácia | `src/pages/Ebook.tsx` |
| `/membros` | Área de membros (noindex) | `src/pages/Membros.tsx` |
| `/pagamento` | Checkout PIX/cartão (noindex) | `src/pages/Pagamento.tsx` |

## Rodar localmente

Requer Node.js 18 ou superior.

```sh
npm install
npm run dev      # http://localhost:8080
npm run build    # gera dist/
npm run preview  # serve o build
npm run lint
npm test
```

## SEO

- Metatags por página: hook `useSeo` em `src/lib/seo.ts` (título, descrição, canonical, Open Graph, JSON-LD, noindex).
- Arquivos estáticos em `public/`: `sitemap.xml`, `robots.txt`, `llms.txt`, `og-image.jpg`, `og-fralda.jpg`.
- Ao criar uma rota nova: registrar em `src/App.tsx` (acima da rota `*`), chamar `useSeo` na página e incluir no `sitemap.xml` se for pública.

## Deploy

Hospedado na Vercel (projeto `receitas-site`), ligado a este repositório: cada push na `main` publica em produção e cada branch gera uma prévia. O `vercel.json` redireciona as rotas da SPA para `index.html`.

## Compliance

Publicidade médica segue a Res. CFM 2.336/2023 e a telemedicina a Res. CFM 2.314/2022. Toda página pública deve exibir nome e CRM do responsável técnico, sem promessa de resultado e sem uso de "grátis" para serviço médico.
