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
- **Botão de enviar:** o widget deixa um aviso invisível por cima do centro do botão, e o toque não
  enviava. `src/lib/chat-ajustes.ts` faz o toque passar; pode sair quando o DM Champ corrigir.
- **Domínios permitidos:** só `adamascapital.com.br`. Para testar localmente, inclua `localhost` na
  lista do painel, ponha `VITE_DMCHAMP_WIDGET_URL` em `.env.development.local` e retire `localhost`
  ao terminar. As conversas são reais: caem no painel do DM Champ.
- **Contatos provisórios (22/12/2026):** a agenda (TidyCal) e o WhatsApp são do Michel, para validar o
  processo. Ao trocar pelos da Adamas, mude nos dois lugares do painel: botões de ação do widget e
  instruções do agente (Fluxo da conversa e Alertar humano quando), e publique o agente.

## Consulta aos grupos reais

O agente chama a função personalizada `consultar_condicoes` (AI Studio → Custom Functions), que
faz `GET /api/chat/previa` (`src/routes/api/chat.previa.ts`, regra em `src/lib/mercado/previa.ts`).

| Parâmetro | Valores |
|---|---|
| `bem` | `imoveis`, `automoveis`, `motocicletas`, `pesados`, `servicos` |
| `credito` | valor do bem; aceita "300000" ou "300 mil" |
| `parcela` | quanto cabe por mês; sem `credito`, devolve o maior crédito que cabe |
| `prioridade` | `parcela` (padrão) ou `ritmo` |

- **Mostra pouco de propósito:** uma condição só, com crédito, parcela estimada, quantos grupos foram
  analisados e no máximo um destaque. Administradora, grupo, comparação e estratégia de lance ficam
  para a reunião. O prazo vai em `soSePerguntarem`: quem pergunta recebe a resposta.
- **O destaque é fato:** taxa abaixo da média ou contemplações acima da média da faixa, pelas mesmas
  regras de `observacoesDe`. Sem fato, vem `null`, e o agente não pode inventar um.
- **Sem chave:** devolve menos do que o radar público já mostra. É GET porque o DM Champ só anexa os
  dados do contato em POST.
- **`situacao` diferente de `ok`** traz `orientacao` para o agente, nunca números.

## Contato deixado no chat

O agente chama a função personalizada `registrar_contato`, que faz `POST /api/chat/contato`
(`src/routes/api/chat.contato.ts`, regra em `src/lib/leads/chat.server.ts`) quando a pessoa informa
nome e WhatsApp. O lead entra na mesma caixa de saída da simulação e segue ao Attemics
(`docs/leads-e-attemics.md`), com ponto de conversão "Chat do site".

- **Quando pedir:** só depois da prévia, junto com o convite. Quem não quiser informar continua sendo
  atendido.
- **O cartão leva** bem, crédito, parcela, prioridade, um resumo da conversa e a condição de
  referência com administradora e grupo. A resposta ao chat não traz administradora nem grupo.
- **Assinatura obrigatória:** a rota cria lead, então só aceita pedido assinado pelo DM Champ (AI Studio
  → Custom Functions → Request signing). O segredo fica em `DMCHAMP_ASSINATURA`, no Worker. Sem ele,
  a rota responde 503. Ao girar o segredo no painel, atualize o Worker na hora.
- **Repetição:** mesma conversa e mesmo WhatsApp dão a mesma referência, então não há segundo cartão.
  No sistema da Adamas, quem volta depois de 30 dias entra de novo.
- **Testes:** na aba "Testar" o DM Champ manda `system.test: true`, e nada é registrado. Não use o
  botão "Executar teste" da função: não está documentado se ele se identifica como teste.
