import { z } from "zod";

import { CAMINHOS, INTERESSE_OUTRO } from "@/lib/conteudo";

const INTERESSES: [string, ...string[]] = [INTERESSE_OUTRO, ...CAMINHOS.map((c) => c.id)];

/**
 * De onde veio o contato e o que o visitante já informou, para o atendimento não
 * perguntar de novo. Tudo opcional: o formulário funciona sem simulação.
 */
export const contextoSchema = z.object({
  /** Página ou bloco de entrada, ex.: "home". */
  origem: z.string().trim().max(60).optional(),
  /** Ferramenta usada, ex.: "radar", "home-equity". */
  ferramenta: z.string().trim().max(60).optional(),
  /** Assunto, ex.: "condicao", "estruturacao", "dados-indisponiveis". */
  assunto: z.string().trim().max(60).optional(),
  segmento: z.string().trim().max(40).optional(),
  credito: z.number().positive().max(1_000_000_000).optional(),
});

export type ContextoContato = z.infer<typeof contextoSchema>;

export const contatoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o seu nome.").max(120),
  telefone: z
    .string()
    .trim()
    .max(40, "Informe um só telefone, com DDD.")
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um telefone com DDD."),
  email: z.string().trim().max(160).email("Informe um e-mail válido.").or(z.literal("")),
  interesse: z.enum(INTERESSES),
  mensagem: z.string().trim().max(2000),
  contexto: contextoSchema.optional(),
});

export type Contato = z.infer<typeof contatoSchema>;
