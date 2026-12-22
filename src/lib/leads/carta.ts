import { z } from "zod";

import { rastreamentoSchema } from "@/lib/leads/simulacao";
import { nomeValido, whatsappValido } from "@/lib/leads/whatsapp";

/**
 * Interesse numa carta contemplada. Do navegador vem só a Referência Adamas: os valores
 * que vão ao CRM são os do estoque, lidos no servidor.
 */

export const ENDPOINT_CARTA = "/api/carta/interesse";

const base = {
  /** Gerada no navegador; repetir o envio não duplica o lead. */
  ref: z.string().uuid(),
  carta: z.number().int().positive().max(2_147_483_647),
};

export const pedidoCartaSchema = z.union([
  z.object({
    ...base,
    nome: z.string().trim().max(120).refine(nomeValido, "Informe nome e sobrenome."),
    whatsapp: z.string().trim().max(40).refine(whatsappValido, "Informe o WhatsApp com DDD."),
    rastreamento: rastreamentoSchema,
  }),
  /** Quem já deixou o contato nesta sessão: a carta entra no lead que existe. */
  z.strictObject(base),
]);

export type PedidoCarta = z.infer<typeof pedidoCartaSchema>;
