import type { SegmentoId } from "@/lib/mercado/radar";

/**
 * Escalas do controle de valor da busca de consórcios. São referências de
 * INTERFACE, não limites de crédito nem garantia de disponibilidade: o
 * visitante pode digitar qualquer valor até `CREDITO_MAXIMO`, e quem decide se
 * há condições é o radar, com os dados do sistema interno.
 *
 * Imóveis seguem a referência do briefing da home (etapa 01). As demais foram
 * calibradas pelos créditos médios de `v_site_grupos` em 21/12/2026 (95% dos
 * grupos ficam abaixo de: carros R$ 146 mil, motos R$ 50 mil, pesados
 * R$ 385 mil, serviços R$ 34 mil, outros bens R$ 10 mil) com folga para cima.
 */

/** Teto técnico de um valor digitado; acima disso, só atendimento direto. */
export const CREDITO_MAXIMO = 50_000_000;

type Trecho = {
  /** Fim do trecho, inclusive. */
  ate: number;
  passo: number;
};

export type Escala = {
  inicio: number;
  trechos: readonly Trecho[];
  /** Valor sugerido ao escolher a categoria. */
  padrao: number;
};

export const ESCALAS: Record<SegmentoId, Escala> = {
  imoveis: {
    inicio: 10_000,
    padrao: 500_000,
    trechos: [
      { ate: 100_000, passo: 5_000 },
      { ate: 500_000, passo: 10_000 },
      { ate: 1_000_000, passo: 25_000 },
      { ate: 3_000_000, passo: 100_000 },
      { ate: 10_000_000, passo: 250_000 },
    ],
  },
  automoveis: {
    inicio: 20_000,
    padrao: 80_000,
    trechos: [
      { ate: 100_000, passo: 2_500 },
      { ate: 300_000, passo: 10_000 },
      { ate: 1_000_000, passo: 50_000 },
    ],
  },
  motocicletas: {
    inicio: 5_000,
    padrao: 25_000,
    trechos: [
      { ate: 30_000, passo: 1_000 },
      { ate: 100_000, passo: 5_000 },
      { ate: 200_000, passo: 10_000 },
    ],
  },
  pesados: {
    inicio: 50_000,
    padrao: 300_000,
    trechos: [
      { ate: 500_000, passo: 10_000 },
      { ate: 1_000_000, passo: 25_000 },
      { ate: 5_000_000, passo: 100_000 },
    ],
  },
  servicos: {
    inicio: 5_000,
    padrao: 20_000,
    trechos: [
      { ate: 50_000, passo: 1_000 },
      { ate: 200_000, passo: 5_000 },
    ],
  },
  "outros-bens": {
    inicio: 5_000,
    padrao: 10_000,
    trechos: [
      { ate: 50_000, passo: 1_000 },
      { ate: 200_000, passo: 5_000 },
    ],
  },
};

/** Todas as posições do controle, em ordem crescente. */
export function paradasDaEscala(escala: Escala): number[] {
  const paradas = [escala.inicio];
  let atual = escala.inicio;
  for (const trecho of escala.trechos) {
    while (atual + trecho.passo <= trecho.ate) {
      atual += trecho.passo;
      paradas.push(atual);
    }
  }
  return paradas;
}

/** Posição do controle mais próxima de um valor (as pontas para valores fora da escala). */
export function posicaoMaisProxima(paradas: readonly number[], valor: number): number {
  let melhor = 0;
  for (let i = 1; i < paradas.length; i++) {
    if (Math.abs(paradas[i] - valor) < Math.abs(paradas[melhor] - valor)) melhor = i;
  }
  return melhor;
}

export function limitesDaEscala(escala: Escala) {
  return { min: escala.inicio, max: escala.trechos[escala.trechos.length - 1].ate };
}

/** "1.234.567" ou "R$ 1.234.567" → 1234567. Só dígitos contam; vazio → null. */
export function lerValorDigitado(texto: string): number | null {
  const digitos = texto.replace(/\D/g, "");
  return digitos === "" ? null : Number(digitos);
}

const milhares = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** 1234567 → "1.234.567" (sem o símbolo; o campo mostra "R$" à parte). */
export function formatarDigitado(valor: number): string {
  return milhares.format(valor);
}

const compacto = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Rótulo curto das pontas do controle: "R$ 10 mil", "R$ 10 mi". */
export function formatarCompacto(valor: number): string {
  if (valor >= 1_000_000) return `R$ ${compacto.format(valor / 1_000_000)} mi`;
  if (valor >= 1_000) return `R$ ${compacto.format(valor / 1_000)} mil`;
  return `R$ ${compacto.format(valor)}`;
}

/**
 * Valor por extenso curto quando é exato ("R$ 500 mil", "R$ 2,5 mi"); senão, o
 * valor completo. Para frases como "uma aquisição de R$ 500 mil".
 */
export function formatarNaFrase(valor: number, completo: (v: number) => string): string {
  if (valor >= 1_000_000 ? valor % 100_000 === 0 : valor >= 1_000 && valor % 1_000 === 0) {
    return formatarCompacto(valor);
  }
  return completo(valor);
}
