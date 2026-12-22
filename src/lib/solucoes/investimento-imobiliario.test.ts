import { describe, expect, it } from "vitest";

import { DUVIDAS } from "@/lib/duvidas";
import { FILTRO_DO_PANORAMA } from "@/lib/mercado/radar";
import { calcularConta } from "@/lib/simulador/conta";
import { EXEMPLO, INVESTIMENTO_IMOBILIARIO } from "@/lib/solucoes/investimento-imobiliario";
import type { BlocoSolucao, Link } from "@/lib/solucoes/tipos";

const blocos = (): BlocoSolucao[] => INVESTIMENTO_IMOBILIARIO.secoes.flatMap((s) => [...s.blocos]);

/** Todo objeto com `href` em qualquer lugar do texto, para nenhum tipo de bloco escapar. */
function links(): Link[] {
  const encontrados: Link[] = [];
  const visitar = (valor: unknown) => {
    if (Array.isArray(valor)) valor.forEach(visitar);
    else if (valor && typeof valor === "object") {
      if ("href" in valor && typeof valor.href === "string") encontrados.push(valor as Link);
      Object.values(valor).forEach(visitar);
    }
  };
  visitar(INVESTIMENTO_IMOBILIARIO);
  return encontrados;
}

/** Sequências de 7 palavras, para achar trechos copiados de outro texto. */
function trechos(texto: string): Set<string> {
  const palavras = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const saida = new Set<string>();
  for (let i = 0; i + 7 <= palavras.length; i++) saida.add(palavras.slice(i, i + 7).join(" "));
  return saida;
}

/** Texto corrido da página, sem os rótulos dos links (que repetem as perguntas de propósito). */
function textoProprio(): string[] {
  const textos: string[] = [INVESTIMENTO_IMOBILIARIO.resposta];
  for (const bloco of blocos()) {
    if (bloco.tipo === "links") continue;
    const visitar = (valor: unknown, chave = "") => {
      if (typeof valor === "string") {
        if (chave !== "href" && chave !== "rotulo") textos.push(valor);
      } else if (Array.isArray(valor)) valor.forEach((v) => visitar(v));
      else if (valor && typeof valor === "object")
        for (const [k, v] of Object.entries(valor)) visitar(v, k);
    };
    visitar(bloco);
  }
  return textos;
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

  it("não copia trechos das respostas da página de perguntas", () => {
    const daPaginaDePerguntas = new Set(
      DUVIDAS.flatMap((d) => [...trechos(JSON.stringify([d.resposta, d.detalhe ?? []]))]),
    );
    const copiados = textoProprio().flatMap((texto) =>
      [...trechos(texto)].filter((t) => daPaginaDePerguntas.has(t)),
    );
    expect(copiados).toEqual([]);
  });

  it("consulta o mercado com o mesmo crédito do exemplo", () => {
    expect(FILTRO_DO_PANORAMA.credito).toBe(EXEMPLO.carta);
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
