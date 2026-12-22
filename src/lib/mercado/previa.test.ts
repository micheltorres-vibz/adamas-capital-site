import { describe, expect, test } from "vitest";

import { lerSegmento, lerValor, montarPrevia, type PedidoPrevia } from "./previa";
import type { GrupoSite } from "./radar";

const grupo = (parcial: Partial<GrupoSite>): GrupoSite => ({
  cnpj8: "11111111",
  nome_exibicao: "Administradora Secreta",
  codigo_grupo: "GRUPO-7788",
  segmento: 1,
  data_base: "2026-09-01",
  assembleias: 10,
  prazo_meses: 200,
  meses_restantes: 200,
  valor_medio_bem: 300_000,
  taxa_adm: 20,
  cotas_ativas: 500,
  pct_atraso: 5,
  pct_excluidas: 10,
  ritmo_12m: 0.3,
  bases_12m: 12,
  data_base_referencia: "2026-09-01",
  defasada: false,
  ...parcial,
});

const pedido = (parcial: Partial<PedidoPrevia>): PedidoPrevia => ({
  segmento: "imoveis",
  credito: null,
  parcela: null,
  prioridade: "parcela",
  ...parcial,
});

const ok = (grupos: GrupoSite[], p: Partial<PedidoPrevia>) => {
  const previa = montarPrevia(grupos, pedido(p));
  if (previa.situacao !== "ok") throw new Error(`situação inesperada: ${previa.situacao}`);
  return previa;
};

describe("lerValor", () => {
  test.each([
    ["300000", 300_000],
    ["300.000", 300_000],
    ["R$ 300.000,00", 300_000],
    ["300000.00", 300_000],
    ["300 mil", 300_000],
    ["1,5 milhão", 1_500_000],
    ["1.5mi", 1_500_000],
    ["2000 reais", 2_000],
  ])("%s", (texto, valor) => expect(lerValor(texto)).toBe(valor));

  test.each([null, "", "0", "não sei", "-5", "de 200 a 300 mil", "900 milhões"])(
    "recusa %s",
    (texto) => expect(lerValor(texto)).toBeNull(),
  );
});

test("lerSegmento aceita o jeito comum de falar e não adivinha", () => {
  expect(lerSegmento("Imóvel")).toBe("imoveis");
  expect(lerSegmento("imoveis")).toBe("imoveis");
  expect(lerSegmento("carro")).toBe("automoveis");
  expect(lerSegmento("automoveis")).toBe("automoveis");
  expect(lerSegmento("motocicletas")).toBe("motocicletas");
  expect(lerSegmento("caminhão")).toBe("pesados");
  expect(lerSegmento("barco")).toBeNull();
  expect(lerSegmento(null)).toBeNull();
});

describe("montarPrevia", () => {
  test("mostra uma condição e guarda administradora, grupo e taxa", () => {
    const previa = ok([grupo({}), grupo({ codigo_grupo: "G2", taxa_adm: 25 })], {
      credito: 300_000,
    });
    expect(previa.credito).toBe("R$ 300 mil");
    expect(previa.parcelaEstimada).toBe("cerca de R$ 1.800 por mês");
    expect(previa.gruposAnalisados).toBe(2);
    expect(previa.soSePerguntarem.prazoRestante).toBe("200 meses");
    const texto = JSON.stringify(previa);
    expect(texto).not.toMatch(/Secreta|7788|11111111|20%/);
  });

  test("pelo orçamento, o maior crédito da escala que cabe na parcela", () => {
    const grupos = [300_000, 500_000, 800_000].map((v) =>
      grupo({ codigo_grupo: `G${v}`, valor_medio_bem: v }),
    );
    // 20% de taxa em 200 meses: parcela = crédito × 0,006.
    const previa = ok(grupos, { parcela: 3_000 });
    expect(previa.credito).toBe("R$ 500 mil");
    expect(previa.cabeNoOrcamento).toBe(true);
  });

  test("com crédito e orçamento, diz quando não cabe", () => {
    expect(ok([grupo({})], { credito: 300_000, parcela: 1_000 }).cabeNoOrcamento).toBe(false);
    expect(ok([grupo({})], { credito: 300_000 }).cabeNoOrcamento).toBeNull();
  });

  test("destaque só existe quando os dados sustentam, e segue a prioridade", () => {
    const iguais = [1, 2, 3].map((n) => grupo({ codigo_grupo: `G${n}` }));
    expect(ok(iguais, { credito: 300_000 }).destaque).toBeNull();

    const variados = [
      grupo({ codigo_grupo: "A", taxa_adm: 12, ritmo_12m: 1 }),
      grupo({ codigo_grupo: "B", taxa_adm: 22, ritmo_12m: 0.2 }),
      grupo({ codigo_grupo: "C", taxa_adm: 24, ritmo_12m: 0.2 }),
    ];
    expect(ok(variados, { credito: 300_000 }).destaque).toMatch(/taxa/);
    const ritmo = ok(variados, { credito: 300_000, prioridade: "ritmo" }).destaque;
    expect(ritmo).toMatch(/contemplou acima da média/);
    expect(ritmo).toMatch(/não previsão/);
  });

  test("recorre aos grupos em andamento quando não há novos", () => {
    expect(ok([grupo({ assembleias: 60 })], { credito: 300_000 }).gruposAnalisados).toBe(1);
  });

  test("situações sem número orientam o assistente", () => {
    const g = [grupo({})];
    expect(montarPrevia(g, pedido({ segmento: null, credito: 1 })).situacao).toBe("falta-dado");
    expect(montarPrevia(g, pedido({})).situacao).toBe("falta-dado");
    expect(montarPrevia(g, pedido({ credito: 5_000_000 })).situacao).toBe("operacao-personalizada");
    expect(montarPrevia(g, pedido({ credito: 50_000 })).situacao).toBe("sem-previa");
    expect(montarPrevia(g, pedido({ parcela: 50 })).situacao).toBe("sem-previa");
  });
});
