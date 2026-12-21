import { afterEach, describe, expect, it, vi } from "vitest";

async function carregar(id: string) {
  vi.resetModules();
  vi.stubEnv("VITE_GTM_ID", id);
  return import("./gtm");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GTM", () => {
  it("fica desligado sem ID ou com ID fora do formato", async () => {
    expect((await carregar("")).GTM_ATIVO).toBe(false);
    expect((await carregar("GTM-ABC');alert(1)//")).GTM_ATIVO).toBe(false);
    expect((await carregar("G-12345678")).GTM_ATIVO).toBe(false);
  });

  it("registra o consentimento negado antes de pedir o gtm.js", async () => {
    const { GTM_ATIVO, scriptInicialGtm } = await carregar("GTM-WL6XXRQZ");
    expect(GTM_ATIVO).toBe(true);
    const script = scriptInicialGtm();
    const padrao = script.indexOf("gtag('consent','default'");
    const carga = script.indexOf("googletagmanager.com/gtm.js");
    expect(padrao).toBeGreaterThan(-1);
    expect(carga).toBeGreaterThan(padrao);
    expect(script).toContain('"ad_storage":"denied"');
    expect(script).toContain('"analytics_storage":"denied"');
    expect(script).toContain('"ad_user_data":"denied"');
    expect(script).toContain('"ad_personalization":"denied"');
    expect(script).toContain('"GTM-WL6XXRQZ"');
  });

  it("o script roda e deixa o dataLayer na ordem certa", async () => {
    const { scriptInicialGtm } = await carregar("GTM-WL6XXRQZ");
    const dataLayer: unknown[] = [];
    const inserido: { src?: string }[] = [];
    const salvo = JSON.stringify({ estatistica: true, publicidade: false, v: 1, t: Date.now() });
    const executar = new Function(
      "window",
      "document",
      "localStorage",
      "dataLayer",
      scriptInicialGtm(),
    );
    const janela = { dataLayer };
    const documento = {
      getElementsByTagName: () => [
        { parentNode: { insertBefore: (j: { src?: string }) => inserido.push(j) } },
      ],
      createElement: () => ({}),
    };
    executar(janela, documento, { getItem: () => salvo }, dataLayer);

    const comandos = dataLayer.map((d) =>
      d && typeof d === "object" && "0" in d ? Array.from(d as unknown as ArrayLike<unknown>) : d,
    );
    expect(comandos[0]).toEqual([
      "consent",
      "default",
      expect.objectContaining({ ad_storage: "denied" }),
    ]);
    expect(comandos[2]).toEqual([
      "consent",
      "update",
      {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);
    expect(comandos[3]).toEqual(expect.objectContaining({ event: "gtm.js" }));
    expect(inserido[0]?.src).toBe("https://www.googletagmanager.com/gtm.js?id=GTM-WL6XXRQZ");
  });

  it("tira a referência da simulação do endereço enviado ao Google", async () => {
    const { enderecoSemDadosPrivados } = await carregar("GTM-WL6XXRQZ");
    expect(
      enderecoSemDadosPrivados(
        "https://adamascapital.com.br/radar-de-grupos?segmento=imovel&ref=abc-123&utm_source=google",
      ),
    ).toBe("https://adamascapital.com.br/radar-de-grupos?segmento=imovel&utm_source=google");
  });
});
