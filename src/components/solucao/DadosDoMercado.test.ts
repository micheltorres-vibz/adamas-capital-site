import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DadosDoMercado } from "@/components/solucao/DadosDoMercado";

const html = (panorama: Parameters<typeof DadosDoMercado>[0]["panorama"]) =>
  renderToStaticMarkup(createElement(DadosDoMercado, { panorama }));

describe("DadosDoMercado", () => {
  it("sem dados, troca os números por um texto que leva ao radar", () => {
    const saida = html(null);
    // Também vale para faixa pequena ou sem taxa, que podem durar meses: nada de "neste momento".
    expect(saida).not.toMatch(/neste momento|temporariamente/);
    expect(saida).toContain("Radar de grupos");
    expect(saida).toContain("/radar-de-grupos?credito=300000&amp;ordem=parcela");
    expect(saida).not.toContain("Grupos analisados");
  });

  it("com dados, mostra os agregados com fonte e data-base", () => {
    const saida = html({
      credito: 300_000,
      dataBase: "2026-10-01",
      gruposAnalisados: 41,
      parcela: { menor: 1527, maior: 1585 },
      mesesRestantes: { menor: 216, maior: 238 },
      taxaMedia: null,
    });
    expect(saida).toContain("Grupos analisados");
    expect(saida).toContain("data-base out/2026");
    expect(saida).not.toContain("Taxa de administração média");
  });

  it("cita a fonte mesmo sem data-base", () => {
    const saida = html({
      credito: 300_000,
      dataBase: null,
      gruposAnalisados: 41,
      parcela: { menor: 1527, maior: 1585 },
      mesesRestantes: { menor: 216, maior: 238 },
      taxaMedia: 21.7,
    });
    expect(saida).toContain("Fonte: Banco Central do Brasil, base de consórcios");
  });
});
