import { describe, expect, test } from "vitest";

import {
  ESCALAS,
  formatarCompacto,
  formatarDigitado,
  formatarNaFrase,
  lerValorDigitado,
  limitesDaEscala,
  paradasDaEscala,
  posicaoMaisProxima,
} from "./escalas";

describe("paradasDaEscala", () => {
  const imoveis = paradasDaEscala(ESCALAS.imoveis);

  test("imóveis vão de R$ 10 mil a R$ 10 milhões com passos progressivos", () => {
    expect(imoveis[0]).toBe(10_000);
    expect(imoveis.at(-1)).toBe(10_000_000);
    expect(imoveis).toContain(95_000);
    expect(imoveis).toContain(110_000);
    expect(imoveis).toContain(525_000);
    expect(imoveis).toContain(1_100_000);
    expect(imoveis).toContain(3_250_000);
    expect(imoveis).not.toContain(105_000);
    expect(imoveis).not.toContain(510_000);
  });

  test("os casos de teste da home são posições exatas do controle", () => {
    for (const v of [300_000, 500_000, 1_000_000, 2_500_000, 5_000_000]) {
      expect(imoveis).toContain(v);
    }
    expect(paradasDaEscala(ESCALAS.automoveis)).toContain(80_000);
    expect(paradasDaEscala(ESCALAS.motocicletas)).toContain(25_000);
  });

  test("toda escala é crescente e contém o próprio valor padrão", () => {
    for (const escala of Object.values(ESCALAS)) {
      const paradas = paradasDaEscala(escala);
      expect(paradas.every((v, i) => i === 0 || v > paradas[i - 1])).toBe(true);
      expect(paradas).toContain(escala.padrao);
      expect(paradas.at(-1)).toBe(limitesDaEscala(escala).max);
    }
  });
});

describe("posicaoMaisProxima", () => {
  const paradas = [10, 20, 30];
  test("acha a parada mais próxima e usa as pontas fora da escala", () => {
    expect(posicaoMaisProxima(paradas, 21)).toBe(1);
    expect(posicaoMaisProxima(paradas, 26)).toBe(2);
    expect(posicaoMaisProxima(paradas, 1)).toBe(0);
    expect(posicaoMaisProxima(paradas, 9_999)).toBe(2);
  });
});

describe("valor digitado", () => {
  test("lê só os dígitos", () => {
    expect(lerValorDigitado("R$ 1.234.567")).toBe(1_234_567);
    expect(lerValorDigitado("500000")).toBe(500_000);
    expect(lerValorDigitado("")).toBeNull();
    expect(lerValorDigitado("abc")).toBeNull();
  });

  test("formata em pt-BR", () => {
    expect(formatarDigitado(1_234_567)).toBe("1.234.567");
    expect(formatarCompacto(10_000)).toBe("R$ 10 mil");
    expect(formatarCompacto(10_000_000)).toBe("R$ 10 mi");
    expect(formatarCompacto(2_500_000)).toBe("R$ 2,5 mi");
  });
});

describe("formatarNaFrase", () => {
  const completo = (v: number) => `completo ${v}`;
  test("curto só quando exato", () => {
    expect(formatarNaFrase(500_000, completo)).toBe("R$ 500 mil");
    expect(formatarNaFrase(2_500_000, completo)).toBe("R$ 2,5 mi");
    expect(formatarNaFrase(1_250_000, completo)).toBe("completo 1250000");
    expect(formatarNaFrase(512_345, completo)).toBe("completo 512345");
  });
});
