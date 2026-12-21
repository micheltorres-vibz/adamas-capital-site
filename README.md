# Adamas Capital — website

Site da Adamas Capital em TanStack Start (SSR), Vite, Tailwind 4 e Nitro.

## Desenvolvimento

```bash
npm install
npm run dev
```

Outros comandos: `npm run build`, `npm start` (serve `.output`), `npm run typecheck`,
`npm run lint`, `npm run format`.

## Configuração

Copie `.env.example` para `.env`.

- `VITE_SITE_URL`: URL pública, usada em canonical, JSON-LD, robots e sitemap.
- `LEADS_WEBHOOK_URL`: destino dos contatos do formulário. Sem ela, `/api/contato`
  só registra no console em desenvolvimento e responde 503 em produção.
- `ATTEMICS_TOKEN`, `ATTEMICS_PAINEL_ID` e afins, `LEADS_DIR`: leads da simulação da home
  (ver `docs/leads-e-attemics.md`).

## Documentos

- `docs/estrategia-site-adamas.md`: diretrizes estratégicas de longo prazo (posicionamento,
  públicos, simuladores, navegação futura). Visão geral, não escopo de implementação.
- `docs/integracao-supabase.md`: integração com o Supabase do sistema interno que alimenta os
  simuladores (visões, contrato público de dados, estados, como não quebrar).
- `docs/leads-e-attemics.md`: registro dos leads da simulação da home, entrega ao sistema
  central e ao Attemics, duplicidade, novas tentativas e configuração.
- `PRODUCT.md`: contexto do produto, públicos e limites do que o site pode afirmar.
- `DESIGN.md`: sistema visual.
- `docs/estudo-visual/`: estudo estático que originou a direção visual.
- `public/brand/`: logo em SVG.
