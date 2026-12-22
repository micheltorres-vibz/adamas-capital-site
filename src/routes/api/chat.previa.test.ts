import { afterEach, expect, test, vi } from "vitest";

import { carregarGrupos } from "@/lib/mercado/supabase.server";
import { Route } from "@/routes/api/chat.previa";

vi.mock("@/lib/mercado/supabase.server", () => ({ carregarGrupos: vi.fn() }));

type Handler = (ctx: { request: Request }) => Promise<Response>;
const GET = (Route.options.server as { handlers: { GET: Handler } }).handlers.GET;
const pedir = (busca: string) =>
  GET({ request: new Request(`http://site/api/chat/previa?${busca}`) });

afterEach(() => vi.restoreAllMocks());

test("falha de leitura vira orientação sem números, não erro", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(carregarGrupos).mockRejectedValueOnce(new Error("fora do ar"));
  const resposta = await pedir("bem=imoveis&credito=300000");
  expect(resposta.status).toBe(200);
  expect(await resposta.json()).toMatchObject({ situacao: "indisponivel" });
});

test("lê os parâmetros da busca e não guarda em cache", async () => {
  vi.mocked(carregarGrupos).mockResolvedValueOnce([]);
  const resposta = await pedir("bem=carro&parcela=1.500");
  expect(await resposta.json()).toMatchObject({ situacao: "sem-previa" });
  expect(resposta.headers.get("cache-control")).toBe("no-store");
});
