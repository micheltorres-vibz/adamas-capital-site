# Página de dúvidas frequentes (`/duvidas`): desenho

Registrado em 21/12/2026. Parte da proposta de "Central de Conhecimento" que o Michel trouxe do ChatGPT, avaliada contra o projeto e ajustada na conversa do mesmo dia.

## 1. Intenção

Dar à Adamas a melhor indexação e reputação possíveis com perguntas e respostas sobre consórcio: ser a página que o Google e as IAs (ChatGPT, Gemini, Perplexity) encontram e citam quando alguém pergunta como o consórcio funciona ou como usá-lo para construir patrimônio. Comercialmente, a página tira objeções e leva o visitante a uma ferramenta do site ou ao contato.

## 2. Objetivos, não objetivos e o que seria fracasso

**Objetivos**

- Uma página `/duvidas` com cerca de 35 perguntas em seis categorias, todas com a resposta no HTML entregue pelo servidor.
- Cada resposta abre com uma frase direta, citável fora de contexto, e leva a um próximo passo: Radar de grupos, Simulador de lance, simulador da home ou contato.
- Uma base única de perguntas, da qual saem a página, o JSON-LD e o `llms.txt`, e mais tarde o bloco da home e as páginas individuais.
- Saber o que os visitantes procuram e não encontram.

**Não objetivos (desta entrega)**

- Bloco de perguntas na home (etapa seguinte, pequena).
- Páginas individuais por pergunta (`/duvidas/<slug>`).
- Categorias Home Equity, Operações estruturadas, Consórcio de veículos, Consórcio para empresas e Direitos do consumidor.
- Assistente de IA generativa, CMS, vídeos do Henrique.

**Seria fracasso, mesmo funcionando:**

- Resposta que só existe depois de um clique ou de uma busca (invisível para buscadores).
- Número de mercado, preço de carta, chance ou prazo de contemplação inventados ou tirados de dado reservado.
- Texto que diga ou sugira que a Adamas empresta, financia, administra consórcio ou investe com recurso próprio.
- Duas páginas do site disputando a mesma busca (canibalização) ou o mesmo texto duplicado sem motivo.
- Termo de busca com dado pessoal indo para o Google.

## 3. Restrições do projeto que valem aqui

- `PRODUCT.md`: a Adamas é assessoria multimarca; nada de números, depoimentos ou parceiros não fornecidos; fora do site público ficam histórico de lances, chance e estimativa de prazo de contemplação; nunca citar administradora ou grupo ligados a uma condição.
- `docs/estrategia-site-adamas.md`: página só entra no menu e no sitemap quando estiver pronta; evitar linguagem de financeira popular, superlativos, promessas e urgência.
- `docs/seo-geo-aio.md`: FAQPage só como marcação do que está visível; as páginas de solução da Fase 2 (investimento imobiliário, cartas contempladas, consórcio imobiliário, home equity, operações estruturadas) são o destino dos temas comerciais profundos; o enquadramento legal do Home Equity está pendente (4.2.4).
- GTM: Consent Mode v2, nada pessoal no dataLayer, política de privacidade reflete o que é medido.
- Publicação: push na `main` publica sozinho (Workers Builds). Nada vai para a `main` sem o Michel aprovar o texto no ambiente local.

## 4. Abordagens consideradas

| Abordagem | Troca | Decisão |
|---|---|---|
| **A. Uma página central com âncoras fixas por pergunta** e promoção posterior de algumas perguntas a página própria | Ranqueia menos em cauda longa no início; em compensação, entrega rápido, sem página rasa, e o âncora (`#lance-embutido`) vira o slug da página futura sem quebrar nada. | **Escolhida.** |
| B. Central + uma página por pergunta desde o início (proposta do ChatGPT) | Mais portas de entrada, mas ~35 páginas para escrever com profundidade, várias concorrendo com as páginas de solução da Fase 2 (`comprar-carta-contemplada`, `investir-em-imoveis-com-consorcio`, `home-equity-e-consorcio`). | Descartada agora. Na fase 2 desta página, viram página própria só termos que nenhuma página de solução cobre (candidatos: lance embutido, parcela reduzida, consórcio ou financiamento). |
| C. FAQ só na home, sem página própria (modelo do Grupo WK) | Barato, mas seis perguntas não constroem autoridade nem cobrem as perguntas-alvo. | Descartada. |

Outras escolhas de como fazer, decididas pelo Claude com o aval geral do Michel ("pode fazer as escolhas"):

- **Busca sem biblioteca** (o ChatGPT sugeria Fuse.js): ~35 itens dispensam dependência nova.
- **Formulário "envie sua dúvida"**: reusa o `Contato` existente, sem integração nova com o Attemics (a decisão sobre contatos do formulário irem ao Attemics segue aberta, ver memória da Quem Somos).
- **Sem assinatura de autor ou revisor e sem bloco de data visível**: decisão do Michel (21/12/2026), "basta a pergunta e resposta". A data continua só no `dateModified` do JSON-LD e no `lastmod` do sitemap, vindos de `atualizadoEm`.

## 5. Desenho

### 5.1 Base de conteúdo: `src/lib/duvidas.ts`

```ts
type Categoria = { id: string; nome: string; descricao: string };

type Duvida = {
  /** Âncora permanente e slug da futura página própria. Nunca muda depois de publicado. */
  id: string;
  categoria: Categoria["id"];
  pergunta: string;
  /** 1 a 2 frases. Responde sozinha. É o texto que buscadores e IAs citam. */
  resposta: string;
  /** Complemento opcional: parágrafos, lista e, quando ajudar, um exemplo em tabela. */
  detalhe?: Bloco[];
  /** Palavras que o visitante usaria e que não estão no texto (ex.: "usar a própria carta"). */
  termos?: string[];
  /** Próximo passo: ferramenta do site, página ou contato com assunto. */
  acao?: { href: string; rotulo: string } | { contato: string; rotulo: string };
  /** Fonte externa citada na resposta (Banco Central, Lei 11.795/2008). */
  fonte?: { href: string; rotulo: string };
};
```

`Bloco` é o mínimo para escrever o detalhe sem HTML solto: parágrafo, lista e tabela de duas colunas (para os exemplos numéricos). O builder define o formato exato.

A categoria "Sobre a Adamas" não tem texto próprio: lê `PERGUNTAS` de `src/lib/quem-somos.ts` (aprovadas pelos sócios), com ids gerados uma vez e fixados.

### 5.2 Categorias e perguntas

Rascunho da lista, a confirmar pelo Michel junto com os textos. Ids entre parênteses.

**Entendendo o consórcio**
1. O que é consórcio e como funciona? (`o-que-e-consorcio`)
2. Qual a diferença entre consórcio e financiamento? (`consorcio-ou-financiamento`)
3. O que é carta de crédito? (`carta-de-credito`)
4. O que é uma administradora de consórcio e quem fiscaliza? (`administradora-de-consorcio`)
5. O que acontece em uma assembleia? (`assembleia`)
6. Preciso comprovar renda para contratar um consórcio? (`comprovar-renda`)
7. Quando o consórcio não é a melhor alternativa? (`quando-nao-fazer-consorcio`)

**Parcelas e custos**
8. Consórcio tem juros? (`consorcio-tem-juros`)
9. O que é taxa de administração? (`taxa-de-administracao`)
10. O que é fundo de reserva? (`fundo-de-reserva`)
11. Como funciona a parcela reduzida? (`parcela-reduzida`)
12. A parcela pode aumentar? Como funcionam os reajustes? (`reajuste-da-parcela`)
13. E se eu desistir do consórcio? (`desistir-do-consorcio`)

**Lances e contemplação**
14. O que significa ser contemplado? (`contemplacao`)
15. Como funciona o sorteio? (`sorteio`)
16. O que é lance, e qual a diferença entre lance livre e lance fixo? (`lance`)
17. O que é lance embutido? (`lance-embutido`)
18. Posso combinar lance próprio e lance embutido? (`lance-proprio-e-embutido`)
19. Existe forma de garantir a contemplação? (`garantir-contemplacao`)
20. Depois do lance, o que muda: a parcela ou o prazo? (`depois-do-lance`)

**Cartas contempladas**
21. O que é carta contemplada? (`carta-contemplada`)
22. Como funciona a compra de uma carta contemplada? (`comprar-carta-contemplada`)
23. Comprar carta contemplada é seguro? Como verificar? (`carta-contemplada-e-segura`)
24. O que é ágio na carta contemplada? (`agio`)
25. Posso vender minha cota ou carta? (`vender-cota`)

**Consórcio para construir patrimônio**
26. É possível construir patrimônio com consórcio? (`construir-patrimonio`)
27. O aluguel pode pagar a parcela do consórcio? (`aluguel-paga-parcela`)
28. Comprar imóvel à vista ou com consórcio? (`a-vista-ou-consorcio`)
29. Como adquirir mais de um imóvel com consórcio? (`mais-de-um-imovel`)
30. Tenho R$ 2 mil por mês. Que patrimônio posso planejar? (`quanto-por-mes`)
31. Quais são os riscos de usar consórcio para investir? (`riscos`)

**Sobre a Adamas** (8 perguntas já aprovadas, de `quem-somos.ts`)

**Regras para as respostas**

- Primeira frase responde sozinha. Depois explica; exemplo só quando esclarece.
- Exemplos numéricos são hipotéticos e dizem isso ("Num exemplo hipotético..."). Nunca dados de mercado, preço de carta, percentual de lance vencedor ou prazo de contemplação.
- Regra que varia por administradora é dita como tal ("conforme o contrato do grupo").
- Afirmação legal cita a fonte (Lei 11.795/2008, Banco Central) e é conferida na fonte durante a redação.
- Nada que coloque a Adamas como credora, administradora ou gestora. Quando a Adamas aparece, é como assessoria que compara, estrutura e acompanha.
- Respostas de cartas contempladas e de patrimônio explicam o tema e apontam para o contato (e, quando existirem, para as páginas de solução da Fase 2), sem tentar ser essas páginas.

### 5.3 Página `/duvidas`

```
Início › Dúvidas frequentes

[Rótulo] Dúvidas frequentes
H1  Consórcio, sem letras miúdas.          ← texto final a propor na redação
Subtítulo de uma linha

[ 🔍 Busque sua dúvida… ]
[Todas] [Entendendo o consórcio] [Parcelas e custos] [Lances…] [Cartas…] [Patrimônio] [Sobre a Adamas]

H2 Entendendo o consórcio
  ▸ O que é consórcio e como funciona?
  ▾ Qual a diferença entre consórcio e financiamento?
      resposta direta
      detalhe / exemplo
      Fonte: Banco Central ·  Simular no radar →
  ▸ …
H2 Parcelas e custos
  …

Não encontrou sua dúvida?
[Contato] com "Minha dúvida" já preenchida com o que foi buscado
```

- Tudo renderizado no servidor. Perguntas em `<details>/<summary>` com a resposta dentro do HTML; cada `<details>` tem `id` igual ao da dúvida e abre sozinho quando a URL traz o âncora.
- Títulos: H1 da página, H2 por categoria, a pergunta dentro do `summary`. O builder garante que a pergunta seja lida como título (`h3` dentro do `summary` ou equivalente acessível).
- Visual: mesmo sistema da Quem Somos (container, `Rotulo`, `titulo`, linhas `border-line`), seguindo `DESIGN.md`. Sem cards.
- Rodapé da página: `Contato` existente, com `contexto = { origem: "duvidas" }` e, quando houver busca sem resultado, `assunto: "duvida-sem-resposta"` e a mensagem pré-preenchida com o termo buscado (o visitante pode editar antes de enviar).

### 5.4 Busca

- Só no navegador, sobre a base já carregada. Sem JavaScript, a página mostra tudo e funciona.
- Normaliza texto (minúsculas, sem acento, sem pontuação) e procura cada palavra da busca em pergunta, resposta, detalhe e `termos`. Pontuação: acerto na pergunta vale mais que nos termos, que vale mais que no corpo. Resultado: lista filtrada, em ordem de pontuação, com categorias recolhidas.
- Tolerância a erro de digitação: só se for barata (ex.: prefixo de palavra). Não é requisito.
- Filtro por categoria: botões que mostram uma categoria por vez. Não mudam a URL.
- A busca não entra na URL (evita dado pessoal em endereço).

### 5.5 Buscas sem resposta

- Quando uma busca de 3 caracteres ou mais fica sem resultado por 1,5 s, envia `enviarEvento("busca_duvidas_sem_resultado", { termo })`, uma vez por termo.
- Só envia se o consentimento de medição estiver aceito (`lerConsentimento()`).
- O termo vai limpo: sem sequências de dígitos, sem nada com `@`, no máximo 60 caracteres, em minúsculas. Se sobrar menos de 3 letras, não envia.
- No GTM, um gatilho de evento personalizado leva o termo ao GA4 (configuração no painel, registrada em `docs/google-tag-manager.md`).
- A Política de Privacidade ganha uma linha: o site mede, de forma anônima e com consentimento, os termos buscados na página de dúvidas. `atualizadoEm` da política sobe.
- **`VERSAO_CONSENTIMENTO` não sobe** (decisão do Claude). A regra de `docs/google-tag-manager.md` vale para quando o site passa a usar uma ferramenta ou um cookie novo. Aqui é um evento a mais no GA4, dentro da medição que o visitante já aceitou, e só com esse aceite. Pedir o aviso de novo a todo visitante custaria mais do que acrescenta.
- **Painel do GTM/GA4 não segura o lançamento.** O código entra pronto e `docs/google-tag-manager.md` ganha o passo a passo: gatilho `busca_duvidas_sem_resultado`, variável de camada de dados `termo`, tag de evento GA4 e dimensão personalizada `termo` no GA4. Quem configura no painel é o Michel, ou o Claude pelo Chrome dele, se ele pedir. Em desenvolvimento o GTM fica desligado (`VITE_GTM_ID` vazio). Por isso a regra "sem consentimento, sem evento" e a limpeza do termo são testadas como funções puras, sem precisar de um contêiner de teste.

### 5.6 SEO e registro

- `PAGINAS.duvidas` em `src/lib/paginas.ts`: caminho `/duvidas`, nome "Dúvidas frequentes", tipo `WebPage`, prioridade 0.8, frequência `monthly`. Título e descrição de partida:
  - Título: "Dúvidas sobre Consórcio: Lances, Custos e Cartas Contempladas | Adamas Capital"
  - Descrição: "Respostas diretas sobre como funciona o consórcio, custos, lances, contemplação, cartas contempladas e como usá-lo para construir patrimônio."
- JSON-LD via `headDaPagina`: `WebPage` + `BreadcrumbList` + `FAQPage` (`@id` `/duvidas#perguntas`) com as perguntas das cinco categorias próprias. As de "Sobre a Adamas" ficam fora desse FAQPage, porque já estão marcadas na Quem Somos. O texto de `acceptedAnswer` é a resposta mais o detalhe em texto corrido.
- `llms.txt`: entra pela lista do registro. Além disso, uma seção "Perguntas frequentes" com as perguntas e as respostas curtas (texto de `resposta`), cada uma com o link do âncora.
- Menu (decisão do Claude): no cabeçalho, "Dúvidas frequentes" entra como item do grupo "A Adamas" de `MENU_PRINCIPAL` (`src/lib/conteudo.ts`), logo depois de "Como trabalhamos", com a descrição "Consórcio explicado em respostas diretas". No rodapé, entra em `NAVEGACAO`. Não cria grupo novo: o grupo "Atendimento" da arquitetura futura (estratégia, seção 8) só nasce quando houver mais de um item com destino.
- Formulário sem resultado: `interesse` = `INTERESSE_OUTRO`. Uma `acao` do tipo `contato` rola até o único `Contato` da página e preenche o assunto.
- Ligações internas: a seção de perguntas da Quem Somos ganha um link "Mais dúvidas" para `/duvidas`. O Radar e o Simulador de lance ganham link para a dúvida correspondente (ex.: "O que é lance embutido?") onde o termo aparece.

### 5.7 Testes

- Unidade: normalização e pontuação da busca (acentos, termos, ordem); limpeza do termo antes do evento (dígitos, e-mail, tamanho); ids únicos e estáveis; todo `acao.href` interno aponta para página do registro.
- `seo.test.ts`: `/duvidas` no sitemap e no `llms.txt`; FAQPage sem as perguntas da Quem Somos.
- Verificação no navegador local: HTML do servidor contém todas as respostas; âncora abre a pergunta; busca e filtro; contato pré-preenchido; nenhum evento sem consentimento.

## 6. Processo de conteúdo

1. O Claude redige as ~31 respostas novas seguindo 5.2, conferindo cada afirmação legal na fonte.
2. O Michel lê na página rodando localmente e aprova ou corrige.
3. Só então vai para a `main` (que publica sozinha).

## 7. Depois desta entrega

- Bloco da home: 5 ou 6 perguntas de destaque, mesma base, link para `/duvidas`.
- Páginas próprias para termos sem página de solução, quando a resposta tiver profundidade.
- Categorias novas à medida que as pendências do `docs/seo-geo-aio.md` forem resolvidas (Home Equity) e as páginas de solução existirem.
- Usar os termos sem resposta para escolher novas perguntas e pautas de vídeo.

## 8. Fica a critério de quem implementar

Formato exato de `Bloco`; pesos da pontuação da busca; texto final do H1 e do subtítulo (proposto junto com as respostas); componente visual dos filtros; como o `summary` expõe a pergunta como título acessível.
