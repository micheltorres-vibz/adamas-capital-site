/**
 * Lead do chat (DM Champ): o assistente envia nome e WhatsApp quando a pessoa os informa, e o
 * site registra pela mesma caixa de saída da simulação (docs/leads-e-attemics.md), com a
 * condição que o chat mostrou e a origem dela (administradora e grupo), que só vai ao CRM.
 */
import { createHash } from "node:crypto";

import { z } from "zod";

import { formatarParcela, formatarValor } from "@/lib/conteudo";
import { telefoneE164 } from "@/lib/leads/attemics.server";
import {
  dataHora,
  descreverCondicao,
  nomeCategoria,
  ORIGEM_LEAD,
  registrarLead,
} from "@/lib/leads/registro.server";
import { escolherParaOChat, lerSegmento, lerValor, type PedidoPrevia } from "@/lib/mercado/previa";
import { carregarGrupos } from "@/lib/mercado/supabase.server";

export const PONTO_CHAT = "Chat do site";

/** O modelo de linguagem manda número ou texto, e às vezes "" ou null no que não sabe. */
const texto = (maximo: number) =>
  z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) =>
      String(v ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maximo),
    );

export const pedidoChatSchema = z.object({
  nome: texto(120),
  whatsapp: texto(40),
  bem: texto(40),
  credito: texto(40),
  parcela: texto(40),
  prioridade: texto(20),
  resumo: texto(600),
  system: z.object({ contactId: z.string().min(1).max(200), test: z.boolean().optional() }),
});

export type PedidoChat = z.infer<typeof pedidoChatSchema>;

/**
 * DDD + número, com ou sem 55 na frente; de fora do Brasil, só com "+". Devolve no formato que o
 * resto do site usa, ou null.
 */
export function lerWhatsapp(valor: string): string | null {
  const digitos = valor.replace(/\D/g, "").replace(/^0+/, "");
  if (valor.trim().startsWith("+") && !digitos.startsWith("55")) {
    return digitos.length >= 8 && digitos.length <= 15 ? `+${digitos}` : null;
  }
  const nacional = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
  return /^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(nacional)
    ? `(${nacional.slice(0, 2)}) ${nacional.slice(2, -4)}-${nacional.slice(-4)}`
    : null;
}

/** A mesma pessoa na mesma conversa dá sempre a mesma referência: repetir não duplica o lead. */
export function referenciaDoChat(contactId: string, telefone: string) {
  const h = createHash("sha256").update(`dmchamp|${contactId}|${telefone}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

async function condicaoMostrada(pedido: PedidoPrevia) {
  try {
    return escolherParaOChat(await carregarGrupos(), pedido);
  } catch (erro) {
    // Sem os dados de mercado o lead vale do mesmo jeito.
    console.error("[chat] dados de mercado indisponíveis para o lead:", erro);
    return null;
  }
}

const PRIORIDADES: Record<string, string> = {
  parcela: "Menor parcela",
  ritmo: "Ritmo de contemplação",
};

export type RespostaChat = { registrado: boolean; orientacao: string };

const REGISTRADO: RespostaChat = {
  registrado: true,
  orientacao:
    "Agradeça pelo nome, diga que um especialista da Adamas Capital vai chamar no WhatsApp e lembre que dá para escolher o horário na agenda. Não prometa prazo de retorno e não peça mais dados.",
};

export async function registrarContatoDoChat(
  pedido: PedidoChat,
  origemPedido: string,
  agora = new Date(),
): Promise<RespostaChat> {
  const { nome, resumo } = pedido;
  if (!/\p{L}{2}/u.test(nome)) {
    return { registrado: false, orientacao: "Falta o nome. Pergunte como a pessoa se chama." };
  }
  const whatsapp = lerWhatsapp(pedido.whatsapp);
  if (!whatsapp) {
    return {
      registrado: false,
      orientacao: "O número parece incompleto. Peça para confirmar o WhatsApp com DDD.",
    };
  }
  // Aba "Testar" do DM Champ: responde como se tivesse registrado, sem criar lead.
  if (pedido.system.test) return REGISTRADO;

  const interesse: PedidoPrevia = {
    segmento: lerSegmento(pedido.bem),
    credito: lerValor(pedido.credito),
    parcela: lerValor(pedido.parcela),
    prioridade: pedido.prioridade === "ritmo" ? "ritmo" : "parcela",
  };
  const escolha = await condicaoMostrada(interesse);
  const credito = interesse.credito ?? escolha?.resultado.credito ?? null;
  const categoria = interesse.segmento ? nomeCategoria(interesse.segmento) : "";
  const condicao = escolha ? descreverCondicao({ ...escolha.linha, ...escolha.condicao }) : "";
  const ref = referenciaDoChat(pedido.system.contactId, telefoneE164(whatsapp));

  await registrarLead({
    ref,
    // O contato do DM Champ dura mais que a caixa (30 dias). Quem volta depois disso repete a `ref`,
    // e o sistema central tomaria a conversa nova por reenvio da antiga.
    referenciaCentral: crypto.randomUUID(),
    origemPedido,
    resumo: { origem: "chat", segmento: interesse.segmento, credito },
    funil: "chat-site",
    central: {
      nome,
      telefone: whatsapp,
      email: "",
      interesse: "adquirir-bem",
      mensagem:
        `Conversa no chat do site${categoria ? `: ${categoria.toLowerCase()}` : ""}${credito ? `, ${formatarValor(credito)}` : ""}. ${resumo}`.trim(),
      contexto: {
        origem: "chat",
        ferramenta: "chat-dm-champ",
        segmento: interesse.segmento,
        credito,
      },
      parcela: interesse.parcela,
      prioridade: Object.hasOwn(PRIORIDADES, pedido.prioridade) ? pedido.prioridade : null,
      condicaoReferencia: condicao || null,
      origem: "site",
      recebidoEm: agora.toISOString(),
    },
    attemics: {
      ref,
      nome,
      whatsapp,
      linhas: [
        ["WhatsApp", whatsapp],
        ["Origem", ORIGEM_LEAD],
        ["Ponto de conversão", PONTO_CHAT],
        ["Categoria", categoria],
        ["Crédito pretendido", credito ? formatarValor(credito) : ""],
        ["Parcela pretendida", interesse.parcela ? formatarParcela(interesse.parcela) : ""],
        ["Prioridade", PRIORIDADES[pedido.prioridade] ?? ""],
        ["Condição de referência", condicao],
        ["Grupos analisados", escolha ? String(escolha.resultado.total) : ""],
        ["Resumo da conversa", resumo],
        ["Referência da simulação", ref],
        ["Data/hora", dataHora(agora.toISOString())],
      ],
    },
  });
  return REGISTRADO;
}
