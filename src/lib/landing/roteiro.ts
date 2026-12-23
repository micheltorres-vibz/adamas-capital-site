import { z } from "zod";

import { rastreamentoSchema } from "@/lib/leads/simulacao";
import { nomeValido, whatsappValido } from "@/lib/leads/whatsapp";
import { CREDITO_MAXIMO, ESCALAS, type Escala } from "@/lib/mercado/escalas";

/**
 * Roteiro da landing page de anúncios (/simulacao): as perguntas, as escalas e o
 * pedido que sai do navegador no fim. A tela e o servidor leem daqui.
 */

export const ENDPOINT_LANDING = "/api/simulacao/landing";

export type ObjetivoId = "imovel" | "veiculo" | "renda" | "lucro" | "garantia";

export const OBJETIVOS: ReadonlyArray<{
  id: ObjetivoId;
  titulo: string;
  apoio: string;
  /** Como o objetivo aparece no cadastro do lead e na carta ilustrativa. */
  resumo: string;
}> = [
  {
    id: "imovel",
    titulo: "Quero comprar ou construir um imóvel",
    apoio: "Casa, apartamento, terreno ou construção.",
    resumo: "Comprar ou construir um imóvel",
  },
  {
    id: "veiculo",
    titulo: "Quero comprar ou trocar meu veículo",
    apoio: "Carro, moto, caminhão ou renovação de frota.",
    resumo: "Comprar ou trocar de veículo",
  },
  {
    id: "renda",
    titulo: "Quero gerar renda com imóveis",
    apoio: "Investir em imóveis para receber aluguéis e ampliar meu patrimônio.",
    resumo: "Gerar renda com imóveis",
  },
  {
    id: "lucro",
    titulo: "Quero lucrar com consórcios",
    apoio: "Conhecer as possibilidades de ganho com a venda de cartas contempladas.",
    resumo: "Lucrar com consórcios",
  },
  {
    id: "garantia",
    titulo: "Quero usar meu imóvel para obter crédito",
    apoio: "Acessar recursos para investir, empreender ou reorganizar minha vida financeira.",
    resumo: "Usar o imóvel para obter crédito",
  },
];

export const PRAZOS = [
  { id: "agora", titulo: "O quanto antes", apoio: "Já quero começar." },
  { id: "6-12-meses", titulo: "Em 6 a 12 meses", apoio: "Estou me organizando." },
  { id: "mais-de-1-ano", titulo: "Em mais de 1 ano", apoio: "Planejo com calma." },
  { id: "pesquisando", titulo: "Ainda não sei", apoio: "Quero entender as opções antes." },
] as const;

export type PrazoId = (typeof PRAZOS)[number]["id"];

export const VEICULOS = [
  { id: "automoveis", nome: "Carro" },
  { id: "motocicletas", nome: "Moto" },
  { id: "pesados", nome: "Caminhão ou pesado" },
] as const;

export type VeiculoId = (typeof VEICULOS)[number]["id"];

/** Referências de interface, como em `escalas.ts`: não são limites nem oferta de crédito. */
export const ESCALA_MENSAL: Escala = {
  inicio: 300,
  padrao: 1_500,
  trechos: [
    { ate: 1_000, passo: 50 },
    { ate: 5_000, passo: 250 },
    { ate: 20_000, passo: 1_000 },
  ],
};

export const ESCALA_VALOR_DO_IMOVEL: Escala = {
  inicio: 100_000,
  padrao: 600_000,
  trechos: [
    { ate: 1_000_000, passo: 50_000 },
    { ate: 3_000_000, passo: 100_000 },
    { ate: 10_000_000, passo: 500_000 },
  ],
};

export const ESCALA_GARANTIA: Escala = {
  inicio: 50_000,
  padrao: 200_000,
  trechos: [
    { ate: 500_000, passo: 10_000 },
    { ate: 1_000_000, passo: 50_000 },
    { ate: 5_000_000, passo: 250_000 },
  ],
};

export const escalaDoCredito = (objetivo: ObjetivoId, veiculo: VeiculoId): Escala =>
  objetivo === "garantia" ? ESCALA_GARANTIA : ESCALAS[objetivo === "veiculo" ? veiculo : "imoveis"];

const ids = <T extends string>(lista: ReadonlyArray<{ id: T }>) =>
  lista.map((item) => item.id) as [T, ...T[]];

const comum = {
  /** Gerada no navegador; repetir o envio não duplica o lead. */
  ref: z.string().uuid(),
  nome: z.string().trim().max(120).refine(nomeValido, "Informe nome e sobrenome."),
  whatsapp: z.string().trim().max(40).refine(whatsappValido, "Informe o WhatsApp com DDD."),
  prazo: z.enum(ids(PRAZOS)),
  rastreamento: rastreamentoSchema,
};
const valor = z.number().int().positive().max(CREDITO_MAXIMO);

export const pedidoLandingSchema = z.discriminatedUnion("objetivo", [
  z.object({ ...comum, objetivo: z.literal("imovel"), credito: valor }),
  z.object({ ...comum, objetivo: z.literal("renda"), credito: valor }),
  z.object({
    ...comum,
    objetivo: z.literal("veiculo"),
    segmento: z.enum(ids(VEICULOS)),
    credito: valor,
  }),
  z.object({ ...comum, objetivo: z.literal("lucro"), mensal: valor }),
  z.object({ ...comum, objetivo: z.literal("garantia"), credito: valor, valorImovel: valor }),
]);

export type PedidoLanding = z.infer<typeof pedidoLandingSchema>;
export type RespostaLanding = { success: true; grupos: number | null };
