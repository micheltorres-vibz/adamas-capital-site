# Google Tag Manager

Contêiner web **GTM-WL6XXRQZ**, carregado em todas as páginas com **Consent Mode v2**.
O site só entrega os sinais; o que é medido, e para onde vai, se configura no GTM.

## Como está montado

| Peça | Onde |
|---|---|
| ID do contêiner (`VITE_GTM_ID`, lido no build) | `.env.production`; vazio em desenvolvimento |
| Snippet + consentimento padrão | `src/lib/gtm.ts` (`scriptInicialGtm`), no `<head>` do shell em `src/routes/__root.tsx` |
| Aviso de cookies | `src/components/layout/AvisoCookies.tsx` |
| "Preferências de cookies" | rodapé (`Footer.tsx`), reabre o aviso |
| Texto legal | `src/routes/politica-de-privacidade.tsx`, seção "Monitoramos o tráfego do site" (`#monitoramento`) |

Ordem no navegador, antes de qualquer tag:

1. `gtag('consent','default', …)`: `ad_storage`, `ad_user_data`, `ad_personalization` e
   `analytics_storage` negados; `security_storage` permitido; `wait_for_update: 500`.
2. `gtag('set','ads_data_redaction', true)`.
3. Se o visitante já escolheu (localStorage `adamas_consentimento`, 12 meses), `consent update`
   com a escolha salva.
4. Só então o `gtm.js`.

A escolha fica no localStorage, não em cookie: o HTML continua igual para todos e segue em
cache na borda (`src/start.ts`).

O snippet fica no shell, e não no `head()` da rota, porque o roteador recria esses scripts a cada
troca de página e o contêiner carregaria de novo. Não há o `<noscript>` com iframe: ele dispara
as tags sem passar pelo consentimento.

Sem `VITE_GTM_ID` não carrega GTM nem mostra aviso. Para testar localmente, crie
`.env.development.local` com um ID de teste (ou de um ambiente do GTM), nunca o de produção.

## Eventos no dataLayer

| `event` | Quando | Parâmetros |
|---|---|---|
| `gtm.js` | carga da página (página vista inicial) | padrão do GTM |
| `virtual_page_view` | troca de página pelo roteador, sem recarregar (só muda de caminho; filtros e âncoras não contam) | `page_location`, `page_path`, `page_title` |
| `generate_lead` | contato enviado (`/api/contato` ok) | `formulario: "contato"`, `interesse`, `origem` |
| `generate_lead` | simulação enviada (`/api/simulacao` ok) | `formulario: "simulacao"`, `segmento`, `credito`, `resultado` |
| `generate_lead` | interesse em carta enviado (`/api/carta/interesse` ok) | `formulario: "carta-contemplada"`, `tipo`, `credito` |
| `generate_lead` | landing page enviada (`/api/simulacao/landing` ok) | `formulario: "landing-simulacao"`, `objetivo`, `prazo`, `credito` |
| `simulacao_passo` | passo respondido em `/simulacao` | `passo` (`objetivo`, `valor`, `prazo`, `nome`), `objetivo` |
| `interesse_carta` | outra carta marcada por quem já deixou o contato | `tipo`, `credito` |
| `interesse_condicao` | condição marcada no Radar de grupos | `segmento`, `credito`, `fase` |
| `consentimento_atualizado` | visitante decidiu no aviso | `consentimento_estatistica`, `consentimento_publicidade` |
| `busca_perguntas_sem_resultado` | busca em `/perguntas-frequentes` sem resposta, 1,5 s depois de parar de digitar; só com a estatística aceita, uma vez por termo | `termo` (minúsculas, sem números nem e-mail, até 60 caracteres) |

Nada de nome, telefone ou e-mail vai para o dataLayer (regra do Google e da política de
privacidade). O parâmetro `ref` (referência da simulação) sai de `page_location`.

## O que configurar no GTM

**Buscas sem resposta** (`/perguntas-frequentes`), para saber o que os visitantes procuram e não
acham: variável de camada de dados `termo` (`dlv - termo`); gatilho de evento personalizado
`busca_perguntas_sem_resultado`; tag de evento GA4 com o mesmo nome e o parâmetro `termo`; no GA4,
dimensão personalizada `termo` com escopo de evento (o relatório só mostra o termo depois dela).
O site só envia o evento com a estatística aceita, então não sobe `VERSAO_CONSENTIMENTO`: é a
mesma medição que o visitante já autorizou. Configurado em 22/12/2026: versão 3 do contêiner
(tag `GA4 - busca_perguntas_sem_resultado`) e dimensão `termo` na propriedade 571213561.

1. **GA4**: tag "Google tag" com o ID de medição, gatilho *Initialization – All Pages*.
   Páginas do roteador: ou deixe a medição otimizada contar "mudanças de histórico", ou crie uma
   tag de evento `page_view` no gatilho personalizado `virtual_page_view` e desligue a de
   histórico. Uma das duas, nunca ambas (visitas em dobro).
2. **Conversões**: gatilho de evento personalizado `generate_lead` (filtre por `formulario`).
3. **Consentimento**: em *Admin → Configurações do contêiner*, ative a *visão geral do
   consentimento*. As tags do Google já respeitam os sinais. Tags de terceiros (Meta Pixel,
   LinkedIn etc.) não: marque nelas *Exigir consentimento adicional* com `ad_storage`, senão
   gravam cookies sem permissão e a política deixa de ser verdade.
4. **GA4 → Fluxo de dados → Ocultar dados**: inclua o parâmetro de consulta `ref`, porque a
   primeira página vista é lida do endereço pelo próprio GA4.
5. **Modo avançado x básico**: como está, as tags do Google rodam sem cookies enquanto o
   consentimento está negado (modo avançado, com modelagem). Para não enviar nada antes do aceite
   (modo básico, mais conservador para a LGPD), exija `analytics_storage`/`ad_storage` como
   consentimento adicional nas tags.

## Mudou o que o site usa?

Suba `VERSAO_CONSENTIMENTO` em `src/lib/gtm.ts`: todos veem o aviso de novo. Atualize antes a
Política de Privacidade.
