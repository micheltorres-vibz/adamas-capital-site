import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TabelaSolucao } from "@/components/solucao/TabelaSolucao";

const tabela = {
  tipo: "tabela",
  legenda: "Comparação",
  cabecalho: ["", "Consórcio", "À vista"],
  linhas: [["Juros", "Não há.", "Não há."]],
} as const;

describe("TabelaSolucao", () => {
  it("não deixa cabeçalho de coluna vazio para o leitor de tela", () => {
    const saida = renderToStaticMarkup(createElement(TabelaSolucao, { tabela }));
    expect(saida).not.toMatch(/<th[^>]*scope="col"[^>]*><\/th>/);
  });

  it("dá a cada célula o título da coluna para a leitura empilhada no celular", () => {
    const saida = renderToStaticMarkup(createElement(TabelaSolucao, { tabela }));
    expect(saida).toContain('data-rotulo="Consórcio"');
    expect(saida).toContain("tabela-empilhada");
  });
});
