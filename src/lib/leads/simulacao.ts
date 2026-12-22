import { z } from "zod";

import { CHAVES_RASTREAMENTO } from "@/lib/rastreamento";
import { FASES, ORDENS, SEGMENTOS } from "@/lib/mercado/radar";
import { nomeValido, whatsappValido } from "@/lib/leads/whatsapp";

/**
 * Pedido de registro de uma simulação da home. Só sai do navegador quando o
 * visitante envia o formulário: nada de dado pessoal no preenchimento parcial.
 * Grupos analisados e oportunidades não vêm do navegador: o servidor refaz a
 * consulta (com o mesmo cache) e registra o que o motor encontrou.
 */

export const ENDPOINT_SIMULACAO = "/api/simulacao";
export const ENDPOINT_INTERESSE = "/api/simulacao/interesse";

/** Teto do valor que o lead aceita: a busca deixa digitar até 10 dígitos. */
export const CREDITO_MAXIMO_LEAD = 9_999_999_999;

const ids = <T extends string>(lista: ReadonlyArray<{ id: T }>) =>
  lista.map((item) => item.id) as [T, ...T[]];

export const rastreamentoSchema = z
  .object(
    Object.fromEntries(
      CHAVES_RASTREAMENTO.map((k) => [k, z.string().trim().max(200).optional()]),
    ) as Record<(typeof CHAVES_RASTREAMENTO)[number], z.ZodOptional<z.ZodString>>,
  )
  .partial()
  .default({});

export const filtroSimulacaoSchema = z.object({
  segmento: z.enum(ids(SEGMENTOS)),
  credito: z.number().int().positive().max(CREDITO_MAXIMO_LEAD),
  fase: z.enum(ids(FASES)).default("novos"),
  ordem: z.enum(ids(ORDENS)).default("taxa"),
});

export type FiltroSimulacao = z.infer<typeof filtroSimulacaoSchema>;

export const pedidoSimulacaoSchema = z.object({
  /** Gerada no navegador ao abrir a etapa 2; repetir o envio não duplica o lead. */
  ref: z.string().uuid(),
  nome: z.string().trim().max(120).refine(nomeValido, "Informe nome e sobrenome."),
  whatsapp: z.string().trim().max(40).refine(whatsappValido, "Informe o WhatsApp com DDD."),
  filtro: filtroSimulacaoSchema,
  rastreamento: rastreamentoSchema,
});

export type PedidoSimulacao = z.infer<typeof pedidoSimulacaoSchema>;

export const pedidoInteresseSchema = z.object({
  ref: z.string().uuid(),
  filtro: filtroSimulacaoSchema,
  /** Posição da condição na lista que o radar mostrou (o servidor refaz a consulta). */
  condicao: z.number().int().min(0).max(9),
});

export type PedidoInteresse = z.infer<typeof pedidoInteresseSchema>;

/** Guardado na sessão do navegador para o radar não pedir o contato de novo. */
export const CHAVE_SESSAO_LEAD = "adamas_simulacao";
export type LeadDaSessao = { ref: string; primeiroNome: string };
