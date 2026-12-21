import { afterEach, describe, expect, test, vi } from "vitest";

import { Route } from "@/routes/api/contato";

type Handler = (ctx: { request: Request }) => Promise<Response>;
const POST = (Route.options.server as { handlers: { POST: Handler } }).handlers.POST;

const valido = {
  nome: "Ana Souza",
  telefone: "(11) 98888-7777",
  email: "ana@example.com",
  interesse: "adquirir-bem",
  mensagem: "Olá",
  contexto: { origem: "quem-somos" },
};

const pedido = (corpo: unknown) =>
  POST({
    request: new Request("http://site/api/contato", {
      method: "POST",
      body: JSON.stringify(corpo),
    }),
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/contato", () => {
  test("recusa dados inválidos sem enviar nada", async () => {
    const executar = vi.fn();
    vi.stubGlobal("fetch", executar);
    vi.stubEnv("RESEND_API_KEY", "re_x");
    const resposta = await pedido({ ...valido, nome: "A" });
    expect(resposta.status).toBe(422);
    expect(executar).not.toHaveBeenCalled();
  });

  test("envia pelo Resend ao administrativo, respondendo ao visitante", async () => {
    const executar = vi.fn(async () => Response.json({ id: "abc" }));
    vi.stubGlobal("fetch", executar);
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("LEADS_WEBHOOK_URL", "");
    const resposta = await pedido(valido);
    expect(resposta.status).toBe(200);
    expect(executar).toHaveBeenCalledTimes(1);
    const [url, init] = executar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body as string)).toMatchObject({
      to: ["administrativo@adamascapital.com.br"],
      reply_to: "ana@example.com",
    });
  });

  test("falha do Resend sem webhook responde 502", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ message: "x" }, { status: 500 })),
    );
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("LEADS_WEBHOOK_URL", "");
    expect((await pedido(valido)).status).toBe(502);
  });

  test("basta um destino entregar: Resend falha, webhook recebe", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.startsWith("https://api.resend.com")
          ? Response.json({ message: "x" }, { status: 500 })
          : new Response(null, { status: 204 }),
      ),
    );
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("LEADS_WEBHOOK_URL", "https://central.example/contato");
    expect((await pedido(valido)).status).toBe(200);
  });
});
