/**
 * Prévia para o assistente do chat (DM Champ): UMA condição real, com crédito, parcela
 * estimada e no máximo um destaque que os dados sustentem. O resto fica para a reunião,
 * e o que falta vai listado em `reservadoParaReuniao`, para o assistente saber o que
 * oferecer sem inventar. Mostra menos do que o radar público; nunca mais.
 */

import {
  CREDITO_MAXIMO,
  ESCALAS,
  formatarDigitado,
  formatarNaFrase,
  paradasDaEscala,
} from "@/lib/mercado/escalas";
import {
  montarRadar,
  observacoesDe,
  SEGMENTOS,
  selecionarCondicoes,
  type CondicaoPublica,
  type FaseId,
  type GrupoSite,
  type LinhaRadar,
  type OrdemId,
  type ResultadoRadar,
  type SegmentoId,
} from "@/lib/mercado/radar";

export type PedidoPrevia = {
  segmento: SegmentoId | null;
  credito: number | null;
  /** Quanto a pessoa pode pagar por mês. Com `credito`, só confere se cabe. */
  parcela: number | null;
  prioridade: "parcela" | "ritmo";
};

export type Previa =
  | { situacao: "falta-dado"; orientacao: string }
  | { situacao: "sem-previa" | "indisponivel" | "operacao-personalizada"; orientacao: string }
  | {
      situacao: "ok";
      bem: string;
      credito: string;
      parcelaEstimada: string;
      cabeNoOrcamento: boolean | null;
      gruposAnalisados: number;
      destaque: string | null;
      ressalva: string;
      soSePerguntarem: { prazoRestante: string };
      reservadoParaReuniao: string[];
    };

const reais = (valor: number) => `R$ ${formatarDigitado(valor)}`;

/**
 * "300000", "R$ 300.000,00", "300 mil" ou "1,5 milhão" → número. O valor vem de um modelo
 * de linguagem, que às vezes repete o jeito como a pessoa escreveu.
 */
export function lerValor(texto: string | null): number | null {
  const m = (texto ?? "")
    .toLowerCase()
    .match(
      /^\s*(?:r\$)?\s*(\d[\d.,]*)\s*(mil|k|mi|milh(?:ão|ao|ões|oes))?(?:\s*(?:reais|por mês))?\s*$/,
    );
  if (!m) return null;
  const decimal = m[1].match(/^(.*)[.,](\d{1,2})$/);
  const inteiro = (decimal ? decimal[1] : m[1]).replace(/\D/g, "");
  const base = Number(`${inteiro || "0"}.${decimal ? decimal[2] : "0"}`);
  const fator = !m[2] ? 1 : m[2] === "mil" || m[2] === "k" ? 1_000 : 1_000_000;
  const valor = Math.round(base * fator);
  return valor > 0 && valor <= CREDITO_MAXIMO ? valor : null;
}

const APELIDOS: [RegExp, SegmentoId][] = [
  [/^(imove|casa|apart|terreno)/, "imoveis"],
  [/^(moto)/, "motocicletas"],
  [/^(auto|carro|veiculo)/, "automoveis"],
  [/^(pesado|caminh|onibus|trator|maquina)/, "pesados"],
  [/^(servico)/, "servicos"],
  [/^(outro)/, "outros-bens"],
];

export function lerSegmento(texto: string | null): SegmentoId | null {
  const limpo = (texto ?? "").trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return APELIDOS.find(([padrao]) => padrao.test(limpo))?.[1] ?? null;
}

type CondicaoComParcela = CondicaoPublica & { parcelaEstimada: number };
/** `linha` traz administradora e grupo: só para o servidor (CRM), nunca para o chat. */
type Escolha = { resultado: ResultadoRadar; condicao: CondicaoComParcela; linha: LinhaRadar };

function escolher(resultado: ResultadoRadar, limite: number | null): Escolha | null {
  for (const { condicao, linha } of selecionarCondicoes(resultado)) {
    const { parcelaEstimada } = condicao;
    if (parcelaEstimada === null || (limite !== null && parcelaEstimada > limite)) continue;
    return { resultado, condicao: { ...condicao, parcelaEstimada }, linha };
  }
  return null;
}

/** Grupos novos primeiro; os demais só quando não há novo que atenda. */
const FASES_EM_ORDEM: FaseId[] = ["novos", "todos"];

function porCredito(
  grupos: GrupoSite[],
  segmento: SegmentoId,
  credito: number,
  ordem: OrdemId,
): Escolha | null {
  for (const fase of FASES_EM_ORDEM) {
    const escolha = escolher(montarRadar(grupos, { segmento, credito, fase, ordem }), null);
    if (escolha) return escolha;
  }
  return null;
}

/**
 * Maior crédito da escala em que alguma condição cabe no orçamento. Não inverte a conta da
 * parcela: refaz a consulta normal em cada valor da escala, do maior para o menor.
 */
function porParcela(
  grupos: GrupoSite[],
  segmento: SegmentoId,
  limite: number,
  ordem: OrdemId,
): Escolha | null {
  const paradas = paradasDaEscala(ESCALAS[segmento]).reverse();
  for (const fase of FASES_EM_ORDEM) {
    for (const credito of paradas) {
      const filtro = { segmento, credito, fase };
      const menor = escolher(montarRadar(grupos, { ...filtro, ordem: "parcela" }), limite);
      if (!menor) continue;
      return (
        (ordem === "parcela"
          ? null
          : escolher(montarRadar(grupos, { ...filtro, ordem }), limite)) ?? menor
      );
    }
  }
  return null;
}

/** Um fato só, conferido contra a média da faixa; sem fato, `null`. */
function destaqueDe({ resultado, condicao }: Escolha, prioridade: PedidoPrevia["prioridade"]) {
  const fatos = observacoesDe(resultado.linhas, [condicao]);
  const taxa = fatos.some((f) => f.tipo === "taxa")
    ? "A taxa de administração desta opção está abaixo da média dos grupos analisados nessa faixa."
    : null;
  const ritmo = fatos.some((f) => f.tipo === "contemplacoes")
    ? "Nos últimos 12 meses, este grupo contemplou acima da média dos grupos analisados nessa faixa. É histórico, não previsão."
    : null;
  return prioridade === "ritmo" ? (ritmo ?? taxa) : (taxa ?? ritmo);
}

/** A condição que o chat mostra para o pedido, com a origem dela. Também vai no lead. */
export function escolherParaOChat(grupos: GrupoSite[], pedido: PedidoPrevia): Escolha | null {
  const { segmento, credito, parcela, prioridade } = pedido;
  if (!segmento) return null;
  if (credito !== null) return porCredito(grupos, segmento, credito, prioridade);
  return parcela === null ? null : porParcela(grupos, segmento, parcela, prioridade);
}

export function montarPrevia(grupos: GrupoSite[], pedido: PedidoPrevia): Previa {
  const { segmento, credito, parcela, prioridade } = pedido;
  if (!segmento) {
    return { situacao: "falta-dado", orientacao: "Pergunte o que a pessoa quer comprar." };
  }
  if (credito === null && parcela === null) {
    return {
      situacao: "falta-dado",
      orientacao: "Pergunte o valor aproximado do bem ou quanto cabe por mês.",
    };
  }

  const definicao = SEGMENTOS.find((s) => s.id === segmento)!;
  const doSegmento = grupos.filter((g) => g.segmento === definicao.codigo);
  const escolha = escolherParaOChat(doSegmento, pedido);

  if (!escolha) {
    const estado =
      credito !== null
        ? montarRadar(doSegmento, { segmento, credito, fase: "todos", ordem: "parcela" }).estado
        : "sem-ofertas";
    return estado === "estruturar"
      ? {
          situacao: "operacao-personalizada",
          orientacao:
            "O valor passa do que uma única carta costuma oferecer. Diga que o especialista avalia uma operação sob medida e convide para a reunião. Não calcule nada.",
        }
      : {
          situacao: "sem-previa",
          orientacao:
            "Não há condição para mostrar com esses valores. Diga isso com naturalidade, pergunte se o valor ou a parcela pode variar, ou ofereça a análise do especialista.",
        };
  }

  const { resultado, condicao } = escolha;
  return {
    situacao: "ok",
    bem: definicao.nome,
    credito: formatarNaFrase(resultado.credito, reais),
    parcelaEstimada: `cerca de ${reais(Math.round(condicao.parcelaEstimada / 10) * 10)} por mês`,
    cabeNoOrcamento: parcela === null ? null : condicao.parcelaEstimada <= parcela,
    gruposAnalisados: resultado.total,
    destaque: destaqueDe(escolha, prioridade),
    ressalva:
      "Estimativa com dados públicos do Banco Central, sem fundo de reserva, seguro e reajustes. Disponibilidade a confirmar.",
    soSePerguntarem: { prazoRestante: `${condicao.mesesRestantes} meses` },
    reservadoParaReuniao: [
      "qual é a administradora e o grupo",
      ...(resultado.total > 1 ? ["comparação com as outras opções da faixa"] : []),
      "estratégia de lance para o caso da pessoa",
      "confirmação de disponibilidade",
    ],
  };
}

export function previaIndisponivel(): Previa {
  return {
    situacao: "indisponivel",
    orientacao:
      "A consulta não respondeu agora. Não cite números. Diga que o especialista levanta as condições na reunião e faça o convite.",
  };
}
