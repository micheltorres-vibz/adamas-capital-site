import { createHmac } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { esquecerPreparo } from "@/lib/leads/attemics.server";
import { lerWhatsapp, referenciaDoChat } from "@/lib/leads/chat.server";
import type { GrupoSite } from "@/lib/mercado/radar";
import { carregarGrupos } from "@/lib/mercado/supabase.server";
import { Route } from "@/routes/api/chat.contato";

vi.mock("@/lib/mercado/supabase.server", () => ({ carregarGrupos: vi.fn() }));
vi.mock("@/lib/leads/registro.server", async (original) => ({
  ...(await original<object>()),
  iniciarTrabalhador: () => {},
}));

type Handler = (ctx: { request: Request }) => Promise<Response>;
const POST = (Route.options.server as { handlers: { POST: Handler } }).handlers.POST;

const SEGREDO = "whsec_teste";
const valido = {
  nome: "Ana",
  whatsapp: "5511900000001",
  bem: "imoveis",
  credito: "300000",
  prioridade: "ritmo",
  resumo: "Quer sair do aluguel.\nPrefere ritmo.",
  system: { contactId: "contato-1", test: false, campaign: { x: "y".repeat(20_000) } },
};

const grupo: GrupoSite = {
  cnpj8: "11111111",
  nome_exibicao: "Adm X",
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

function enviar(corpo: unknown, opcoes: { segredo?: string; atraso?: number } = {}) {
  const texto = JSON.stringify(corpo);
  const instante = String(Math.floor(Date.now() / 1000) - (opcoes.atraso ?? 0));
  const assinatura = createHmac("sha256", opcoes.segredo ?? SEGREDO)
    .update(`${instante}.${texto}`)
    .digest("hex");
  return POST({
    request: new Request("https://adamascapital.com.br/api/chat/contato", {
      method: "POST",
      headers: { "X-Webhook-Timestamp": instante, "X-Webhook-Signature": `v1=${assinatura}` },
      body: texto,
    }),
  });
}

/** Attemics falso: guarda os cartões criados. */
function attemicsFalso() {
  const cartoes: { title: string; description: string; metadata: { simulacao: string } }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const { pathname } = new URL(url);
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
  return cartoes;
}

let pasta: string;
beforeEach(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "leads-chat-"));
  esquecerPreparo();
  vi.stubEnv("LEADS_DIR", pasta);
  vi.stubEnv("LEADS_WEBHOOK_URL", "");
  vi.stubEnv("DMCHAMP_ASSINATURA", SEGREDO);
  vi.stubEnv("ATTEMICS_TOKEN", "t");
  vi.stubEnv("ATTEMICS_PAINEL_ID", "p");
  vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
  vi.stubEnv("VITE_SITE_URL", "https://adamascapital.com.br");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.mocked(carregarGrupos).mockResolvedValue([grupo]);
});
/** A entrega segue depois da resposta: espera terminar antes de apagar a pasta. */
async function entregasTerminadas() {
  for (const nome of await readdir(pasta)) {
    expect(nome).toMatch(/\.json$/);
    const texto = await readFile(path.join(pasta, nome), "utf8");
    expect(texto).not.toContain('"pendente"');
  }
}

afterEach(async () => {
  await vi.waitFor(entregasTerminadas);
  await new Promise((r) => setTimeout(r, 20));
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(pasta, { recursive: true, force: true });
});

describe("POST /api/chat/contato", () => {
  test("cria o cartão com o que a pessoa quer e a condição mostrada", async () => {
    const cartoes = attemicsFalso();
    const resposta = await enviar(valido);
    const dados = await resposta.json();
    expect(dados).toMatchObject({ registrado: true });
    expect(dados).not.toHaveProperty("teste");
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    const { title, description } = cartoes[0];
    expect(title).toBe("Ana · Site Adamas Capital");
    expect(description).toContain("WhatsApp: (11) 90000-0001");
    expect(description).toContain("Ponto de conversão: Chat do site");
    expect(description).toMatch(/Crédito pretendido: .*300\.000/);
    expect(description).toMatch(/Condição de referência: .*Adm X, grupo G1/);
    expect(description).toContain("Prioridade: Ritmo de contemplação");
    expect(description).toContain("Resumo da conversa: Quer sair do aluguel. Prefere ritmo.");
  });

  test("repetir na mesma conversa não cria outro cartão", async () => {
    const cartoes = attemicsFalso();
    await enviar(valido);
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    expect(await (await enviar({ ...valido, whatsapp: "11 90000-0001" })).json()).toMatchObject({
      registrado: true,
    });
    await new Promise((r) => setTimeout(r, 50));
    expect(cartoes).toHaveLength(1);
    expect(await readdir(pasta)).toHaveLength(1);
  });

  test("a resposta ao chat não traz administradora nem grupo", async () => {
    attemicsFalso();
    expect(await (await enviar(valido)).text()).not.toMatch(/Adm X|G1/);
  });

  test("registra mesmo sem os dados de mercado", async () => {
    attemicsFalso();
    vi.mocked(carregarGrupos).mockRejectedValue(new Error("fora do ar"));
    expect(await (await enviar(valido)).json()).toMatchObject({ registrado: true });
    expect(await readdir(pasta)).toHaveLength(1);
  });

  test("conversa de teste do DM Champ não vira lead", async () => {
    const cartoes = attemicsFalso();
    const teste = { ...valido, system: { ...valido.system, test: true } };
    expect(await (await enviar(teste)).json()).toMatchObject({ registrado: true, teste: true });
    expect(await readdir(pasta)).toHaveLength(0);
    expect(cartoes).toHaveLength(0);
  });

  test("sem nome ou com telefone incompleto, orienta o assistente", async () => {
    attemicsFalso();
    for (const corpo of [
      { ...valido, nome: "" },
      { ...valido, whatsapp: "90000-0001" },
    ]) {
      expect(await (await enviar(corpo)).json()).toMatchObject({ registrado: false });
    }
    expect(await readdir(pasta)).toHaveLength(0);
  });

  test("recusa assinatura errada, antiga ou ausente", async () => {
    attemicsFalso();
    expect((await enviar(valido, { segredo: "outro" })).status).toBe(401);
    expect((await enviar(valido, { atraso: 600 })).status).toBe(401);
    const semAssinatura = new Request("https://adamascapital.com.br/api/chat/contato", {
      method: "POST",
      body: JSON.stringify(valido),
    });
    expect((await POST({ request: semAssinatura })).status).toBe(401);
    vi.stubEnv("DMCHAMP_ASSINATURA", "");
    expect((await enviar(valido)).status).toBe(503);
    expect(await readdir(pasta)).toHaveLength(0);
  });

  test("os dados pessoais saem do arquivo depois da entrega", async () => {
    const cartoes = attemicsFalso();
    await enviar(valido);
    await vi.waitFor(() => expect(cartoes).toHaveLength(1));
    await vi.waitFor(async () => {
      const [nome] = await readdir(pasta);
      expect(await readFile(path.join(pasta, nome), "utf8")).not.toMatch(/90000/);
    });
  });

  describe("sistema central", () => {
    function centralFalso() {
      const cartoes = attemicsFalso();
      const attemics = globalThis.fetch;
      const envios: Record<string, unknown>[] = [];
      vi.stubEnv("LEADS_WEBHOOK_URL", "https://central.falso/receber-lead");
      vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
        if (!url.startsWith("https://central.falso")) return attemics(url, init);
        envios.push(JSON.parse(init.body as string));
        return Response.json({ situacao: "novo" });
      });
      return { cartoes, envios };
    }
    /** Registra o contato e devolve o corpo que o sistema central recebeu. */
    async function corpoCentral(pedido: object) {
      const { envios } = centralFalso();
      await enviar(pedido);
      await vi.waitFor(() => expect(envios).toHaveLength(1));
      return envios[0];
    }

    test("quem volta depois de a caixa esquecer entra de novo; o reenvio da mesma conversa, não", async () => {
      const { cartoes, envios } = centralFalso();
      await enviar(valido);
      await vi.waitFor(() => expect(cartoes).toHaveLength(1));
      await vi.waitFor(entregasTerminadas);
      await enviar(valido);
      await new Promise((r) => setTimeout(r, 50));
      expect(envios).toHaveLength(1);

      // O que o fim do prazo do resumo faz: apaga o registro da caixa.
      const [nome] = await readdir(pasta);
      await rm(path.join(pasta, nome));
      await enviar(valido);
      await vi.waitFor(() => expect(cartoes).toHaveLength(2));
      expect(envios).toHaveLength(2);
      expect(envios[1].referencia).not.toBe(envios[0].referencia);
      // Para o Attemics a referência é a mesma de sempre: é por ela que ele acha o cartão anterior.
      const ref = referenciaDoChat("contato-1", "+5511900000001");
      expect(cartoes.map((c) => c.metadata.simulacao)).toEqual([ref, ref]);
    });

    test("leva funil, referência, parcela em número, prioridade e condição de referência", async () => {
      const corpo = await corpoCentral({ ...valido, credito: "", parcela: "R$ 2.500" });
      expect(corpo).toMatchObject({
        funil: "chat-site",
        referencia: expect.stringMatching(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/),
        parcela: 2500,
        prioridade: "ritmo",
        condicaoReferencia: expect.stringContaining("Adm X, grupo G1"),
      });
    });

    test("o que a pessoa não disse vai nulo, sem valor inventado", async () => {
      vi.mocked(carregarGrupos).mockRejectedValue(new Error("fora do ar"));
      const { prioridade: _, ...semPrioridade } = valido;
      expect(await corpoCentral(semPrioridade)).toMatchObject({
        parcela: null,
        prioridade: null,
        condicaoReferencia: null,
      });
    });
  });
});

test.each([
  ["(27) 99999-0000", "(27) 99999-0000"],
  ["27999990000", "(27) 99999-0000"],
  ["+55 27 99999-0000", "(27) 99999-0000"],
  ["5527999990000", "(27) 99999-0000"],
  ["2733330000", "(27) 3333-0000"],
  ["+351 912 345 678", "+351912345678"],
  ["999990000", null],
  ["não quero", null],
])("lerWhatsapp %s", (entrada, saida) => expect(lerWhatsapp(entrada)).toBe(saida));
