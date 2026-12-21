/** Utilidades das rotas de lead: resposta JSON, origem e limite por endereço. */

export function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** Só as páginas do próprio site registram leads. Devolve a origem aceita ou null. */
export function origemDoSite(request: Request): string | null {
  const origem = request.headers.get("origin");
  if (!origem || !URL.canParse(origem)) return null;
  const host = request.headers.get("x-forwarded-host") ?? new URL(request.url).host;
  return new URL(origem).host === host ? origem : null;
}

export const TAMANHO_MAXIMO = 8_000;

/** Lê o corpo JSON com teto de tamanho. `undefined` = inválido ou grande demais. */
export async function lerJson(request: Request): Promise<unknown> {
  const texto = await request.text();
  if (texto.length > TAMANHO_MAXIMO) return undefined;
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

/** Limite simples por endereço, em memória: freia robôs sem atrapalhar quem compara opções. */
export function criarLimite(maximo: number, janelaMs: number) {
  const vistos = new Map<string, number[]>();
  return (request: Request) => {
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "local";
    const agora = Date.now();
    const recentes = (vistos.get(ip) ?? []).filter((t) => agora - t < janelaMs);
    if (recentes.length >= maximo) {
      vistos.set(ip, recentes);
      return false;
    }
    recentes.push(agora);
    vistos.set(ip, recentes);
    if (vistos.size > 5_000) vistos.clear();
    return true;
  };
}
