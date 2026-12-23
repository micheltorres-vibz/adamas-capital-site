/**
 * Registro dos leads da simulação da home: monta o cadastro a partir do que o
 * motor do radar encontrou (o servidor refaz a consulta, com o mesmo cache da
 * tela), grava na caixa de saída e entrega ao sistema central (LEADS_WEBHOOK_URL)
 * e ao Attemics. A mesma caixa serve às cartas, ao chat e ao formulário de contato.
 */
import { CATEGORIAS, formatarParcela, formatarPercentual, formatarValor } from "@/lib/conteudo";
import { consultarParaAtendimento } from "@/lib/mercado/consulta.server";
import { CREDITO_MAXIMO } from "@/lib/mercado/escalas";
import { FASES, SEGMENTOS, type CondicaoPublica, type EstadoRadar } from "@/lib/mercado/radar";
import {
  anotarNoAttemics,
  configAttemics,
  entregarAoAttemics,
  ErroAttemics,
  telefoneE164,
  type CadastroAttemics,
} from "@/lib/leads/attemics.server";
import {
  acrescentarTarefas,
  guardarLead,
  novoEnvio,
  pastaDosLeads,
  processar,
  varrer,
  type Entregador,
  type Registro,
  type Tarefa,
} from "@/lib/leads/caixa.server";
import { caixaNoCloudflare, pedirACaixa } from "@/lib/leads/caixa-remota.server";
import type { FiltroSimulacao, PedidoInteresse, PedidoSimulacao } from "@/lib/leads/simulacao";

/** Interesses aceitos por simulação: o bastante para quem compara, pouco para abuso. */
export const LIMITE_INTERESSES = 10;

export const ORIGEM_LEAD = "Site Adamas Capital";
export const PONTO_HOME = "Home / Hero";

/** Funil de entrada no sistema da Adamas: são os slugs cadastrados lá. */
export type FunilSite =
  | "simulador-home"
  | "cartas-contempladas"
  | "chat-site"
  | "formulario-contato"
  | "landing-simulacao";

const FUNIL_DO_EVENTO = {
  "interesse-condicao": "simulador-home",
  "interesse-carta": "cartas-contempladas",
} as const satisfies Record<string, FunilSite>;

type Origem = { administradora: string; grupo: string; creditoMedio: number };

export type LeadSimulacao = {
  ref: string;
  nome: string;
  whatsapp: string;
  telefoneE164: string;
  origem: string;
  pontoDeConversao: string;
  segmento: string;
  categoria: string;
  tipoSimulacao: "credito";
  creditoPretendido: number;
  /** Sem simulação por parcela no motor atual: sempre nulos. */
  parcelaPretendida: null;
  interesseParcelaReduzida: null;
  fase: string;
  ordem: string;
  estado: EstadoRadar | "acima-do-limite";
  gruposAnalisados: number;
  oportunidades: (CondicaoPublica & Partial<Origem>)[];
  possivelMulticotas: boolean;
  dataBase: string | null;
  rastreamento: Record<string, string>;
  enviadoEm: string;
};

export const nomeCategoria = (segmento: string) =>
  CATEGORIAS.find((c) => c.id === segmento)?.nome ??
  SEGMENTOS.find((s) => s.id === segmento)?.nome ??
  segmento;

/** A consulta que a etapa 2 fez, refeita no servidor; acima do teto do motor nem consulta. */
export async function montarLead(
  pedido: PedidoSimulacao,
  agora = new Date(),
): Promise<LeadSimulacao> {
  const { filtro } = pedido;
  const base = {
    ref: pedido.ref,
    nome: pedido.nome,
    whatsapp: pedido.whatsapp,
    telefoneE164: telefoneE164(pedido.whatsapp),
    origem: ORIGEM_LEAD,
    pontoDeConversao: PONTO_HOME,
    segmento: filtro.segmento,
    categoria: nomeCategoria(filtro.segmento),
    tipoSimulacao: "credito" as const,
    creditoPretendido: filtro.credito,
    parcelaPretendida: null,
    interesseParcelaReduzida: null,
    fase: filtro.fase,
    ordem: filtro.ordem,
    rastreamento: Object.fromEntries(
      Object.entries(pedido.rastreamento).filter((e): e is [string, string] => Boolean(e[1])),
    ),
    enviadoEm: agora.toISOString(),
  };
  if (filtro.credito > CREDITO_MAXIMO) {
    return {
      ...base,
      estado: "acima-do-limite",
      gruposAnalisados: 0,
      oportunidades: [],
      possivelMulticotas: true,
      dataBase: null,
    };
  }
  const { publico, origens } = await consultarParaAtendimento(filtro);
  return {
    ...base,
    estado: publico.estado,
    gruposAnalisados: publico.total,
    oportunidades: publico.condicoes.map((c, i) => ({ ...c, ...origens[i] })),
    possivelMulticotas: publico.estado === "estruturar",
    dataBase: publico.dataBase,
  };
}

const RESULTADO: Record<LeadSimulacao["estado"], string> = {
  resultados: "Oportunidades encontradas",
  estruturar: "Acima do crédito de uma cota: avaliar operação com mais de uma carta",
  "acima-do-limite": "Acima do limite do simulador: avaliar operação com mais de uma carta",
  "sem-ofertas": "Nenhum grupo na faixa pedida",
  indisponivel: "Dados de mercado indisponíveis no momento da simulação",
};

const duasCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const dataHora = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));

export function descreverCondicao(c: CondicaoPublica & Partial<Origem>) {
  return [
    c.parcelaEstimada === null
      ? "parcela a consultar"
      : `${formatarParcela(c.parcelaEstimada)}/mês`,
    `${c.mesesRestantes} meses`,
    c.taxaAdm === null ? "taxa não informada" : `taxa ${formatarPercentual(c.taxaAdm)}`,
    c.ritmo === null ? null : `${duasCasas.format(c.ritmo)}% contemplações/mês`,
    c.administradora ? `${c.administradora}, grupo ${c.grupo}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Linhas do cartão do Attemics (e campos personalizados com o mesmo rótulo). */
export function cadastroAttemics(lead: LeadSimulacao): CadastroAttemics {
  const linhas: [string, string][] = [
    ["WhatsApp", lead.whatsapp],
    ["Origem", lead.origem],
    ["Ponto de conversão", lead.pontoDeConversao],
    ["Categoria", lead.categoria],
    ["Tipo de simulação", "Valor do crédito"],
    ["Crédito pretendido", formatarValor(lead.creditoPretendido)],
    ["Resultado da consulta", RESULTADO[lead.estado]],
    [
      "Grupos analisados",
      lead.estado === "indisponivel" || lead.estado === "acima-do-limite"
        ? ""
        : String(lead.gruposAnalisados),
    ],
    ["Fase dos grupos", FASES.find((f) => f.id === lead.fase)?.nome ?? lead.fase],
    [
      "Oportunidades selecionadas",
      lead.oportunidades.map((c, i) => `${i + 1}) ${descreverCondicao(c)}`).join("\n"),
    ],
    ["Possível operação multicotas", lead.possivelMulticotas ? "Sim" : "Não"],
    ["Data-base dos dados", lead.dataBase ?? ""],
    ["Referência da simulação", lead.ref],
    ...Object.entries(lead.rastreamento),
    ["Data/hora", dataHora(lead.enviadoEm)],
  ];
  return { ref: lead.ref, nome: lead.nome, whatsapp: lead.whatsapp, linhas };
}

/**
 * O que vai ao sistema central: o mesmo formato do formulário de contato
 * (/api/contato), mais o bloco `simulacao`, para o receptor atual seguir funcionando.
 */
export function cargaCentral(lead: LeadSimulacao) {
  const estruturar = lead.possivelMulticotas;
  const valor = formatarValor(lead.creditoPretendido);
  return {
    nome: lead.nome,
    telefone: lead.whatsapp,
    email: "",
    interesse: estruturar ? "operacao-estruturada" : "adquirir-bem",
    mensagem: estruturar
      ? `Simulação na home: ${lead.categoria.toLowerCase()}, ${valor}. Quer uma análise personalizada (possível operação com mais de uma carta).`
      : `Simulação na home: ${lead.categoria.toLowerCase()}, ${valor}. ${RESULTADO[lead.estado]}.`,
    contexto: {
      origem: "home",
      ferramenta: "simulador-home",
      assunto: lead.estado,
      segmento: lead.segmento,
      credito: lead.creditoPretendido,
    },
    simulacao: lead,
    origem: "site",
    recebidoEm: lead.enviadoEm,
  };
}

export const urlCentral = () => process.env.LEADS_WEBHOOK_URL?.trim() || undefined;

/** Ao menos um destino configurado? Sem nenhum, em produção o pedido é recusado. */
export function haDestino() {
  return Boolean(urlCentral() || configAttemics());
}

/** Domínio oficial: sem VITE_SITE_URL, aceita qualquer origem (o servidor já confere o host). */
function dominioOficial(origem: string) {
  const site = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "");
  if (!site) return true;
  return origem.replace("://www.", "://") === site.replace("://www.", "://");
}

async function postarCentral(url: string, corpo: unknown) {
  // Lida a cada envio e nunca guardada na tarefa: trocar a chave vale também para as pendentes.
  const chave = process.env.LEADS_WEBHOOK_CHAVE?.trim();
  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(chave ? { "x-adamas-chave": chave } : {}),
      },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(20_000),
    });
    await resposta.body?.cancel();
    if (resposta.ok) return { ok: true as const };
    // O sistema nunca responde 401, 403 ou 404: vêm de endereço ou acesso mal configurado, que se
    // corrige sem perder o lead.
    const retentar = resposta.status >= 500 || [401, 403, 404, 408, 429].includes(resposta.status);
    return { ok: false as const, retentar, erro: `sistema central respondeu ${resposta.status}` };
  } catch (erro) {
    // Só o tipo do erro: a mensagem de um cabeçalho inválido repete o valor, isto é, a chave.
    const tipo = erro instanceof Error ? erro.name : "erro desconhecido";
    return { ok: false as const, retentar: true, erro: `sistema central inacessível (${tipo})` };
  }
}

export const entregar: Entregador = async (tarefa, registro) => {
  if (tarefa.destino === "central") {
    const url = urlCentral();
    if (!url) return { ok: false, retentar: false, erro: "LEADS_WEBHOOK_URL ausente" };
    // Posta aqui, e não na tarefa, para o lead e os interesses levarem sempre a mesma, inclusive os
    // gravados antes de o corpo ter este campo.
    const referencia = registro.referenciaCentral ?? registro.ref;
    return postarCentral(url, { ...tarefa.dados, referencia });
  }

  const cfg = configAttemics();
  if (!cfg) return { ok: false, retentar: false, erro: "Attemics não configurado" };
  if (!dominioOficial(registro.origemPedido)) {
    console.info(`[leads] ${registro.ref}: fora do domínio oficial, nada foi enviado ao Attemics`);
    return { ok: true };
  }
  try {
    if (tarefa.tipo === "lead") {
      const entrega = await entregarAoAttemics(cfg, tarefa.dados as unknown as CadastroAttemics);
      console.info(`[leads] ${registro.ref}: cartão ${entrega.cartaoId} no Attemics`);
      return { ok: true, attemics: entrega };
    }
    if (!registro.attemics) {
      const lead = registro.tarefas.find((t) => t.tipo === "lead" && t.destino === "attemics");
      // O cartão ainda vai ser criado: espera. Se o lead não vai ao Attemics, não há onde anotar.
      return lead?.envio.estado === "pendente"
        ? { ok: false, retentar: true, aguardar: true, erro: "aguardando o cartão" }
        : { ok: false, retentar: false, erro: "lead sem cartão no Attemics" };
    }
    await anotarNoAttemics(cfg, registro.attemics.cartaoId, String(tarefa.dados?.texto ?? ""));
    return { ok: true };
  } catch (erro) {
    const retentar = erro instanceof ErroAttemics ? erro.retentar : true;
    console.error(`[leads] ${registro.ref}: falha no Attemics`, erro);
    return { ok: false, retentar, erro: String(erro) };
  }
};

type Global = { __trabalhadorLeads?: ReturnType<typeof setInterval>; __entregarLeads?: Entregador };
const memoria = globalThis as Global;

/**
 * Novas tentativas a cada minuto enquanto o servidor estiver de pé. Um só por
 * processo, mesmo quando o módulo é recarregado em desenvolvimento. No Worker
 * não roda: cada simulação tem o alarme do seu Durable Object.
 */
export function iniciarTrabalhador() {
  if (caixaNoCloudflare()) return;
  memoria.__entregarLeads = entregar;
  if (memoria.__trabalhadorLeads) return;
  const pasta = pastaDosLeads();
  const rodar = () => void varrer(pasta, (t, r) => (memoria.__entregarLeads ?? entregar)(t, r));
  rodar();
  memoria.__trabalhadorLeads = setInterval(rodar, 60_000);
  memoria.__trabalhadorLeads.unref?.();
}

/**
 * Grava o lead na caixa e dispara a primeira entrega. No Worker, a caixa é o
 * Durable Object da simulação (o alarme entrega); fora dele, a pasta LEADS_DIR.
 */
async function guardar(registro: Registro): Promise<boolean> {
  const caixas = caixaNoCloudflare();
  if (caixas) {
    const { novo } = await pedirACaixa<{ novo: boolean }>(caixas, registro.ref, {
      acao: "guardar",
      registro,
    });
    return novo;
  }
  const pasta = pastaDosLeads();
  const novo = await guardarLead(pasta, registro);
  if (novo) void processar(pasta, registro.ref, entregar);
  return novo;
}

async function acrescentar(ref: string, limite: number, tarefas: Tarefa[]) {
  const caixas = caixaNoCloudflare();
  if (caixas) {
    const { resultado } = await pedirACaixa<{ resultado: boolean | "limite" }>(caixas, ref, {
      acao: "acrescentar",
      ref,
      limite,
      tarefas,
    });
    return resultado;
  }
  const pasta = pastaDosLeads();
  const resultado = await acrescentarTarefas(pasta, ref, limite, tarefas);
  if (resultado === true) void processar(pasta, ref, entregar);
  return resultado;
}

function tarefa(
  tipo: Tarefa["tipo"],
  destino: Tarefa["destino"],
  ativo: boolean,
  dados: Record<string, unknown>,
  chave?: string,
): Tarefa {
  const agora = Date.now();
  return {
    id: crypto.randomUUID(),
    tipo,
    destino,
    ...(chave ? { chave: `${chave}|${destino}` } : {}),
    criadaEm: agora,
    dados: ativo ? dados : null,
    envio: novoEnvio(ativo, agora),
  };
}

/**
 * Grava um lead na caixa, com uma entrega por destino configurado. `false` quando a
 * referência já tinha sido registrada.
 */
export async function registrarLead(lead: {
  ref: string;
  /** Só quando a `ref` pode se repetir depois de a caixa esquecer o lead (chat). */
  referenciaCentral?: string;
  origemPedido: string;
  /** Sem dados pessoais além do primeiro nome: fica 30 dias depois da entrega. */
  resumo: Registro["resumo"];
  funil: FunilSite;
  central: Record<string, unknown>;
  /** `null`: este lead não vai ao Attemics. */
  attemics: CadastroAttemics | null;
}): Promise<boolean> {
  const central = Boolean(urlCentral());
  const attemics = lead.attemics !== null && Boolean(configAttemics());
  if (!central && !attemics) {
    console.info("[leads] nenhum destino configurado; lead recebido:", lead.central);
  }
  return guardar({
    ref: lead.ref,
    ...(lead.referenciaCentral ? { referenciaCentral: lead.referenciaCentral } : {}),
    criadoEm: Date.now(),
    origemPedido: lead.origemPedido,
    resumo: lead.resumo,
    tarefas: [
      tarefa("lead", "central", central, {
        ...lead.central,
        funil: lead.funil,
      }),
      tarefa("lead", "attemics", attemics, { ...lead.attemics }),
    ],
  });
}

/**
 * Mesma pessoa, mesma simulação, em pouco tempo (recarregou a página e enviou de
 * novo, por exemplo): reaproveita a referência em vez de criar outro lead.
 */
const JANELA_REPETICAO_MS = 15 * 60_000;
const recentes = new Map<string, { ref: string; em: number }>();
const chaveDeRepeticao = (p: PedidoSimulacao) =>
  `${telefoneE164(p.whatsapp)}|${p.filtro.segmento}|${p.filtro.credito}|${p.filtro.fase}`;

/**
 * Registra o lead. `novo: false` quando a simulação já tinha sido registrada; `ref`
 * é a referência que vale (a do pedido ou a do envio repetido).
 */
export async function registrarSimulacao(pedido: PedidoSimulacao, origemPedido: string) {
  const agora = Date.now();
  for (const [chave, r] of recentes) if (agora - r.em > JANELA_REPETICAO_MS) recentes.delete(chave);
  const repetido = recentes.get(chaveDeRepeticao(pedido));
  if (repetido && repetido.ref !== pedido.ref) {
    return { novo: false, ref: repetido.ref, estado: null };
  }

  const lead = await montarLead(pedido);
  const novo = await registrarLead({
    ref: lead.ref,
    origemPedido,
    resumo: {
      segmento: lead.segmento,
      credito: lead.creditoPretendido,
      estado: lead.estado,
      gruposAnalisados: lead.gruposAnalisados,
      primeiroNome: lead.nome.split(/\s+/)[0],
    },
    funil: "simulador-home",
    central: cargaCentral(lead),
    attemics: cadastroAttemics(lead),
  });
  recentes.set(chaveDeRepeticao(pedido), { ref: lead.ref, em: agora });
  return { novo, ref: lead.ref, estado: lead.estado };
}

/** Interesse numa condição do radar, ligado ao lead da simulação. `false` = lead não encontrado. */
export async function registrarInteresse(pedido: PedidoInteresse, filtro: FiltroSimulacao) {
  const { publico, origens } = await consultarParaAtendimento(filtro);
  const condicao = publico.condicoes[pedido.condicao];
  if (!condicao) return { ok: false as const, motivo: "condicao" as const };
  const descricao = descreverCondicao({ ...condicao, ...origens[pedido.condicao] });
  const texto = `Interesse em condição do Radar (${nomeCategoria(filtro.segmento)}, ${formatarValor(publico.credito)}): ${descricao}`;
  return anotarInteresse(pedido.ref, texto, {
    evento: "interesse-condicao",
    segmento: filtro.segmento,
    credito: publico.credito,
    fase: filtro.fase,
    condicao,
  });
}

/**
 * Acrescenta um interesse a um lead já registrado: evento no sistema central e anotação no
 * cartão do Attemics. O mesmo texto entra uma vez só. `lead` = referência não encontrada.
 */
export async function anotarInteresse(
  ref: string,
  texto: string,
  central: { evento: keyof typeof FUNIL_DO_EVENTO } & Record<string, unknown>,
) {
  const ok = await acrescentar(ref, LIMITE_INTERESSES, [
    tarefa(
      "interesse",
      "central",
      Boolean(urlCentral()),
      {
        ...central,
        funil: FUNIL_DO_EVENTO[central.evento],
        mensagem: texto,
        origem: "site",
        recebidoEm: new Date().toISOString(),
      },
      texto,
    ),
    tarefa("interesse", "attemics", Boolean(configAttemics()), { texto }, texto),
  ]);
  if (ok !== true)
    return {
      ok: false as const,
      motivo: ok === "limite" ? ("limite" as const) : ("lead" as const),
    };
  return { ok: true as const };
}
