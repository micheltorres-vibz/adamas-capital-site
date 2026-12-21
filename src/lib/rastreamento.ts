/**
 * UTMs e identificadores de clique dos anúncios. Chegam no link e ficam 90 dias no
 * navegador, para o lead que volta depois (mesmo padrão da LP integrada ao Attemics).
 * Só roda no navegador.
 */
export const CHAVES_RASTREAMENTO = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
] as const;

export type Rastreamento = Partial<Record<(typeof CHAVES_RASTREAMENTO)[number], string>>;

const CHAVE = "adamas_rastreamento";
const VALIDADE_MS = 90 * 864e5;

export function capturarRastreamento(): Rastreamento {
  const params = new URLSearchParams(location.search);
  const agora = Date.now();
  let salvo: Rastreamento & { t?: number } = {};
  try {
    salvo = JSON.parse(localStorage.getItem(CHAVE) || "{}");
  } catch {
    /* armazenamento indisponível */
  }
  if (!salvo.t || agora - salvo.t > VALIDADE_MS) salvo = {};
  const novo: Rastreamento = {};
  for (const k of CHAVES_RASTREAMENTO) {
    const v = params.get(k);
    if (v) novo[k] = v.slice(0, 200);
  }
  // Clique novo de anúncio substitui o anterior inteiro, para não misturar campanhas.
  const dados = Object.keys(novo).length ? { ...novo, t: agora } : salvo;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch {
    /* armazenamento indisponível */
  }
  const { t: _t, ...saida } = dados;
  return saida;
}
