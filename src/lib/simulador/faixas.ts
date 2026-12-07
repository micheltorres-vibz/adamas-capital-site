/**
 * Faixas e valores iniciais do simulador de lance. PROVISÓRIOS: escolhidos para
 * a primeira versão, sem base nas regras das administradoras credenciadas.
 * Quando o site ler os dados do `adamas-capital`, taxa, carta e prazo típicos
 * passam a vir de lá.
 */
export const FAIXAS_LANCE = {
  carta: { min: 50_000, max: 1_500_000, passo: 10_000, padrao: 300_000 },
  prazo: { min: 60, max: 240, passo: 12, padrao: 180 },
  parcelasPagas: { min: 1, padrao: 24 },
  lancePct: { min: 0, max: 80, passo: 1, padrao: 30 },
  /** O limite do lance embutido varia por administradora; 30% é só o teto do controle. */
  embutidoPct: { min: 1, max: 30, passo: 1, padrao: 10 },
  taxaAdmPct: { min: 10, max: 30, passo: 0.5, padrao: 20 },
  fundoReservaPct: { min: 0, max: 5, passo: 0.5, padrao: 0 },
} as const;
