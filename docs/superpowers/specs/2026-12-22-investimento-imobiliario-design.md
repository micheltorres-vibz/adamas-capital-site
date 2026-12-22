# Página de solução "Investimento imobiliário com consórcio" (`/investimento-imobiliario`): desenho

Registrado em 22/12/2026. Primeira página da Fase 2 de `docs/seo-geo-aio.md`. Aprovado pelo Michel em 22/12/2026; implementado no branch `investimento-imobiliario` (plano em `docs/superpowers/plans/2026-12-22-investimento-imobiliario.md`).

## 1. Intenção

Ser a página que o Google e as IAs (ChatGPT, Gemini, Perplexity) encontram e citam quando alguém pergunta como investir em imóveis com consórcio, como comprar um imóvel para gerar renda ou o que fazer com R$ 2 mil ou R$ 3 mil por mês para construir patrimônio. Comercialmente, leva quem está perto de decidir ao radar, ao simulador ou ao contato com um especialista.

É também a primeira de uma série (cartas contempladas, consórcio imobiliário, home equity, operações estruturadas): o modelo de página nasce aqui e as próximas só trazem o texto.

## 2. Objetivos, não objetivos e o que seria fracasso

**Objetivos**

- Uma página `/investimento-imobiliario` com a estrutura editorial completa (seção 5.3), toda no HTML entregue pelo servidor.
- Um bloco com dados atuais do mercado, tirados do radar (Banco Central), que nenhum concorrente tem.
- Um modelo reaproveitável: tipos de conteúdo e seções genéricas, com o texto de cada página num arquivo próprio.
- Divisão clara com `/perguntas-frequentes`: a resposta curta fica lá e aponta para cá; esta página aprofunda e não repete as perguntas.

**Não objetivos**

- Outras páginas de solução (vêm depois, uma por vez).
- Listagem de imóveis ou de cartas (Oportunidades) e qualquer oferta concreta.
- Calculadora nova: a página usa o radar e o simulador que já existem.
- Imagem de compartilhamento própria (usa a padrão; a específica entra depois, só passando `imagem` no registro).

**Fracasso, mesmo funcionando**

- O mesmo texto em `/perguntas-frequentes` e aqui, ou as duas páginas disputando a mesma busca.
- Número de mercado sem fonte, rendimento de aluguel "típico", promessa de valorização, de renda ou de prazo de contemplação.
- A Adamas aparecendo como quem empresta, financia, administra consórcio ou vende imóvel.
- Administradora ou grupo identificáveis no bloco de dados.
- A página quebrar quando os dados do radar estiverem indisponíveis.

## 3. Restrições do projeto

- `PRODUCT.md`: Adamas é assessoria multimarca; dados de mercado só das administradoras credenciadas e só pelas visões `v_site_*`, no servidor; nunca informar administradora nem grupo; mostrar fonte e data-base sempre que usar esses dados; histórico de contemplação não é previsão.
- `docs/estrategia-site-adamas.md` (seção 9): sem linguagem de financeira popular, superlativos, clichês de sonho, urgência ou informação fictícia.
- Regras de redação de `src/lib/duvidas.ts`: exemplos numéricos são hipotéticos e dizem isso; regra legal só com fonte conferida (Lei 11.795/2008 e normas do Banco Central).
- Decisões do Michel: sem assinatura de autor e sem data visível (a mesma da página de perguntas); o texto é revisado por ele neste computador antes de ir para a `main`, que publica sozinha.
- Home equity e operações estruturadas ficam fora desta página até o enquadramento legal (`docs/seo-geo-aio.md`, 4.2.4); no máximo uma menção de que existem outras soluções, sem detalhar.

## 4. Abordagens consideradas

| Abordagem | Troca | Decisão |
|---|---|---|
| 1. Página editorial com modelo reaproveitável, exemplo hipotético fixo | Barata e consistente entre páginas; sem dado original. | Base da escolhida. |
| **2. Modelo da 1 + bloco com dados atuais do radar** | Conteúdo original e datado, o mais citável; exige texto alternativo para falha e cuidado com anonimização. | **Escolhida pelo Michel (22/12/2026).** |
| 3. Página sob medida, sem modelo | Mais rápida agora; cada página futura recomeça e o padrão diverge. | Descartada. |

Divisão com a página de perguntas (decidida pelo Michel, 22/12/2026): **opção A**. As respostas continuam em `/perguntas-frequentes`, com um link para esta página; esta página não repete essas perguntas. Descartadas: mover o tema "patrimônio" para cá (quebra âncoras já publicadas e esvazia a página de perguntas) e reaproveitar as mesmas perguntas aqui (texto duplicado em dois endereços).

## 5. Desenho

### 5.1 Modelo de conteúdo: `src/lib/solucoes/`

- `tipos.ts`: o tipo `Solucao` (texto de uma página de solução) e os blocos de que ela é feita. Reaproveita a ideia de `Bloco` de `src/lib/duvidas.ts` (parágrafo, lista, tabela), mais os blocos que as seções abaixo exigem (passos, duas colunas "para quem é / para quem não é", tabela comparativa com várias colunas, lista de riscos com o que fazer).
- `investimento-imobiliario.ts`: o texto desta página, no formato `Solucao`, com o mesmo cabeçalho de regras de redação de `duvidas.ts`.
- O que é comum às soluções (rótulos de seção, ordem) fica no modelo; o que muda por página fica no arquivo da página.

### 5.2 Seções genéricas: `src/components/solucao/`

Uma seção por bloco da estrutura editorial, no visual já usado no site (rótulo em caixa alta com filete, títulos em Gloock, listas com filetes como em "Como a conta é feita" e em Valores). Cada seção é um `section` com `h2`; nenhuma seção recolhida: todo o texto visível.

### 5.3 Estrutura da página, na ordem

1. **Abertura**: H1 "Investimento imobiliário com consórcio"; logo abaixo, resposta direta em até duas frases (o trecho que uma IA cita sozinho); botões para o simulador da home (`/#simulador`) e para o contato.
2. **O que é**: definição objetiva de usar o crédito de um consórcio de imóveis para comprar um imóvel destinado a renda ou a formar patrimônio, sem juros, com taxa de administração.
3. **Como funciona, passo a passo**: orçamento e reserva → escolha do crédito e do grupo → parcelas até a contemplação → sorteio ou lance → compra do imóvel com a carta → locação → próximas cotas, se o orçamento permitir.
4. **Para quem é e para quem não é**: duas colunas. Não é para quem precisa do imóvel já, não tem reserva, ou depende do aluguel para pagar as parcelas desde o início.
5. **Custos**: taxa de administração, fundo de reserva, seguro (quando houver), reajuste anual do crédito e das parcelas, custos da compra (ITBI, escritura, registro) e de manter o imóvel (condomínio, IPTU, manutenção, meses vagos). Definições curtas, com link para a resposta da página de perguntas quando ela existir (ex.: `/perguntas-frequentes#taxa-de-administracao`).
6. **Exemplo completo (hipotético)**: um caso fixo, dito hipotético, que acompanha as fases: antes da contemplação (só parcelas), contemplação, compra, imóvel alugado (aluguel menos despesas contra a parcela). Os números do plano saem da mesma conta do simulador de lance (`src/lib/simulador/conta.ts`): crédito de R$ 300 mil, 180 meses, 20% de taxa de administração, sem fundo de reserva, dá parcela de R$ 2.000, a mesma que o simulador mostra por padrão. **Sem mês de contemplação** (decisão do Michel, 22/12/2026): a contemplação acontece "por sorteio, ou por lance com recursos próprios escolhendo encurtar o prazo", de modo que a carta continua de R$ 300 mil e a parcela de R$ 2.000 em todas as fases; nenhum mês, número de parcelas pagas ou valor de lance é citado. Aluguel e despesas são hipotéticos, sem citar rendimento "de mercado". O exemplo não pode contradizer o da resposta `aluguel-paga-parcela`; é um caso diferente e mais completo.
7. **O que os grupos mostram hoje** (dados atuais, seção 5.4).
8. **Consórcio, financiamento ou compra à vista**: tabela qualitativa com juros, entrada, quando se tem o imóvel, custo total, flexibilidade e para quem serve. Sem taxa de financiamento em número (não há fonte no site).
9. **Riscos e como reduzi-los**: contemplação depois do esperado, reajustes, meses sem inquilino, valorização abaixo do planejado, liquidez do imóvel e concentração em um único bem; para cada um, o cuidado correspondente.
10. **Como a Adamas ajuda**: a partir do texto já aprovado (Quem Somos, home): compara administradoras credenciadas, usa o radar, estrutura a operação, cuida da documentação e acompanha. Botão para o contato.
11. **Respostas rápidas**: links (não o texto) para as perguntas relacionadas em `/perguntas-frequentes`: `construir-patrimonio`, `aluguel-paga-parcela`, `a-vista-ou-consorcio`, `mais-de-um-imovel`, `quanto-por-mes`, `riscos`, `lance`, `carta-contemplada`.
12. **Fontes**: Lei 11.795/2008 e a consulta de instituições autorizadas do Banco Central (as mesmas já usadas em `duvidas.ts`), mais a base de consórcios do Banco Central citada no bloco de dados. Só fontes conferidas.
13. **Contato**: o `Contato` existente, com `contexto = { origem: "investimento-imobiliario" }` e interesse inicial `rendimentos` ("Quero rendimentos melhores para o meu capital").

### 5.4 Bloco "O que os grupos mostram hoje"

- Consulta fixa, no `loader` da rota, pela mesma função do radar (`consultarCondicoes`), no servidor: segmento imóveis, crédito de R$ 300 mil (o do exemplo), grupos novos.
- Mostra só agregados da faixa, que não identificam grupo: quantos grupos foram analisados, a faixa de parcela estimada (menor e maior) e de prazo restante das condições exibidas, e a taxa de administração média da faixa. A conta dos agregados é uma função pura nova em `src/lib/mercado/radar.ts`, testada, que nunca devolve administradora, grupo, CNPJ ou crédito médio. Como `consultarCondicoes` só devolve as até 5 condições arredondadas, os agregados saem de `montarRadar` numa função nova do servidor (ao lado de `consultarCondicoes`, em `consulta.server.ts`), com o mesmo mínimo de 3 grupos do radar (`MINIMO_PARA_MEDIA`) e o mesmo arredondamento; abaixo disso, o bloco mostra o texto alternativo. *(Decisão técnica minha, a partir da revisão.)*
- Sempre com a fonte e a data-base ("Banco Central do Brasil, base de consórcios, data-base out/2026. Indicadores calculados pela Adamas Capital.") e a ressalva de que histórico não garante contemplação.
- Link "Ver as condições no Radar de grupos" para `/radar-de-grupos?credito=300000`.
- Estado `indisponivel` ou sem grupos: o bloco troca os números por um texto curto que leva ao radar. A página nunca falha por causa dos dados.
- Os números mudam a cada data-base; o texto em volta não pode depender de um valor específico.

### 5.5 Ligação com `/perguntas-frequentes`

- Novo campo opcional na `Duvida`, `aprofundar?: { href, rotulo }`, mostrado como um link a mais ao fim da resposta, sem tirar a `acao` atual (o contato continua).
- Recebem `aprofundar` → `/investimento-imobiliario`: `construir-patrimonio`, `aluguel-paga-parcela`, `a-vista-ou-consorcio`, `mais-de-um-imovel`, `quanto-por-mes`, `riscos`.
- O texto dessas respostas não muda; o `FAQPage` também não.
- O link também aparece no bloco de perguntas da home quando a pergunta está lá (hoje, `construir-patrimonio`), porque o bloco usa o mesmo componente. É desejado: leva da home ao guia. *(Decisão minha.)*

### 5.6 Registro, SEO e navegação

- Nova entrada em `src/lib/paginas.ts` (dela saem `head`, sitemap e `llms.txt`), com título até ~60 caracteres e descrição até ~155. Ponto de partida: título "Investimento Imobiliário com Consórcio | Adamas", descrição da proposta ("Entenda como utilizar o consórcio imobiliário para adquirir imóveis destinados à locação e planejar a formação de patrimônio no longo prazo.").
- JSON-LD (via `headDaPagina`): a página e a trilha "Início › Investimento imobiliário", mais um `Service` (`serviceType` "Assessoria em investimento imobiliário com consórcio", `provider` = Adamas, `areaServed` Brasil). Sem `FAQPage` aqui (não há perguntas repetidas na página), sem `LoanOrCredit`, sem `Offer` com preço.
- Menu: o item "Soluções › Investimento imobiliário" (`MENU_PRINCIPAL` em `src/lib/conteudo.ts`) ganha `href`.
- `docs/seo-geo-aio.md`: Fase 2 registra a página e o modelo, e passa a dizer que as páginas de solução seguem a decisão do Michel (sem autor, sem data visível; imagem padrão até haver uma específica) em vez do "autor ou revisor e data" da proposta original.

### 5.7 Testes

- Função de agregados do radar: devolve só os campos públicos; lida com faixa vazia e com taxa nula.
- Conteúdo: o exemplo hipotético bate com `conta.ts` (parcela de R$ 2.000 para os números da seção 5.3.6; só a parcela, já que o exemplo não usa valores de lance); todo link `/perguntas-frequentes#id` aponta para um id existente em `DUVIDAS`.
- Registro: a página entra no sitemap e no `llms.txt`; títulos e descrições continuam únicos (teste existente).
- Verificação manual no build de produção: HTML do servidor com todas as seções, bloco de dados com fonte e data-base, comportamento com dados indisponíveis, celular e desktop.

## 6. Deixado para quem constrói

- Nomes de componentes e arquivos dentro de `src/components/solucao/` e `src/lib/solucoes/`.
- Valores hipotéticos de aluguel e despesas do exemplo (coerentes, conservadores, ditos hipotéticos).
- Redação final de cada seção, dentro das regras acima, para revisão do Michel.
- Ajustes de visual entre seções, desde que dentro do sistema de `DESIGN.md`.
