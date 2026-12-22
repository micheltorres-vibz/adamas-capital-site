# Integração com o Supabase do sistema interno

Registro da integração que alimenta os simuladores do site. Ela está em funcionamento e **deve ser preservada em toda evolução do site**: sem ela, o Radar de Grupos, a busca da página inicial e as Cartas contempladas deixam de mostrar dados reais.

Última revisão: 22/12/2026.

## Visão geral

```
Banco Central (dados abertos de consórcio)
        │  importado e tratado pelo sistema interno
        ▼
Supabase do projeto ../adamas-capital
  mv_grupos_atual + administradoras (credenciada) + grupos_marcacao
        │  visões públicas v_site_*  (migração 20261207000001_visoes_site.sql)
        ▼
Servidor do site (TanStack Start / Nitro)
  src/lib/mercado/supabase.server.ts   → lê v_site_grupos (REST, chave anônima)
  src/lib/mercado/radar.ts             → filtra, ordena, classifica e anonimiza
  src/lib/mercado/consulta.server.ts   → consulta única (radar, simulação da home e leads)
  src/lib/mercado/radar.functions.ts   → server function consultarRadar
        │  só condições anonimizadas e observações agregadas
        ▼
Navegador
  /radar-de-grupos  e  simulação da página inicial (etapa 2 no próprio cartão)
```

O sistema interno (`../adamas-capital`) é a fonte de verdade dos dados. O site não grava nada no Supabase.

## Configuração

Variáveis de ambiente do servidor (nunca com prefixo `VITE_`, para não irem ao navegador):

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase do `adamas-capital` |
| `SUPABASE_ANON_KEY` | Chave anônima; só tem leitura nas visões `v_site_*` |

Sem elas, `carregarGrupos()` lança erro e o radar entra no estado `indisponivel` (ver abaixo), sem derrubar a página.

## Visões consumidas

Definidas em `../adamas-capital/supabase/migrations/20261207000001_visoes_site.sql`.

- **`v_site_grupos`** (em uso): grupos das administradoras **credenciadas**, na última data-base de cada uma. Exclui grupos marcados como "não está à venda". Colunas lidas: `cnpj8, nome_exibicao, codigo_grupo, segmento, data_base, assembleias, prazo_meses, meses_restantes, valor_medio_bem, taxa_adm, cotas_ativas, pct_atraso, pct_excluidas, ritmo_12m, bases_12m, data_base_referencia, defasada` (tipo `GrupoSite` em `radar.ts`).
- **`v_site_administradoras`** (disponível, ainda não usada pelo site): indicadores por credenciada e segmento.
- **`v_site_contempladas`** (em uso, em `/cartas-contempladas`): cartas contempladas à venda, definida em `../adamas-capital/supabase/migrations/20261221000001_contempladas.sql` e atualizada todo dia às 06:00 (Brasília). Colunas lidas: `id` (Referência Adamas, estável), `tipo`, `credito`, `entrada`, `parcela`, `prazo`, `situacao` (tipo `Carta` em `src/lib/contempladas/cartas.ts`). Ver "Cartas contempladas" abaixo.

Essas visões rodam com as permissões do dono e têm leitura liberada para `anon`. **Tudo o que está nelas é público para quem tiver a chave anônima.** Por isso só levam colunas derivadas do Banco Central. Notas do Índice Adamas, marcação "à venda", lances, regras de lance e comissões não podem entrar nelas.

Segmentos (código do Banco Central → id do site): 1 imóveis, 2 pesados, 3 automóveis, 4 motocicletas, 5 outros bens, 6 serviços (`SEGMENTOS` em `radar.ts`).

## Leitura no servidor

`src/lib/mercado/visoes.server.ts` (`lerVisao` e `comMemoria`), usado por `src/lib/mercado/supabase.server.ts` (grupos) e `src/lib/contempladas/estoque.server.ts` (cartas):

- REST do PostgREST (`/rest/v1/<visão>`), com prazo de 6 segundos por pedido, paginado em blocos de 1.000 linhas com o cabeçalho `Range`.
- Cache em memória por uma hora (o Banco Central publica uma data-base por mês; o estoque de cartas muda uma vez por dia). Uma falha não fica em cache: a próxima visita tenta de novo.

## Contrato público de dados

O que sai do servidor para o navegador é decidido em `condicoesPublicas()` (`radar.ts`) e pela server function `consultarRadar` (`radar.functions.ts`):

- Saem: parcela estimada, prazo restante, taxa de administração, contemplações por mês (média de 12 meses), total de grupos analisados, data-base, faixa do controle e o estado da consulta.
- **Nunca saem**: nome da administradora, código do grupo, CNPJ e crédito médio do grupo. Os números vão arredondados, para não servirem de impressão digital do grupo na base pública do Banco Central.

A ocultação acontece no servidor, não na interface. Qualquer nova ferramenta que use esses dados deve passar por uma função equivalente.

## Estados da consulta

`montarRadar()` classifica cada consulta (`estado` em `ResultadoRadar`):

| Estado | Quando | O que o site mostra |
|---|---|---|
| `resultados` | Há grupos com crédito médio até 30% acima ou abaixo do valor pedido | As melhores condições distintas |
| `estruturar` | Nenhum grupo atende e o valor pedido passa do maior crédito médio do segmento | Experiência de operação estruturada com mais de uma carta, encaminhada ao atendimento |
| `sem-ofertas` | Nenhum grupo atende, dentro da faixa de valores do segmento | Sugestão de ajustar o valor ou incluir todos os grupos |
| `indisponivel` | Falha ao ler o Supabase (variáveis ausentes, rede, erro HTTP) | Aviso de indisponibilidade temporária e contato |

O valor pedido pelo visitante não é limitado pelo controle deslizante: a simulação da página inicial aceita valores digitados até R$ 50 milhões (limite técnico do esquema em `radar.functions.ts`); acima disso vai direto à tela de estruturação, sem consulta. No Radar, o controle de crédito usa a mesma escala progressiva da home (`DeslizanteProgressivo` + `escalas.ts`), e não mais a faixa de percentis da consulta, que limitava imóveis a R$ 470 mil. A faixa (`faixa`) continua no contrato, mas nenhuma tela a usa para limitar o valor.

### Observações comerciais

`observacoesDe()` (`radar.ts`) devolve, junto com as condições, até três fatos que a consulta sustenta:

| Tipo | Regra |
|---|---|
| `taxa` | menor taxa entre as condições exibidas pelo menos 1 ponto abaixo da média de todos os grupos da faixa (mínimo de 3 grupos) |
| `contemplacoes` | maior média de contemplações das condições exibidas pelo menos 25% acima da média da faixa (mínimo de 3 grupos); a tela diz que é histórico |
| `prazos` | prazos das condições exibidas diferem em pelo menos 24 meses |

Sem dado que sustente, não há observação. Parcela reduzida e lance embutido não aparecem: a base não tem essas regras por grupo.

### Uso pelo registro de leads

`consultarParaAtendimento()` (`consulta.server.ts`) refaz a mesma consulta no envio do lead e devolve também administradora e grupo de cada condição exibida, só para o CRM. Ver `docs/leads-e-attemics.md`.

## Cartas contempladas

- Os valores são exatamente os do estoque: o site formata (centavos só quando existem), mas não arredonda nem recalcula.
- Cada linha é validada com `zod`. Linha fora do contrato é descartada e vai ao log com o id; se nenhuma linha servir, a página fica `indisponivel`.
- `consultarEstoque()` devolve `disponivel` (com as cartas) ou `indisponivel` (falha de leitura): a página mostra o aviso e o contato.
- A lista inteira vai ao navegador, e os filtros agem sobre ela, com os valores no endereço. Disponíveis vêm sempre antes das reservadas.
- **Nunca mostrar** o parceiro de origem, o código da carta nele, a administradora, o saldo devedor, o fundo comum ou a taxa de transferência. A visão não os entrega. Informação nova entra por mudança na visão, no `adamas-capital`.

## Limitações conhecidas

- A base informa o **crédito médio** de cada grupo, não o crédito disponível em cada cota. O estado `estruturar` usa o maior crédito médio do segmento como referência de "acima de uma cota".
- Não existe mecanismo validado de composição de várias cotas. Operações acima de uma cota vão para análise personalizada, sem resultado calculado.
- A busca por valor da parcela não existe nas páginas. No chat (`/api/chat/previa`), ela refaz a consulta normal em cada valor da escala e fica com o maior crédito cuja parcela cabe; não inverte a conta da parcela, o que as diretrizes proíbem sem um motor validado no sistema interno.
- A parcela estimada (`parcelaEstimada`) é calculada no site: crédito × (1 + taxa) ÷ meses restantes, sem fundo de reserva, seguro nem correção.

## Como não quebrar a integração

- Não renomear nem remover colunas usadas em `COLUNAS` (`supabase.server.ts` e `estoque.server.ts`) sem ajustar a visão no `adamas-capital` ao mesmo tempo.
- Não ler o Supabase no navegador nem expor a chave com prefixo `VITE_`.
- Novos dados para o site entram por uma nova visão `v_site_*` no `adamas-capital`, só com colunas que possam ser públicas.
- Não devolver `origens` de `consultarParaAtendimento()` ao navegador: identifica administradora e grupo.
- Rodar `npm test`: `radar.test.ts` cobre filtro, ordenação, estados, anonimização e observações. `cartas.test.ts` e `estoque.server.test.ts` cobrem as cartas contempladas.
