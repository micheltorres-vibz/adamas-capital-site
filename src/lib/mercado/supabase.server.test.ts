import { afterEach, describe, expect, test, vi } from "vitest";

import { carregarGrupos } from "@/lib/mercado/supabase.server";

describe("carregarGrupos", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("cada pedido ao Supabase tem prazo para responder", async () => {
    vi.stubEnv("SUPABASE_URL", "https://exemplo.supabase.co");
    vi.stubEnv("SUPABASE_ANON_KEY", "chave-de-teste");
    const fetch = vi.fn(async () => new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetch);

    await expect(carregarGrupos()).resolves.toEqual([]);
    const [, opcoes] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    // Sem prazo, um Supabase que não responde prende a renderização da página e, no
    // Worker, deixa a memória compartilhada presa numa promessa que nunca termina.
    expect(opcoes.signal).toBeInstanceOf(AbortSignal);
  });
});
