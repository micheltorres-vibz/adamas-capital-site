/**
 * Lead da landing page de anúncios (/simulacao): mesma caixa de saída e mesmos destinos
 * da simulação da home (docs/leads-e-attemics.md), com funil próprio.
 */
import { formatarValor } from "@/lib/conteudo";
import { OBJETIVOS, PRAZOS, type PedidoLanding } from "@/lib/landing/roteiro";
import {
  dataHora,
  descreverCondicao,
  nomeCategoria,
  ORIGEM_LEAD,
  registrarLead,
} from "@/lib/leads/registro.server";
import { consultarParaAtendimento } from "@/lib/mercado/consulta.server";

export const PONTO_LANDING = "Landing page de simulação";

/** Tipo de bem no radar; `null` quando o objetivo não é comprar um bem por consórcio. */
function segmentoDe(pedido: PedidoLanding) {
  if (pedido.objetivo === "veiculo") return pedido.segmento;
  return pedido.objetivo === "imovel" || pedido.objetivo === "renda" ? "imoveis" : null;
}

export async function registrarLanding(
  pedido: PedidoLanding,
  origemPedido: string,
  agora = new Date(),
): Promise<{ novo: boolean; grupos: number | null }> {
  const objetivo = OBJETIVOS.find((o) => o.id === pedido.objetivo)!.resumo;
  const prazo = PRAZOS.find((p) => p.id === pedido.prazo)!.titulo;
  const segmento = segmentoDe(pedido);
  const credito = pedido.objetivo === "lucro" ? null : pedido.credito;
  const mensal = pedido.objetivo === "lucro" ? pedido.mensal : null;
  const valorImovel = pedido.objetivo === "garantia" ? pedido.valorImovel : null;

  // Falha de leitura vira `indisponivel` lá dentro: nunca derruba o lead.
  const consulta =
    segmento && credito
      ? await consultarParaAtendimento({ segmento, credito, fase: "novos", ordem: "taxa" })
      : null;
  const comDados = consulta !== null && consulta.publico.estado !== "indisponivel";
  const grupos = comDados ? consulta.publico.total : null;
  const oportunidades = comDados
    ? consulta.publico.condicoes.map((c, i) => ({ ...c, ...consulta.origens[i] }))
    : [];

  const valores = [
    credito && `crédito de ${formatarValor(credito)}`,
    mensal && `${formatarValor(mensal)} por mês`,
    valorImovel && `imóvel de ${formatarValor(valorImovel)}`,
  ].filter(Boolean);
  const mensagem = `Landing page de simulação: ${objetivo.toLowerCase()}${
    pedido.objetivo === "veiculo" ? ` (${nomeCategoria(pedido.segmento).toLowerCase()})` : ""
  }, ${valores.join(", ")}. Prazo: ${prazo.toLowerCase()}.`;
  const rastreamento = Object.fromEntries(
    Object.entries(pedido.rastreamento).filter((e): e is [string, string] => Boolean(e[1])),
  );

  const novo = await registrarLead({
    ref: pedido.ref,
    origemPedido,
    resumo: {
      origem: "landing-simulacao",
      objetivo: pedido.objetivo,
      credito,
      mensal,
      prazo: pedido.prazo,
    },
    funil: "landing-simulacao",
    central: {
      nome: pedido.nome,
      telefone: pedido.whatsapp,
      email: "",
      interesse:
        pedido.objetivo === "lucro"
          ? "rendimentos"
          : pedido.objetivo === "garantia"
            ? "operacao-estruturada"
            : "adquirir-bem",
      mensagem,
      contexto: {
        origem: "landing-simulacao",
        // O sistema central reconhece o produto home equity por este campo.
        ferramenta: pedido.objetivo === "garantia" ? "home-equity" : "landing-simulacao",
        assunto: pedido.objetivo,
        ...(segmento ? { segmento } : {}),
        ...(credito ? { credito } : {}),
      },
      ...(mensal ? { parcela: mensal } : {}),
      landing: {
        objetivo: pedido.objetivo,
        prazo: pedido.prazo,
        valorImovel,
        gruposAnalisados: grupos,
        oportunidades,
      },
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
        ["Ponto de conversão", PONTO_LANDING],
        ["Objetivo", objetivo],
        ["Categoria", segmento ? nomeCategoria(segmento) : ""],
        ["Crédito pretendido", credito ? formatarValor(credito) : ""],
        ["Investimento mensal", mensal ? formatarValor(mensal) : ""],
        ["Valor do imóvel", valorImovel ? formatarValor(valorImovel) : ""],
        ["Prazo", prazo],
        ["Grupos analisados", grupos === null ? "" : String(grupos)],
        [
          "Oportunidades selecionadas",
          oportunidades.map((c, i) => `${i + 1}) ${descreverCondicao(c)}`).join("\n"),
        ],
        ["Referência da simulação", pedido.ref],
        ...Object.entries(rastreamento),
        ["Data/hora", dataHora(agora.toISOString())],
      ],
    },
  });
  return { novo, grupos };
}
