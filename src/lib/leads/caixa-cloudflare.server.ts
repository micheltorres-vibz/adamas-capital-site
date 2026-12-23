/**
 * Caixa de saída dos leads no Cloudflare Worker: um Durable Object por simulação
 * (nome = referência), com as mesmas regras de `caixa.server.ts`. O registro fica
 * no armazenamento do objeto, e o alarme faz o papel do trabalhador de um minuto
 * do servidor Node: dispara na próxima tarefa vencida e, sem pendências, no fim do
 * prazo do resumo, quando o registro é apagado.
 *
 * O binding (CAIXA_LEADS) e a migração ficam no wrangler.jsonc; a classe é
 * publicada por `src/exports.cloudflare.ts`.
 */
import {
  acrescentarTarefas,
  guardarLead,
  MANTER_RESUMO_MS,
  podeEsquecer,
  processar,
  proximaVez,
  type Armazem,
  type Registro,
  type Tarefa,
} from "@/lib/leads/caixa.server";
import type { PedidoCaixa } from "@/lib/leads/caixa-remota.server";
import { entregar } from "@/lib/leads/registro.server";

type Armazenamento = {
  get: <T>(chave: string) => Promise<T | undefined>;
  put: (chave: string, valor: unknown) => Promise<void>;
  deleteAll: () => Promise<void>;
  setAlarm: (instante: number) => Promise<void>;
};
const CHAVE = "registro";

export class CaixaLeads {
  private armazenamento: Armazenamento;
  private armazem: Armazem;

  constructor(estado: { storage: Armazenamento }, env: Record<string, unknown>) {
    this.armazenamento = estado.storage;
    // As entregas leem process.env (como no servidor Node). O Worker já o preenche com as
    // variáveis e segredos; isto garante o mesmo dentro do Durable Object.
    for (const [nome, valor] of Object.entries(env)) {
      if (typeof valor === "string" && process.env[nome] === undefined) process.env[nome] = valor;
    }
    const s = this.armazenamento;
    this.armazem = {
      ler: async () => (await s.get<Registro>(CHAVE)) ?? null,
      gravar: (registro) => s.put(CHAVE, registro),
      apagar: () => s.deleteAll(),
      listar: async () => {
        const registro = await s.get<Registro>(CHAVE);
        return registro ? [registro.ref] : [];
      },
    };
  }

  async fetch(request: Request) {
    const pedido = (await request.json()) as PedidoCaixa;
    if (pedido.acao === "guardar") {
      const novo = await guardarLead(this.armazem, pedido.registro);
      if (novo) await this.armazenamento.setAlarm(Date.now());
      return Response.json({ novo });
    }
    const resultado = await acrescentarTarefas(
      this.armazem,
      pedido.ref,
      pedido.limite,
      pedido.tarefas,
    );
    if (resultado === true) await this.armazenamento.setAlarm(Date.now());
    return Response.json({ resultado });
  }

  async alarm() {
    const antes = await this.armazem.ler("");
    if (!antes) return;
    const pendentesAntes = new Set(
      antes.tarefas.filter((t) => t.envio.estado === "pendente").map((t) => t.id),
    );

    const depois = await processar(this.armazem, antes.ref, entregar);
    if (!depois) return;

    // Esgotou as tentativas: os dados vão ao log do Worker para recuperação manual
    // (como na outra LP), já que o armazenamento do objeto não é consultável à mão. Os do formulário
    // de contato não vão: se o e-mail saiu, estão nele; se também falhou, o contato se perde, e fica
    // só o aviso de `processar`, com a referência.
    for (const t of depois.tarefas) {
      if (t.dados?.funil === "formulario-contato") continue;
      if (pendentesAntes.has(t.id) && t.envio.estado === "desistiu" && t.dados) {
        const noCentral =
          t.destino === "central" && depois.referenciaCentral
            ? ` (no sistema central: ${depois.referenciaCentral})`
            : "";
        console.error(
          `[leads] ${depois.ref}${noCentral}: ${t.tipo} não entregue a ${t.destino}; dados para recuperação manual:`,
          JSON.stringify(t.dados),
        );
      }
    }

    const semPendencia = depois.tarefas.every((t) => t.envio.estado !== "pendente");
    const vencido = Date.now() - depois.criadoEm > MANTER_RESUMO_MS;
    if (podeEsquecer(depois) || (semPendencia && vencido)) {
      await this.armazenamento.deleteAll();
      return;
    }
    await this.armazenamento.setAlarm(Math.max(proximaVez(depois), Date.now() + 1_000));
  }
}
