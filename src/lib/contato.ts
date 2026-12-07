import { z } from "zod";

import { CAMINHOS, INTERESSE_OUTRO } from "@/lib/conteudo";

const INTERESSES: [string, ...string[]] = [INTERESSE_OUTRO, ...CAMINHOS.map((c) => c.id)];

export const contatoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o seu nome.").max(120),
  telefone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Informe um telefone com DDD."),
  email: z.string().trim().max(160).email("Informe um e-mail válido.").or(z.literal("")),
  interesse: z.enum(INTERESSES),
  mensagem: z.string().trim().max(2000),
});

export type Contato = z.infer<typeof contatoSchema>;
