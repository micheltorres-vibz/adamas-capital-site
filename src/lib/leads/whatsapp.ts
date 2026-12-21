/**
 * Nome e WhatsApp: máscara e validação no mesmo padrão da LP integrada ao Attemics
 * (`../opadredoconsorcio/src/lib/lead.ts`), para os cadastros chegarem iguais.
 */

/** Nome e sobrenome. */
export const nomeValido = (v: string) => v.trim().split(/\s+/).filter(Boolean).length >= 2;

/** DDD + número; quem mora fora digita com + e o código do país. */
export const whatsappValido = (v: string) => v.replace(/\D/g, "").length >= 10;

/** "11900000001" → "(11) 90000-0001". Números começando com + ficam livres. */
export function mascararWhatsapp(valor: string) {
  if (valor.trim().startsWith("+")) return valor.replace(/[^\d+\s()-]/g, "");
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length > 10) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length > 2) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return d;
}

/** "(11) 90000-0001" → "+5511900000001". */
export function whatsappE164(whatsapp: string) {
  const digitos = whatsapp.replace(/\D/g, "");
  return whatsapp.trim().startsWith("+") ? `+${digitos}` : `+55${digitos}`;
}
