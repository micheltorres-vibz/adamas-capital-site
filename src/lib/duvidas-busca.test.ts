import { describe, expect, it } from "vitest";

import {
  buscarDuvidas,
  limparTermo,
  normalizar,
  podeMedir,
  termoParaMedir,
} from "@/lib/duvidas-busca";

const ITENS = [
  {
    id: "lance-embutido",
    pergunta: "O que é lance embutido?",
    termos: ["usar a própria carta"],
    corpo: "Parte do crédito vira lance.",
  },
  {
    id: "contemplacao",
    pergunta: "O que significa ser contemplado?",
    termos: [],
    corpo: "Contemplação é receber o crédito.",
  },
  {
    id: "imoveis",
    pergunta: "Como adquirir mais de um imóvel?",
    termos: ["viver de aluguel"],
    corpo: "Imóveis para renda.",
  },
];

describe("normalizar", () => {
  it("tira acento, caixa e pontuação", () => {
    expect(normalizar("  Contemplação, JÁ!  ")).toBe("contemplacao ja");
  });
});

describe("buscarDuvidas", () => {
  it("acha flexões pelo radical", () => {
    expect(buscarDuvidas(ITENS, "contemplar")).toEqual(["contemplacao"]);
    expect(buscarDuvidas(ITENS, "IMÓVEIS")).toEqual(["imoveis"]);
  });

  it("põe na frente quem tem mais palavras da busca", () => {
    expect(buscarDuvidas(ITENS, "lance aluguel")).toEqual(["lance-embutido", "imoveis"]);
    expect(buscarDuvidas(ITENS, "renda aluguel lance")).toEqual(["imoveis"]);
  });

  it("usa os termos e ordena pela pontuação", () => {
    expect(buscarDuvidas(ITENS, "própria carta")).toEqual(["lance-embutido"]);
    expect(buscarDuvidas(ITENS, "crédito")).toEqual(["lance-embutido", "contemplacao"]);
    expect(buscarDuvidas(ITENS, "contemplação crédito")).toEqual([
      "contemplacao",
      "lance-embutido",
    ]);
  });

  it("põe na frente quem casa na pergunta", () => {
    const itens = [
      { id: "b", pergunta: "Outra coisa", termos: [], corpo: "fala de lance" },
      { id: "a", pergunta: "O que é lance?", termos: [], corpo: "" },
    ];
    expect(buscarDuvidas(itens, "lance")).toEqual(["a", "b"]);
  });

  it("devolve null quando não há palavra significativa", () => {
    expect(buscarDuvidas(ITENS, "")).toBeNull();
    expect(buscarDuvidas(ITENS, "como é o consórcio?")).toBeNull();
  });
});

describe("limparTermo", () => {
  it("tira telefone e números", () => {
    expect(limparTermo("Consórcio p/ cirurgia 27 99999-1234")).toBe("consórcio p/ cirurgia");
  });

  it("tira e-mail", () => {
    expect(limparTermo("fulano@exemplo.com quero cota")).toBe("quero cota");
  });

  it("descarta o que sobra sem letras suficientes", () => {
    expect(limparTermo("123 45")).toBeNull();
    expect(limparTermo("ab 1")).toBeNull();
  });

  it("corta em 60 caracteres", () => {
    expect(limparTermo("a".repeat(80))).toHaveLength(60);
  });
});

describe("podeMedir", () => {
  it("só mede com estatística aceita", () => {
    expect(podeMedir(null)).toBe(false);
    expect(podeMedir({ estatistica: false, publicidade: true })).toBe(false);
    expect(podeMedir({ estatistica: true, publicidade: false })).toBe(true);
  });
});

describe("termoParaMedir", () => {
  const aceito = { estatistica: true, publicidade: false };

  it("mede busca sem resultado, limpa e com consentimento", () => {
    expect(termoParaMedir("Cirurgia 27999", [], aceito, new Set())).toBe("cirurgia");
  });

  it("não mede sem consentimento, com resultado, sem busca ou repetida", () => {
    expect(termoParaMedir("cirurgia", [], null, new Set())).toBeNull();
    expect(
      termoParaMedir("cirurgia", [], { estatistica: false, publicidade: true }, new Set()),
    ).toBeNull();
    expect(termoParaMedir("lance", ["lance"], aceito, new Set())).toBeNull();
    expect(termoParaMedir("como", null, aceito, new Set())).toBeNull();
    expect(termoParaMedir("cirurgia", [], aceito, new Set(["cirurgia"]))).toBeNull();
  });
});
