import { describe, expect, it } from "vitest";

import {
  CATEGORIAS,
  DUVIDAS,
  DUVIDAS_DA_HOME,
  DUVIDAS_PROPRIAS,
  faqJsonLd,
  itemBuscavel,
  textoDaDuvida,
  type Duvida,
} from "@/lib/duvidas";
import { buscarDuvidas } from "@/lib/duvidas-busca";
import { LISTA_DE_PAGINAS } from "@/lib/paginas";
import { PERGUNTAS } from "@/lib/quem-somos";

describe("base de dúvidas", () => {
  it("tem ids únicos, estáveis e no formato", () => {
    const ids = DUVIDAS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(ids).toContain("lance-embutido");
    expect(DUVIDAS_PROPRIAS).toHaveLength(31);
    expect(DUVIDAS.filter((d) => d.categoria === "adamas")).toHaveLength(PERGUNTAS.length);
  });

  it("toda categoria tem dúvida e toda dúvida tem categoria conhecida", () => {
    const categorias = new Set(CATEGORIAS.map((c) => c.id));
    for (const d of DUVIDAS) expect(categorias.has(d.categoria)).toBe(true);
    for (const c of CATEGORIAS) expect(DUVIDAS.some((d) => d.categoria === c.id)).toBe(true);
  });

  it("abre com uma resposta curta: até 2 frases e 320 caracteres", () => {
    for (const d of DUVIDAS_PROPRIAS) {
      expect(d.resposta.length, d.id).toBeLessThanOrEqual(320);
      const frases = d.resposta.split(/[.!?](?:\s|$)/).filter((f) => f.trim());
      expect(frases.length, d.id).toBeLessThanOrEqual(2);
    }
  });

  it("aponta só para páginas que existem", () => {
    const caminhos = new Set(LISTA_DE_PAGINAS.map((p) => p.caminho));
    for (const d of DUVIDAS) {
      if (!d.acao || !("href" in d.acao) || !d.acao.href.startsWith("/")) continue;
      expect(caminhos.has(d.acao.href.split("#")[0]), `${d.id}: ${d.acao.href}`).toBe(true);
    }
  });

  it("aprofunda só em páginas que existem", () => {
    const caminhos = new Set(LISTA_DE_PAGINAS.map((p) => p.caminho));
    for (const d of DUVIDAS) {
      if (!d.aprofundar) continue;
      expect(caminhos.has(d.aprofundar.href.split("#")[0]), `${d.id}: ${d.aprofundar.href}`).toBe(
        true,
      );
    }
  });

  it("liga as respostas de patrimônio ao guia de investimento imobiliário", () => {
    const ids = [
      "construir-patrimonio",
      "aluguel-paga-parcela",
      "a-vista-ou-consorcio",
      "mais-de-um-imovel",
      "quanto-por-mes",
      "riscos",
    ];
    for (const id of ids) {
      const d = DUVIDAS.find((x) => x.id === id);
      expect(d?.aprofundar?.href, id).toBe("/investimento-imobiliario");
      expect(d?.acao, id).toBeDefined();
    }
    expect(JSON.stringify(faqJsonLd())).not.toMatch(
      /investimento-imobiliario|Guia de investimento/,
    );
  });

  it("usa assuntos de contato que cabem no formulário", () => {
    for (const d of DUVIDAS) {
      if (d.acao && "contato" in d.acao) expect(d.acao.contato.length).toBeLessThanOrEqual(60);
    }
  });

  it("não promete nem afirma o que a Adamas não faz", () => {
    const proibidas = [
      /garant(e|imos|ir)\s+(a\s+)?(sua\s+)?contempla/i,
      /a adamas (empresta|financia|administra)/i,
      /sem risco/i,
      /melhor (taxa|condição) do mercado/i,
      /sem taxas/i,
      /contribuição opcional/i,
    ];
    for (const d of DUVIDAS_PROPRIAS) {
      for (const re of proibidas) expect(textoDaDuvida(d), d.id).not.toMatch(re);
    }
  });
});

describe("textoDaDuvida", () => {
  it("junta resposta, parágrafo, lista e tabela em texto corrido", () => {
    const duvida: Duvida = {
      id: "x",
      categoria: "custos",
      pergunta: "?",
      resposta: "Resposta.",
      detalhe: [
        { tipo: "paragrafo", texto: "Parágrafo." },
        { tipo: "lista", itens: ["um", "dois"] },
        {
          tipo: "tabela",
          legenda: "Exemplo hipotético",
          linhas: [
            ["Carta", "R$ 100.000"],
            ["Lance", "R$ 25.000"],
          ],
        },
      ],
    };
    expect(textoDaDuvida(duvida)).toBe(
      "Resposta. Parágrafo. um; dois. Exemplo hipotético: Carta R$ 100.000; Lance R$ 25.000.",
    );
  });

  it("serve de corpo para a busca", () => {
    const d = DUVIDAS.find((x) => x.id === "lance-embutido")!;
    expect(itemBuscavel(d).corpo).toBe(textoDaDuvida(d));
  });
});

describe("busca na base real", () => {
  const itens = DUVIDAS.map(itemBuscavel);
  const busca = (q: string) => buscarDuvidas(itens, q) ?? [];

  it("põe a definição entre os primeiros para a palavra flexionada", () => {
    expect(busca("Contemplação").slice(0, 3)).toContain("contemplacao");
    expect(busca("desistência")).toContain("desistir-do-consorcio");
  });

  it("não confunde palavras curtas com outras que começam igual", () => {
    expect(busca("carro")).toEqual([]);
  });

  it("acha a resposta em perguntas escritas como se fala", () => {
    expect(busca("o que é carta de crédito e como funciona")[0]).toBe("carta-de-credito");
    expect(busca("posso usar fgts")).toContain("lance");
    expect(busca("isso é golpe")).toContain("garantir-contemplacao");
    expect(busca("consórcio imobiliário")).toContain("mais-de-um-imovel");
  });
});

describe("perguntas da home", () => {
  it("são seis perguntas próprias, sem repetir, na ordem escolhida", () => {
    expect(DUVIDAS_DA_HOME.map((d) => d.id)).toEqual([
      "o-que-e-consorcio",
      "consorcio-ou-financiamento",
      "consorcio-tem-juros",
      "lance",
      "carta-contemplada",
      "construir-patrimonio",
    ]);
    for (const d of DUVIDAS_DA_HOME) expect(DUVIDAS_PROPRIAS).toContain(d);
  });
});
