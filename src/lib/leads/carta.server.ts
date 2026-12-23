/**
 * Interesse em carta contemplada: vira lead na mesma caixa de saída da simulação
 * (docs/leads-e-attemics.md) ou, para quem já é lead, uma anotação no cartão existente.
 */
import { formatarReais, NOME_DO_TIPO, type Carta } from "@/lib/contempladas/cartas";
import { carregarCartas } from "@/lib/contempladas/estoque.server";
import { anotarInteresse, dataHora, ORIGEM_LEAD, registrarLead } from "@/lib/leads/registro.server";
import type { PedidoCarta } from "@/lib/leads/carta";

export const PONTO_CARTAS = "Cartas contempladas";

/** O pedido nunca é recusado pela situação da carta: quem atende é que precisa saber dela. */
async function procurarCarta(id: number): Promise<{ carta: Carta | null; situacao: string }> {
  try {
    const carta = (await carregarCartas()).find((c) => c.id === id) ?? null;
    if (!carta) return { carta, situacao: "Fora do estoque no momento do pedido" };
    return { carta, situacao: carta.situacao === "disponivel" ? "Disponível" : "Reservada" };
  } catch (erro) {
    console.error("[contempladas] estoque indisponível para o lead:", erro);
    return { carta: null, situacao: "Não confirmada (estoque indisponível no momento do pedido)" };
  }
}

function descreverCarta(id: number, carta: Carta | null) {
  if (!carta) return `Ref. ${id}`;
  return `Ref. ${id}, ${NOME_DO_TIPO[carta.tipo].toLowerCase()}, crédito de ${formatarReais(carta.credito)}, entrada de ${formatarReais(carta.entrada)}, ${carta.prazo} parcelas de ${formatarReais(carta.parcela)}`;
}

export type ResultadoCarta = { ok: true; novo: boolean } | { ok: false; motivo: "lead" | "limite" };

export async function registrarInteresseNaCarta(
  pedido: PedidoCarta,
  origemPedido: string,
  agora = new Date(),
): Promise<ResultadoCarta> {
  const { carta, situacao } = await procurarCarta(pedido.carta);
  const mensagem = `Interesse em carta contemplada: ${descreverCarta(pedido.carta, carta)}. Situação: ${situacao}.`;
  const dados = { referenciaAdamas: pedido.carta, situacao, carta };

  if (!("nome" in pedido)) {
    const resultado = await anotarInteresse(pedido.ref, mensagem, {
      evento: "interesse-carta",
      ...dados,
    });
    return resultado.ok ? { ok: true, novo: false } : resultado;
  }

  const rastreamento = Object.fromEntries(
    Object.entries(pedido.rastreamento).filter((e): e is [string, string] => Boolean(e[1])),
  );
  const novo = await registrarLead({
    ref: pedido.ref,
    origemPedido,
    resumo: { origem: "cartas-contempladas", carta: pedido.carta, credito: carta?.credito ?? null },
    funil: "cartas-contempladas",
    central: {
      nome: pedido.nome,
      telefone: pedido.whatsapp,
      email: "",
      interesse: "adquirir-bem",
      mensagem,
      contexto: {
        origem: "cartas-contempladas",
        ferramenta: "cartas-contempladas",
        assunto: "carta-contemplada",
        credito: carta?.credito,
      },
      cartaContemplada: dados,
      rastreamento,
      origem: "site",
      recebidoEm: agora.toISOString(),
    },
    attemics: {
      ref: pedido.ref,
      nome: pedido.nome,
      whatsapp: pedido.whatsapp,
      linhas: [
        ["WhatsApp", pedido.whatsapp],
        ["Origem", ORIGEM_LEAD],
        ["Ponto de conversão", PONTO_CARTAS],
        ["Ref. Adamas", String(pedido.carta)],
        ["Situação da carta", situacao],
        ["Tipo da carta", carta ? NOME_DO_TIPO[carta.tipo] : ""],
        ["Crédito pretendido", carta ? formatarReais(carta.credito) : ""],
        ["Entrada", carta ? formatarReais(carta.entrada) : ""],
        ["Parcelas", carta ? `${carta.prazo} de ${formatarReais(carta.parcela)}` : ""],
        ["Referência do pedido", pedido.ref],
        ...Object.entries(rastreamento),
        ["Data/hora", dataHora(agora.toISOString())],
      ],
    },
  });
  // `false`: o mesmo envio repetido depois de uma resposta perdida. O lead já está guardado.
  return { ok: true, novo };
}
