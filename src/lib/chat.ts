/**
 * Chat do DM Champ (balão flutuante, em todas as páginas).
 *
 * O widget só grava cookie e localStorage depois que o visitante se identifica ou
 * escreve no chat; por isso carrega sem depender do aviso de cookies. Aparência,
 * textos e agente se configuram no painel do DM Champ, não aqui.
 *
 * Sem `VITE_DMCHAMP_WIDGET_URL` (desenvolvimento, por padrão) nada é carregado,
 * para não misturar conversas de teste com as reais. Ver docs/chat-dm-champ.md.
 */

const URL_BRUTA = ((import.meta.env.VITE_DMCHAMP_WIDGET_URL as string | undefined) ?? "").trim();

/** Só o endereço oficial do widget vira script na página. */
export const CHAT_URL =
  /^https:\/\/api\.dmchamp\.com\/v1\/chat-widget\/[\w-]+(\?agent=[\w-]+)?$/.test(URL_BRUTA)
    ? URL_BRUTA
    : "";
