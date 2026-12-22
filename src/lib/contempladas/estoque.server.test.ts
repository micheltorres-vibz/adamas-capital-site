import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const linha = {
  id: 36,
  tipo: "imovel",
  credito: 6_037_000,
  entrada: 2_958_130,
  parcela: 28_793,
  prazo: 208,
  situacao: "reservada",
};

/** Módulo novo a cada teste: a memória de uma hora não passa de um para o outro. */
async function modulo() {
  vi.resetModules();
  return import("@/lib/contempladas/estoque.server");
}

function supabase(...respostas: (() => Response)[]) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    (respostas.length > 1 ? respostas.shift()! : respostas[0])(),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://exemplo.supabase.co/");
  vi.stubEnv("SUPABASE_ANON_KEY", "chave-de-teste");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("estoque de contempladas", () => {
  test("lê só as colunas do contrato, com chave e prazo, e guarda em memória", async () => {
    const fetch = supabase(() => Response.json([linha]));
    const { consultarEstoque } = await modulo();
    await expect(consultarEstoque()).resolves.toEqual({ estado: "disponivel", cartas: [linha] });
    await consultarEstoque();
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(
      "https://exemplo.supabase.co/rest/v1/v_site_contempladas?select=id,tipo,credito,entrada,parcela,prazo,situacao&order=credito.desc,id",
    );
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(init.headers).toMatchObject({ apikey: "chave-de-teste", Range: "0-999" });
  });

  test("continua no bloco seguinte quando o primeiro vem cheio", async () => {
    const cheio = Array.from({ length: 1000 }, (_, i) => ({ ...linha, id: i + 1 }));
    const fetch = supabase(
      () => Response.json(cheio),
      () => Response.json([{ ...linha, id: 1001 }]),
    );
    const { carregarCartas } = await modulo();
    expect(await carregarCartas()).toHaveLength(1001);
    expect(fetch.mock.calls[1][1].headers).toMatchObject({ Range: "1000-1999" });
  });

  test("descarta e registra a linha fora do contrato; campo a mais não passa adiante", async () => {
    supabase(() =>
      Response.json([
        { ...linha, parceiro: "não pode sair" },
        { ...linha, id: 2, tipo: "barco" },
        { ...linha, id: 3, entrada: 0 },
      ]),
    );
    const { consultarEstoque } = await modulo();
    expect((await consultarEstoque()).cartas).toEqual([linha]);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("2 carta(s)"), [2, 3]);
  });

  test("contrato inteiro quebrado é indisponível, não estoque vazio", async () => {
    supabase(() => Response.json([{ ...linha, tipo: "outro" }]));
    const { consultarEstoque } = await modulo();
    expect((await consultarEstoque()).estado).toBe("indisponivel");
  });

  test("falha vira indisponível e não fica na memória", async () => {
    supabase(
      () => new Response("", { status: 500 }),
      () => Response.json([linha]),
    );
    const { consultarEstoque } = await modulo();
    await expect(consultarEstoque()).resolves.toEqual({ estado: "indisponivel", cartas: [] });
    expect((await consultarEstoque()).estado).toBe("disponivel");
  });
});
