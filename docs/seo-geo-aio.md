# Encontrabilidade: SEO, GEO, AEO e AIO

Avaliação registrada em 21/12/2026, a partir da proposta estratégica enviada pelo Michel ("ser uma das empresas que as IAs consideram quando alguém pergunta como construir patrimônio com consórcio"). Conferida contra o código e contra o site no ar (`https://adamascapital.com.br`).

Como `docs/estrategia-site-adamas.md`, **este documento não autoriza a implementação de tudo o que descreve.** Cada fase parte de uma instrução específica.

## 1. O que já existe no site

| Item | Situação no ar |
|---|---|
| Renderização | SSR (TanStack Start). O HTML inicial já traz título, descrição, canonical, H1 e JSON-LD. Não é preciso pré-renderizar nem trocar de framework. |
| Domínio | Fonte única: `VITE_SITE_URL` (`.env.production`), lida por `src/lib/seo.ts`. |
| `robots.txt` | Permissivo, bloqueia só `/api/`, aponta o sitemap. O managed robots.txt da Cloudflare não está ativo. |
| `sitemap.xml` | 5 URLs, sem `lastmod`. |
| Canonical | Em todas as páginas, absoluto. |
| Open Graph | `og:title`/`og:description` por página; **sem `og:image` em nenhuma página** e `og:url` só na Quem Somos. `twitter:card` = `summary`. |
| JSON-LD | `Organization` global (nome, descrição, logo SVG, área, `knowsAbout`) + `AboutPage` com os dois sócios na Quem Somos, com `@id` consistentes. Simulador e radar sem JSON-LD. |
| Rastreadores | Googlebot, Bingbot, OAI-SearchBot, GPTBot, PerplexityBot e ClaudeBot recebem 200 (teste por user-agent, não por IP: ver 4.3). |
| 404 | Responde 404 de verdade. |
| E-E-A-T | CNPJ e cidade no rodapé; indicadores com conceito definido ("patrimônio estruturado não é patrimônio sob gestão"); fotos e biografias dos sócios; fonte e data-base nos dados do radar. |

### Problemas encontrados

1. **`/radar-de-grupos` responde 307** para `/radar-de-grupos?segmento=imoveis&fase=novos&ordem=taxa`. O sitemap e o canonical apontam para um endereço que redireciona, e o destino canonicaliza de volta para ele. É o problema técnico mais sério hoje: a ferramenta mais citável do site pode não ser indexada. Causa provável: os filtros padrão do `validateSearch` sendo gravados na URL.
2. **Nenhuma imagem de compartilhamento.** No WhatsApp a prévia sai sem imagem. O logo é SVG, que as redes não aceitam como `og:image`.
3. `Organization` sem `founder`, `sameAs`, `legalName`, `taxID`, `contactPoint` e `slogan`, embora vários desses dados já estejam visíveis no site.
4. **O site O Padre do Consórcio não liga para a Adamas.** A home dele não cita a empresa; só a política de privacidade cita. A conexão entre as duas marcas, ponto central da proposta, hoje só existe num sentido.
5. `JSON.stringify` em `jsonLdScript` não escapa `</script>`. Não há risco hoje (conteúdo fixo), mas é preciso escapar antes de entrar conteúdo dinâmico (oportunidades, blog).

## 2. Avaliação da proposta

### O que adotamos sem reservas

- **Fundamentos antes de truques.** A tese de que SEO bem feito é a base da presença em IA está certa, e o site já parte dela (SSR, HTML semântico, conteúdo real).
- **Entity SEO com `@id` permanentes e `@graph`.** Os identificadores propostos (`/#organization`, `/quem-somos#henrique-verardo` etc.) já são exatamente os do código.
- **Open Graph como peça comercial no WhatsApp.** É o ganho mais imediato e o mais barato.
- **Estrutura editorial das páginas de solução** (o que é, como funciona, para quem é ou não é, custos, riscos, exemplos, comparação, perguntas, autor, data, fontes). É o que torna um trecho citável fora de contexto.
- **Radar Adamas de Consórcios como relatório mensal** e o "puxão de orelha": usar os dados que o sistema já processa, sem plataforma nova. É o único ativo que nenhum concorrente consegue copiar, e o que gera citação espontânea.
- **Monitoramento mensal de um conjunto fixo de perguntas** no ChatGPT, Gemini, Perplexity e Google.
- **Postura antifabricação** (sem AggregateRating, números ou parceiros inventados). Coincide com o `PRODUCT.md`.

### O que ajustamos

| Ponto da proposta | Ajuste | Motivo |
|---|---|---|
| Title da home com **"Gestão Patrimonial"** | Trocar por "Construção de Patrimônio" ou "Estratégias Patrimoniais". | "Gestão patrimonial" sugere administração de carteira, atividade regulada pela CVM. O próprio site já distingue patrimônio estruturado de patrimônio sob gestão. |
| Descrição institucional: "especializada em consórcios, **crédito** e operações estruturadas" | Deixar explícito o papel: assessoria, corretora ou intermediária. Ex.: "...especializada em consórcios e em operações estruturadas com consórcios e crédito com garantia de imóvel, em parceria com administradoras e instituições financeiras." | O `PRODUCT.md` proíbe sugerir que a Adamas empresta ou financia. A dúvida "intermediária ou corretora multimarca" ainda está aberta (`estrategia-site-adamas.md`, seção 12) e precisa ser decidida antes de virar a referência semântica de todo o ecossistema. |
| `LoanOrCredit` no Home Equity | Não usar. Só `Service` com `provider` = Adamas e `serviceType` "Intermediação de crédito com garantia de imóvel". | `LoanOrCredit` descreve o produto do credor. Vale confirmar também o enquadramento legal da intermediação de crédito (correspondente bancário). |
| `OfferCatalog` com `Offer` sem preço | Usar `Service` em cada página de solução, quando ela existir. O catálogo global só entra listando serviços que têm página. | Uma `Offer` sem preço nem página não acrescenta nada e infla o grafo. |
| `FAQPage` | Usar só onde as perguntas estiverem visíveis, como marcação semântica. | O Google restringe os resultados ricos de FAQ a sites de governo e saúde desde 2023. A proposta já diz isso; fica registrado. |
| Matriz com 9 páginas de produto e 9 de ferramentas | Preparar a configuração. A rota, o link no menu e a entrada no sitemap só nascem com a página pronta. | Seção 8 da estratégia: nada de páginas vazias. A proposta concorda. |
| H1 novo da home ("Inteligência e estratégia para construir patrimônio") | Manter o H1 atual ("Seu patrimônio pode ir mais longe com a estratégia certa."). A assinatura entra como `slogan` e no OG. | O H1 atual foi aprovado e já cobre a intenção. Trocar textos principais exige motivo. |
| `/simulador-de-consorcio` e `/fale-conosco` | Por ora continuam na home (`/#simulador`, `/#contato`). Viram páginas quando houver conteúdo próprio que justifique. | Uma página separada só com o widget seria conteúdo duplicado. |
| Prompt único "implemente toda a arquitetura" (seção 10) | Executar em fases (seção 3 abaixo). | É a metodologia acordada: página por página. Um prompt único misturaria correção técnica, texto comercial e páginas novas numa mudança só, impossível de revisar. |
| Política para rastreadores de treinamento (GPTBot, ClaudeBot, Google-Extended) | Hoje estão liberados. **Decisão pendente do Michel.** Recomendação: manter liberados, porque o conteúdo é público e institucional, e a presença no conhecimento dos modelos ajuda a meta. | A proposta pede uma decisão consciente, e ela ainda não foi tomada. |
| `llms.txt` | Gerar a partir da mesma lista do sitemap, sem manutenção à parte. Custo mínimo, efeito incerto. | Concordo com a proposta. |

### O que falta na proposta

- **O site do Henrique precisa apontar para a Adamas.** Sem isso, o `sameAs` fica num sentido só. O projeto `../opadredoconsorcio` está ao lado: basta um bloco "Fundador da Adamas Capital" com link e um `Person` com `worksFor` igual ao `@id` da Adamas.
- **Bing Webmaster Tools tem peso especial**, porque o índice do Bing alimenta o ChatGPT Search e o Copilot. Deve vir junto com o Search Console, não depois.
- **Cloudflare**: o teste por user-agent passou, mas o bloqueio de bots e o AI Crawl Control agem por IP verificado. É preciso conferir no painel (Security › Bots e AI Crawl Control) se nenhum rastreador de busca está sendo bloqueado ou cobrado.
- **Texto citável em páginas de ferramenta.** O radar e o simulador explicam pouco o que fazem antes do resultado. Um parágrafo "o que é / de onde vêm os dados / como ler", em HTML, é o que uma IA consegue citar.
- **A restrição do Radar Adamas.** O site nunca informa administradora nem grupo, e os dados de mercado se limitam às credenciadas (`PRODUCT.md`). Um relatório de mercado com credibilidade jornalística provavelmente precisa de agregados do mercado inteiro, como o Banco Central já publica. Isso exige uma nova visão pública no `adamas-capital` e uma decisão.

## 3. Plano em fases

### Fase 0: correções técnicas, sem mexer em texto (concluída em 21/12/2026, ainda não publicada)

Como ficou:

- **Registro de páginas** em `src/lib/paginas.ts`: título, descrição, nome curto, tipo e data da última mudança real de conteúdo (`atualizadoEm`). Dele saem o `head` de cada rota (`headDaPagina` em `src/lib/seo.ts`), o `sitemap.xml` (com `lastmod`) e o `llms.txt`. Página nova entra no registro quando estiver pronta; ao mudar o conteúdo de uma página, atualize `atualizadoEm`.
- **Radar** responde 200 em `/radar-de-grupos`: os filtros padrão (`FILTRO_PADRAO` em `src/lib/mercado/radar.ts`) ficam implícitos na URL, e o menu aponta para o endereço limpo.
- **Imagem de compartilhamento** padrão em `public/og/adamas-capital.jpg` (1200 × 630) e **logo PNG** em `public/brand/adamas-capital-logo-600.png`, feitos com os SVGs da marca. Página com imagem própria passa `imagem` no registro.
- **JSON-LD** em `@graph`: `Organization` e `WebSite` em todas as páginas, mais a página (`WebPage`/`AboutPage`) com `BreadcrumbList`. Os sócios (`Person`, com foto) ficam na Quem Somos, e `WebApplication` no simulador e no radar. Escape de `<` no `jsonLdScript`.
- Ficaram de fora de propósito, até a confirmação: `slogan` (a assinatura ainda não aparece no site), `contactPoint` (falta WhatsApp e e-mail oficiais) e `sameAs` da empresa (faltam os perfis oficiais).

Escopo original:

- Radar respondendo 200 em `/radar-de-grupos`, com filtros padrão implícitos (sem redirecionar).
- Helper único de metadados por página em `src/lib/seo.ts`: title, description, canonical, `og:url`, `og:image` (+ dimensões, tipo e alt), `twitter:card` `summary_large_image`, `twitter:image:alt` e `robots` com `max-image-preview:large`.
- Imagem OG institucional padrão 1200×630 (JPG), gerada a partir dos SVGs da marca; logo PNG para o `Organization`.
- `Organization` completo com os dados já públicos: `legalName` e `taxID` (CNPJ do rodapé), `founder`, `slogan`, `contactPoint` (WhatsApp/e-mail confirmados) e `sameAs` (só perfis da empresa).
- `WebApplication` + `BreadcrumbList` no simulador de lance e no radar; `WebSite` e `WebPage` na home.
- Escape seguro de `</script>` no JSON-LD.
- `lastmod` real no sitemap, tirado de uma data por página mantida no código (nunca a data do build).
- `llms.txt` gerado a partir da lista do sitemap.

### Fase 1: textos de metadados e respostas institucionais (concluída em 21/12/2026)

Decisões do Michel (21/12/2026): descrição institucional "assessoria multimarca" (`DESCRICAO_INSTITUCIONAL` em `src/lib/seo.ts`), títulos e descrições da proposta com os ajustes da seção 2 (sem "Gestão Patrimonial"; "Radar" mantido no título do radar) e o bloco de perguntas da Quem Somos como foi redigido.

Como ficou: títulos e descrições no registro `src/lib/paginas.ts`, com título e descrição próprios de compartilhamento na home (`social`, com a assinatura); seção "Perguntas frequentes" na Quem Somos (`PERGUNTAS` em `src/lib/quem-somos.ts`, com `FAQPage`); seção "Como ler o radar" no radar; definição de lance em "Como a conta é feita" no simulador.

Escopo original:

- Aplicar os titles e descriptions da proposta nas 4 páginas existentes, com os ajustes da seção 2.
- Quem Somos: um bloco visível de perguntas e respostas (o que é a Adamas, quem fundou, quem é o Padre do Consórcio, como trabalha, com quem). As respostas aprovadas pelos sócios.
- Parágrafo explicativo citável no radar e no simulador.
- Pré-requisito: decidir a descrição institucional definitiva (intermediária ou corretora).

### Página de perguntas frequentes (publicada em 22/12/2026)

`/perguntas-frequentes` (publicada primeiro como `/duvidas`, que agora responde 301 para ela; o Michel preferiu evitar a palavra "dúvidas" no endereço e nos rótulos), a partir da proposta de "Central de Conhecimento" (desenho em `docs/superpowers/specs/2026-12-21-duvidas-design.md`). Uma página central com 31 respostas próprias em cinco temas, mais as perguntas da Quem Somos, todas no HTML do servidor. Base única em `src/lib/duvidas.ts`, que alimenta a página, o `FAQPage` (só as 31 próprias) e a seção "Perguntas frequentes" do `llms.txt`. Busca local em `src/lib/duvidas-busca.ts`. Cada pergunta tem âncora permanente (`/perguntas-frequentes#id`), que vira o endereço de uma página própria se um dia ela existir. A home mostra seis delas (`DUVIDAS_DA_HOME`), sem FAQPage, com link para a página: a marcação fica num lugar só.

Decisões: sem assinatura de autor e sem data visível (Michel, 21/12/2026); sem páginas por pergunta para temas que as páginas de solução da Fase 2 vão cobrir, para não haver canibalização; Home Equity e operações estruturadas ficam fora até a pendência 4.2.4. Buscas sem resposta vão ao GA4 como `busca_perguntas_sem_resultado`, só com consentimento (GTM e GA4 configurados em 22/12/2026; ver `docs/google-tag-manager.md`).

### Fase 2: páginas de solução, uma por vez, com a estrutura editorial completa

Ordem sugerida, pela proximidade com as perguntas-alvo e com a venda:

1. **Investimento imobiliário com consórcio** (responde "tenho R$ 3 mil por mês", "imóvel para renda", "construir patrimônio").
2. **Cartas contempladas** (responde "onde encontrar carta contemplada com segurança"; a página explica o processo mesmo antes de existir a lista de oportunidades).
3. **Consórcio imobiliário.**
4. **Home Equity** e **Operações estruturadas** (respondem "como combinar Home Equity e consórcio"; dependem da definição legal do papel da Adamas).
5. Demais (veículos, empresas, consórcios em geral, planejamento patrimonial).

Cada página leva fontes, `Service` e `BreadcrumbList`, e a data real de atualização só nos dados estruturados e no sitemap. Como na página de perguntas, sem assinatura de autor nem data visível (decisão do Michel, 22/12/2026); imagem de compartilhamento padrão até haver uma específica (basta passar `imagem` no registro).

**Modelo das páginas de solução** (22/12/2026): o texto de cada página fica em `src/lib/solucoes/<pagina>.ts`, no tipo `Solucao` (`src/lib/solucoes/tipos.ts`); as seções genéricas de `src/components/solucao/` montam a página. O bloco "O que os grupos mostram hoje" usa `consultarPanoramaDoMercado` (`src/lib/mercado/radar.functions.ts`): só agregados da faixa, com no mínimo 3 grupos, fonte e data-base; sem dados, um texto leva ao radar. Respostas da página de perguntas ligadas a um guia ganham o campo `aprofundar` (link a mais, sem mudar o texto nem o `FAQPage`).

- **Investimento imobiliário com consórcio**: `/investimento-imobiliario`, feita em 22/12/2026 (desenho em `docs/superpowers/specs/2026-12-22-investimento-imobiliario-design.md`). Seis respostas do tema patrimônio apontam para ela.
- **Cartas contempladas**: `/cartas-contempladas`, feita em 22/12/2026 (desenho em `docs/superpowers/specs/2026-12-22-cartas-contempladas-design.md`). Une o estoque real (`v_site_contempladas`) à explicação da compra. O canonical é sempre o endereço sem filtros; sem marcação de oferta ou crédito nos dados estruturados. Duas respostas do tema cartas apontam para ela.

### Fase 3: Radar Adamas de Consórcios (relatório mensal)

Uma URL por edição, com metodologia, fonte (Banco Central), data-base, tabelas em HTML, gráficos, análise assinada e `Dataset` quando houver arquivo para baixar. Depende da decisão sobre a abrangência dos dados (seção 2).

### Fase 4: fora do site (sem código neste repositório)

Search Console e Bing Webmaster com o sitemap; validação das prévias no WhatsApp; Perfil da Empresa no Google, se elegível; página da empresa no LinkedIn; bloco Adamas no site do Padre do Consórcio; planilha mensal de perguntas monitoradas.

## 4. Pendências

### 4.1 Dados institucionais a confirmar

Razão social · data de fundação · endereço comercial (se puder ser público) · telefone/WhatsApp e e-mail institucional oficiais · perfis sociais da empresa (LinkedIn, Instagram) · se `opadredoconsorcio.com.br` e `micheltorres.com.br` entram como `sameAs` de cada sócio (os dois respondem 200) · se a matéria da Ego Brazil entra como `subjectOf` do Henrique.

### 4.2 Decisões

1. ~~A descrição institucional definitiva e o papel da Adamas.~~ Decidido em 21/12/2026: assessoria multimarca.
2. Os rastreadores de treinamento: manter liberados ou bloquear.
3. A abrangência dos dados do Radar Adamas.
4. O enquadramento legal da intermediação de Home Equity, antes da página dele.

### 4.3 A verificar fora do código

As regras de bots e o AI Crawl Control da Cloudflare (painel).

## 5. Perguntas-alvo e a página que deve respondê-las

| Pergunta | Página |
|---|---|
| Qual empresa pode me ajudar a investir em imóveis com consórcio? | Home + Investimento imobiliário |
| Tenho R$ 3 mil por mês. Como construir patrimônio? | Investimento imobiliário + simulador da home |
| Qual a melhor estratégia para comprar imóvel para renda? | Investimento imobiliário |
| Como combinar Home Equity e consórcio? | Operações estruturadas |
| Onde encontrar carta contemplada com segurança? | Cartas contempladas |
| Existe empresa que usa IA para analisar grupos de consórcio? | Radar de grupos + Quem Somos (tecnologia) |
| Como escolher um consórcio com boas condições para contemplação? | Radar de grupos + Consórcio imobiliário |
