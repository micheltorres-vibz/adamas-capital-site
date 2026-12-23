import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { lerRegistro, varrer } from "@/lib/leads/caixa.server";
import { entregar } from "@/lib/leads/registro.server";
import { Route } from "@/routes/api/contato";

vi.mock("@/lib/leads/registro.server", async (original) => ({
  ...(await original<object>()),
  iniciarTrabalhador: () => {},
}));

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

let ip = 0;
/** Um endereço por pedido, para o limite de envios não misturar os testes. */
const pedido = (corpo: unknown, cabecalhos: Record<string, string> = {}) =>
  POST({
    request: new Request("http://site/api/contato", {
      method: "POST",
      headers: { origin: "http://site", "cf-connecting-ip": `10.0.1.${++ip}`, ...cabecalhos },
      body: JSON.stringify(corpo),
    }),
  });

let pasta: string;
beforeEach(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "leads-contato-"));
  vi.stubEnv("LEADS_DIR", path.join(pasta, "caixa"));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(pasta, { recursive: true, force: true });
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

  test("recusa pedido de outro site, sem origem, telefone longo demais e corpo inválido", async () => {
    const executar = vi.fn();
    vi.stubGlobal("fetch", executar);
    vi.stubEnv("RESEND_API_KEY", "re_x");
    expect((await pedido(valido, { origin: "https://outro.com" })).status).toBe(403);
    expect((await pedido(valido, { origin: "" })).status).toBe(403);
    expect((await pedido({ ...valido, telefone: "9".repeat(41) })).status).toBe(422);
    expect((await pedido("x".repeat(9_000))).status).toBe(400);
    expect(executar).not.toHaveBeenCalled();
  });

  test("a mensagem mais longa que o formulário aceita passa pelo teto do corpo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ id: "abc" })),
    );
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("LEADS_WEBHOOK_URL", "");
    expect((await pedido({ ...valido, mensagem: `a${"\n".repeat(1998)}a` })).status).toBe(200);
  });

  test("reenviar depois de erros não barra o visitante; o excesso, sim", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let status = 500;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ id: "abc" }, { status })),
    );
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("LEADS_WEBHOOK_URL", "");
    const mesmo = { "cf-connecting-ip": "10.0.2.1" };
    for (let i = 0; i < 30; i++) {
      expect((await pedido({ ...valido, nome: "A" }, mesmo)).status).toBe(422);
    }
    for (let i = 0; i < 10; i++) expect((await pedido(valido, mesmo)).status).toBe(502);
    status = 200;
    for (let i = 0; i < 10; i++) expect((await pedido(valido, mesmo)).status).toBe(200);
    expect((await pedido(valido, mesmo)).status).toBe(429);
    expect((await pedido(valido)).status).toBe(200);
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

  describe("com o sistema central", () => {
    const CENTRAL = "https://central.falso/receber-lead";
    const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
    type Envio = { corpo: Record<string, unknown>; chave: string | null };
    let envios: Envio[];
    let emails: unknown[];
    let emailFunciona: boolean;
    let central: number;
    /** O sistema central só responde quando esta promessa se cumpre. */
    let liberado: Promise<void>;

    beforeEach(() => {
      envios = [];
      emails = [];
      emailFunciona = true;
      central = 200;
      liberado = Promise.resolve();
      vi.stubEnv("RESEND_API_KEY", "re_x");
      vi.stubEnv("LEADS_WEBHOOK_URL", CENTRAL);
      vi.stubEnv("LEADS_WEBHOOK_CHAVE", "chave-de-teste");
      // Attemics configurado: o contato do formulário não pode ir para lá mesmo assim.
      vi.stubEnv("ATTEMICS_TOKEN", "t");
      vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
        if (url === "https://api.resend.com/emails") {
          emails.push(JSON.parse(init.body as string));
          return emailFunciona
            ? Response.json({ id: "abc" })
            : Response.json({ message: "x" }, { status: 500 });
        }
        if (url !== CENTRAL) throw new Error(`chamada inesperada: ${url}`);
        envios.push({
          corpo: JSON.parse(init.body as string),
          chave: new Headers(init.headers).get("x-adamas-chave"),
        });
        await liberado;
        return new Response(null, { status: central });
      });
    });

    const caixa = () => path.join(pasta, "caixa");
    const referencias = async () =>
      (await readdir(caixa())).filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5));
    const estados = async () => {
      const [ref] = await referencias();
      return (await lerRegistro(caixa(), ref))?.tarefas.map((t) => [t.destino, t.envio.estado]);
    };
    /** Um arquivo no lugar da pasta: a caixa não consegue gravar. */
    const quebrarCaixa = () => writeFile(caixa(), "");

    // A entrega segue depois da resposta: espera terminar antes de apagar a pasta.
    afterEach(async () => {
      await vi.waitFor(async () => {
        for (const nome of await readdir(caixa()).catch(() => [])) {
          expect(nome).toMatch(/\.json$/);
          expect(await readFile(path.join(caixa(), nome), "utf8")).not.toContain('"pendente"');
        }
      });
    });

    test("grava na caixa e entrega com funil, referência e chave, sem nada ao Attemics", async () => {
      expect((await pedido(valido)).status).toBe(200);
      await vi.waitFor(async () =>
        expect(await estados()).toEqual([
          ["central", "entregue"],
          ["attemics", "desativado"],
        ]),
      );
      const [referencia] = await referencias();
      expect(referencia).toMatch(UUID);
      expect(envios).toEqual([
        {
          chave: "chave-de-teste",
          corpo: {
            ...valido,
            origem: "site",
            recebidoEm: expect.any(String),
            funil: "formulario-contato",
            referencia,
          },
        },
      ]);
      expect(emails).toHaveLength(1);
      expect(emails[0]).toMatchObject({
        to: ["administrativo@adamascapital.com.br"],
        reply_to: "ana@example.com",
      });
    });

    test("cada envio tem a sua referência, e a nova tentativa repete a mesma", async () => {
      central = 503;
      await pedido(valido);
      await vi.waitFor(async () => {
        const [ref] = await referencias();
        expect((await lerRegistro(caixa(), ref))?.tarefas[0].envio.tentativas).toBe(1);
      });
      central = 200;
      await varrer(caixa(), entregar, () => Date.now() + 5 * 60_000);
      expect(envios).toHaveLength(2);
      expect(envios[1]).toEqual(envios[0]);

      await pedido(valido);
      await vi.waitFor(() => expect(envios).toHaveLength(3));
      expect(envios[2].corpo.referencia).not.toBe(envios[0].corpo.referencia);
    });

    test("responde sem esperar o sistema central", async () => {
      let liberar = () => {};
      liberado = new Promise((r) => (liberar = r));
      expect((await pedido(valido)).status).toBe(200);
      await vi.waitFor(() => expect(envios).toHaveLength(1));
      expect(await estados()).toContainEqual(["central", "pendente"]);
      liberar();
    });

    test("e-mail fora e caixa gravada: 200", async () => {
      emailFunciona = false;
      expect((await pedido(valido)).status).toBe(200);
      await vi.waitFor(() => expect(envios).toHaveLength(1));
    });

    test("sem e-mail configurado, a caixa basta", async () => {
      vi.stubEnv("RESEND_API_KEY", "");
      expect((await pedido(valido)).status).toBe(200);
      await vi.waitFor(() => expect(envios).toHaveLength(1));
      expect(emails).toHaveLength(0);
    });

    test("caixa com erro e e-mail enviado: 200", async () => {
      await quebrarCaixa();
      expect((await pedido(valido)).status).toBe(200);
      expect(emails).toHaveLength(1);
      expect(envios).toHaveLength(0);
    });

    test("e-mail e caixa falhando: 502, sem dado pessoal no log", async () => {
      await quebrarCaixa();
      emailFunciona = false;
      expect((await pedido(valido)).status).toBe(502);
      const log = vi.mocked(console.error).mock.calls.flat().map(String).join(" ");
      expect(log).not.toMatch(/Ana Souza|98888|ana@example/);
    });

    test("sem o endereço do sistema central, só o e-mail: nada fica na caixa", async () => {
      vi.stubEnv("LEADS_WEBHOOK_URL", "");
      expect((await pedido(valido)).status).toBe(200);
      expect(emails).toHaveLength(1);
      await expect(readdir(caixa())).rejects.toThrow("ENOENT");
    });
  });
});
