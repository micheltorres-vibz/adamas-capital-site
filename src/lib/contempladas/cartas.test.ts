import { describe, expect, test } from "vitest";

import {
  FILTRO_DE_CARTAS_PADRAO,
  filtrarCartas,
  filtroDeCartasSchema,
  formatarReais,
  type Carta,
} from "@/lib/contempladas/cartas";

const carta = (id: number, dados: Partial<Carta> = {}): Carta => ({
  id,
  tipo: "imovel",
  credito: 100_000,
  entrada: 49_000,
  parcela: 900,
  prazo: 150,
  situacao: "disponivel",
  ...dados,
});
const ids = (cartas: Carta[]) => cartas.map((c) => c.id);
const semEspacos = (texto: string) => texto.replace(/\s/g, " ");

describe("formatarReais", () => {
  test("mostra os centavos que existem e não inventa os que não existem", () => {
    expect(semEspacos(formatarReais(6_037_000))).toBe("R$ 6.037.000");
    expect(semEspacos(formatarReais(13_709.5))).toBe("R$ 13.709,50");
    expect(semEspacos(formatarReais(6_484.9))).toBe("R$ 6.484,90");
  });
});

describe("filtrarCartas", () => {
  test("disponíveis vêm antes das reservadas, mesmo as de maior crédito", () => {
    const lista = [
      carta(1, { credito: 6_000_000, situacao: "reservada" }),
      carta(2, { credito: 80_000 }),
      carta(3, { credito: 90_000 }),
    ];
    expect(ids(filtrarCartas(lista, FILTRO_DE_CARTAS_PADRAO))).toEqual([3, 2, 1]);
    expect(ids(filtrarCartas(lista, { ...FILTRO_DE_CARTAS_PADRAO, reservadas: "nao" }))).toEqual([
      3, 2,
    ]);
  });

  test("combina tipo, faixa de crédito, entrada e parcela, com limites inclusivos", () => {
    const lista = [
      carta(1, { credito: 50_000, entrada: 25_000, parcela: 750 }),
      carta(2, { credito: 50_000, entrada: 25_000.5, parcela: 750 }),
      carta(3, { credito: 50_000, entrada: 25_000, parcela: 750.01 }),
      carta(4, { credito: 49_999, entrada: 25_000, parcela: 750 }),
      carta(5, { credito: 50_000, entrada: 25_000, parcela: 750, tipo: "veiculo" }),
    ];
    const filtro = {
      ...FILTRO_DE_CARTAS_PADRAO,
      tipo: "imovel",
      credito: "50-100",
      entrada: "25",
      parcela: "750",
    } as const;
    expect(ids(filtrarCartas(lista, filtro))).toEqual([1]);
  });

  test("ordena pelo pedido, com desempate estável, sem mexer na lista original", () => {
    const lista = [carta(3, { parcela: 500 }), carta(1), carta(2, { entrada: 10_000 })];
    expect(
      ids(filtrarCartas(lista, { ...FILTRO_DE_CARTAS_PADRAO, ordem: "menor-parcela" })),
    ).toEqual([3, 1, 2]);
    expect(
      ids(filtrarCartas(lista, { ...FILTRO_DE_CARTAS_PADRAO, ordem: "menor-entrada" })),
    ).toEqual([2, 1, 3]);
    expect(ids(lista)).toEqual([3, 1, 2]);
  });
});

describe("filtro do endereço", () => {
  test("valor desconhecido ou ausente cai no padrão", () => {
    expect(filtroDeCartasSchema.parse({})).toEqual(FILTRO_DE_CARTAS_PADRAO);
    expect(filtroDeCartasSchema.parse({ tipo: "barco", credito: 7, reservadas: true })).toEqual(
      FILTRO_DE_CARTAS_PADRAO,
    );
  });

  test("aceita o número que o roteador já converteu", () => {
    expect(filtroDeCartasSchema.parse({ entrada: 50, parcela: 1000 })).toMatchObject({
      entrada: "50",
      parcela: "1000",
    });
  });
});
