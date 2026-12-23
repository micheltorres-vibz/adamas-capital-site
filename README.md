# Adamas Capital — website

Site da Adamas Capital em TanStack Start (SSR), Vite, Tailwind 4 e Nitro, hospedado como
Cloudflare Worker (`wrangler.jsonc`; o Nitro gera a config final em `.output/server/wrangler.json`).

## Desenvolvimento

```bash
npm install
npm run dev
```

Outros comandos: `npm run build` (Worker em `.output/`), `npm run preview` (build + `wrangler dev`,
o Worker no runtime da Cloudflare), `npm run deploy` (build + `wrangler deploy`), `npm run typecheck`,
`npm run lint`, `npm run format`, `npm test`.

## Publicação

Cada push no `main` publica o site em adamascapital.com.br pelo **Workers Builds** da Cloudflare
(painel → Workers & Pages → `adamas-capital-site` → Settings → Build), ligado ao repositório
`micheltorres-vibz/adamas-capital-site`:

| Campo | Valor |
|---|---|
| Branch de produção | `main` |
| Build command | `npm test && npm run build` |
| Deploy command | `npx wrangler deploy --config .output/server/wrangler.json` |
| Root directory | `/` |
| Builds de outras branches | desligado (sem `workers.dev` nem URLs de prévia) |
| Token de API | `adamas-capital-site build token` (criado pelo painel, só para este Worker) |

O Node da build é o de `.node-version` (24). As variáveis públicas do build (`VITE_*`) vêm do
`.env.production` versionado; os segredos continuam no painel do Worker. Teste falhando interrompe
a publicação. `npm run deploy` segue funcionando para publicar à mão desta máquina.

Como o `main` vai direto para produção, trabalho em revisão fica numa branch até ser aprovado.

## Configuração

Em desenvolvimento, copie `.env.example` para `.env`. Em produção, as mesmas variáveis (menos
`VITE_SITE_URL`, lida no build) ficam no painel do Worker (Settings → Variables and Secrets), como
segredos; `keep_vars` no `wrangler.jsonc` impede que um deploy as apague.

- `VITE_SITE_URL`: URL pública, usada em canonical, JSON-LD, robots e sitemap.
- `RESEND_API_KEY`: envio dos contatos do formulário por e-mail, pelo Resend, para
  `administrativo@adamascapital.com.br` (remetente: o mesmo endereço; "responder" vai ao
  visitante). `CONTATO_EMAIL_PARA` e `CONTATO_EMAIL_DE` trocam destino e remetente em testes e
  ficam vazias em produção.
- `LEADS_WEBHOOK_URL` e `LEADS_WEBHOOK_CHAVE`: opcionais, endereço e chave do sistema da Adamas,
  que recebe os leads dos quatro formulários pela caixa de saída. No formulário de contato, basta
  o e-mail sair ou o contato ficar na caixa; sem nenhum dos dois destinos, `/api/contato` só
  registra no console em desenvolvimento e responde 503 em produção.
- `ATTEMICS_TOKEN`, `ATTEMICS_PAINEL_ID` e afins, `LEADS_DIR`: leads da simulação da home
  (ver `docs/leads-e-attemics.md`).

## Vídeos dos depoimentos

Os MP4 ficam em `public/_media/depoimentos/` e são servidos em `/depoimentos/<id>.mp4` por
`src/lib/depoimentos/video.server.ts`, que atende pedidos por trechos (Range, exigido pelo iPhone);
os arquivos estáticos do Workers não fazem isso. Para incluir um depoimento, siga o comentário de
`src/lib/depoimentos/depoimentos.ts`; o teste confere capa, tamanho e o limite de 25 MB.

## Documentos

- `docs/estrategia-site-adamas.md`: diretrizes estratégicas de longo prazo (posicionamento,
  públicos, simuladores, navegação futura). Visão geral, não escopo de implementação.
- `docs/integracao-supabase.md`: integração com o Supabase do sistema interno que alimenta os
  simuladores (visões, contrato público de dados, estados, como não quebrar).
- `docs/leads-e-attemics.md`: registro dos leads do site, entrega ao sistema central e ao
  Attemics, duplicidade, novas tentativas e configuração.
- `PRODUCT.md`: contexto do produto, públicos e limites do que o site pode afirmar.
- `DESIGN.md`: sistema visual.
- `docs/estudo-visual/`: estudo estático que originou a direção visual.
- `public/brand/`: logo em SVG.
