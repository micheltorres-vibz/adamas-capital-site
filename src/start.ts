import { createMiddleware, createStart } from "@tanstack/react-start";

import { destinoPermanente } from "@/lib/redirecionamentos";

/**
 * `www.` → domínio sem `www`, com 301: um endereço só para o Google e para os
 * leads (o Attemics só recebe o que vem do domínio oficial). Os dois nomes
 * apontam para o mesmo Worker (Custom Domains no wrangler.jsonc).
 */
const wwwMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice(4);
    return new Response(null, {
      status: 301,
      headers: { Location: url.toString(), "Cache-Control": "public, max-age=86400" },
    });
  }
  return next();
});

/**
 * `/pagina/` → `/pagina` com 301 (permanente).
 *
 * Sem isto o roteador responde 307 (temporário), e o Google trata as duas
 * formas como URLs distintas por mais tempo. A raiz `/` passa direto.
 */
const trailingSlashMiddleware = createMiddleware().server(async ({ next, request }) => {
  const url = new URL(request.url);
  const { pathname } = url;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const semBarra = pathname.replace(/\/+$/, "") || "/";
    return new Response(null, {
      status: 301,
      headers: {
        Location: `${semBarra}${url.search}`,
        "Cache-Control": "public, max-age=86400",
      },
    });
  }
  return next();
});

/** Endereços renomeados depois de publicados → 301 para o atual (src/lib/redirecionamentos.ts). */
const renomeadosMiddleware = createMiddleware().server(async ({ next, request }) => {
  const destino = destinoPermanente(new URL(request.url));
  if (destino) {
    return new Response(null, {
      status: 301,
      headers: { Location: destino, "Cache-Control": "public, max-age=86400" },
    });
  }
  return next();
});

/**
 * O SSR responde `cache-control: private`, o que impede a CDN da
 * hospedagem de guardar qualquer página: toda visita vai até
 * a origem.
 *
 * As páginas não leem nem gravam cookies, então uma cópia compartilhada serve
 * a todos. `max-age=0` faz o navegador revalidar; `s-maxage` vale para a CDN;
 * `stale-while-revalidate` responde na hora com a cópia vencida enquanto
 * atualiza em segundo plano. A janela é curta de propósito: HTML antigo aponta
 * para assets com hash do deploy anterior, que deixam de existir.
 */
const EDGE_CACHE_CONTROL = "public, max-age=0, s-maxage=300, stale-while-revalidate=600";

const edgeCacheMiddleware = createMiddleware().server(async ({ next, request, handlerType }) => {
  const result = await next();
  const { response } = result;

  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    handlerType !== "router" ||
    response.status !== 200 ||
    response.headers.has("set-cookie") ||
    !(response.headers.get("content-type") ?? "").includes("text/html")
  ) {
    return result;
  }

  try {
    response.headers.set("Cache-Control", EDGE_CACHE_CONTROL);
  } catch {
    // Cabeçalhos imutáveis: mantém o padrão do framework em vez de falhar.
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [
    wwwMiddleware,
    trailingSlashMiddleware,
    renomeadosMiddleware,
    edgeCacheMiddleware,
  ],
}));
