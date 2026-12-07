import { describe, expect, test } from "vitest";

import { condicoesPublicas, montarRadar, parcelaEstimada, type GrupoSite } from "./radar";

const grupo = (parcial: Partial<GrupoSite>): GrupoSite => ({
  cnpj8: "11111111",
  nome_exibicao: "Adm A",
  codigo_grupo: "G1",
  segmento: 1,
  data_base: "2026-09-01",
  assembleias: 10,
  prazo_meses: 200,
  meses_restantes: 190,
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

const filtro = { segmento: "imoveis", fase: "novos", ordem: "taxa" } as const;

describe("parcelaEstimada", () => {
  test("dilui crédito mais taxa nos meses restantes", () => {
    expect(parcelaEstimada(300_000, 20, 180)).toBe(2000);
  });
  test("sem taxa informada não há estimativa", () => {
    expect(parcelaEstimada(300_000, 0, 180)).toBeNull();
  });
});

describe("montarRadar", () => {
  test("fica só com o segmento pedido", () => {
    const r = montarRadar([grupo({}), grupo({ codigo_grupo: "V1", segmento: 3 })], filtro);
    expect(r.linhas.map((l) => l.grupo)).toEqual(["G1"]);
  });

  test("grupos novos têm até 36 assembleias; 'todos' traz os demais", () => {
    const grupos = [grupo({}), grupo({ codigo_grupo: "G2", assembleias: 37 })];
    expect(montarRadar(grupos, filtro).total).toBe(1);
    expect(montarRadar(grupos, { ...filtro, fase: "todos" }).total).toBe(2);
  });

  test("descarta grupo pequeno, quase encerrado ou com valor irrisório", () => {
    const grupos = [
      grupo({}),
      grupo({ codigo_grupo: "P", cotas_ativas: 29 }),
      grupo({ codigo_grupo: "F", meses_restantes: 11 }),
      grupo({ codigo_grupo: "Z", valor_medio_bem: 114.55 }),
    ];
    expect(montarRadar(grupos, filtro).linhas.map((l) => l.grupo)).toEqual(["G1"]);
  });

  test("crédito desejado aceita grupos até 30% acima ou abaixo", () => {
    const grupos = [
      grupo({ codigo_grupo: "A", valor_medio_bem: 210_000 }),
      grupo({ codigo_grupo: "B", valor_medio_bem: 300_000 }),
      grupo({ codigo_grupo: "C", valor_medio_bem: 390_000 }),
      grupo({ codigo_grupo: "D", valor_medio_bem: 400_000 }),
      grupo({ codigo_grupo: "E", valor_medio_bem: 200_000 }),
    ];
    const r = montarRadar(grupos, { ...filtro, credito: 300_000 });
    expect(r.credito).toBe(300_000);
    expect(r.linhas.map((l) => l.grupo).sort()).toEqual(["A", "B", "C"]);
  });

  test("sem crédito informado usa a mediana do segmento", () => {
    const grupos = [100_000, 200_000, 300_000].map((v, i) =>
      grupo({ codigo_grupo: `G${i}`, valor_medio_bem: v }),
    );
    expect(montarRadar(grupos, filtro).credito).toBe(200_000);
  });

  test("crédito fora da faixa do controle é trazido para dentro", () => {
    const grupos = [100_000, 200_000, 300_000].map((v, i) =>
      grupo({ codigo_grupo: `G${i}`, valor_medio_bem: v }),
    );
    const r = montarRadar(grupos, { ...filtro, credito: 9_000_000 });
    expect(r.credito).toBe(r.faixa.max);
  });

  test("ordena por taxa, com taxa não informada por último", () => {
    const grupos = [
      grupo({ codigo_grupo: "S", taxa_adm: 0 }),
      grupo({ codigo_grupo: "C", taxa_adm: 25 }),
      grupo({ codigo_grupo: "B", taxa_adm: 15 }),
    ];
    const r = montarRadar(grupos, filtro);
    expect(r.linhas.map((l) => l.grupo)).toEqual(["B", "C", "S"]);
    expect(r.linhas[2].taxaAdm).toBeNull();
    expect(r.linhas[2].parcelaEstimada).toBeNull();
  });

  test("ordena por contemplações, do maior ritmo para o menor, sem dado por último", () => {
    const grupos = [
      grupo({ codigo_grupo: "N", ritmo_12m: null }),
      grupo({ codigo_grupo: "L", ritmo_12m: 0.1 }),
      grupo({ codigo_grupo: "H", ritmo_12m: 0.9 }),
    ];
    const r = montarRadar(grupos, { ...filtro, ordem: "ritmo" });
    expect(r.linhas.map((l) => l.grupo)).toEqual(["H", "L", "N"]);
  });

  test("ordena por parcela estimada", () => {
    const grupos = [
      grupo({ codigo_grupo: "Curto", meses_restantes: 100 }),
      grupo({ codigo_grupo: "Longo", meses_restantes: 200 }),
    ];
    const r = montarRadar(grupos, { ...filtro, ordem: "parcela" });
    expect(r.linhas.map((l) => l.grupo)).toEqual(["Longo", "Curto"]);
  });

  test("conta o total de grupos", () => {
    const grupos = Array.from({ length: 25 }, (_, i) =>
      grupo({
        codigo_grupo: `G${String(i).padStart(2, "0")}`,
        cnpj8: i < 5 ? "22222222" : "11111111",
        nome_exibicao: i < 5 ? "Adm B" : "Adm A",
      }),
    );
    const r = montarRadar(grupos, filtro);
    expect(r.total).toBe(25);
    expect(r.linhas).toHaveLength(25);
  });

  test("marca a linha de administradora com dados defasados", () => {
    const r = montarRadar([grupo({ defasada: true, data_base: "2026-08-01" })], filtro);
    expect(r.linhas[0].dadosDe).toBe("2026-08-01");
    expect(r.dataBase).toBe("2026-09-01");
  });

  test("segmento sem grupos devolve lista vazia", () => {
    const r = montarRadar([], filtro);
    expect(r.total).toBe(0);
    expect(r.dataBase).toBeNull();
  });

  test("plano curto já além da metade não conta como grupo novo", () => {
    const grupos = [
      grupo({}),
      grupo({ codigo_grupo: "C", assembleias: 30, prazo_meses: 48, meses_restantes: 18 }),
    ];
    expect(montarRadar(grupos, filtro).linhas.map((l) => l.grupo)).toEqual(["G1"]);
    expect(montarRadar(grupos, { ...filtro, fase: "todos" }).total).toBe(2);
  });

  test("tira o sufixo interno do nome", () => {
    const r = montarRadar(
      [
        grupo({ nome_exibicao: "Itaú (imóveis)" }),
        grupo({ cnpj8: "22222222", codigo_grupo: "G2", nome_exibicao: "Itaú (veículos)" }),
      ],
      filtro,
    );
    expect(r.linhas.map((l) => l.administradora)).toEqual(["Itaú", "Itaú"]);
  });
});

describe("condicoesPublicas", () => {
  test("não leva administradora, grupo, CNPJ nem crédito médio", () => {
    const publico = condicoesPublicas(montarRadar([grupo({})], filtro));
    const texto = JSON.stringify(publico);
    expect(texto).not.toContain("Adm A");
    expect(texto).not.toContain("G1");
    expect(texto).not.toContain("11111111");
    expect(Object.keys(publico.condicoes[0]).sort()).toEqual([
      "mesesRestantes",
      "parcelaEstimada",
      "ritmo",
      "taxaAdm",
    ]);
    expect(publico).not.toHaveProperty("linhas");
  });

  test("junta condições iguais e mostra no máximo 5", () => {
    const iguais = Array.from({ length: 4 }, (_, i) => grupo({ codigo_grupo: `I${i}` }));
    const distintos = Array.from({ length: 8 }, (_, i) =>
      grupo({ codigo_grupo: `D${i}`, taxa_adm: 10 + i }),
    );
    const publico = condicoesPublicas(montarRadar([...iguais, ...distintos], filtro));
    expect(publico.total).toBe(12);
    expect(publico.condicoes.map((c) => c.taxaAdm)).toEqual([10, 11, 12, 13, 14]);
  });

  test("arredonda os números e refaz a parcela com a taxa arredondada", () => {
    const publico = condicoesPublicas(
      montarRadar([grupo({ taxa_adm: 10.56588, ritmo_12m: 1.6912, meses_restantes: 150 })], filtro),
    );
    expect(publico.condicoes[0]).toEqual({
      mesesRestantes: 150,
      taxaAdm: 10.6,
      ritmo: 1.69,
      parcelaEstimada: 2212,
    });
  });
});
