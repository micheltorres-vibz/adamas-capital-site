# Design

Sistema visual do site da Adamas Capital, registrado a partir do que está
construído em `src/`. Direção aprovada pelo Michel em 07/12/2026: **B · Clara**,
com títulos em Gloock. Os tokens vivem em `src/styles.css`.

## Cena de uso

Pessoa avaliando uma operação financeira relevante, de dia, no celular ou no
computador do trabalho, comparando alternativas. Por isso o campo é claro e a
leitura é direta; o azul fica reservado aos blocos onde se age.

## Cor

Estratégia: neutros claros da marca como campo, azul como tinta e como bloco de
ação. O dourado é a luz dentro do azul, nunca um enfeite sobre o claro.

| Token | Valor | Uso |
|---|---|---|
| `navy` | `#111b34` | Texto, botão principal em fundo claro, blocos de ação (simulador, contato) |
| `navy-700` | `#1d2a4c` | Hover do botão azul |
| `navy-950` | `#0a1021` | Rodapé |
| `gold` | `#dbad74` | Símbolo do logo; botão e seleção dentro do azul |
| `gold-300` | `#e9c99d` | Hover do botão dourado; mensagens de erro sobre o azul |
| `gold-700` | `#8a5c22` | Dourado como texto ou ícone em fundo claro; foco |
| `paper` | `#f7f4f2` | Fundo de página |
| `stone` | `#e9e4e3` | Off-white da marca, para faixas alternadas |
| `line` | `#d9d2cf` | Filetes e bordas |
| `muted` | `#535c70` | Texto secundário em fundo claro |
| `mist` | `#c5cbdb` | Texto secundário sobre o azul |

Regras:

- O dourado `#dbad74` não é usado como texto sobre fundo claro; use `gold-700`.
- Um botão principal por tela: azul em fundo claro, dourado dentro do azul.
- Texto secundário sobre o azul é `mist`, nunca cinza neutro.

## Tipografia

- **Gloock 400** (`font-display`, utilitário `titulo`): só títulos, a partir de
  ~1,9rem. Peso único e sem itálico; não usar em texto corrido nem em rótulos.
  Entrelinha 1,08; espaçamento −0,005em; `text-wrap: balance`.
- **Figtree variável** (`font-sans`): subtítulos, texto, botões, formulários e
  números (`tabular-nums` em valores).

Escala em uso: título principal 2,375rem → 3,6rem; título de seção 1,875rem →
2,5rem; título de item 1,25rem/600; texto 1rem a 1,1875rem; apoio 0,8125rem a
0,875rem. Medida do texto corrido até ~66 caracteres.

Não há itálico de destaque. Rótulo em caixa alta acima de título só existe na
primeira dobra da home ("Consórcios multimarca e operações estruturadas",
pedido do briefing da etapa 01, 21/12/2026): Figtree 600, 0,75–0,8125rem,
espaçamento 0,12em, `gold-700`. Não repetir o recurso em outras seções.

## Forma e componentes

- **Botões** (`src/components/ui/botao.ts`): pílula, 1,5px de borda, variantes
  `azul`, `dourado`, `contorno`, `contornoClaro`. A seta desliza 2px no hover.
- **Listas em linhas**: itens separados por filete de 1px, seta à direita; no
  hover a linha ganha fundo `paper` e recua o conteúdo. É a estrutura de
  "O que você procura?" e substitui grades de cartões iguais.
- **Blocos azuis** (classe `sobre-azul`): raio de 1rem quando flutuam
  (simulador, com sombra deslocada e difusa) e largura total quando são faixa
  (contato, rodapé).
- **Etapas**: filete superior de 1,5px em azul, rótulo "Etapa n" em `gold-700`.
- **Campos sobre o azul**: fundo branco a 5%, borda branca a 25%, foco em
  dourado, erro com borda e texto `gold-300` e mensagem que nomeia o problema.
- **Simuladores**: entrada por controles deslizantes (`Deslizante`: rótulo à
  esquerda, valor em destaque à direita, linha de apoio abaixo) e por opções em
  pílula (`Opcoes`: selecionada em azul, demais em branco com filete). Trilho
  azul em fundo claro, dourado dentro do azul. O resultado fica em bloco azul,
  fixo ao lado em telas largas, com um número principal e os demais em pares.
  Ajustes raros ficam recolhidos ("Ajustar taxas do plano").
- **Ícones**: lucide, traço único, 16–20px.
- **Largura**: `container-site`, 74rem, com 1,375rem de margem no celular e
  2,25rem a partir de 48rem.

## Movimento

Transições curtas (200–300ms) com `ease-out-expo` em hover de botões e linhas.
Rolagem suave entre âncoras. Tudo é reduzido com `prefers-reduced-motion`.

## Superfícies do navegador

Seleção de texto em dourado sobre azul, cursor de texto em `gold-700`, foco com
contorno de 2px (dourado claro dentro do azul), barra de rolagem em azul e
controles deslizantes com `accent-color` dourado.

## Logo

Arquivos em `public/brand/`, todos derivados da página 1 do PDF original.
Cabeçalho: `horizontal-on-light`. Rodapé e blocos azuis: `horizontal-on-dark`.
Favicon: `favicon.svg`. Não recolorir fora das variações existentes.

## Condições em destaque (Radar de grupos)

Lista em linhas com fios, sem cartões e sem numeração. Cada linha é uma condição, nunca um grupo identificado: a parcela estimada abre a linha em tamanho maior, seguida de prazo, taxa de administração e contemplações por mês. Em telas largas há cabeçalho de colunas com fio azul embaixo; em telas estreitas, a linha vira uma grade de duas colunas com o rótulo acima do valor. Números em `tabular-nums`. A ação da linha ("Quero esta condição") é um link em `gold-700` com seta, não um botão. Abaixo da lista vão sempre a fonte, a data-base e as ressalvas, em texto pequeno `muted`.

## Cartas contempladas (`/cartas-contempladas`)

Mesma lista em linhas do Radar: o crédito abre a linha em tamanho maior, seguido de entrada, parcelas, tipo e referência. Disponíveis primeiro; reservadas levam o selo "Reservada" (pílula `stone`, texto `muted`) no lugar da ação. "Tenho interesse" abre um bloco azul dentro da própria linha, com nome e WhatsApp. Filtros sobre o papel: tipo em pílulas e o restante em seletores brancos com filete e seta `gold-700`, dois por linha no celular.

## Página Quem Somos (`/quem-somos`)

Ritmo próprio, alternando claro e azul: abertura tipográfica (papel, com a frase
final num bloco azul flutuante e a flor-de-lis dourada como marca-d'água),
faixa de indicadores, história (branco), como trabalhamos (faixa azul),
liderança (papel), parcerias (branco), valores (papel), propósito (bloco azul
flutuante) e o formulário de contato. Conteúdo atualizável em
`src/lib/quem-somos.ts`; seções em `src/components/quem-somos/`.

Exceções a este documento, pedidas no briefing da página (21/12/2026):

- **Rótulo em caixa alta** acima do título de todas as seções
  (`Rotulo.tsx`): mesmo desenho do rótulo da home, com filete de 1,5rem à
  frente; `gold-700` no claro, `gold` no azul. Fora desta página, continua
  restrito à primeira dobra da home.
- **Números institucionais em Gloock**, por serem títulos: patrimônio em
  destaque (até 7,25rem), os demais menores, com filetes verticais. O prefixo
  "+R$" fica em Figtree 600 `gold-700`, porque o "$" da Gloock se confunde com
  um "S". O valor final está no HTML; a contagem (900ms, uma vez) só roda se a
  faixa estiver abaixo da dobra e sem movimento reduzido.

Fotos reais em `public/quem-somos/` (WebP, `srcset`, `width`/`height`):
retratos dos sócios em preto e branco, 4:5, fundo escuro, com o mesmo peso; na
história, a foto atual (colorida, 3:2) manda e a de 2016 (P&B) entra menor,
sobreposta com moldura branca. Sem foto, o retrato vira o símbolo azul sobre
`stone`. Competências: lista numerada 2×2 com filetes sobre o azul. Valores:
lista de definição com o nome em Gloock à esquerda. Parcerias: grade fixa 3×3,
filetes só entre as marcas, sem movimento.

## Logos de terceiros

Faixa "Administradoras credenciadas" (`src/components/sections/Administradoras.tsx`):
carrossel horizontal contínuo, sem molduras, com as pontas esmaecidas
(`faixa-logos`) e a animação `rolagem` (48s, linear). Pausa no hover; com `prefers-reduced-motion` a faixa fica parada e rola à mão.
Os logos ficam em
`public/administradoras/` em cinza escuro neutro (`#4d4d4d`) sobre o claro.
Logos de terceiros nunca levam as cores da Adamas; as opções aceitas são cores
originais, branco sobre o azul ou cinza escuro sobre o claro (decisão do Michel
em 07/12/2026). O tamanho de cada um é ajustado pela área ótica (`proporcao` e
`peso` em `src/lib/conteudo.ts`).

## Depoimentos em vídeo

Faixa `stone` na home (`src/components/sections/Depoimentos.tsx`), entre "Como
funciona" e as administradoras. Texto à esquerda e três vídeos 9:16 à direita em
telas largas; no celular, faixa deslizante com o próximo vídeo aparecendo na borda.
A capa inteira é o botão: círculo dourado sobre degradê azul, com a duração. O vídeo
só baixa no clique, um toca por vez e, ao fim, a capa volta. Nome e profissão abaixo.

## Cabeçalho

Logo à esquerda; menu à direita em grupos com painel suspenso (botão em pílula
com seta `gold-700`, fundo `stone` quando aberto; painel branco com filete,
raio de 0,75rem e sombra deslocada); "Falar com especialista" em `contorno`,
para não competir com o botão dourado da busca. No celular, botão "Menu" abre
um painel com os grupos listados (rótulo do grupo em `gold-700`) e o botão azul
de atendimento. A estrutura vem de `MENU_PRINCIPAL` (`src/lib/conteudo.ts`):
item sem `href` não aparece; grupo sem item com destino some.

## Simulação de consórcio (primeira dobra)

Bloco azul flutuante (`SimuladorConsorcio.tsx`) em três etapas no mesmo cartão,
sem modal nem troca de página até o lead existir:

1. **Configurar**: título "Simule seu consórcio" em Gloock numa linha
   (`clamp`, quebra em vez de vazar), categorias em quatro botões com ícone
   lucide de 20px (selecionado em dourado; "Outros" abre pílulas brancas), valor
   em campo digitável grande com "R$" em `mist` e botões −/+, controle de
   escala progressiva (`src/lib/mercado/escalas.ts`) com as pontas rotuladas,
   linha de ajuda só para avisos e erros, botão dourado de largura total com
   seta e a nota "Simulação gratuita e sem compromisso." O carregamento fica no
   próprio botão ("Analisando grupos de consórcio...").
2. **Resultado**: faixa-resumo no topo (categoria · valor, "Alterar simulação"
   sublinhado), título Gloock menor, frase com os números da consulta, até três
   observações com marca de verificação dourada, nome e WhatsApp lado a lado a
   partir de 40rem, botão dourado e o aviso de contato em `mist` 0,75rem.
3. **Recebido** (estruturação, sem grupos, dados indisponíveis): rótulo
   "Pedido recebido" em dourado, agradecimento em Gloock e um botão de
   contorno claro para nova simulação. Com oportunidades, a etapa 3 é o Radar.

A altura do cartão acompanha o conteúdo com transição de 300ms e cada etapa
entra com `animate-surgir` (opacidade e 0,5rem), ambos desligados com
movimento reduzido. O foco vai ao título da etapa nova ou, ao voltar, ao campo
de valor. No desktop o cartão cabe na primeira dobra de 1366×768 nas duas
etapas. Na área de texto, um único botão azul e um link sublinhado como ação
secundária.

No Radar, o crédito usa o `DeslizanteProgressivo` (mesma escala da home, trilho
azul em fundo claro); o valor exibido é sempre o pedido, mesmo fora da escala.

## Landing page de anúncios (`/simulacao`)

Sem cabeçalho, menu, rodapé e chat do site (`staticData.semMoldura`, lido em `__root.tsx`); serve
também às próximas landing pages. Cabeçalho próprio com logo e progresso em traços `gold-700`.
Foto do Henrique colorida, 4:5, raio de 2rem; no celular, miniatura ao lado do nome, para a primeira
pergunta aparecer sem rolar. Uma pergunta por tela, em cartão branco de raio 1,5rem; opções em linhas
com filete, ícone em quadrado dourado claro. Cards de destaque baixos, brancos com
luz dourada no canto e sem ícone; número em Gloock, com "+R$" e "milhões" na mesma linha, em Figtree.
Abaixo das duas colunas, em largura total e em todos os
passos: administradoras credenciadas e, em seguida, o quadro dourado claro "Você não paga nada à
Adamas pelo atendimento". No fim, carta ilustrativa azul com as respostas. Exceção à paleta,
pedida no briefing: faixa preta em movimento, em Figtree 700 caixa alta. O aviso de cookies usa a
versão compacta.
