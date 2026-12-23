# Leads do site: sistema da Adamas e Attemics

Como os leads do site são registrados e entregues ao sistema central da Adamas
(`LEADS_WEBHOOK_URL`) e ao Attemics. São cinco entradas: simulação da home, landing page de anúncios
(`/simulacao`), cartas contempladas, chat e formulário de contato (este, só no sistema central e por e-mail). O padrão técnico é o da landing page já integrada
(`../opadredoconsorcio`, `src/server/attemics.server.ts` e `src/server/lead-box.server.ts`),
no mesmo formato de hospedagem: um Cloudflare Worker, com a caixa de saída num Durable Object.

## Fluxo

```
Home, etapa 1 (categoria e valor; nenhum dado pessoal)
  └─ "Simular agora" → server function consultarRadar (mesmo motor e cache do Radar)
Home, etapa 2 (resultado + nome e WhatsApp)
  └─ "Ver minha simulação" → POST /api/simulacao  { ref, nome, whatsapp, filtro, rastreamento }
        servidor: valida, refaz a consulta (cache de 1 h), monta o lead
        grava na caixa da simulação (Durable Object CAIXA_LEADS; em dev, LEADS_DIR/<ref>.json)
          ← daqui em diante o lead não se perde
        entrega, cada destino por conta própria:
          • sistema central: POST LEADS_WEBHOOK_URL (formato de /api/contato + bloco `simulacao`)
          • Attemics: contato (upsert pelo WhatsApp) + cartão no painel, com a referência nos metadados
Etapa 3: /radar-de-grupos?…&origem=home&ref=<ref>#resultados
  └─ "Quero esta condição" → POST /api/simulacao/interesse { ref, filtro, condicao }
        sistema central: evento `interesse-condicao` com a referência
        Attemics: anotação no cartão do lead (POST /crm/v1/panel/card/{id}/note)
```

O chat do site usa a mesma caixa por outra porta, `POST /api/chat/contato`: ver
`docs/chat-dm-champ.md`.

Estruturação (valor acima do crédito de uma cota, ou acima de R$ 50 mi, o teto do motor), sem
grupos e dados indisponíveis também registram o lead, com o estado na carga, e terminam numa tela
de confirmação no próprio cartão.

### Cartas contempladas

```
/cartas-contempladas → "Tenho interesse" (nome e WhatsApp na própria carta)
  └─ POST /api/carta/interesse { ref, carta, nome, whatsapp, rastreamento }
        servidor: procura a carta no estoque pela Ref. Adamas e grava o lead na mesma caixa
        Attemics: cartão com Ref. Adamas, situação, tipo, crédito, entrada e parcelas
        sistema central: formato de /api/contato + bloco `cartaContemplada`
Outra carta na mesma sessão (ou depois da simulação da home)
  └─ POST /api/carta/interesse { ref, carta }
        sistema central: evento `interesse-carta`; Attemics: anotação no cartão existente
```

O navegador manda só a referência da carta; os valores vêm do estoque. O lead nunca é recusado por
causa da carta: se ela estiver reservada, fora do estoque ou se o estoque não responder, o campo
"Situação da carta" avisa. Referência de lead desconhecida responde 404 e a página volta a pedir o
contato; acima de 10 cartas no mesmo pedido, 409. Código em `src/lib/leads/carta.ts` e `carta.server.ts`.

### Landing page de anúncios (`/simulacao`)

```
objetivo → valor → prazo → nome → WhatsApp (nada sai do navegador antes do fim)
  └─ POST /api/simulacao/landing { ref, objetivo, valores do objetivo, prazo, nome, whatsapp, rastreamento }
        servidor: em imóvel, veículo e renda, consulta o radar; grava na mesma caixa
        Attemics: cartão com objetivo, valores, prazo, oportunidades e campanha
        sistema central: formato de /api/contato + bloco `landing`
```

A resposta leva ao navegador só o total de grupos na faixa. Dados de mercado fora do ar não impedem
o lead. "Lucrar com consórcios" manda o valor mensal em `parcela`; "usar meu imóvel" vai com
`contexto.ferramenta: "home-equity"`, que o sistema central reconhece como produto. Perguntas e
escalas em `src/lib/landing/roteiro.ts`; registro em `src/lib/leads/landing.server.ts`.

### Formulário de contato

```
Formulário → POST /api/contato
  ao mesmo tempo:
    • e-mail ao administrativo, pelo Resend (uma tentativa)
    • caixa de saída, só com o destino central: formato do formulário + `funil` e `referencia`
```

Responde 200 se o e-mail saiu ou se o contato ficou na caixa, sem esperar o sistema central; 502 se
os dois falharam. Aceita só pedidos do próprio site, até 20 a cada 10 minutos por endereço. **Nunca vai ao Attemics**: na caixa, esse destino fica `desativado`. A referência é
um UUID criado no servidor a cada envio, e as novas tentativas repetem a mesma. Sem
`LEADS_WEBHOOK_URL`, só o e-mail sai e nada fica na caixa.

## O que o sistema central recebe

Quem recebe é a função `receber-lead` do sistema interno (repositório `adamas-capital`). Todo envio
leva o cabeçalho `x-adamas-chave`, com o valor de `LEADS_WEBHOOK_CHAVE`, e no topo do corpo:

- `referencia`: a referência do lead (UUID). O interesse posterior leva a do lead a que pertence.
  É a mesma da caixa, menos no chat: lá a da caixa se repete sempre que a pessoa volta com o mesmo
  WhatsApp, então o sistema recebe um UUID próprio, criado quando a caixa grava o lead. Reenvio nos
  30 dias em que a caixa lembra do lead não entra de novo; depois disso, entra como conversa nova.
- `funil`: onde o lead entra.

| Entrada | `funil` |
|---|---|
| Simulação da home e interesse em condição (`interesse-condicao`) | `simulador-home` |
| Carta contemplada e interesse em outra carta (`interesse-carta`) | `cartas-contempladas` |
| Chat | `chat-site` |
| Formulário de contato | `formulario-contato` |
| Landing page de anúncios | `landing-simulacao` |

Enquanto `landing-simulacao` não estiver cadastrado nos funis do sistema interno, esses leads entram em
"Outros".

O chat leva também, no topo, `parcela` (número), `prioridade` (`parcela` ou `ritmo`) e
`condicaoReferencia` (texto), nulos quando não há.

A chave é lida na hora do envio e não fica na caixa: ao trocá-la, os envios pendentes já saem com a
nova. Um corpo de exemplo de cada envio está em `src/lib/leads/exemplos-central.json`, conferido
por teste e usado também no teste de quem recebe. Chave errada ou ausente faz o sistema responder 503, e o site tenta de novo por até 7 dias.
Tarefas gravadas antes de existirem esses campos saem com a referência do registro e sem funil: os
leads entram em "Outros".

## Campos enviados

| Campo | Origem |
|---|---|
| Nome, WhatsApp (e E.164) | formulário da etapa 2 |
| Origem `Site Adamas Capital`, ponto de conversão `Home / Hero` | constantes em `registro.server.ts` |
| Categoria, tipo de simulação (`Valor do crédito`), crédito pretendido | filtro da simulação |
| Parcela pretendida, interesse em parcela reduzida | sempre nulos: o motor não simula por parcela (ver Limitações) |
| Grupos analisados, oportunidades selecionadas, data-base | consulta refeita no servidor |
| Possível operação multicotas | `Sim` quando o estado é estruturação |
| Referência da simulação | UUID gerado no navegador ao abrir a etapa 2 |
| UTMs, gclid, gbraid, wbraid, fbclid | `src/lib/rastreamento.ts`, guardados 90 dias no navegador |
| Data/hora | horário de Brasília |

As oportunidades vão ao CRM com administradora e grupo, que nunca saem para o navegador.

No Attemics tudo vai na descrição do cartão ("Rótulo: valor"). Os campos personalizados do
painel cujo nome coincide com um rótulo (ex.: "Origem", "Crédito pretendido") também são
preenchidos. Campos ausentes no painel são ignorados sem erro.

## Duplicidade

- Navegador: trava síncrona no envio e no interesse (clique duplo não gera segundo pedido).
- Servidor: a referência é a chave do arquivo. Pedido repetido com a mesma referência não cria
  outro lead. Mesmo WhatsApp, categoria, valor e fase em 15 minutos (recarregou e enviou de novo)
  reaproveitam a referência anterior.
- Attemics: antes de criar o cartão, procura entre os cartões do contato um com a mesma referência
  (metadados ou descrição). Uma nova tentativa depois de uma resposta perdida não duplica.
- Interesse: a mesma condição entra uma vez por simulação; no máximo 10 interesses por simulação.

## Falhas e novas tentativas

- O lead é gravado antes de qualquer entrega. Cada destino tem a sua tentativa: o Attemics fora do
  ar não impede a entrega ao sistema central, e vice-versa.
- Rede, 408, 429 e 5xx: nova tentativa com espera crescente (30 s, 1 min, 2 min… até 3 h), por
  até 7 dias. No sistema central, também 401, 403 e 404, que indicam endereço ou acesso mal
  configurado. Outro erro 4xx: para e registra no log (pede correção de configuração).
- Em cada destino as tarefas saem na ordem: o interesse nunca chega antes do lead.
- Entregue tudo, os dados pessoais são apagados do arquivo; o resumo sem dados pessoais fica
  30 dias, para associar interesses e recusar repetições. Lead que esgotou as tentativas fica no
  arquivo, com os dados, para recuperação manual.
- No Worker, cada simulação tem um Durable Object (`src/lib/leads/caixa-cloudflare.server.ts`)
  cujo alarme dispara na próxima tentativa vencida e, sem pendências, apaga o registro ao fim dos
  30 dias. Em `vite dev`, o trabalhador de novas tentativas roda a cada minuto e usa a pasta.
- Lead que esgotou as tentativas: no Worker, os dados vão ao log (Workers Logs) com a referência,
  para recuperação manual, e o registro sai da caixa ao fim dos 30 dias. Do formulário de contato
  vai ao log só a referência, sem os dados: se o e-mail saiu, o contato está nele; se o e-mail
  também falhou, o contato se perde.

## Mesma integração da outra LP

Mesma conta, fase "Lead Novo" e responsável (João Pedro Santos) da LP integrada, que é da mesma
empresa.

**Painel:** o "SITE ADAMAS", procurado pelo título (`GET /crm/v2/panel?Title=…`, painel ativo com o
mesmo nome, sem diferenciar maiúsculas e acentos) e guardado em cache por uma hora. Se não existir
na conta, o cartão vai para o painel GOOGLE ADS da LP. Se a busca falhar por rede ou 5xx, a entrega
é tentada de novo depois, em vez de cair no painel de reserva. Se o painel não tiver a fase
"Lead Novo", o cartão entra na fase inicial dele (e o log registra o aviso).
`ATTEMICS_PAINEL_ID` fixa um painel e dispensa a busca.

O que identifica o lead como vindo deste site:

- etiqueta `SITE ADAMAS` no contato (a LP usa `GOOGLE ADS`);
- título do cartão "Nome · Site Adamas Capital" (a LP usa "Nome · LP Consórcio");
- primeira linha da descrição "Procedência: Site Adamas Capital";
- campo personalizado "Origem" = `Site Adamas Capital`;
- metadados do cartão `{ simulacao: <ref>, procedencia: "Site Adamas Capital" }`.

Se o Attemics recusar a etiqueta (por exemplo, por não criar etiquetas novas pela API), o contato
é criado sem ela. Se recusar um campo personalizado (lista fixa), o cartão é criado sem os campos:
tudo continua na descrição.

## Configuração (servidor; nunca com prefixo `VITE_`)

| Variável | Uso |
|---|---|
| `LEADS_WEBHOOK_URL` | sistema central: recebe os leads das cinco entradas |
| `LEADS_WEBHOOK_CHAVE` | chave do sistema central (cabeçalho `x-adamas-chave`); vazia, o cabeçalho não vai |
| `ATTEMICS_TOKEN` | token da API (Attemics → Ajustes → Integrações → API) |
| `ATTEMICS_PAINEL_ID` | id fixo do painel; vazio: busca o painel "SITE ADAMAS" pelo título, com o GOOGLE ADS da outra LP como reserva |
| `ATTEMICS_FASE` | fase de entrada; padrão `Lead Novo` |
| `ATTEMICS_RESPONSAVEL` | responsável; padrão `João Pedro Santos` |
| `ATTEMICS_ETIQUETA` | etiqueta do contato; padrão `SITE ADAMAS` |
| `ATTEMICS_API` | só para testes: troca a API por um servidor falso |
| `LEADS_DIR` | só em `vite dev`: pasta da caixa de saída (padrão `.data/leads`, fora do git) |

Sem nenhum destino, `/api/simulacao` responde 503 em produção (como `/api/contato`). Em
desenvolvimento o lead só aparece no terminal. **Em desenvolvimento a integração recusa a API de
produção** (`api.wts.chat`, `api.helena.run`): só funciona com `ATTEMICS_API` apontando para um
servidor de teste. Com `VITE_SITE_URL` definida, só pedidos vindos desse domínio vão ao Attemics.

## Como testar sem tocar no Attemics de produção

Suba um servidor falso que responda às rotas usadas (painel, campos, contato, busca e criação de
cartão, anotação) e o site com:

```
ATTEMICS_TOKEN=teste ATTEMICS_PAINEL_ID=painel-teste ATTEMICS_API=http://localhost:9911 \
LEADS_WEBHOOK_URL=http://localhost:9911/central LEADS_DIR=/tmp/leads npm run dev
```

Os testes automáticos (`src/lib/leads/*.test.ts`) usam `fetch` simulado e pasta temporária.

## Limitações

- **Caixa de saída**: no Worker, um Durable Object por simulação (binding `CAIXA_LEADS` no
  `wrangler.jsonc`). A janela de 15 minutos contra reenvio e o limite por endereço vivem na memória
  de cada instância do Worker: freiam repetições e robôs, mas não são exatos entre instâncias. A
  duplicidade de verdade é barrada pela referência (uma caixa por referência).
- **Limite por endereço** em memória (8 simulações, 20 interesses e 20 contatos a cada 10 minutos
  por IP).
- **Parcela reduzida e simulação por parcela**: o sistema interno não tem as regras por grupo
  (percentuais, períodos). O controle "Valor do crédito / Valor da parcela" não foi implementado.
- **Política de privacidade**: `/politica-de-privacidade`, com link no rodapé e nos avisos dos
  formulários. Ao mudar o que o site coleta, guarda ou compartilha, atualize a página e a data.
- **Token do Attemics**: cadastrado como segredo `ATTEMICS_TOKEN` do Worker na Cloudflare. A busca
  do painel e a criação do cartão só são vistas de verdade no primeiro lead em produção.
- **Envio de leads em `vite dev`**: o emulador da Cloudflare oferece o binding `CAIXA_LEADS` sem a
  classe, e `/api/simulacao` e `/api/carta/interesse` respondem 500 (`/api/contato` depende só do
  e-mail). Para testar o envio, use o build
  no `wrangler dev` (com `--local-upstream` igual ao endereço local e `VITE_SITE_URL` do build
  apontando para ele) e o servidor falso.
- Se o cache do radar for renovado entre a etapa 2 e o envio, os números do lead podem diferir
  levemente dos exibidos; o Radar da etapa 3 usa o mesmo cache e mostra o que foi registrado.
