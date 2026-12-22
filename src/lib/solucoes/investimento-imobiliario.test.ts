import { describe, expect, it } from "vitest";

import { DUVIDAS } from "@/lib/duvidas";
import { calcularConta } from "@/lib/simulador/conta";
import { EXEMPLO, INVESTIMENTO_IMOBILIARIO } from "@/lib/solucoes/investimento-imobiliario";
import type { BlocoSolucao, Link } from "@/lib/solucoes/tipos";

const blocos = (): BlocoSolucao[] => INVESTIMENTO_IMOBILIARIO.secoes.flatMap((s) => [...s.blocos]);

function links(): Link[] {
  const encontrados: Link[] = [
    ...INVESTIMENTO_IMOBILIARIO.acoes,
    ...INVESTIMENTO_IMOBILIARIO.fontes,
  ];
  for (const bloco of blocos()) {
    if (bloco.tipo === "links") encontrados.push(...bloco.itens);
    if (bloco.tipo === "termos")
      for (const item of bloco.itens) if (item.link) encontrados.push(item.link);
  }
  return encontrados;
}

describe("guia de investimento imobiliário", () => {
  it("a resposta de abertura cabe em 2 frases e 320 caracteres", () => {
    const { resposta } = INVESTIMENTO_IMOBILIARIO;
    expect(resposta.length).toBeLessThanOrEqual(320);
    expect(resposta.split(/[.!?](?:\s|$)/).filter((f) => f.trim()).length).toBeLessThanOrEqual(2);
  });

  it("o exemplo bate com a conta do simulador", () => {
    const conta = calcularConta({
      carta: EXEMPLO.carta,
      prazo: EXEMPLO.prazo,
      mesAtual: 0,
      parcelasPagas: 0,
      taxaAdmPct: EXEMPLO.taxaAdmPct,
      fundoReservaPct: 0,
      lancePct: 0,
      base: "credito",
      embutido: 0,
      tetoEmbutidoPct: null,
    });
    expect(conta?.parcela).toBe(EXEMPLO.parcela);
  });

  it("todo link para /perguntas-frequentes aponta para uma pergunta existente", () => {
    const ids = new Set(DUVIDAS.map((d) => d.id));
    const paraPerguntas = links().filter((l) => l.href.startsWith("/perguntas-frequentes#"));
    expect(paraPerguntas.length).toBeGreaterThanOrEqual(8);
    for (const l of paraPerguntas) expect(ids.has(l.href.split("#")[1]), l.href).toBe(true);
  });

  it("não cita mês de contemplação nem promete resultado", () => {
    const texto = JSON.stringify(INVESTIMENTO_IMOBILIARIO);
    expect(texto).not.toMatch(
      /\d+º mês|no mês \d|\d+ meses para (ser )?contemplad|garantid[oa]s? (de|o)|sonho|imperd[ií]vel|rentabilidade de \d/i,
    );
  });

  it("tem a seção de dados do mercado uma única vez", () => {
    expect(blocos().filter((b) => b.tipo === "dados-do-mercado")).toHaveLength(1);
  });

  it("tem ids de seção únicos e no formato de âncora", () => {
    const ids = INVESTIMENTO_IMOBILIARIO.secoes.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});
