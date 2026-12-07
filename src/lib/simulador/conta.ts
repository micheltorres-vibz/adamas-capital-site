/**
 * Conta do lance de consórcio. Portada de `adamas-capital/src/calculadora/conta.ts`
 * (sistema interno), junto com os testes; mantenha as duas cópias iguais.
 *
 * Taxa linear diluída no prazo, sem correção da carta, seguro nem parcela
 * reduzida. É estimativa e não substitui a simulação da administradora.
 */

/** Base sobre a qual o percentual de lance incide. */
export type BasePercentual = "credito" | "total_plano" | "saldo_devedor";

export type EntradaConta = {
  carta: number;
  prazo: number;
  mesAtual: number;
  parcelasPagas: number;
  taxaAdmPct: number;
  fundoReservaPct: number;
  lancePct: number;
  base: BasePercentual;
  /** Valor em reais que o cliente quer embutir; 0 = sem embutido. */
  embutido: number;
  tetoEmbutidoPct: number | null;
};

export type Conta = {
  totalPlano: number;
  parcela: number;
  mesesRestantes: number;
  saldoDevedor: number;
  lance: number;
  embutido: number;
  doBolso: number;
  cartaRecebida: number;
  saldoAposLance: number;
  parcelaReduzida: number;
  parcelasComPrazoEncurtado: number;
};

type Plano = { totalPlano: number; parcela: number; mesesRestantes: number; saldoDevedor: number };

const ok = (n: number) => Number.isFinite(n);

function planoDe(e: Omit<EntradaConta, "lancePct" | "embutido" | "tetoEmbutidoPct">): Plano | null {
  const { carta, prazo, mesAtual, parcelasPagas, taxaAdmPct, fundoReservaPct } = e;
  if (![carta, prazo, mesAtual, parcelasPagas, taxaAdmPct, fundoReservaPct].every(ok)) return null;
  if (carta <= 0 || prazo <= 0) return null;
  if (mesAtual < 0 || mesAtual > prazo - 1) return null;
  if (parcelasPagas < 0 || parcelasPagas > mesAtual) return null;
  if (taxaAdmPct < 0 || fundoReservaPct < 0) return null;

  const totalPlano = carta * (1 + (taxaAdmPct + fundoReservaPct) / 100);
  const mesesRestantes = prazo - mesAtual;
  if (parcelasPagas === 0) {
    return {
      totalPlano,
      parcela: totalPlano / mesesRestantes,
      mesesRestantes,
      saldoDevedor: totalPlano,
    };
  }
  const parcela = totalPlano / prazo;
  return {
    totalPlano,
    parcela,
    mesesRestantes,
    saldoDevedor: Math.max(0, totalPlano - parcelasPagas * parcela),
  };
}

/** Base em reais sobre a qual o percentual de lance incide. */
export function baseDoLance(
  e: Omit<EntradaConta, "lancePct" | "embutido" | "tetoEmbutidoPct">,
): number | null {
  const p = planoDe(e);
  if (!p) return null;
  if (e.base === "credito") return e.carta;
  if (e.base === "total_plano") return p.totalPlano;
  return p.saldoDevedor;
}

/** null quando a entrada não fecha: carta ou prazo não positivos, mesAtual fora de 0..prazo-1, parcelasPagas > mesAtual. */
export function calcularConta(e: EntradaConta): Conta | null {
  const p = planoDe(e);
  const baseReais = baseDoLance(e);
  if (!p || baseReais === null) return null;
  if (!ok(e.lancePct) || e.lancePct < 0 || !ok(e.embutido) || e.embutido < 0) return null;
  if (e.tetoEmbutidoPct !== null && (!ok(e.tetoEmbutidoPct) || e.tetoEmbutidoPct < 0)) return null;

  const lance = Math.min((baseReais * e.lancePct) / 100, p.saldoDevedor);
  const teto = e.tetoEmbutidoPct === null ? Infinity : (e.carta * e.tetoEmbutidoPct) / 100;
  const embutido = Math.min(e.embutido, teto, lance, e.carta);
  const saldoAposLance = p.saldoDevedor - lance;
  return {
    ...p,
    lance,
    embutido,
    doBolso: lance - embutido,
    cartaRecebida: e.carta - embutido,
    saldoAposLance,
    parcelaReduzida: saldoAposLance / p.mesesRestantes,
    parcelasComPrazoEncurtado: Math.max(0, Math.ceil(saldoAposLance / p.parcela - 1e-9)) + 0, // + 0 evita -0
  };
}

/** assembleias na data-base + meses inteiros entre a data-base e hoje. */
export function mesAtualHoje(assembleias: number, dataBase: string, hoje: Date): number {
  const [a, m, d] = dataBase.slice(0, 10).split("-").map(Number);
  if (![a, m, d].every(Number.isFinite) || m < 1 || m > 12 || d < 1 || d > 31) return assembleias;
  let meses = (hoje.getUTCFullYear() - a) * 12 + (hoje.getUTCMonth() + 1 - m);
  if (hoje.getUTCDate() < d) meses -= 1;
  return assembleias + Math.max(0, meses);
}
