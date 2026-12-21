/**
 * Entrega dos leads do site ao Attemics (plataforma Helena / WTS Chat), no mesmo
 * padrão técnico da landing page já integrada (`../opadredoconsorcio`,
 * src/server/attemics.server.ts): contato com upsert pelo WhatsApp e cartão no
 * painel do CRM, com fase, responsável e campos personalizados procurados pelo
 * nome e guardados em cache por uma hora.
 *
 * Usa a mesma conta, fase e responsável da outra LP (mesma empresa). O painel é o
 * "SITE ADAMAS", procurado pelo nome; sem ele, o painel GOOGLE ADS da LP. O que
 * identifica o lead como vindo do site da Adamas: etiqueta do contato, título e
 * primeira linha da descrição do cartão, campo "Origem" e metadados.
 *
 * Configuração só no servidor (nunca com prefixo VITE_). Só o token é obrigatório;
 * os demais têm como padrão os valores da outra LP e podem ser trocados:
 * - ATTEMICS_TOKEN: token da API (Attemics → Ajustes → Integrações → Integração via API).
 * - ATTEMICS_PAINEL_ID: id do painel do CRM (aparece na URL do painel); dispensa a busca pelo nome.
 * - ATTEMICS_FASE: nome da fase de entrada.
 * - ATTEMICS_RESPONSAVEL: nome do usuário responsável.
 * - ATTEMICS_ETIQUETA: etiqueta do contato.
 * - ATTEMICS_API: troca a API, para testes com um servidor falso.
 *
 * Documentação da API: https://helena.readme.io
 */

export const ATTEMICS_API_PRODUCAO = "https://api.wts.chat";

/** Os mesmos da LP integrada (`../opadredoconsorcio/src/server/attemics.server.ts`). */
export const PADRAO_ATTEMICS = {
  /** Painel próprio do site, procurado pelo título (CRM → Painéis → SITE ADAMAS). */
  painelNome: "SITE ADAMAS",
  /** Reserva enquanto o painel do site não for encontrado: CRM → Painéis → GOOGLE ADS. */
  painelReserva: "cc9c7b97-e2a6-4339-b46d-1ed52909b13e",
  fase: "Lead Novo",
  responsavel: "João Pedro Santos",
  /** Etiqueta própria do site, para separar estes contatos dos que vêm dos anúncios da LP. */
  etiqueta: "SITE ADAMAS",
} as const;

/** Procedência gravada no cartão: título, primeira linha da descrição e metadados. */
export const PROCEDENCIA = "Site Adamas Capital";
const HOSTS_DE_PRODUCAO = ["api.wts.chat", "api.helena.run"];

export type ConfigAttemics = {
  api: string;
  token: string;
  /** Id fixo do painel. Sem ele, o painel é procurado por `painelNome`. */
  painelId?: string;
  painelNome?: string;
  /** Painel usado quando `painelNome` não existe na conta. */
  painelReserva?: string;
  fase?: string;
  responsavel?: string;
  etiqueta?: string;
};

/** Cadastro achatado, rótulo do Attemics → valor. Vazios ficam de fora. */
export type CadastroAttemics = {
  ref: string;
  nome: string;
  whatsapp: string;
  /** Linhas "Rótulo: valor" da descrição do cartão, na ordem. */
  linhas: [string, string][];
};

/**
 * Lê a configuração do ambiente. `null` quando falta algo ou quando, em
 * desenvolvimento, a API apontaria para o Attemics de produção: contato de teste
 * nunca vai para o CRM real.
 */
export function configAttemics(
  env: Record<string, string | undefined> = process.env,
  desenvolvimento = Boolean(import.meta.env.DEV),
): ConfigAttemics | null {
  const token = env.ATTEMICS_TOKEN?.trim();
  const painelId = env.ATTEMICS_PAINEL_ID?.trim() || undefined;
  const api = (env.ATTEMICS_API?.trim() || ATTEMICS_API_PRODUCAO).replace(/\/+$/, "");
  if (!token) return null;
  if (desenvolvimento && apontaParaProducao(api)) {
    console.warn(
      "[attemics] em desenvolvimento, só com ATTEMICS_API de teste: nada vai para o Attemics de produção.",
    );
    return null;
  }
  return {
    api,
    token,
    ...(painelId
      ? { painelId }
      : { painelNome: PADRAO_ATTEMICS.painelNome, painelReserva: PADRAO_ATTEMICS.painelReserva }),
    fase: env.ATTEMICS_FASE?.trim() || PADRAO_ATTEMICS.fase,
    responsavel: env.ATTEMICS_RESPONSAVEL?.trim() || PADRAO_ATTEMICS.responsavel,
    etiqueta: env.ATTEMICS_ETIQUETA?.trim() || PADRAO_ATTEMICS.etiqueta,
  };
}

export function apontaParaProducao(api: string) {
  try {
    return HOSTS_DE_PRODUCAO.includes(new URL(api).host);
  } catch {
    return true;
  }
}

/** Erro da API: `retentar` = vale tentar de novo mais tarde (rede, 408, 429, 5xx). */
export class ErroAttemics extends Error {
  constructor(
    message: string,
    readonly retentar: boolean,
  ) {
    super(message);
  }
}

async function chamar<T>(cfg: ConfigAttemics, metodo: string, caminho: string, corpo?: unknown) {
  let resposta: Response;
  try {
    resposta = await fetch(cfg.api + caminho, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: "application/json",
        ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (erro) {
    throw new ErroAttemics(`${metodo} ${caminho}: ${String(erro)}`, true);
  }
  if (!resposta.ok) {
    const detalhe = (await resposta.text().catch(() => "")).slice(0, 300);
    const retentar = resposta.status >= 500 || resposta.status === 408 || resposta.status === 429;
    throw new ErroAttemics(`${metodo} ${caminho}: ${resposta.status} ${detalhe}`, retentar);
  }
  return (await resposta.json()) as T;
}

type Preparo = {
  painelId: string;
  faseId: string;
  usuarioId?: string;
  campos: Map<string, string>;
};
type Painel = { id: string; title?: string; archived?: boolean };
type Fase = { id: string; title?: string; archived?: boolean; isInitial?: boolean };
type Campo = { key?: string; name?: string; children?: Campo[] };
type Agente = { id?: string; userId?: string; name?: string };

const VALIDADE_PREPARO = 60 * 60_000;
let preparoEmCache: { em: number; chave: string; preparo: Preparo } | undefined;

export const normalizar = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();

/**
 * Painel que recebe o lead: o id fixo, senão o painel ativo com o título procurado,
 * senão a reserva. Falha da busca (rede, 5xx) sobe como erro para nova tentativa:
 * o lead não vai para o painel de reserva só porque a API oscilou.
 */
async function resolverPainel(cfg: ConfigAttemics): Promise<string> {
  if (cfg.painelId) return cfg.painelId;
  if (cfg.painelNome) {
    const busca = new URLSearchParams({ Title: cfg.painelNome, PageSize: "100" });
    const pagina = await chamar<{ items?: Painel[] } | Painel[]>(
      cfg,
      "GET",
      `/crm/v2/panel?${busca}`,
    );
    const paineis = Array.isArray(pagina) ? pagina : (pagina.items ?? []);
    const painel = paineis.find(
      (p) => !p.archived && normalizar(p.title) === normalizar(cfg.painelNome),
    );
    if (painel) return painel.id;
    console.error(`[attemics] painel "${cfg.painelNome}" não encontrado; usando o de reserva`);
  }
  if (cfg.painelReserva) return cfg.painelReserva;
  throw new ErroAttemics("nenhum painel configurado para receber o lead", false);
}

async function preparar(cfg: ConfigAttemics): Promise<Preparo> {
  const chave = `${cfg.api}|${cfg.painelId ?? cfg.painelNome}|${cfg.painelReserva}`;
  if (preparoEmCache?.chave === chave && Date.now() - preparoEmCache.em < VALIDADE_PREPARO) {
    return preparoEmCache.preparo;
  }
  const painelId = await resolverPainel(cfg);
  const [painel, campos, agentes] = await Promise.all([
    chamar<{ steps?: Fase[] }>(cfg, "GET", `/crm/v1/panel/${painelId}?IncludeDetails=Steps`),
    chamar<Campo[]>(cfg, "GET", `/crm/v1/panel/${painelId}/custom-fields`),
    cfg.responsavel ? chamar<Agente[]>(cfg, "GET", "/core/v1/agent") : Promise.resolve([]),
  ]);
  const fases = (painel.steps ?? []).filter((f) => !f.archived);
  const fase =
    (cfg.fase && fases.find((f) => normalizar(f.title) === normalizar(cfg.fase))) ||
    fases.find((f) => f.isInitial) ||
    fases[0];
  if (!fase) throw new ErroAttemics("painel sem fase para receber o lead", false);
  if (cfg.fase && normalizar(fase.title) !== normalizar(cfg.fase)) {
    console.error(`[attemics] fase "${cfg.fase}" não encontrada; usando "${fase.title}"`);
  }
  // Sem o responsável o cartão ainda é criado, só sem dono: melhor que perder o lead.
  const agente = cfg.responsavel
    ? agentes.find((a) => normalizar(a.name) === normalizar(cfg.responsavel))
    : undefined;
  if (cfg.responsavel && !agente) {
    console.error(`[attemics] usuário "${cfg.responsavel}" não encontrado`);
  }
  const porNome = new Map<string, string>();
  const percorrer = (lista: Campo[]) =>
    lista.forEach((c) => {
      if (c.key && c.name) porNome.set(normalizar(c.name), c.key);
      if (c.children) percorrer(c.children);
    });
  percorrer(campos);
  const preparo = {
    painelId,
    faseId: fase.id,
    usuarioId: agente?.userId ?? agente?.id,
    campos: porNome,
  };
  preparoEmCache = { em: Date.now(), chave, preparo };
  return preparo;
}

/** "(11) 90000-0001" → "+5511900000001"; quem mora fora já digita com + e o código do país. */
export function telefoneE164(whatsapp: string) {
  const digitos = whatsapp.replace(/\D/g, "");
  return whatsapp.trim().startsWith("+") ? `+${digitos}` : `+55${digitos}`;
}

export function descricaoDoCartao(cadastro: CadastroAttemics) {
  return [
    `Procedência: ${PROCEDENCIA}`,
    ...cadastro.linhas.filter(([, valor]) => valor).map(([rotulo, valor]) => `${rotulo}: ${valor}`),
  ].join("\n");
}

/**
 * Campos personalizados: só os rótulos que existem no painel, com o mesmo nome.
 * Todos seguem também na descrição, então nada se perde quando falta um campo.
 */
export function camposDoCartao(cadastro: CadastroAttemics, campos: Map<string, string>) {
  return Object.fromEntries(
    cadastro.linhas.flatMap(([rotulo, valor]) => {
      const chave = campos.get(normalizar(rotulo));
      return chave && valor ? [[chave, valor]] : [];
    }),
  );
}

type Cartao = {
  id: string;
  key?: string;
  description?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Cartão já criado para esta simulação? Protege a nova tentativa quando a resposta
 * da criação se perdeu: procura entre os cartões recentes do contato a referência
 * gravada nos metadados (ou na descrição).
 */
async function cartaoExistente(
  cfg: ConfigAttemics,
  painelId: string,
  contatoId: string,
  ref: string,
) {
  const busca = new URLSearchParams({
    PanelId: painelId,
    ContactId: contatoId,
    IncludeDetails: "CustomFields",
    PageSize: "50",
    OrderBy: "CreatedAt",
    OrderDirection: "Descending",
  });
  const pagina = await chamar<{ items?: Cartao[] } | Cartao[]>(
    cfg,
    "GET",
    `/crm/v2/panel/card?${busca}`,
  );
  const cartoes = Array.isArray(pagina) ? pagina : (pagina.items ?? []);
  return cartoes.find(
    (c) =>
      c.metadata?.simulacao === ref || c.description?.includes(`Referência da simulação: ${ref}`),
  );
}

export type EntregaAttemics = { contatoId: string; cartaoId: string };

/** Cria (ou reaproveita) o contato e cria o cartão, uma vez por simulação. */
/** Erro definitivo (4xx): o mesmo pedido de novo não passaria. */
const recusado = (erro: unknown) => erro instanceof ErroAttemics && !erro.retentar;

export async function entregarAoAttemics(
  cfg: ConfigAttemics,
  cadastro: CadastroAttemics,
): Promise<EntregaAttemics> {
  const preparo = await preparar(cfg);
  const corpoContato = {
    name: cadastro.nome,
    phoneNumber: telefoneE164(cadastro.whatsapp),
    // Contato que já existe: não troca o nome, só acrescenta a etiqueta.
    options: { upsert: true, upsertFields: ["Tags"], upsertTagOperation: "INSERTIFNOTEXISTS" },
  };
  const contato = await chamar<{ id: string }>(cfg, "POST", "/core/v1/contact", {
    ...corpoContato,
    ...(cfg.etiqueta ? { tagNames: [cfg.etiqueta] } : {}),
  }).catch((erro) => {
    // Etiqueta recusada (ex.: o Attemics não cria etiquetas novas pela API): segue sem ela.
    if (!cfg.etiqueta || !recusado(erro)) throw erro;
    console.error(
      `[attemics] contato recusado com a etiqueta "${cfg.etiqueta}"; enviando sem`,
      erro,
    );
    return chamar<{ id: string }>(cfg, "POST", "/core/v1/contact", corpoContato);
  });

  const existente = await cartaoExistente(cfg, preparo.painelId, contato.id, cadastro.ref).catch(
    (erro) => {
      // Sem a busca, criar é melhor que perder o lead; a referência no cartão permite juntar depois.
      console.error("[attemics] não foi possível procurar cartão anterior:", erro);
      return undefined;
    },
  );
  if (existente) return { contatoId: contato.id, cartaoId: existente.id };

  const corpoCartao = {
    stepId: preparo.faseId,
    title: `${cadastro.nome} · ${PROCEDENCIA}`,
    description: descricaoDoCartao(cadastro),
    ...(preparo.usuarioId ? { responsibleUserId: preparo.usuarioId } : {}),
    contactIds: [contato.id],
    metadata: { simulacao: cadastro.ref, procedencia: PROCEDENCIA },
  };
  const campos = camposDoCartao(cadastro, preparo.campos);
  const cartao = await chamar<Cartao>(cfg, "POST", "/crm/v2/panel/card", {
    ...corpoCartao,
    customFields: campos,
  }).catch((erro) => {
    // Um campo do painel pode ser lista fixa e recusar um texto novo. Tudo já está na
    // descrição, então o cartão vai sem os campos em vez de o lead ficar sem cartão.
    if (Object.keys(campos).length === 0 || !recusado(erro)) throw erro;
    console.error("[attemics] cartão recusado com campos personalizados; enviando sem", erro);
    return chamar<Cartao>(cfg, "POST", "/crm/v2/panel/card", corpoCartao);
  });
  return { contatoId: contato.id, cartaoId: cartao.id };
}

/** Anotação no cartão (ex.: interesse numa condição escolhida no radar). */
export async function anotarNoAttemics(cfg: ConfigAttemics, cartaoId: string, texto: string) {
  await chamar(cfg, "POST", `/crm/v1/panel/card/${encodeURIComponent(cartaoId)}/note`, {
    text: texto.slice(0, 8000),
  });
}

/** Só para testes: esquece fase, responsável e campos em cache. */
export function esquecerPreparo() {
  preparoEmCache = undefined;
}
