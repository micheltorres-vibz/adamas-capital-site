/**
 * Acesso à caixa de leads do Cloudflare (Durable Object `CaixaLeads`, em
 * `caixa-cloudflare.server.ts`) a partir das rotas. Separado da classe para que o
 * registro não dependa dela.
 */
import type { Registro, Tarefa } from "@/lib/leads/caixa.server";

type Stub = { fetch: (url: string, init: RequestInit) => Promise<Response> };
export type NamespaceCaixa = { idFromName: (nome: string) => unknown; get: (id: unknown) => Stub };

export type PedidoCaixa =
  | { acao: "guardar"; registro: Registro }
  | { acao: "acrescentar"; ref: string; limite: number; tarefas: Tarefa[] };

/** Binding do Durable Object, presente só no Worker (em `vite dev` a caixa é a pasta). */
export function caixaNoCloudflare(): NamespaceCaixa | undefined {
  return (globalThis as { __env__?: { CAIXA_LEADS?: NamespaceCaixa } }).__env__?.CAIXA_LEADS;
}

/** Envia o pedido à caixa da simulação e devolve a resposta dela. */
export async function pedirACaixa<T>(caixas: NamespaceCaixa, ref: string, pedido: PedidoCaixa) {
  const caixa = caixas.get(caixas.idFromName(ref));
  const resposta = await caixa.fetch("https://caixa-leads/", {
    method: "POST",
    body: JSON.stringify(pedido),
  });
  if (!resposta.ok) throw new Error(`caixa de leads respondeu ${resposta.status}`);
  return (await resposta.json()) as T;
}
