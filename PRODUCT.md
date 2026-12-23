# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TanStack Start com SSR nativo, no padrão dos demais websites da casa (referência: `../mkc-advogados` — Vite, Tailwind 4, Nitro, fontes auto-hospedadas via fontsource). Decisão do Michel. O projeto ainda não foi criado; por ora existe apenas o estudo visual estático em `docs/estudo-visual/`.

## Users

O site atende vários segmentos, sem um único público dominante (confirmado pelo Michel em 07/12/2026):

- pessoas interessadas em adquirir imóvel ou outro bem;
- empresários que querem alavancar recursos;
- investidores em busca de rendimentos melhores;
- consorciados em busca de solução para suas cotas;
- interessados em operações estruturadas que combinam várias modalidades.

## Product Purpose

Website institucional e de captação da Adamas Capital, empresa especializada em operações financeiras relacionadas a consórcios, home equity e demais produtos derivados do sistema de consórcios.

Sucesso significa conversão: o visitante é direcionado para simuladores, diagnósticos e contato com a empresa. O site deve ser bonito, rápido, otimizado para SEO e GEO, e objetivo.

## Positioning

A Adamas Capital é uma **assessoria multimarca**, credenciada junto a diferentes administradoras de consórcio (decisão do Michel em 21/12/2026; texto de referência em `DESCRICAO_INSTITUCIONAL`, `src/lib/seo.ts`). Estrutura a operação e conecta o cliente a instituições parceiras. O site não deve afirmar que a empresa empresta, financia, administra consórcios ou investe com recursos próprios.

Em aberto: o diferencial específico frente a outras intermediárias ainda não foi declarado.

## Operating Context

- Início com páginas estáticas.
- Depois, integração com o CMS/API `viabilize-admin` para conteúdo dinâmico (blog) e para a gestão do funil de diagnósticos.
- O sistema administrativo da Adamas é construído em outro projeto (`../adamas-capital`).

## Capabilities and Constraints

- Caminhos de conversão previstos: simuladores, diagnósticos e contato.
- Simuladores usam controles deslizantes e opções clicáveis, de forma amigável, sempre que possível (pedido do Michel em 07/12/2026).
- Simulações de consórcio aproveitam o projeto `../adamas-capital` (sistema de gestão, com Supabase): a conta do lance da Calculadora de Lance e os dados do Radar de Grupos.
- Respostas com dados de mercado envolvem apenas as administradoras credenciadas pela Adamas (decisão do Michel em 07/12/2026).
- Ficam fora do site público, como no sistema interno: histórico de lances, chance de contemplação e estimativa de prazo de contemplação.
- Gestão de leads e funis será feita no `viabilize-admin`; assunto em espera até o site ser criado no CMS.
- Em aberto: regras de cálculo do simulador de home equity (o `adamas-capital` só cobre consórcio).
- O site lê os dados do `adamas-capital` só no servidor, com a chave anônima, pelas visões públicas `v_site_grupos` e `v_site_administradoras` (migração `20261207000001_visoes_site.sql`). Elas trazem apenas credenciadas e colunas derivadas do Banco Central; toda página que usa esses dados mostra a fonte e a data-base.
- O site público nunca informa administradora nem grupo (decisão do Michel em 07/12/2026). Mostra só as condições mais atrativas, para gerar o contato; a identificação acontece no atendimento qualificado. Vale para qualquer página, mensagem pré-preenchida e resposta enviada ao navegador.
- Radar de grupos (`/radar-de-grupos`): filtra por tipo de bem, valor do crédito e fase do grupo; mostra até 5 condições distintas (parcela estimada, prazo, taxa de administração e contemplações por mês). Nome, código do grupo, CNPJ e crédito médio ficam no servidor. "Grupo novo" = até 36 assembleias e ainda na primeira metade do prazo (critério definido no site, a confirmar com a Adamas).
- Em aberto: lista definitiva de produtos e nomes comerciais de cada operação.
- Em aberto: avisos legais e regulatórios exigidos para uma intermediária desses produtos.

## Brand Commitments

- Nome: Adamas Capital.
- Logo: flor-de-lis com "A" em negativo, "ADAMAS" serifado e "CAPITAL" sem serifa. A referência correta do desenho é a página 1 do PDF original (fundo azul, letras brancas, símbolo dourado); as versões com letras escuras do PDF têm defeito no "M" e não devem ser usadas. SVGs corrigidos em `public/brand/`.
- Cores da marca: azul `#111b34`, dourado `#dbad74`, off-white `#e9e4e3`, além de preto e branco.
- Direção visual aprovada em 07/12/2026: **B · Clara** (fundo claro dominante, azul como âncora), com títulos em Gloock e demais textos em Figtree, conforme `docs/estudo-visual/index.html`.

## Evidence on Hand

O Michel confirmou que existem, mas ainda não foram entregues ao projeto:

- números da operação;
- instituições parceiras.

Até serem fornecidos, nenhum número, depoimento, nome de parceiro ou logo de terceiro pode aparecer no site. Não fabricar.

Entregues em 21/12/2026, no briefing da página Quem Somos: três indicadores da Adamas (+R$ 100 milhões em patrimônio estruturado, +150 clientes atendidos, 5 anos de experiência no mercado de consórcios), centralizados em `src/lib/quem-somos.ts`. "Patrimônio estruturado" não é patrimônio sob gestão, e os 5 anos são de mercado, não idade do CNPJ. Instituições parceiras: por ora, só as administradoras credenciadas.

Entregues em 22/12/2026: três depoimentos em vídeo (Dr. Rafael Dornelles, Dra. Silvia Vargas e Dr. Otávio Fraz), os mesmos do site O Padre do Consórcio. O Michel confirmou que são clientes atendidos pelo Henrique e, na prática, clientes da Adamas, e que as falas são só testemunhais. Em 23/12/2026 confirmou a autorização de imagem para o site da Adamas. Lista em `src/lib/depoimentos/depoimentos.ts`. Não citar trechos por escrito sem conferir no vídeo.

## Product Principles

1. Cada página leva a uma ação: simular, diagnosticar ou falar com a empresa.
2. Vários públicos, um caminho claro para cada um: o visitante se reconhece rápido e segue para a operação que lhe serve.
3. Prometer só o que uma intermediária pode cumprir; números e provas sempre reais.
4. Objetividade antes de ornamento: texto curto, direto, sem jargão desnecessário.
5. Velocidade e legibilidade para buscadores e assistentes de IA fazem parte do produto, não são etapa final.
