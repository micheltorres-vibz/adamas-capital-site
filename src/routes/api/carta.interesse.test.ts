import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { Carta } from "@/lib/contempladas/cartas";
import { carregarCartas } from "@/lib/contempladas/estoque.server";
import { esquecerPreparo } from "@/lib/leads/attemics.server";
import { Route } from "@/routes/api/carta.interesse";

vi.mock("@/lib/contempladas/estoque.server", () => ({ carregarCartas: vi.fn() }));
vi.mock("@/lib/leads/registro.server", async (original) => ({
  ...(await original<object>()),
  iniciarTrabalhador: () => {},
}));

type Handler = (ctx: { request: Request }) => Promise<Response>;
const POST = (Route.options.server as { handlers: { POST: Handler } }).handlers.POST;

const SITE = "https://adamascapital.com.br";
const carta: Carta = {
  id: 36,
  tipo: "imovel",
  credito: 153_966,
  entrada: 75_443.5,
  parcela: 1_166,
  prazo: 172,
  situacao: "disponivel",
};
const pedido = (extra: object = {}) => ({
  ref: crypto.randomUUID(),
  carta: 36,
  nome: "Teste Mock",
  whatsapp: "(11) 90000-0001",
  rastreamento: { utm_source: "google" },
  ...extra,
});

let ip = 0;
/** Um endereço por pedido, para o limite de envios não misturar os testes. */
const enviar = (corpo: unknown, cabecalhos: Record<string, string> = {}) =>
  POST({
    request: new Request(`${SITE}/api/carta/interesse`, {
      method: "POST",
      headers: { origin: SITE, "cf-connecting-ip": `10.0.0.${++ip}`, ...cabecalhos },
      body: JSON.stringify(corpo),
    }),
  });

/** Attemics falso: guarda cartões e anotações. */
function attemicsFalso() {
  const cartoes: { title: string; description: string }[] = [];
  const notas: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const { pathname } = new URL(url);
    if (pathname.endsWith("/note")) {
      notas.push(String(init.body));
      return Response.json({ id: "n" });
    }
    if (pathname === "/core/v1/contact") return Response.json({ id: "c1" });
    if (pathname === "/crm/v2/panel/card" && init.method === "POST") {
      cartoes.push(JSON.parse(init.body as string));
      return Response.json({ id: `k${cartoes.length}` });
    }
    if (pathname === "/crm/v2/panel/card") return Response.json({ items: [] });
    if (pathname.startsWith("/crm/v1/panel/"))
      return Response.json(
        pathname.includes("custom-field")
          ? []
          : { id: "p", steps: [{ id: "f1", title: "Lead Novo", isInitial: true }] },
      );
    return Response.json([]);
  });
  return { cartoes, notas };
}

let pasta: string;
beforeEach(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "leads-carta-"));
  esquecerPreparo();
  vi.stubEnv("LEADS_DIR", pasta);
  vi.stubEnv("LEADS_WEBHOOK_URL", "");
  vi.stubEnv("ATTEMICS_TOKEN", "t");
  vi.stubEnv("ATTEMICS_PAINEL_ID", "p");
  vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
  vi.stubEnv("VITE_SITE_URL", SITE);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.mocked(carregarCartas).mockResolvedValue([carta]);
});

afterEach(async () => {
  // A entrega segue depois da resposta: espera terminar antes de apagar a pasta.
  await vi.waitFor(async () => {
    for (const nome of await readdir(pasta)) {
      expect(nome).toMatch(/\.json$/);
      expect(await readFile(path.join(pasta, nome), "utf8")).not.toContain('"pendente"');
    }
  });
  await new Promise((r) => setTimeout(r, 20));
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(pasta, { recursive: true, force: true });
});

describe("POST /api/carta/interesse", () => {
  test("cria o cartão com a Ref. Adamas e os valores do estoque, não os do navegador", async () => {
    const { cartoes } = attemicsFalso();
    const resposta = await enviar(pedido({ credito: 1 }));
    expect(resposta.status).toBe(200);
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    const descricao = cartoes[0].description.replace(/\u00a0/g, " ");
    expect(descricao).toContain("Ponto de conversão: Cartas contempladas");
    expect(descricao).toContain("Ref. Adamas: 36");
    expect(descricao).toContain("Situação da carta: Disponível");
    expect(descricao).toContain("Crédito pretendido: R$ 153.966");
    expect(descricao).toContain("Entrada: R$ 75.443,50");
    expect(descricao).toContain("Parcelas: 172 de R$ 1.166");
    expect(descricao).toContain("utm_source: google");
  });

  test("carta reservada ou fora do estoque: o lead entra e o cartão avisa", async () => {
    const { cartoes } = attemicsFalso();
    vi.mocked(carregarCartas).mockResolvedValue([{ ...carta, situacao: "reservada" }]);
    expect((await enviar(pedido())).status).toBe(200);
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    expect(cartoes[0].description).toContain("Situação da carta: Reservada");
    expect((await enviar(pedido({ carta: 999 }))).status).toBe(200);
    await vi.waitFor(() => expect(cartoes).toHaveLength(2));
    expect(cartoes[1].description).toContain("Ref. Adamas: 999");
    expect(cartoes[1].description).toContain("Fora do estoque");
  });

  test("estoque fora do ar não perde o lead", async () => {
    const { cartoes } = attemicsFalso();
    vi.mocked(carregarCartas).mockRejectedValue(new Error("fora do ar"));
    expect((await enviar(pedido())).status).toBe(200);
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    expect(cartoes[0].description).toContain("Situação da carta: Não confirmada");
  });

  test("segunda carta da mesma pessoa vira anotação no mesmo cartão, uma vez só", async () => {
    const { cartoes, notas } = attemicsFalso();
    vi.mocked(carregarCartas).mockResolvedValue([carta, { ...carta, id: 40 }]);
    const primeiro = pedido();
    await enviar(primeiro);
    expect((await enviar(primeiro)).status).toBe(200);
    expect((await enviar({ ref: primeiro.ref, carta: 40 })).status).toBe(200);
    expect((await enviar({ ref: primeiro.ref, carta: 40 })).status).toBe(200);
    await vi.waitFor(() => expect(notas).toHaveLength(1));
    expect(notas[0]).toContain("Ref. 40");
    expect(cartoes).toHaveLength(1);
  });

  test("referência desconhecida responde 404, para a página pedir o contato", async () => {
    attemicsFalso();
    expect((await enviar({ ref: crypto.randomUUID(), carta: 36 })).status).toBe(404);
  });

  test("passou do limite de cartas por pedido: responde 409, diferente do excesso de envios", async () => {
    attemicsFalso();
    const primeiro = pedido();
    await enviar(primeiro);
    const respostas: number[] = [];
    for (let id = 100; id < 111; id++) {
      respostas.push((await enviar({ ref: primeiro.ref, carta: id })).status);
    }
    expect(respostas.slice(0, 10)).toEqual(Array(10).fill(200));
    expect(respostas[10]).toBe(409);
  });

  test("recusa contato inválido e pedido de outro site", async () => {
    attemicsFalso();
    expect((await enviar(pedido({ nome: "Ana" }))).status).toBe(422);
    expect((await enviar(pedido({ whatsapp: "123" }))).status).toBe(422);
    expect((await enviar(pedido({ carta: -1 }))).status).toBe(422);
    expect((await enviar(pedido(), { origin: "https://outro.com" })).status).toBe(403);
    expect(await readdir(pasta)).toEqual([]);
  });

  test("o sistema central recebe a carta e a segunda carta com o mesmo funil e a mesma referência", async () => {
    attemicsFalso();
    const attemics = globalThis.fetch;
    const envios: { corpo: Record<string, unknown>; chave: string | null }[] = [];
    vi.stubEnv("LEADS_WEBHOOK_URL", "https://central.falso/receber-lead");
    vi.stubEnv("LEADS_WEBHOOK_CHAVE", "chave-de-teste");
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (!url.startsWith("https://central.falso")) return attemics(url, init);
      envios.push({
        corpo: JSON.parse(init.body as string),
        chave: new Headers(init.headers).get("x-adamas-chave"),
      });
      return Response.json({ situacao: "novo" });
    });
    vi.mocked(carregarCartas).mockResolvedValue([carta, { ...carta, id: 40 }]);
    const primeiro = pedido();
    await enviar(primeiro);
    await enviar({ ref: primeiro.ref, carta: 40 });
    await vi.waitFor(() => expect(envios).toHaveLength(2));
    expect(envios[0].corpo).toMatchObject({
      funil: "cartas-contempladas",
      referencia: primeiro.ref,
      nome: "Teste Mock",
      cartaContemplada: { referenciaAdamas: 36, carta: { credito: 153_966 } },
    });
    expect(envios[1].corpo).toMatchObject({
      evento: "interesse-carta",
      funil: "cartas-contempladas",
      referencia: primeiro.ref,
      referenciaAdamas: 40,
    });
    expect(envios.map((e) => e.chave)).toEqual(["chave-de-teste", "chave-de-teste"]);
  });
});
