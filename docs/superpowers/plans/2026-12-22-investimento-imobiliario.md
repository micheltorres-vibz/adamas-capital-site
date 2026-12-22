# Página "Investimento imobiliário com consórcio" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar `/investimento-imobiliario`, primeira página de solução da Fase 2, com um modelo de página reaproveitável, um bloco de dados atuais do radar e links "aprofundar" nas perguntas frequentes.

**Architecture:** O texto da página fica em `src/lib/solucoes/investimento-imobiliario.ts`, no tipo `Solucao` de `src/lib/solucoes/tipos.ts`; seções genéricas em `src/components/solucao/` montam qualquer `Solucao`. O bloco de dados vem de uma função pura nova (`panoramaDaFaixa`) sobre `montarRadar`, servida por um `createServerFn` no `loader` da rota. Registro, sitemap, `llms.txt` e JSON-LD saem de `src/lib/paginas.ts` e `headDaPagina`, como nas demais páginas.

**Tech Stack:** TanStack Start (React 19, TanStack Router, SSR no Cloudflare Worker), TypeScript, Tailwind 4, Vitest (só `src/**/*.test.ts`, sem DOM).

**Spec:** `docs/superpowers/specs/2026-12-22-investimento-imobiliario-design.md`

## Global Constraints

- Trabalhar no branch `investimento-imobiliario`, criado a partir da `main` atualizada. Nada vai para a `main` antes de o Michel revisar o texto neste computador (a `main` publica sozinha).
- Adamas é "assessoria multimarca": nunca aparece como quem empresta, financia, administra consórcio ou vende imóvel.
- Sem superlativos, clichês de sonho, urgência, linguagem de financeira popular (`docs/estrategia-site-adamas.md`, seção 9).
- Exemplos numéricos são hipotéticos e dizem isso. Nenhum rendimento de aluguel "de mercado", taxa de financiamento em número, chance ou prazo de contemplação.
- Exemplo sem mês de contemplação: "por sorteio, ou por lance com recursos próprios escolhendo encurtar o prazo"; carta de R$ 300.000 e parcela de R$ 2.000 em todas as fases.
- Dados de mercado: só no servidor, só agregados, nunca administradora, grupo, CNPJ ou crédito médio; sempre com "Fonte: Banco Central do Brasil, base de consórcios, data-base {mês/ano}. Indicadores calculados pela Adamas Capital." e a ressalva de que histórico não garante contemplação.
- Sem assinatura de autor nem data visível. Sem `FAQPage`, `LoanOrCredit` ou `Offer` com preço nesta página.
- Home equity e operações estruturadas: no máximo citados como outras soluções, sem detalhe.
- Todo texto visível no HTML do servidor; nada recolhido (`details`) nas seções da página.

## Review Focus

1. Dados do radar indisponíveis (Supabase fora, `SUPABASE_URL` ausente): a página responde 200 e o bloco mostra o texto alternativo com link para o radar. Teste na Task 1.
2. Faixa com menos de 3 grupos ou sem taxa informada: o bloco não mostra média nem números que permitam identificar um grupo. Teste na Task 1.
3. Link `/perguntas-frequentes#id` para um id que não existe (renomeado ou digitado errado): o teste de conteúdo falha. Teste na Task 3.
4. Mudança futura na conta do simulador: o exemplo deixa de bater com `calcularConta` e o teste acusa. Teste na Task 3.
5. Link "aprofundar" para página que não está no registro (página futura ainda sem rota): o teste da base de perguntas falha. Teste na Task 5.

---

### Task 1: Panorama do mercado a partir do radar

**Files:**
- Modify: `src/lib/mercado/radar.ts` (novo tipo e função, perto de `observacoesDe`)
- Modify: `src/lib/mercado/consulta.server.ts`
- Modify: `src/lib/mercado/radar.functions.ts`
- Test: `src/lib/mercado/radar.test.ts`, `src/lib/mercado/consulta.server.test.ts` (novo)

**Interfaces:**
- Produces:
  - `type PanoramaPublico = { credito: number; dataBase: string | null; gruposAnalisados: number; parcela: { menor: number; maior: number }; mesesRestantes: { menor: number; maior: number }; taxaMedia: number | null }` em `radar.ts`.
  - `panoramaDaFaixa(resultado: ResultadoRadar): PanoramaPublico | null` em `radar.ts`.
  - `consultarPanorama(filtro: FiltroRadar): Promise<PanoramaPublico | null>` em `consulta.server.ts` (erro de leitura → `null`, com `console.error("[radar] ...")` como `consultarParaAtendimento`).
  - `consultarPanoramaDoMercado` = `createServerFn({ method: "GET" })` em `radar.functions.ts`, sem entrada, que chama `consultarPanorama(FILTRO_DO_PANORAMA)`.
  - `FILTRO_DO_PANORAMA: FiltroRadar = { segmento: "imoveis", credito: 300_000, fase: "novos", ordem: "parcela" }` exportado de `radar.ts`.

- [ ] **Step 1: Criar o branch**

Run: `git switch main && git pull --ff-only && git switch -c investimento-imobiliario`
Expected: `Switched to a new branch 'investimento-imobiliario'`

Em seguida, commit do desenho e deste plano (ainda fora do git): `git add docs/superpowers && git commit -m "Registra o desenho e o plano da página de investimento imobiliário"`.

- [ ] **Step 2: Escrever os testes de `panoramaDaFaixa` em `radar.test.ts`** (reusar o `grupo()` do arquivo)

```ts
describe("panoramaDaFaixa", () => {
  const filtroPanorama = { segmento: "imoveis", credito: 300_000, fase: "novos", ordem: "parcela" } as const;
  const tres = [
    grupo({ codigo_grupo: "G1", taxa_adm: 18, meses_restantes: 180 }),
    grupo({ codigo_grupo: "G2", taxa_adm: 20, meses_restantes: 190 }),
    grupo({ codigo_grupo: "G3", cnpj8: "22222222", nome_exibicao: "Adm B", taxa_adm: 22, meses_restantes: 170 }),
  ];

  test("resume a faixa só com agregados", () => {
    const p = panoramaDaFaixa(montarRadar(tres, filtroPanorama));
    expect(p).not.toBeNull();
    expect(p!.gruposAnalisados).toBe(3);
    expect(p!.taxaMedia).toBe(20);
    expect(p!.mesesRestantes).toEqual({ menor: 170, maior: 190 });
    expect(p!.parcela.menor).toBeLessThanOrEqual(p!.parcela.maior);
    expect(JSON.stringify(p)).not.toMatch(/Adm A|Adm B|G1|G2|G3|11111111|22222222|creditoMedio/);
  });

  test("com menos de 3 grupos não há panorama", () => {
    expect(panoramaDaFaixa(montarRadar(tres.slice(0, 2), filtroPanorama))).toBeNull();
  });

  test("sem taxa informada, a média fica nula", () => {
    const semTaxa = tres.map((g) => ({ ...g, taxa_adm: 0 }));
    expect(panoramaDaFaixa(montarRadar(semTaxa, filtroPanorama))?.taxaMedia ?? null).toBeNull();
  });

  test("fora de `resultados` não há panorama", () => {
    expect(panoramaDaFaixa(montarRadar([], filtroPanorama))).toBeNull();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npx vitest run src/lib/mercado/radar.test.ts`
Expected: FAIL, `panoramaDaFaixa` não exportado.

- [ ] **Step 4: Implementar `PanoramaPublico`, `FILTRO_DO_PANORAMA` e `panoramaDaFaixa` em `radar.ts`**

Regras: `null` se `estado !== "resultados"` ou `linhas.length < MINIMO_PARA_MEDIA`. `gruposAnalisados` = `linhas.length`. `parcela` e `mesesRestantes` = menor e maior das condições de `selecionarCondicoes(resultado)` (as já públicas). `taxaMedia` = média de `taxaAdm` não nulos das `linhas`, com `casas(…, 1)`, ou `null` se houver menos de `MINIMO_PARA_MEDIA` taxas. Se nenhuma condição tiver `parcelaEstimada`, devolve `null`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npx vitest run src/lib/mercado/radar.test.ts`
Expected: PASS.

- [ ] **Step 6: Escrever `consulta.server.test.ts`** com `vi.mock("@/lib/mercado/supabase.server")`

```ts
test("falha de leitura vira null, sem lançar", async () => {
  vi.mocked(carregarGrupos).mockRejectedValueOnce(new Error("fora do ar"));
  await expect(consultarPanorama(FILTRO_DO_PANORAMA)).resolves.toBeNull();
});
```

- [ ] **Step 7: Implementar `consultarPanorama` e `consultarPanoramaDoMercado`; rodar os testes**

Run: `npx vitest run src/lib/mercado`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/lib/mercado
git commit -m "Calcula o panorama de mercado da faixa para as páginas de solução"
```

### Task 2: Modelo de página de solução

**Files:**
- Create: `src/lib/solucoes/tipos.ts`
- Create: `src/components/solucao/PaginaSolucao.tsx` (e, se ficar grande, um arquivo por bloco na mesma pasta)
- Create: `src/components/solucao/DadosDoMercado.tsx`

**Interfaces:**
- Consumes: `PanoramaPublico` (Task 1); `Rotulo` de `@/components/quem-somos/Rotulo`; `Contato` de `@/components/sections/Contato`; `botao` de `@/components/ui/botao`; `formatarParcela`, `formatarPercentual`, `formatarValor` de `@/lib/conteudo`.
- Produces (em `tipos.ts`):

```ts
export type Link = { href: string; rotulo: string };
export type BlocoSolucao =
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "lista"; itens: readonly string[] }
  | { tipo: "passos"; itens: readonly { titulo: string; texto: string }[] }
  | { tipo: "colunas"; colunas: readonly [{ titulo: string; itens: readonly string[] }, { titulo: string; itens: readonly string[] }] }
  | { tipo: "tabela"; legenda: string; cabecalho: readonly string[]; linhas: readonly (readonly string[])[]; nota?: string }
  | { tipo: "riscos"; itens: readonly { risco: string; cuidado: string }[] }
  | { tipo: "links"; itens: readonly Link[] }
  | { tipo: "dados-do-mercado" };
export type SecaoSolucao = { id: string; rotulo: string; titulo: string; blocos: readonly BlocoSolucao[] };
export type Solucao = {
  h1: string;
  /** Resposta direta, até 2 frases e 320 caracteres: o trecho citável. */
  resposta: string;
  acoes: readonly Link[];
  secoes: readonly SecaoSolucao[];
  fontes: readonly Link[];
  servico: { nome: string; tipo: string };
};
```

- `PaginaSolucao({ solucao, panorama, contato }: { solucao: Solucao; panorama: PanoramaPublico | null; contato: { contexto: ContextoContato; interesse: string } })`: abertura (H1, resposta, botões de `acoes`), uma `section` com `h2` e `id` por `SecaoSolucao`, um renderizador por tipo de bloco, a seção de fontes e o `Contato`. Link para `#contato` nos botões que apontarem para lá.
- `DadosDoMercado({ panorama }: { panorama: PanoramaPublico | null })`: com panorama, os quatro agregados, a linha de fonte com `mesAno(dataBase)` e a ressalva "O histórico não garante contemplação."; sem panorama, um parágrafo que leva ao radar. Sempre com o link "Ver as condições no Radar de grupos" → `/radar-de-grupos?credito=300000`.

- [ ] **Step 1: Criar `tipos.ts` com os tipos acima e rodar `npx tsc --noEmit`** — Expected: sem erros.
- [ ] **Step 2: Implementar `DadosDoMercado` e `PaginaSolucao`** no visual de `DESIGN.md`: filetes como em "Como a conta é feita" (`src/routes/simulador-de-lance.tsx`) e em Valores (`src/components/quem-somos/Secoes.tsx`); tabelas com `caption` (a legenda) e `th scope`. Mover `mesAno` de `src/routes/radar-de-grupos.tsx` para `src/lib/conteudo.ts` (exportado) e usar nos dois lugares.
- [ ] **Step 3: `npx tsc --noEmit && npx eslint src`** — Expected: sem erros (o aviso antigo de `router.tsx` continua).
- [ ] **Step 4: Commit** — `git commit -m "Cria o modelo das páginas de solução"`

### Task 3: Texto da página de investimento imobiliário

**Files:**
- Create: `src/lib/solucoes/investimento-imobiliario.ts`
- Test: `src/lib/solucoes/investimento-imobiliario.test.ts`

**Interfaces:**
- Consumes: `Solucao` (Task 2); `DUVIDAS` de `@/lib/duvidas`; `calcularConta` de `@/lib/simulador/conta`.
- Produces: `INVESTIMENTO_IMOBILIARIO: Solucao` e `EXEMPLO = { carta: 300_000, prazo: 180, taxaAdmPct: 20, parcela: 2_000 } as const`, usado no texto do exemplo.

Seções, ids e ordem (spec 5.3): `o-que-e`, `como-funciona` (passos), `para-quem` (colunas), `custos` (lista com links para `#taxa-de-administracao`, `#fundo-de-reserva`, `#reajuste-da-parcela`), `exemplo` (tabela por fase, com `nota` dizendo que é hipotético), `mercado` (`{ tipo: "dados-do-mercado" }`), `comparacao` (tabela consórcio × financiamento × à vista, qualitativa), `riscos`, `como-a-adamas-ajuda`, `respostas-rapidas` (links para `construir-patrimonio`, `aluguel-paga-parcela`, `a-vista-ou-consorcio`, `mais-de-um-imovel`, `quanto-por-mes`, `riscos`, `lance`, `carta-contemplada`). `fontes`: Lei 11.795/2008 e a consulta de instituições do Banco Central, com os mesmos `href` de `src/lib/duvidas.ts`. `servico`: `{ nome: "Investimento imobiliário com consórcio", tipo: "Assessoria em investimento imobiliário com consórcio" }`. `acoes`: simulador da home (`/#simulador`) e contato (`#contato`).

- [ ] **Step 1: Escrever os testes**

```ts
it("a resposta de abertura cabe em 2 frases e 320 caracteres", …);
it("o exemplo bate com a conta do simulador", () => {
  const conta = calcularConta({ carta: EXEMPLO.carta, prazo: EXEMPLO.prazo, mesAtual: 1, parcelasPagas: 0,
    taxaAdmPct: EXEMPLO.taxaAdmPct, fundoReservaPct: 0, lancePct: 0, base: "credito", embutido: 0, tetoEmbutidoPct: null });
  expect(conta?.parcela).toBe(EXEMPLO.parcela);
});
it("todo link para /perguntas-frequentes aponta para uma pergunta existente", …); // varre todos os blocos e `acoes`
it("não cita mês de contemplação nem promete resultado", () => {
  const texto = JSON.stringify(INVESTIMENTO_IMOBILIARIO);
  expect(texto).not.toMatch(/\d+º mês|no mês \d|garantid[oa]s? (de|o)|sonho|imperd[ií]vel/i);
});
it("tem a seção de dados do mercado uma única vez", …);
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/solucoes` → FAIL (arquivo inexistente).
- [ ] **Step 3: Escrever `investimento-imobiliario.ts`** dentro das Global Constraints, aproveitando o texto já aprovado da Quem Somos e da home para "Como a Adamas ajuda". Aluguel e despesas do exemplo: hipotéticos, conservadores, diferentes dos da resposta `aluguel-paga-parcela` (que usa aluguel de R$ 2.500 e parcela de R$ 3.000).
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run src/lib/solucoes` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "Escreve o guia de investimento imobiliário com consórcio"`

### Task 4: Rota, registro, menu e JSON-LD

**Files:**
- Create: `src/routes/investimento-imobiliario.tsx`
- Modify: `src/lib/paginas.ts`, `src/lib/seo.ts`, `src/lib/conteudo.ts` (`MENU_PRINCIPAL`)
- Test: `src/lib/seo.test.ts`

**Interfaces:**
- Consumes: `INVESTIMENTO_IMOBILIARIO` (Task 3), `PaginaSolucao` (Task 2), `consultarPanoramaDoMercado` (Task 1), `headDaPagina`.
- Produces: `PAGINAS.investimentoImobiliario` e `servicoJsonLd(pagina: Pagina, servico: { nome: string; tipo: string }): Record<string, unknown>` em `seo.ts` (`@type` Service, `@id` `{url}#servico`, `name`, `serviceType`, `provider` = `IDS.organizacao`, `areaServed` Brasil, `url`, `mainEntityOfPage` = `IDS.pagina(caminho)`).

Registro: `caminho: "/investimento-imobiliario"`, `nome: "Investimento imobiliário"`, `titulo: "Investimento Imobiliário com Consórcio | Adamas"`, `descricao: "Entenda como utilizar o consórcio imobiliário para adquirir imóveis destinados à locação e planejar a formação de patrimônio no longo prazo."`, `tipo: "WebPage"`, `atualizadoEm` = data do commit da Task 3, `sitemap: { prioridade: "0.8", frequencia: "monthly" }`. Posição na lista: depois de `radarDeGrupos`.

- [ ] **Step 1: Teste em `seo.test.ts`**: `headDaPagina(PAGINAS.investimentoImobiliario, { entidades: [servicoJsonLd(...)] })` publica `["WebPage", "BreadcrumbList", "Service"]` e o `Service.provider["@id"]` é `IDS.organizacao`.
- [ ] **Step 2: Rodar e ver falhar**, implementar registro e `servicoJsonLd`, rodar e ver passar (`npx vitest run src/lib/seo.test.ts`).
- [ ] **Step 3: Criar a rota**: `loader: () => consultarPanoramaDoMercado()`, `head` com `headDaPagina` + `servicoJsonLd`, componente com `PaginaSolucao`, `contexto = { origem: "investimento-imobiliario" }`, interesse inicial `"rendimentos"`, `capturarRastreamento()` em `useEffect` como na Quem Somos.
- [ ] **Step 4: Menu**: `href: "/investimento-imobiliario"` no item "Investimento imobiliário" de `MENU_PRINCIPAL`.
- [ ] **Step 5: `npx tsc --noEmit && npx eslint src && npx vitest run`** — Expected: tudo passa (os testes existentes de títulos únicos, sitemap e `llms.txt` cobrem a entrada nova).
- [ ] **Step 6: Commit** — `git commit -m "Publica a rota de investimento imobiliário no registro, no menu e no JSON-LD"`

### Task 5: Link "aprofundar" nas perguntas frequentes

**Files:**
- Modify: `src/lib/duvidas.ts` (tipo `Duvida` e seis respostas)
- Modify: `src/components/duvidas/ListaDeDuvidas.tsx` (`ItemDuvida`)
- Test: `src/lib/duvidas.test.ts`

**Interfaces:**
- Produces: `Duvida.aprofundar?: { href: string; rotulo: string }`.

Recebem `aprofundar: { href: "/investimento-imobiliario", rotulo: "Guia de investimento imobiliário com consórcio" }`: `construir-patrimonio`, `aluguel-paga-parcela`, `a-vista-ou-consorcio`, `mais-de-um-imovel`, `quanto-por-mes`, `riscos`. Texto, `acao` e `FAQPage` dessas respostas não mudam.

- [ ] **Step 1: Teste**: toda `aprofundar.href` é o `caminho` de alguma página de `LISTA_DE_PAGINAS`; as seis ids acima têm `aprofundar`; `faqJsonLd()` não contém `"aprofundar"` nem o rótulo.
- [ ] **Step 2: Rodar e ver falhar; implementar; rodar e ver passar** (`npx vitest run src/lib/duvidas.test.ts`). Em `ItemDuvida`, o link vai na mesma linha de `acao`/`fonte`, no estilo `LINK` com `ArrowRight`.
- [ ] **Step 3: Commit** — `git commit -m "Liga as respostas de patrimônio ao guia de investimento imobiliário"`

### Task 6: Documentação e verificação no build

**Files:**
- Modify: `docs/seo-geo-aio.md` (Fase 2), `docs/superpowers/specs/2026-12-22-investimento-imobiliario-design.md` (status)

- [ ] **Step 1: Documentar** em `docs/seo-geo-aio.md`, na Fase 2: a página publicada, o modelo (`src/lib/solucoes/`, `src/components/solucao/`) e a regra de que as páginas de solução seguem a decisão do Michel (sem autor nem data visível; imagem padrão até haver uma específica).
- [ ] **Step 2: Build** — `npm run build` → termina com "You can preview this build".
- [ ] **Step 3: Preview** — `preview_start` com `preview-build` (`.claude/launch.json`), e conferir com `curl`:
  - `/investimento-imobiliario` → 200; título, canonical, `og:image`; JSON-LD com `WebPage`, `BreadcrumbList`, `Service`; um só `h1`; um `h2` por seção; texto do exemplo e a linha "Fonte: Banco Central do Brasil" no HTML.
  - `/sitemap.xml` e `/llms.txt` com a página; `/perguntas-frequentes` com o link "Guia de investimento imobiliário".
- [ ] **Step 4: Navegador**: desktop e celular (375 px) sem rolagem lateral, sem erros no console; menu "Soluções › Investimento imobiliário" leva à página.
- [ ] **Step 5: Dados indisponíveis**: rodar `npm run dev` com `SUPABASE_URL=` vazio pelo `preview_start` de uma configuração temporária, ou confirmar pelo teste da Task 1 e pelo texto alternativo renderizado com `panorama = null`; a página continua 200.
- [ ] **Step 6: Commit** — `git commit -m "Registra a primeira página da Fase 2 no plano de SEO"`
- [ ] **Step 7: Entregar ao Michel para revisão do texto** no `npm run dev` local, antes de juntar à `main`.
