/**
 * Radar de grupos: filtro e ordenação dos grupos das administradoras
 * credenciadas. Funções puras; os dados vêm de `v_site_grupos` (Supabase do
 * sistema interno), derivados da base de consórcios do Banco Central.
 */

import { ESCALAS, limitesDaEscala } from "@/lib/mercado/escalas";

/** Linha de `v_site_grupos`. */
export type GrupoSite = {
  cnpj8: string;
  nome_exibicao: string;
  codigo_grupo: string;
  segmento: number;
  data_base: string;
  assembleias: number;
  prazo_meses: number;
  meses_restantes: number;
  valor_medio_bem: number;
  taxa_adm: number;
  cotas_ativas: number;
  pct_atraso: number | null;
  pct_excluidas: number | null;
  ritmo_12m: number | null;
  bases_12m: number;
  data_base_referencia: string;
  defasada: boolean;
};

/**
 * Filtros que valem quando o endereço não traz nenhum. Ficam implícitos na URL do radar:
 * `/radar-de-grupos` já é imóveis, grupos novos, menor taxa.
 */
export const FILTRO_PADRAO = { segmento: "imoveis", fase: "novos", ordem: "taxa" } as const;

/** Endereço do radar para um tipo de bem, sem o parâmetro quando é o padrão. */
export function enderecoDoRadar(segmento: string) {
  return segmento === FILTRO_PADRAO.segmento
    ? "/radar-de-grupos"
    : `/radar-de-grupos?segmento=${segmento}`;
}

export const SEGMENTOS = [
  { id: "imoveis", codigo: 1, nome: "Imóveis" },
  { id: "automoveis", codigo: 3, nome: "Automóveis" },
  { id: "pesados", codigo: 2, nome: "Pesados" },
  { id: "motocicletas", codigo: 4, nome: "Motocicletas" },
  { id: "servicos", codigo: 6, nome: "Serviços" },
  { id: "outros-bens", codigo: 5, nome: "Outros bens" },
] as const;

export type SegmentoId = (typeof SEGMENTOS)[number]["id"];

export const FASES = [
  { id: "novos", nome: "Grupos novos" },
  { id: "todos", nome: "Todos os grupos" },
] as const;

export type FaseId = (typeof FASES)[number]["id"];

export const ORDENS = [
  { id: "taxa", nome: "Menor taxa" },
  { id: "ritmo", nome: "Mais contemplações" },
  { id: "parcela", nome: "Menor parcela" },
] as const;

export type OrdemId = (typeof ORDENS)[number]["id"];

/** Mesmo limite que o sistema interno usa para "grupo em que ainda faz sentido entrar". */
export const ASSEMBLEIAS_GRUPO_NOVO = 36;
/** Abaixo disso o grupo é pequeno demais para os indicadores dizerem algo (limite do Índice Adamas). */
const COTAS_ATIVAS_MINIMAS = 30;
const MESES_RESTANTES_MINIMOS = 12;
const VALOR_MINIMO = 5_000;
/** Faixa de crédito aceita em torno do valor desejado (ponto de partida do Encaixe interno). */
export const TOLERANCIA_CREDITO = 0.3;
/** Quantas condições distintas o site mostra. */
export const LIMITE_CONDICOES = 5;

export type FiltroRadar = {
  segmento: SegmentoId;
  /** Crédito desejado; ausente = mediana do segmento. */
  credito?: number;
  fase: FaseId;
  ordem: OrdemId;
};

export type LinhaRadar = {
  cnpj8: string;
  administradora: string;
  grupo: string;
  creditoMedio: number;
  prazo: number;
  mesesRestantes: number;
  /** null quando o Banco Central não informa a taxa (vem zero). */
  taxaAdm: number | null;
  /** Contempladas por mês, média de 12 meses, em % das cotas ativas. */
  ritmo: number | null;
  /** Para o crédito desejado, diluído nos meses que restam. Estimativa. */
  parcelaEstimada: number | null;
  /** Preenchido quando a administradora está com dados anteriores à data-base de referência. */
  dadosDe: string | null;
};

/**
 * Como a consulta terminou:
 * - `resultados`: há grupos na faixa do crédito pedido;
 * - `estruturar`: nenhum grupo, e o pedido passa do maior crédito médio do segmento
 *   (uma única cota não basta; a operação é avaliada no atendimento);
 * - `sem-ofertas`: nenhum grupo, dentro dos créditos que o segmento tem;
 * - `indisponivel`: os dados não puderam ser lidos.
 */
export type EstadoRadar = "resultados" | "estruturar" | "sem-ofertas" | "indisponivel";

export type ResultadoRadar = {
  estado: EstadoRadar;
  segmento: SegmentoId;
  fase: FaseId;
  ordem: OrdemId;
  credito: number;
  faixa: { min: number; max: number; passo: number };
  total: number;
  dataBase: string | null;
  linhas: LinhaRadar[];
};

/** Crédito × (1 + taxa) ÷ meses restantes. Ignora fundo de reserva, seguro e parcela reduzida. */
export function parcelaEstimada(credito: number, taxaAdmPct: number, mesesRestantes: number) {
  if (!(credito > 0) || !(taxaAdmPct > 0) || !(mesesRestantes > 0)) return null;
  return (credito * (1 + taxaAdmPct / 100)) / mesesRestantes;
}

function passoPara(valor: number) {
  if (valor >= 400_000) return 10_000;
  if (valor >= 80_000) return 5_000;
  return 1_000;
}

const arredondar = (valor: number, passo: number) => Math.round(valor / passo) * passo;

function percentil(ordenados: number[], p: number) {
  if (ordenados.length === 0) return 0;
  const i = Math.min(ordenados.length - 1, Math.max(0, Math.round(p * (ordenados.length - 1))));
  return ordenados[i];
}

function elegivel(g: GrupoSite, fase: FaseId) {
  return (
    g.cotas_ativas >= COTAS_ATIVAS_MINIMAS &&
    g.meses_restantes >= MESES_RESTANTES_MINIMOS &&
    g.valor_medio_bem >= VALOR_MINIMO &&
    (fase === "todos" ||
      // Novo: poucas assembleias e, em planos curtos, ainda na primeira metade.
      (g.assembleias <= ASSEMBLEIAS_GRUPO_NOVO && g.meses_restantes * 2 >= g.prazo_meses))
  );
}

const crescente = (a: number | null, b: number | null) =>
  a === null ? (b === null ? 0 : 1) : b === null ? -1 : a - b;

export function montarRadar(grupos: GrupoSite[], filtro: FiltroRadar): ResultadoRadar {
  const codigo = SEGMENTOS.find((s) => s.id === filtro.segmento)?.codigo ?? 1;
  const doSegmento = grupos.filter((g) => g.segmento === codigo && elegivel(g, filtro.fase));

  const valores = doSegmento.map((g) => g.valor_medio_bem).sort((a, b) => a - b);
  const mediana = percentil(valores, 0.5);
  const passo = passoPara(mediana);
  // Faixa do controle: do 5º ao 95º percentil, para os extremos não esticarem o trilho.
  const min = Math.max(passo, arredondar(percentil(valores, 0.05), passo));
  const max = Math.max(min + passo, arredondar(percentil(valores, 0.95), passo));
  // O valor pedido nunca é limitado pelo controle: o visitante pode querer mais
  // do que uma cota oferece. Só o valor sugerido (a mediana) cabe na faixa.
  const credito = filtro.credito ?? Math.min(max, Math.max(min, arredondar(mediana, passo)));

  const naFaixa = doSegmento.filter(
    (g) =>
      g.valor_medio_bem >= credito * (1 - TOLERANCIA_CREDITO) &&
      g.valor_medio_bem <= credito * (1 + TOLERANCIA_CREDITO),
  );

  const linhas: LinhaRadar[] = naFaixa.map((g) => ({
    cnpj8: g.cnpj8,
    administradora: g.nome_exibicao.replace(/\s*\([^)]*\)\s*$/, ""),
    grupo: g.codigo_grupo,
    creditoMedio: g.valor_medio_bem,
    prazo: g.prazo_meses,
    mesesRestantes: g.meses_restantes,
    taxaAdm: g.taxa_adm > 0 ? g.taxa_adm : null,
    ritmo: g.ritmo_12m,
    parcelaEstimada: parcelaEstimada(credito, g.taxa_adm, g.meses_restantes),
    dadosDe: g.defasada ? g.data_base : null,
  }));

  linhas.sort((a, b) => {
    const principal =
      filtro.ordem === "ritmo"
        ? crescente(a.ritmo === null ? null : -a.ritmo, b.ritmo === null ? null : -b.ritmo)
        : filtro.ordem === "parcela"
          ? crescente(a.parcelaEstimada, b.parcelaEstimada)
          : crescente(a.taxaAdm, b.taxaAdm);
    return (
      principal ||
      a.administradora.localeCompare(b.administradora, "pt-BR") ||
      a.grupo.localeCompare(b.grupo)
    );
  });

  const dataBase = doSegmento.reduce<string | null>(
    (maior, g) =>
      maior === null || g.data_base_referencia > maior ? g.data_base_referencia : maior,
    null,
  );

  const maiorCredito = valores.length > 0 ? valores[valores.length - 1] : null;
  const estado: EstadoRadar =
    linhas.length > 0
      ? "resultados"
      : maiorCredito !== null && credito > maiorCredito
        ? "estruturar"
        : "sem-ofertas";

  return {
    estado,
    segmento: filtro.segmento,
    fase: filtro.fase,
    ordem: filtro.ordem,
    credito,
    faixa: { min, max, passo },
    total: linhas.length,
    dataBase,
    linhas,
  };
}

/**
 * O que o site público recebe. Administradora, grupo e crédito médio ficam no
 * servidor: o visitante vê só as condições, e a identificação acontece no atendimento.
 */
export type CondicaoPublica = Pick<
  LinhaRadar,
  "mesesRestantes" | "taxaAdm" | "ritmo" | "parcelaEstimada"
>;

/**
 * Fato verificável sobre a consulta, para a tela dizer o que os dados mostram. Os
 * números são agregados (média de todos os grupos da faixa) ou já estão nas
 * condições exibidas; nenhum identifica um grupo.
 */
export type Observacao =
  | { tipo: "taxa"; menor: number; media: number }
  | { tipo: "contemplacoes"; maior: number; media: number }
  | { tipo: "prazos"; menor: number; maior: number };

export type RadarPublico = Omit<ResultadoRadar, "linhas"> & {
  condicoes: CondicaoPublica[];
  observacoes: Observacao[];
};

const casas = (valor: number, n: number) => Math.round(valor * 10 ** n) / 10 ** n;

/** Com menos grupos que isto, "média dos grupos analisados" não diz nada. */
const MINIMO_PARA_MEDIA = 3;
/** A menor taxa precisa ficar pelo menos 1 ponto abaixo da média para virar observação. */
const DIFERENCA_TAXA = 1;
/** A melhor média de contemplações precisa passar 25% da média geral. */
const FOLGA_CONTEMPLACOES = 1.25;
/** Prazos só viram observação quando as opções diferem em pelo menos 2 anos. */
const AMPLITUDE_PRAZOS = 24;

const media = (valores: number[]) => valores.reduce((a, b) => a + b, 0) / valores.length;

/**
 * Observações comerciais, só quando os dados as sustentam: a menor taxa das opções
 * contra a média de todos os grupos da faixa, a maior média histórica de
 * contemplações das opções contra a média da faixa, e a amplitude de prazos entre as
 * opções. Histórico não é previsão: quem exibe deve dizer isso.
 */
export function observacoesDe(linhas: LinhaRadar[], condicoes: CondicaoPublica[]): Observacao[] {
  const observacoes: Observacao[] = [];

  const taxas = linhas.map((l) => l.taxaAdm).filter((t): t is number => t !== null);
  const taxasExibidas = condicoes.map((c) => c.taxaAdm).filter((t): t is number => t !== null);
  if (taxas.length >= MINIMO_PARA_MEDIA && taxasExibidas.length > 0) {
    const menor = Math.min(...taxasExibidas);
    const mediaTaxa = casas(media(taxas), 1);
    if (menor <= mediaTaxa - DIFERENCA_TAXA) {
      observacoes.push({ tipo: "taxa", menor, media: mediaTaxa });
    }
  }

  const ritmos = linhas.map((l) => l.ritmo).filter((r): r is number => r !== null);
  const ritmosExibidos = condicoes.map((c) => c.ritmo).filter((r): r is number => r !== null);
  if (ritmos.length >= MINIMO_PARA_MEDIA && ritmosExibidos.length > 0) {
    const maior = Math.max(...ritmosExibidos);
    const mediaRitmo = casas(media(ritmos), 2);
    if (mediaRitmo > 0 && maior >= mediaRitmo * FOLGA_CONTEMPLACOES) {
      observacoes.push({ tipo: "contemplacoes", maior, media: mediaRitmo });
    }
  }

  if (condicoes.length >= 2) {
    const prazos = condicoes.map((c) => c.mesesRestantes);
    const menor = Math.min(...prazos);
    const maior = Math.max(...prazos);
    if (maior - menor >= AMPLITUDE_PRAZOS) observacoes.push({ tipo: "prazos", menor, maior });
  }

  return observacoes;
}

/**
 * Filtro fixo do bloco "O que os grupos mostram hoje" das páginas de solução: o mesmo
 * crédito do exemplo hipotético (R$ 300 mil), em grupos novos de imóveis.
 */
export const FILTRO_DO_PANORAMA: FiltroRadar = {
  segmento: "imoveis",
  credito: 300_000,
  fase: "novos",
  ordem: "parcela",
};

/** Resumo público de uma faixa do radar: só agregados, nada que identifique um grupo. */
export type PanoramaPublico = {
  credito: number;
  dataBase: string | null;
  gruposAnalisados: number;
  parcela: { menor: number; maior: number };
  mesesRestantes: { menor: number; maior: number };
  taxaMedia: number | null;
};

const extremos = (valores: number[]) => ({
  menor: Math.min(...valores),
  maior: Math.max(...valores),
});

/**
 * Panorama da faixa para as páginas de solução. Parcela e prazo vêm das condições já
 * públicas (arredondadas); a taxa média, de todos os grupos da faixa. Com menos de
 * `MINIMO_PARA_MEDIA` grupos, ou sem parcela estimada, não há panorama: quem exibe mostra
 * o texto alternativo.
 */
export function panoramaDaFaixa(resultado: ResultadoRadar): PanoramaPublico | null {
  const { linhas } = resultado;
  if (resultado.estado !== "resultados" || linhas.length < MINIMO_PARA_MEDIA) return null;

  // Só as opções com parcela: assim parcela e prazo descrevem as mesmas opções.
  const comParcela = selecionarCondicoes(resultado)
    .map((s) => s.condicao)
    .filter((c): c is CondicaoPublica & { parcelaEstimada: number } => c.parcelaEstimada !== null);
  if (comParcela.length === 0) return null;

  const taxas = linhas.map((l) => l.taxaAdm).filter((t): t is number => t !== null);
  return {
    credito: resultado.credito,
    dataBase: resultado.dataBase,
    gruposAnalisados: linhas.length,
    parcela: extremos(comParcela.map((c) => c.parcelaEstimada)),
    mesesRestantes: extremos(comParcela.map((c) => c.mesesRestantes)),
    taxaMedia: taxas.length >= MINIMO_PARA_MEDIA ? casas(media(taxas), 1) : null,
  };
}

/**
 * As melhores condições distintas, na ordem pedida, sem nada que identifique o grupo.
 * Os números saem arredondados como aparecem na tela (e a parcela é refeita com a taxa
 * arredondada), para que o valor exato não sirva de impressão digital do grupo na
 * base pública do Banco Central.
 */
export function condicoesPublicas(resultado: ResultadoRadar): RadarPublico {
  const { linhas, ...resto } = resultado;
  const condicoes = selecionarCondicoes(resultado).map((s) => s.condicao);
  return { ...resto, condicoes, observacoes: observacoesDe(linhas, condicoes) };
}

/**
 * Cada condição pública com a linha de onde saiu. Só para o servidor: a linha traz
 * administradora e grupo, que vão ao atendimento (CRM), nunca ao navegador.
 */
export function selecionarCondicoes(
  resultado: ResultadoRadar,
): { linha: LinhaRadar; condicao: CondicaoPublica }[] {
  const vistas = new Set<string>();
  const selecionadas: { linha: LinhaRadar; condicao: CondicaoPublica }[] = [];
  for (const l of resultado.linhas) {
    const taxaAdm = l.taxaAdm === null ? null : casas(l.taxaAdm, 1);
    const chave = `${taxaAdm}|${l.mesesRestantes}`;
    if (vistas.has(chave)) continue;
    vistas.add(chave);
    const parcela =
      taxaAdm === null ? null : parcelaEstimada(resultado.credito, taxaAdm, l.mesesRestantes);
    selecionadas.push({
      linha: l,
      condicao: {
        mesesRestantes: l.mesesRestantes,
        taxaAdm,
        ritmo: l.ritmo === null ? null : casas(l.ritmo, 2),
        parcelaEstimada: parcela === null ? null : casas(parcela, 2),
      },
    });
    if (selecionadas.length === LIMITE_CONDICOES) break;
  }
  return selecionadas;
}

/**
 * Resposta quando os dados de mercado não puderam ser lidos: preserva o pedido do
 * visitante e usa a escala da busca como faixa do controle, sem nenhuma condição.
 */
export function radarIndisponivel(filtro: FiltroRadar): RadarPublico {
  const escala = ESCALAS[filtro.segmento];
  const { min, max } = limitesDaEscala(escala);
  return {
    estado: "indisponivel",
    segmento: filtro.segmento,
    fase: filtro.fase,
    ordem: filtro.ordem,
    credito: filtro.credito ?? escala.padrao,
    faixa: { min, max, passo: escala.trechos[0].passo },
    total: 0,
    dataBase: null,
    condicoes: [],
    observacoes: [],
  };
}
