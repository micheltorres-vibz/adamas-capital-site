import { afterEach, describe, expect, test, vi } from "vitest";

import {
  apontaParaProducao,
  camposDoCartao,
  configAttemics,
  descricaoDoCartao,
  entregarAoAttemics,
  esquecerPreparo,
  normalizar,
  type CadastroAttemics,
} from "./attemics.server";

const cadastro: CadastroAttemics = {
  ref: "00000000-0000-4000-8000-000000000001",
  nome: "Teste Mock",
  whatsapp: "(11) 90000-0001",
  linhas: [
    ["WhatsApp", "(11) 90000-0001"],
    ["Origem", "Site Adamas Capital"],
    ["Parcela pretendida", ""],
    ["Referência da simulação", "00000000-0000-4000-8000-000000000001"],
  ],
};

describe("configuração", () => {
  const env = { ATTEMICS_TOKEN: "t", ATTEMICS_PAINEL_ID: "p" };

  test("sem token, não entrega; com token, painel SITE ADAMAS, fase e responsável da outra LP", () => {
    expect(configAttemics({}, false)).toBeNull();
    expect(configAttemics({ ATTEMICS_TOKEN: "t", ATTEMICS_PAINEL_ID: "x" }, false)).toMatchObject({
      painelId: "x",
    });
    expect(configAttemics({ ATTEMICS_TOKEN: "t" }, false)).toEqual({
      api: "https://api.wts.chat",
      token: "t",
      painelNome: "SITE ADAMAS",
      painelReserva: "cc9c7b97-e2a6-4339-b46d-1ed52909b13e",
      fase: "Lead Novo",
      responsavel: "João Pedro Santos",
      etiqueta: "SITE ADAMAS",
    });
    expect(configAttemics({ ATTEMICS_TOKEN: "t", ATTEMICS_FASE: "Outra" }, false)?.fase).toBe(
      "Outra",
    );
  });

  test("em desenvolvimento nunca usa a API de produção", () => {
    expect(configAttemics(env, true)).toBeNull();
    expect(configAttemics({ ...env, ATTEMICS_API: "https://api.helena.run" }, true)).toBeNull();
    expect(configAttemics({ ...env, ATTEMICS_API: "http://localhost:9911/" }, true)?.api).toBe(
      "http://localhost:9911",
    );
  });

  test("em produção usa a API padrão", () => {
    expect(configAttemics(env, false)?.api).toBe("https://api.wts.chat");
    expect(apontaParaProducao("https://api.wts.chat")).toBe(true);
    expect(apontaParaProducao("http://localhost:9911")).toBe(false);
  });
});

describe("cartão", () => {
  test("descrição começa pela procedência e não tem linhas vazias", () => {
    expect(descricaoDoCartao(cadastro).split("\n")).toEqual([
      "Procedência: Site Adamas Capital",
      "WhatsApp: (11) 90000-0001",
      "Origem: Site Adamas Capital",
      "Referência da simulação: 00000000-0000-4000-8000-000000000001",
    ]);
  });

  test("campos personalizados só quando existem no painel, pelo nome sem acento", () => {
    const campos = new Map([
      [normalizar("Origem"), "k1"],
      [normalizar("Referencia da simulacao"), "k2"],
    ]);
    expect(camposDoCartao(cadastro, campos)).toEqual({
      k1: "Site Adamas Capital",
      k2: cadastro.ref,
    });
  });
});

describe("entrega (API falsa)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    esquecerPreparo();
  });

  const cfg = {
    api: "http://falso",
    token: "t",
    painelId: "p",
    fase: "Lead Novo",
    etiqueta: "SITE",
  };

  function apiFalsa(
    cartoes: unknown[] = [],
    recusar: { etiqueta?: boolean; campos?: boolean } = {},
    paineis: unknown = { items: [] },
  ) {
    const chamadas: { metodo: string; caminho: string; corpo?: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        const caminho = url.replace(cfg.api, "");
        const corpo = init.body ? JSON.parse(String(init.body)) : undefined;
        chamadas.push({ metodo: init.method ?? "GET", caminho, corpo });
        const r = (dados: unknown) => new Response(JSON.stringify(dados), { status: 200 });
        if (caminho.startsWith("/crm/v2/panel?")) {
          if (paineis instanceof Response) return paineis;
          return r(paineis);
        }
        const painel = caminho.match(/^\/crm\/v1\/panel\/([^/?]+)/)?.[1];
        if (painel && painel !== "p" && painel !== "reserva" && painel !== "site")
          return new Response("não encontrado", { status: 404 });
        if (painel && caminho.includes("?"))
          return r({
            steps: [
              { id: "s0", isInitial: true },
              { id: "s1", title: "Lead novo" },
            ],
          });
        if (painel && caminho.endsWith("/custom-fields")) return r([{ key: "k1", name: "Origem" }]);
        if (caminho === "/core/v1/contact") {
          if (recusar.etiqueta && corpo?.tagNames) return new Response("etiqueta", { status: 400 });
          return r({ id: "c1" });
        }
        if (caminho.startsWith("/crm/v2/panel/card?")) return r({ items: cartoes });
        if (caminho === "/crm/v2/panel/card") {
          if (recusar.campos && Object.keys(corpo?.customFields ?? {}).length > 0) {
            return new Response("campo", { status: 400 });
          }
          return r({ id: "card1" });
        }
        return new Response("não encontrado", { status: 404 });
      }),
    );
    return chamadas;
  }

  test("cria contato e cartão na fase pelo nome, com referência nos metadados", async () => {
    const chamadas = apiFalsa();
    expect(await entregarAoAttemics(cfg, cadastro)).toEqual({ contatoId: "c1", cartaoId: "card1" });
    const contato = chamadas.find((c) => c.caminho === "/core/v1/contact");
    expect(contato?.corpo).toMatchObject({ phoneNumber: "+5511900000001", tagNames: ["SITE"] });
    const cartao = chamadas.find((c) => c.metodo === "POST" && c.caminho === "/crm/v2/panel/card");
    expect(cartao?.corpo).toMatchObject({
      stepId: "s1",
      title: "Teste Mock · Site Adamas Capital",
      contactIds: ["c1"],
      customFields: { k1: "Site Adamas Capital" },
      metadata: { simulacao: cadastro.ref, procedencia: "Site Adamas Capital" },
    });
  });

  describe("painel pelo nome", () => {
    const porNome = {
      ...cfg,
      painelId: undefined,
      painelNome: "SITE ADAMAS",
      painelReserva: "reserva",
    };
    const busca = (chamadas: { caminho: string }[]) =>
      chamadas.find((c) => c.caminho.startsWith("/crm/v2/panel?"))?.caminho;
    const usado = (chamadas: { caminho: string }[]) =>
      chamadas.find((c) => c.caminho.startsWith("/crm/v2/panel/card?"))?.caminho;

    test("usa o painel ativo com o mesmo título", async () => {
      const chamadas = apiFalsa(
        [],
        {},
        {
          items: [
            { id: "velho", title: "Site Adamas", archived: true },
            { id: "outro", title: "SITE ADAMAS 2" },
            { id: "site", title: "Site Adamas" },
          ],
        },
      );
      await entregarAoAttemics(porNome, cadastro);
      expect(busca(chamadas)).toContain("Title=SITE+ADAMAS");
      expect(usado(chamadas)).toContain("PanelId=site");
      expect(chamadas.some((c) => c.caminho.startsWith("/crm/v1/panel/site?"))).toBe(true);
    });

    test("sem o painel, usa o de reserva", async () => {
      const chamadas = apiFalsa();
      await entregarAoAttemics(porNome, cadastro);
      expect(usado(chamadas)).toContain("PanelId=reserva");
    });

    test("busca fora do ar: erro para nova tentativa, não vai para a reserva", async () => {
      const chamadas = apiFalsa([], {}, new Response("fora", { status: 503 }));
      await expect(entregarAoAttemics(porNome, cadastro)).rejects.toMatchObject({ retentar: true });
      expect(chamadas.some((c) => c.caminho === "/crm/v2/panel/card")).toBe(false);
    });
  });

  test("etiqueta ou campo recusado não impede o cartão", async () => {
    const chamadas = apiFalsa([], { etiqueta: true, campos: true });
    expect(await entregarAoAttemics(cfg, cadastro)).toEqual({ contatoId: "c1", cartaoId: "card1" });
    const contatos = chamadas.filter((c) => c.caminho === "/core/v1/contact");
    expect(contatos.map((c) => Boolean((c.corpo as { tagNames?: unknown }).tagNames))).toEqual([
      true,
      false,
    ]);
    const cartoes = chamadas.filter(
      (c) => c.metodo === "POST" && c.caminho === "/crm/v2/panel/card",
    );
    expect(cartoes).toHaveLength(2);
    expect(cartoes[1].corpo).not.toHaveProperty("customFields");
    expect(String((cartoes[1].corpo as { description: string }).description)).toMatch(
      /^Procedência: Site Adamas Capital/,
    );
  });

  test("nova tentativa não duplica o cartão já criado", async () => {
    const chamadas = apiFalsa([{ id: "antigo", metadata: { simulacao: cadastro.ref } }]);
    expect(await entregarAoAttemics(cfg, cadastro)).toEqual({
      contatoId: "c1",
      cartaoId: "antigo",
    });
    expect(chamadas.some((c) => c.metodo === "POST" && c.caminho === "/crm/v2/panel/card")).toBe(
      false,
    );
  });
});
