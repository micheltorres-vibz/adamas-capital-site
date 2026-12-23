/**
 * Caixa de saída dos leads: o pedido do visitante é gravado em disco antes de
 * qualquer entrega, e cada destino (sistema central e Attemics) é tentado de
 * forma independente, com novas tentativas por até 7 dias. Assim um destino fora
 * do ar não derruba o outro nem perde o lead. Mesmo papel da caixa (Durable
 * Object) da landing page integrada ao Attemics, aqui em arquivo, porque o site
 * roda como servidor Node.
 *
 * Um arquivo por simulação (`<ref>.json`): a referência é a chave contra
 * duplicidade. Entregue tudo, os dados pessoais são apagados e fica só o resumo
 * por 30 dias, para associar interesses posteriores e recusar repetições.
 *
 * Onde o registro fica é um `Armazem`: em produção (Cloudflare Worker), o
 * armazenamento do Durable Object da simulação (`caixa.cloudflare.ts`); em
 * desenvolvimento e nos testes, uma pasta (LEADS_DIR, padrão `.data/leads`).
 */
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export type Destino = "central" | "attemics";
export type EstadoEnvio = "pendente" | "entregue" | "desativado" | "desistiu";

export type Envio = {
  estado: EstadoEnvio;
  tentativas: number;
  /** Instante (ms) da próxima tentativa. */
  proxima: number;
  erro?: string;
  entregueEm?: string;
};

export type Tarefa = {
  id: string;
  tipo: "lead" | "interesse";
  destino: Destino;
  /** Identifica o pedido repetido (ex.: a mesma condição duas vezes): entra uma vez só. */
  chave?: string;
  criadaEm: number;
  /** O que vai ao destino. Apagado (null) depois da entrega. */
  dados: Record<string, unknown> | null;
  envio: Envio;
};

export type Registro = {
  ref: string;
  /** Referência do lead no sistema central, quando não é a própria `ref`. */
  referenciaCentral?: string;
  criadoEm: number;
  /** Origem HTTP do pedido, para só entregar ao CRM o que veio do domínio oficial. */
  origemPedido: string;
  /** Resumo sem dados pessoais, que fica depois da entrega. */
  resumo: Record<string, unknown>;
  attemics?: { contatoId: string; cartaoId: string };
  tarefas: Tarefa[];
};

export type Resultado =
  | { ok: true; attemics?: { contatoId: string; cartaoId: string } }
  | { ok: false; retentar: boolean; erro: string; aguardar?: boolean };

export type Entregador = (tarefa: Tarefa, registro: Registro) => Promise<Resultado>;

export const DESISTIR_APOS_MS = 7 * 864e5;
export const MANTER_RESUMO_MS = 30 * 864e5;
const espera = (tentativas: number) => Math.min(15_000 * 2 ** tentativas, 3 * 3_600_000);

export function pastaDosLeads() {
  return process.env.LEADS_DIR?.trim() || path.join(process.cwd(), ".data", "leads");
}

const REF = /^[0-9a-f-]{36}$/i;
const arquivo = (pasta: string, ref: string) => {
  if (!REF.test(ref)) throw new Error("referência inválida");
  return path.join(pasta, `${ref}.json`);
};

/** Onde os registros ficam, um por referência. */
export type Armazem = {
  ler: (ref: string) => Promise<Registro | null>;
  gravar: (registro: Registro) => Promise<void>;
  apagar: (ref: string) => Promise<void>;
  /** Referências guardadas, para a varredura (só a pasta precisa: o Durable Object tem alarme). */
  listar: () => Promise<string[]>;
};

/** Uma pasta com um arquivo por simulação (desenvolvimento, testes ou servidor Node). */
export function armazemEmPasta(pasta: string): Armazem {
  return {
    async ler(ref) {
      try {
        return JSON.parse(await readFile(arquivo(pasta, ref), "utf8")) as Registro;
      } catch (erro) {
        if ((erro as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw erro;
      }
    },
    async gravar(registro) {
      await mkdir(pasta, { recursive: true, mode: 0o700 });
      const destino = arquivo(pasta, registro.ref);
      const temporario = `${destino}.${process.pid}.tmp`;
      await writeFile(temporario, JSON.stringify(registro), { mode: 0o600 });
      await rename(temporario, destino);
    },
    apagar: (ref) => unlink(arquivo(pasta, ref)),
    async listar() {
      try {
        return (await readdir(pasta))
          .filter((nome) => nome.endsWith(".json"))
          .map((nome) => nome.slice(0, -5))
          .filter((ref) => REF.test(ref));
      } catch {
        return [];
      }
    },
  };
}

/** Aceita a pasta (atalho) ou um armazém pronto. */
const armazem = (onde: string | Armazem) =>
  typeof onde === "string" ? armazemEmPasta(onde) : onde;

export function lerRegistro(onde: string | Armazem, ref: string): Promise<Registro | null> {
  return armazem(onde).ler(ref);
}

/** Envio novo: pendente agora, ou desativado quando o destino não está configurado. */
export function novoEnvio(ativo: boolean, agora = Date.now()): Envio {
  return { estado: ativo ? "pendente" : "desativado", tentativas: 0, proxima: agora };
}

/**
 * Grava o lead. `false` quando a referência já existe: repetição de clique, de
 * recarga ou de pedido não gera segundo lead.
 */
export async function guardarLead(onde: string | Armazem, registro: Registro): Promise<boolean> {
  const a = armazem(onde);
  return comTrava(registro.ref, async () => {
    if (await a.ler(registro.ref)) return false;
    await a.gravar(registro);
    return true;
  });
}

/**
 * Acrescenta tarefas (ex.: um interesse) a um lead existente. `false` se o lead
 * não existe; "limite" quando já recebeu `limite` tarefas do mesmo tipo e destino.
 */
export async function acrescentarTarefas(
  onde: string | Armazem,
  ref: string,
  limite: number,
  tarefas: Tarefa[],
): Promise<boolean | "limite"> {
  const a = armazem(onde);
  return comTrava(ref, async () => {
    const registro = await a.ler(ref);
    if (!registro) return false;
    const chave = tarefas[0]?.chave;
    if (chave && registro.tarefas.some((t) => t.chave === chave)) return true;
    const tipo = tarefas[0]?.tipo;
    const jaTem = registro.tarefas.filter((t) => t.tipo === tipo && t.destino === "central").length;
    if (jaTem >= limite) return "limite";
    registro.tarefas.push(...tarefas);
    await a.gravar(registro);
    return true;
  });
}

// Uma simulação por vez neste processo: entrega e acréscimo não se atropelam.
const travas = new Map<string, Promise<unknown>>();
function comTrava<T>(ref: string, fn: () => Promise<T>): Promise<T> {
  const anterior = travas.get(ref) ?? Promise.resolve();
  const atual = anterior.then(fn, fn);
  const fim = atual.catch(() => undefined);
  travas.set(ref, fim);
  void fim.then(() => travas.get(ref) === fim && travas.delete(ref));
  return atual;
}

const terminou = (t: Tarefa) => t.envio.estado !== "pendente";

/** Tenta as tarefas vencidas de uma simulação, na ordem em que entraram. */
export function processar(
  onde: string | Armazem,
  ref: string,
  entregar: Entregador,
  agora = () => Date.now(),
): Promise<Registro | null> {
  const a = armazem(onde);
  return comTrava(ref, async () => {
    const registro = await a.ler(ref);
    if (!registro) return null;

    // Cada destino recebe na ordem em que as tarefas entraram: o interesse nunca chega
    // antes do lead, mesmo quando o lead ainda está em nova tentativa.
    const destinosEmEspera = new Set<string>();
    for (const tarefa of registro.tarefas) {
      if (terminou(tarefa)) continue;
      if (destinosEmEspera.has(tarefa.destino) || tarefa.envio.proxima > agora()) {
        destinosEmEspera.add(tarefa.destino);
        continue;
      }
      let resultado: Resultado;
      try {
        resultado = await entregar(tarefa, registro);
      } catch (erro) {
        resultado = { ok: false, retentar: true, erro: String(erro) };
      }
      if (resultado.ok) {
        if (resultado.attemics) registro.attemics = resultado.attemics;
        tarefa.envio = {
          ...tarefa.envio,
          estado: "entregue",
          entregueEm: new Date(agora()).toISOString(),
          erro: undefined,
        };
      } else if (resultado.aguardar) {
        // Depende de outra tarefa (ex.: o cartão ainda não existe): tenta depois, sem contar.
        tarefa.envio = { ...tarefa.envio, proxima: agora() + espera(0) };
      } else if (!resultado.retentar || agora() - tarefa.criadaEm > DESISTIR_APOS_MS) {
        tarefa.envio = { ...tarefa.envio, estado: "desistiu", erro: resultado.erro };
        console.error(
          `[leads] ${ref}: desisti de entregar ${tarefa.tipo} a ${tarefa.destino} (${resultado.erro})`,
        );
      } else {
        const tentativas = tarefa.envio.tentativas + 1;
        tarefa.envio = {
          ...tarefa.envio,
          tentativas,
          proxima: agora() + espera(tentativas),
          erro: resultado.erro,
        };
      }
      if (tarefa.envio.estado === "entregue") tarefa.dados = null;
      if (tarefa.envio.estado === "pendente") destinosEmEspera.add(tarefa.destino);
      await a.gravar(registro);
    }

    // Tudo entregue (ou sem destino): só o resumo fica, sem dados pessoais.
    if (
      registro.tarefas.every(
        (t) => t.envio.estado === "entregue" || t.envio.estado === "desativado",
      )
    ) {
      if (registro.tarefas.some((t) => t.dados !== null)) {
        registro.tarefas.forEach((t) => (t.dados = null));
        await a.gravar(registro);
      }
    }
    return registro;
  });
}

/** Resolvido, sem dados pessoais e com o resumo vencido: pode sair da caixa. */
export function podeEsquecer(registro: Registro, agora = Date.now()) {
  const resolvido = registro.tarefas.every((t) => t.envio.estado !== "pendente");
  const semDados = registro.tarefas.every((t) => t.dados === null);
  return resolvido && semDados && agora - registro.criadoEm > MANTER_RESUMO_MS;
}

/**
 * Próximo instante em que a simulação precisa de atenção: a tarefa pendente mais
 * próxima ou, sem pendências, o fim do prazo do resumo. Usado pelo alarme do Durable Object.
 */
export function proximaVez(registro: Registro): number {
  const pendentes = registro.tarefas.filter((t) => t.envio.estado === "pendente");
  if (pendentes.length) return Math.min(...pendentes.map((t) => t.envio.proxima));
  return registro.criadoEm + MANTER_RESUMO_MS + 1;
}

/** Passa por todas as simulações: entrega o que venceu e apaga resumos antigos. */
export async function varrer(
  onde: string | Armazem,
  entregar: Entregador,
  agora = () => Date.now(),
) {
  const a = armazem(onde);
  for (const ref of await a.listar()) {
    try {
      const registro = await processar(a, ref, entregar, agora);
      if (registro && podeEsquecer(registro, agora())) await a.apagar(ref);
    } catch (erro) {
      console.error(`[leads] ${ref}: falha ao processar`, erro);
    }
  }
}
