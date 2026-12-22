import { createHmac, timingSafeEqual } from "node:crypto";

/** Pedido mais velho (ou adiantado) que isto é recusado: evita repetição de um pedido capturado. */
const TOLERANCIA_S = 300;

/**
 * Confere a assinatura das funções personalizadas do DM Champ (AI Studio → Custom Functions →
 * Request signing): HMAC-SHA256 de `<timestamp>.<corpo>`, em `X-Webhook-Signature: v1=<hex>`.
 */
export function assinaturaValida(
  segredo: string,
  cabecalhos: Headers,
  corpo: string,
  agora = Date.now(),
): boolean {
  const instante = cabecalhos.get("x-webhook-timestamp") ?? "";
  const recebida = cabecalhos.get("x-webhook-signature")?.match(/^v1=([0-9a-f]{64})$/i)?.[1];
  if (!recebida || !/^\d{10}$/.test(instante)) return false;
  if (Math.abs(agora / 1000 - Number(instante)) > TOLERANCIA_S) return false;
  const esperada = createHmac("sha256", segredo).update(`${instante}.${corpo}`).digest();
  return timingSafeEqual(esperada, Buffer.from(recebida, "hex"));
}
