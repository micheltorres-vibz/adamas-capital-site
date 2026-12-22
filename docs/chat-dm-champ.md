# Chat do DM Champ

Balão flutuante com o assistente do DM Champ, em todas as páginas.

| Peça | Onde |
|---|---|
| Endereço do widget (`VITE_DMCHAMP_WIDGET_URL`, lido no build) | `.env.production`; vazio em desenvolvimento |
| Validação do endereço | `src/lib/chat.ts` |
| `<script defer>` | shell em `src/routes/__root.tsx` |
| Texto legal | `src/routes/politica-de-privacidade.tsx`, seção `#formularios` |
| Cores, textos, convite, formulário inicial e agente | painel do DM Champ (vale na hora, sem deploy) |

- **Consentimento:** conferido no código do widget em 22/12/2026. Ele só grava cookie e
  localStorage (`wai-*`) depois que o visitante se identifica ou escreve; dispensar o convite usa só
  sessionStorage. Por isso não depende do aviso de cookies e não subiu `VERSAO_CONSENTIMENTO`.
- **Aviso de cookies:** fica acima do balão (o widget usa z-index 9999), senão o balão cobriria
  os botões no celular.
- **Histórico:** o widget usa `history.pushState` ao abrir, o que o roteador tomaria por página nova
  (a página pulava para o topo). `src/lib/chat-historico.ts` isola essas entradas.
- **Testar localmente:** ponha `VITE_DMCHAMP_WIDGET_URL` em `.env.development.local`. As conversas
  são reais: caem no painel do DM Champ.
