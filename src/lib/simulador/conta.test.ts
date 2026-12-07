import { describe, expect, test } from "vitest";
import { calcularConta, mesAtualHoje, type EntradaConta } from "./conta";

const base: EntradaConta = {
  carta: 300000,
  prazo: 200,
  mesAtual: 40,
  parcelasPagas: 0,
  taxaAdmPct: 20,
  fundoReservaPct: 0,
  lancePct: 30,
  base: "credito",
  embutido: 0,
  tetoEmbutidoPct: null,
};

describe("calcularConta", () => {
  test("cota nova deve o plano inteiro nos meses restantes", () => {
    const c = calcularConta({ ...base, parcelasPagas: 0 })!;
    expect(c).toMatchObject({
      totalPlano: 360000,
      mesesRestantes: 160,
      parcela: 2250,
      saldoDevedor: 360000,
      lance: 90000,
      doBolso: 90000,
      cartaRecebida: 300000,
      saldoAposLance: 270000,
      parcelaReduzida: 1687.5,
      parcelasComPrazoEncurtado: 120,
    });
  });
  test("cota em andamento abate as parcelas pagas", () => {
    const c = calcularConta({ ...base, parcelasPagas: 40 })!;
    expect(c).toMatchObject({
      parcela: 1800,
      saldoDevedor: 288000,
      saldoAposLance: 198000,
      parcelaReduzida: 1237.5,
      parcelasComPrazoEncurtado: 110,
    });
  });
  test("fundo de reserva entra no total", () => {
    expect(calcularConta({ ...base, parcelasPagas: 0, fundoReservaPct: 2 })!.totalPlano).toBe(
      366000,
    );
  });
  test("embutido respeita o teto e o lance", () => {
    expect(
      calcularConta({ ...base, parcelasPagas: 0, embutido: 80000, tetoEmbutidoPct: 25 })!,
    ).toMatchObject({ embutido: 75000, doBolso: 15000, cartaRecebida: 225000 });
    expect(
      calcularConta({
        ...base,
        parcelasPagas: 0,
        lancePct: 10,
        embutido: 80000,
        tetoEmbutidoPct: 50,
      })!,
    ).toMatchObject({ lance: 30000, embutido: 30000, doBolso: 0, cartaRecebida: 270000 });
    expect(
      calcularConta({ ...base, parcelasPagas: 0, embutido: 80000, tetoEmbutidoPct: null })!
        .embutido,
    ).toBe(80000);
    expect(
      calcularConta({ ...base, parcelasPagas: 0, embutido: 80000, tetoEmbutidoPct: 0 })!.embutido,
    ).toBe(0);
  });
  test("embutido nunca passa da carta", () => {
    const grande = {
      ...base,
      parcelasPagas: 0,
      base: "total_plano" as const,
      lancePct: 100,
      embutido: 360000,
    };
    for (const teto of [null, 150])
      expect(calcularConta({ ...grande, tetoEmbutidoPct: teto })!).toMatchObject({
        embutido: 300000,
        cartaRecebida: 0,
        doBolso: 60000,
      });
  });
  test("base do percentual", () => {
    expect(calcularConta({ ...base, parcelasPagas: 40, base: "saldo_devedor" })!.lance).toBe(86400);
    expect(calcularConta({ ...base, parcelasPagas: 40, base: "total_plano" })!.lance).toBe(108000);
  });
  test("lance maior que o saldo é limitado ao saldo", () => {
    const c = calcularConta({ ...base, parcelasPagas: 40, lancePct: 100 })!;
    expect(c).toMatchObject({
      lance: 288000,
      saldoAposLance: 0,
      parcelaReduzida: 0,
      parcelasComPrazoEncurtado: 0,
    });
  });
  test("entrada que não fecha devolve null", () => {
    for (const ruim of [
      { prazo: 0 },
      { carta: 0 },
      { mesAtual: 200 },
      { mesAtual: 250 },
      { parcelasPagas: 41 },
      { carta: NaN },
    ])
      expect(calcularConta({ ...base, parcelasPagas: 0, ...ruim })).toBeNull();
  });
});

describe("mesAtualHoje", () => {
  test("mês atual corrigido pela defasagem", () => {
    expect(mesAtualHoje(37, "2026-09-01", new Date("2026-12-02T12:00:00Z"))).toBe(40);
    expect(mesAtualHoje(37, "2026-12-01", new Date("2026-12-02T12:00:00Z"))).toBe(37);
  });
  test("data-base inválida devolve as assembleias sem NaN", () => {
    expect(mesAtualHoje(37, "lixo", new Date("2026-12-02T12:00:00Z"))).toBe(37);
  });
});
