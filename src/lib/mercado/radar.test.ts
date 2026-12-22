import { describe, expect, test } from "vitest";

import {
  condicoesPublicas,
  montarRadar,
  observacoesDe,
  panoramaDaFaixa,
  parcelaEstimada,
  radarIndisponivel,
  type GrupoSite,
} from "./radar";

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

  test("crédito pedido não é limitado pela faixa do controle", () => {
    const grupos = [100_000, 200_000, 300_000].map((v, i) =>
      grupo({ codigo_grupo: `G${i}`, valor_medio_bem: v }),
    );
    expect(montarRadar(grupos, { ...filtro, credito: 9_000_000 }).credito).toBe(9_000_000);
    expect(montarRadar(grupos, { ...filtro, credito: 10_000 }).credito).toBe(10_000);
    expect(montarRadar(grupos, { ...filtro, credito: 123_456 }).credito).toBe(123_456);
  });

  test("com grupos na faixa, o estado é 'resultados'", () => {
    expect(montarRadar([grupo({})], { ...filtro, credito: 300_000 }).estado).toBe("resultados");
  });

  test("acima do maior crédito do segmento, sem grupos, o estado é 'estruturar'", () => {
    const grupos = [200_000, 400_000].map((v, i) =>
      grupo({ codigo_grupo: `G${i}`, valor_medio_bem: v }),
    );
    const r = montarRadar(grupos, { ...filtro, credito: 5_000_000 });
    expect(r.total).toBe(0);
    expect(r.estado).toBe("estruturar");
  });

  test("até 30% acima do maior crédito ainda mostra resultados", () => {
    const r = montarRadar([grupo({ valor_medio_bem: 400_000 })], { ...filtro, credito: 550_000 });
    expect(r.estado).toBe("resultados");
  });

  test("abaixo dos créditos do segmento ou num vão da faixa, o estado é 'sem-ofertas'", () => {
    const grupos = [100_000, 1_000_000].map((v, i) =>
      grupo({ codigo_grupo: `G${i}`, valor_medio_bem: v }),
    );
    expect(montarRadar(grupos, { ...filtro, credito: 20_000 }).estado).toBe("sem-ofertas");
    expect(montarRadar(grupos, { ...filtro, credito: 400_000 }).estado).toBe("sem-ofertas");
  });

  test("segmento sem nenhum grupo não sugere estruturação", () => {
    expect(montarRadar([], { ...filtro, credito: 5_000_000 }).estado).toBe("sem-ofertas");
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

describe("radarIndisponivel", () => {
  test("preserva o pedido e não traz condições", () => {
    const r = radarIndisponivel({ ...filtro, credito: 2_500_000 });
    expect(r.estado).toBe("indisponivel");
    expect(r.credito).toBe(2_500_000);
    expect(r.condicoes).toEqual([]);
    expect(r.dataBase).toBeNull();
    expect(r.faixa.max).toBeGreaterThan(r.faixa.min);
  });

  test("sem crédito informado usa o valor de referência da categoria", () => {
    expect(radarIndisponivel(filtro).credito).toBeGreaterThan(0);
  });
});

describe("condicoesPublicas", () => {
  test("leva o estado da consulta", () => {
    expect(condicoesPublicas(montarRadar([grupo({})], filtro)).estado).toBe("resultados");
  });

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

describe("observacoesDe", () => {
  const condicao = (c: Partial<{ taxaAdm: number; ritmo: number; mesesRestantes: number }>) => ({
    mesesRestantes: 180,
    taxaAdm: 15,
    ritmo: 0.3,
    parcelaEstimada: 2000,
    ...c,
  });
  const linhas = (taxas: number[], ritmos: number[] = taxas.map(() => 0.3)) =>
    montarRadar(
      taxas.map((t, i) =>
        grupo({ codigo_grupo: `G${i}`, taxa_adm: t, ritmo_12m: ritmos[i] ?? null }),
      ),
      filtro,
    ).linhas;

  test("taxa abaixo da média só com diferença de 1 ponto ou mais", () => {
    expect(observacoesDe(linhas([14, 18, 22]), [condicao({ taxaAdm: 14 })])).toContainEqual({
      tipo: "taxa",
      menor: 14,
      media: 18,
    });
    expect(
      observacoesDe(linhas([17.5, 18, 18.5]), [condicao({ taxaAdm: 17.5 })]).map((o) => o.tipo),
    ).not.toContain("taxa");
  });

  test("sem grupos suficientes não compara com a média", () => {
    expect(observacoesDe(linhas([10, 30]), [condicao({ taxaAdm: 10 })])).toEqual([]);
  });

  test("contemplações acima da média só com folga de 25%", () => {
    const l = linhas([15, 15, 15], [0.2, 0.2, 0.8]);
    expect(observacoesDe(l, [condicao({ ritmo: 0.8 })])).toContainEqual({
      tipo: "contemplacoes",
      maior: 0.8,
      media: 0.4,
    });
    const iguais = linhas([15, 15, 15], [0.3, 0.3, 0.33]);
    expect(observacoesDe(iguais, [condicao({ ritmo: 0.33 })]).map((o) => o.tipo)).not.toContain(
      "contemplacoes",
    );
  });

  test("prazos só quando as opções diferem em 2 anos ou mais", () => {
    expect(
      observacoesDe([], [condicao({ mesesRestantes: 150 }), condicao({ mesesRestantes: 200 })]),
    ).toEqual([{ tipo: "prazos", menor: 150, maior: 200 }]);
    expect(
      observacoesDe([], [condicao({ mesesRestantes: 150 }), condicao({ mesesRestantes: 160 })]),
    ).toEqual([]);
  });

  test("o contrato público leva as observações", () => {
    expect(condicoesPublicas(montarRadar([grupo({})], filtro)).observacoes).toEqual([]);
  });
});

describe("panoramaDaFaixa", () => {
  const filtroPanorama = {
    segmento: "imoveis",
    credito: 300_000,
    fase: "novos",
    ordem: "parcela",
  } as const;
  const tres = [
    grupo({ codigo_grupo: "G1", taxa_adm: 18, meses_restantes: 180 }),
    grupo({ codigo_grupo: "G2", taxa_adm: 20, meses_restantes: 190 }),
    grupo({
      codigo_grupo: "G3",
      cnpj8: "22222222",
      nome_exibicao: "Adm B",
      taxa_adm: 22,
      meses_restantes: 170,
    }),
  ];

  test("resume a faixa só com agregados", () => {
    const p = panoramaDaFaixa(montarRadar(tres, filtroPanorama));
    expect(p).not.toBeNull();
    expect(p!.gruposAnalisados).toBe(3);
    expect(p!.taxaMedia).toBe(20);
    expect(p!.mesesRestantes).toEqual({ menor: 170, maior: 190 });
    expect(p!.parcela.menor).toBeLessThanOrEqual(p!.parcela.maior);
    expect(p!.dataBase).toBe("2026-09-01");
    expect(JSON.stringify(p)).not.toMatch(/Adm A|Adm B|G1|G2|G3|11111111|22222222|creditoMedio/);
  });

  test("com menos de 3 grupos não há panorama", () => {
    expect(panoramaDaFaixa(montarRadar(tres.slice(0, 2), filtroPanorama))).toBeNull();
  });

  test("sem taxa informada, a média fica nula", () => {
    const semTaxa = tres.map((g) => ({ ...g, taxa_adm: 0 }));
    expect(panoramaDaFaixa(montarRadar(semTaxa, filtroPanorama))?.taxaMedia ?? null).toBeNull();
  });

  test("com taxa em menos de 3 grupos, há panorama sem média e só com as opções que têm parcela", () => {
    const umaTaxa = [tres[0], { ...tres[1], taxa_adm: 0 }, { ...tres[2], taxa_adm: 0 }];
    const p = panoramaDaFaixa(montarRadar(umaTaxa, filtroPanorama));
    expect(p).not.toBeNull();
    expect(p!.taxaMedia).toBeNull();
    expect(p!.parcela).toEqual({ menor: 1966.67, maior: 1966.67 });
    expect(p!.mesesRestantes).toEqual({ menor: 180, maior: 180 });
  });

  test("fora de `resultados` não há panorama", () => {
    expect(panoramaDaFaixa(montarRadar([], filtroPanorama))).toBeNull();
  });
});
