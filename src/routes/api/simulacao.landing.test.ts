import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { esquecerPreparo } from "@/lib/leads/attemics.server";
import type { GrupoSite } from "@/lib/mercado/radar";
import { carregarGrupos } from "@/lib/mercado/supabase.server";
import { Route } from "@/routes/api/simulacao.landing";

vi.mock("@/lib/mercado/supabase.server", () => ({ carregarGrupos: vi.fn() }));
vi.mock("@/lib/leads/registro.server", async (original) => ({
  ...(await original<object>()),
  iniciarTrabalhador: () => {},
}));

type Handler = (ctx: { request: Request }) => Promise<Response>;
const POST = (Route.options.server as { handlers: { POST: Handler } }).handlers.POST;

const SITE = "https://adamascapital.com.br";
const CENTRAL = "https://central.falso/receber-lead";
const grupo: GrupoSite = {
  cnpj8: "11111111",
  nome_exibicao: "Administradora Secreta",
  codigo_grupo: "G1",
  segmento: 1,
  data_base: "2026-09-01",
  assembleias: 10,
  prazo_meses: 200,
  meses_restantes: 200,
  valor_medio_bem: 300_000,
  taxa_adm: 20,
  cotas_ativas: 500,
  pct_atraso: 5,
  pct_excluidas: 10,
  ritmo_12m: 0.3,
  bases_12m: 12,
  data_base_referencia: "2026-09-01",
  defasada: false,
};

const pedido = (extra: object = {}) => ({
  ref: crypto.randomUUID(),
  nome: "Teste Mock",
  whatsapp: "(11) 90000-0001",
  prazo: "agora",
  rastreamento: { utm_source: "google", gclid: "abc" },
  objetivo: "imovel",
  credito: 300_000,
  ...extra,
});

let ip = 0;
const enviar = (corpo: unknown, cabecalhos: Record<string, string> = {}) =>
  POST({
    request: new Request(`${SITE}/api/simulacao/landing`, {
      method: "POST",
      headers: { origin: SITE, "cf-connecting-ip": `10.1.0.${++ip}`, ...cabecalhos },
      body: JSON.stringify(corpo),
    }),
  });

let pasta: string;
let central: Record<string, unknown>[];
let cartoes: { description: string }[];
beforeEach(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "leads-landing-"));
  central = [];
  cartoes = [];
  esquecerPreparo();
  vi.stubEnv("LEADS_DIR", pasta);
  vi.stubEnv("LEADS_WEBHOOK_URL", CENTRAL);
  vi.stubEnv("ATTEMICS_TOKEN", "t");
  vi.stubEnv("ATTEMICS_PAINEL_ID", "p");
  vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
  vi.stubEnv("VITE_SITE_URL", SITE);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.mocked(carregarGrupos).mockResolvedValue([grupo]);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url === CENTRAL) {
      central.push(JSON.parse(init.body as string));
      return new Response(null);
    }
    const { pathname } = new URL(url);
    if (pathname === "/core/v1/contact") return Response.json({ id: "c1" });
    if (pathname === "/crm/v2/panel/card" && init.method === "POST") {
      cartoes.push(JSON.parse(init.body as string));
      return Response.json({ id: "k1" });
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

const chegou = () =>
  vi.waitFor(() => {
    expect(central).toHaveLength(1);
    expect(cartoes).toHaveLength(1);
  });

describe("POST /api/simulacao/landing", () => {
  test("imóvel: lead nos dois destinos, com o funil próprio, e só o total de grupos na resposta", async () => {
    const resposta = await enviar(pedido());
    const texto = await resposta.text();
    expect(resposta.status).toBe(200);
    expect(JSON.parse(texto)).toEqual({ success: true, grupos: 1 });
    expect(texto).not.toContain("Secreta");

    await chegou();
    expect(central[0]).toMatchObject({
      funil: "landing-simulacao",
      nome: "Teste Mock",
      contexto: { segmento: "imoveis", credito: 300_000 },
      rastreamento: { utm_source: "google", gclid: "abc" },
    });
    const descricao = cartoes[0].description.replace(/\u00a0/g, " ");
    expect(descricao).toContain("Ponto de conversão: Landing page de simulação");
    expect(descricao).toContain("Objetivo: Comprar ou construir um imóvel");
    expect(descricao).toContain("Crédito pretendido: R$ 300.000");
    expect(descricao).toContain("Prazo: O quanto antes");
    expect(descricao).toContain("gclid: abc");
  });

  test("lucrar com consórcios: leva o valor mensal, não um crédito", async () => {
    const resposta = await enviar(pedido({ objetivo: "lucro", credito: undefined, mensal: 1_500 }));
    expect(await resposta.json()).toEqual({ success: true, grupos: null });
    await chegou();
    expect(central[0]).toMatchObject({ interesse: "rendimentos", parcela: 1_500 });
    expect(central[0].contexto).not.toHaveProperty("credito");
    expect(cartoes[0].description.replace(/\u00a0/g, " ")).toContain(
      "Investimento mensal: R$ 1.500",
    );
  });

  test("crédito com imóvel: chega ao sistema como home equity, com o valor do imóvel", async () => {
    await enviar(pedido({ objetivo: "garantia", credito: 200_000, valorImovel: 600_000 }));
    await chegou();
    expect(central[0]).toMatchObject({
      contexto: { ferramenta: "home-equity", credito: 200_000 },
      landing: { valorImovel: 600_000 },
    });
  });

  test("veículo: usa a categoria escolhida", async () => {
    await enviar(pedido({ objetivo: "veiculo", segmento: "pesados" }));
    await chegou();
    expect(central[0]).toMatchObject({ contexto: { segmento: "pesados" } });
  });

  test("dados de mercado fora do ar: o lead entra do mesmo jeito, sem número de grupos", async () => {
    vi.mocked(carregarGrupos).mockRejectedValue(new Error("fora do ar"));
    const resposta = await enviar(pedido());
    expect(await resposta.json()).toEqual({ success: true, grupos: null });
    await chegou();
  });

  test("o mesmo envio repetido não cria outro lead", async () => {
    const corpo = pedido();
    await enviar(corpo);
    await chegou();
    expect((await enviar(corpo)).status).toBe(200);
    await new Promise((r) => setTimeout(r, 30));
    expect(central).toHaveLength(1);
    expect(cartoes).toHaveLength(1);
  });

  test("recusa dados que não combinam com o objetivo e outra origem", async () => {
    expect((await enviar(pedido({ objetivo: "veiculo" }))).status).toBe(422);
    expect((await enviar(pedido({ objetivo: "lucro" }))).status).toBe(422);
    expect((await enviar(pedido({ nome: "Teste" }))).status).toBe(422);
    expect((await enviar(pedido({ whatsapp: "123" }))).status).toBe(422);
    expect((await enviar(pedido(), { origin: "https://outro.com" })).status).toBe(403);
    expect(central).toHaveLength(0);
  });
});
