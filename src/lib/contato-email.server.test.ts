import { describe, expect, test, vi } from "vitest";

import type { Contato } from "@/lib/contato";
import {
  EMAIL_ADMINISTRATIVO,
  configEmail,
  enviarEmail,
  montarEmailContato,
} from "@/lib/contato-email.server";

const contato: Contato = {
  nome: "Ana <b>Souza</b>",
  telefone: "(11) 98888-7777",
  email: "ana@example.com",
  interesse: "adquirir-bem",
  mensagem: "Linha 1\nLinha 2 & mais",
  contexto: { origem: "quem-somos", segmento: "imoveis", credito: 300000 },
};

const recebidoEm = new Date("2026-12-21T19:30:00Z");

describe("configEmail", () => {
  test("sem chave não envia e-mail", () => {
    expect(configEmail({})).toBeNull();
    expect(configEmail({ RESEND_API_KEY: "  " })).toBeNull();
  });

  test("por padrão envia ao administrativo, a partir do administrativo", () => {
    const config = configEmail({ RESEND_API_KEY: "re_x" });
    expect(config?.para).toEqual([EMAIL_ADMINISTRATIVO]);
    expect(config?.de).toContain(EMAIL_ADMINISTRATIVO);
  });

  test("aceita outros destinos para teste", () => {
    const config = configEmail({ RESEND_API_KEY: "re_x", CONTATO_EMAIL_PARA: "a@x.com, b@x.com" });
    expect(config?.para).toEqual(["a@x.com", "b@x.com"]);
  });
});

describe("montarEmailContato", () => {
  test("leva os dados, o contexto e responde ao visitante", () => {
    const email = montarEmailContato(contato, recebidoEm);
    expect(email.assunto).toBe(
      "Contato pelo site: Ana <b>Souza</b> · Quero adquirir um imóvel ou outro bem",
    );
    expect(email.responderPara).toBe("ana@example.com");
    expect(email.texto).toContain("Telefone: (11) 98888-7777");
    expect(email.texto).toContain("Página de origem: quem-somos");
    expect(email.texto).toContain("Segmento: Imóveis");
    expect(email.texto).toMatch(/Crédito informado: R\$\s300\.000/);
    expect(email.texto).toContain("21/12/2026, 16:30");
  });

  test("escapa o que o visitante digitou no HTML", () => {
    const { html } = montarEmailContato(contato, recebidoEm);
    expect(html).toContain("Ana &lt;b&gt;Souza&lt;/b&gt;");
    expect(html).toContain("Linha 2 &amp; mais");
    expect(html).not.toContain("<b>Souza</b>");
  });

  test("sem e-mail do visitante não define resposta", () => {
    const email = montarEmailContato({ ...contato, email: "", mensagem: "" }, recebidoEm);
    expect(email.responderPara).toBeUndefined();
    expect(email.texto).toContain("E-mail: não informado");
    expect(email.texto).toContain("(sem mensagem)");
  });
});

describe("enviarEmail", () => {
  const config = { chave: "re_x", para: [EMAIL_ADMINISTRATIVO], de: "Site <a@x.com>" };

  test("chama o Resend com reply_to e devolve o id", async () => {
    const executar = vi.fn(async () => Response.json({ id: "abc" }));
    const resultado = await enviarEmail(config, montarEmailContato(contato, recebidoEm), executar);
    expect(resultado).toEqual({ ok: true, id: "abc" });
    const [url, init] = executar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_x");
    expect(JSON.parse(init.body as string)).toMatchObject({
      from: "Site <a@x.com>",
      to: [EMAIL_ADMINISTRATIVO],
      reply_to: "ana@example.com",
    });
  });

  test("devolve o erro do Resend sem lançar", async () => {
    const executar = vi.fn(async () =>
      Response.json({ message: "domain not verified" }, { status: 403 }),
    );
    const resultado = await enviarEmail(config, montarEmailContato(contato, recebidoEm), executar);
    expect(resultado).toEqual({ ok: false, erro: "Resend 403: domain not verified" });
  });

  test("devolve falha de rede sem lançar", async () => {
    const executar = vi.fn(async () => {
      throw new Error("offline");
    });
    const resultado = await enviarEmail(config, montarEmailContato(contato, recebidoEm), executar);
    expect(resultado).toEqual({ ok: false, erro: "offline" });
  });
});
