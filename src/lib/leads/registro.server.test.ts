import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { guardarLead, lerRegistro, novoEnvio, processar, type Tarefa } from "./caixa.server";
import {
  anotarInteresse,
  cadastroAttemics,
  cargaCentral,
  entregar,
  montarLead,
  registrarLead,
  registrarSimulacao,
  type LeadSimulacao,
} from "./registro.server";

const lead: LeadSimulacao = {
  ref: "00000000-0000-4000-8000-000000000003",
  nome: "Teste Mock",
  whatsapp: "(11) 90000-0001",
  telefoneE164: "+5511900000001",
  origem: "Site Adamas Capital",
  pontoDeConversao: "Home / Hero",
  segmento: "imoveis",
  categoria: "Imóveis",
  tipoSimulacao: "credito",
  creditoPretendido: 500_000,
  parcelaPretendida: null,
  interesseParcelaReduzida: null,
  fase: "novos",
  ordem: "taxa",
  estado: "resultados",
  gruposAnalisados: 21,
  oportunidades: [
    {
      mesesRestantes: 200,
      taxaAdm: 14.5,
      ritmo: 0.42,
      parcelaEstimada: 2862.5,
      administradora: "Adm X",
      grupo: "123",
      creditoMedio: 480_000,
    },
  ],
  possivelMulticotas: false,
  dataBase: "2026-09-01",
  rastreamento: { utm_source: "google" },
  enviadoEm: "2026-12-21T14:00:00.000Z",
};

describe("cadastro do Attemics", () => {
  test("leva os campos pedidos, com a origem interna da condição", () => {
    const linhas = Object.fromEntries(cadastroAttemics(lead).linhas);
    expect(linhas).toMatchObject({
      Origem: "Site Adamas Capital",
      "Ponto de conversão": "Home / Hero",
      Categoria: "Imóveis",
      "Tipo de simulação": "Valor do crédito",
      "Grupos analisados": "21",
      "Possível operação multicotas": "Não",
      "Referência da simulação": lead.ref,
      utm_source: "google",
      "Data/hora": "21/12/2026, 11:00",
    });
    expect(linhas["Crédito pretendido"]).toMatch(/500\.000/);
    expect(linhas["Oportunidades selecionadas"]).toMatch(
      /200 meses · taxa 14,5% .*Adm X, grupo 123/,
    );
  });
});

describe("sistema central", () => {
  test("mantém o formato do formulário de contato e acrescenta a simulação", () => {
    const carga = cargaCentral({ ...lead, estado: "estruturar", possivelMulticotas: true });
    expect(carga).toMatchObject({
      nome: "Teste Mock",
      telefone: "(11) 90000-0001",
      interesse: "operacao-estruturada",
      origem: "site",
      contexto: {
        origem: "home",
        ferramenta: "simulador-home",
        segmento: "imoveis",
        credito: 500_000,
      },
    });
    expect(carga.simulacao.ref).toBe(lead.ref);
  });
});

describe("montarLead", () => {
  test("acima do teto do motor não consulta e marca multicotas", async () => {
    const l = await montarLead({
      ref: lead.ref,
      nome: "Teste Mock",
      whatsapp: "(11) 90000-0001",
      filtro: { segmento: "imoveis", credito: 80_000_000, fase: "novos", ordem: "taxa" },
      rastreamento: {},
    });
    expect(l).toMatchObject({
      estado: "acima-do-limite",
      possivelMulticotas: true,
      gruposAnalisados: 0,
    });
  });
});

describe("envio ao sistema central", () => {
  const CENTRAL = "https://central.falso/receber-lead";
  type Envio = { corpo: Record<string, unknown>; chave: string | null };
  let envios: Envio[];
  let status: number;
  let pasta: string;

  beforeEach(async () => {
    pasta = await mkdtemp(path.join(tmpdir(), "leads-registro-"));
    envios = [];
    status = 200;
    vi.stubEnv("LEADS_DIR", pasta);
    vi.stubEnv("LEADS_WEBHOOK_URL", CENTRAL);
    vi.stubEnv("LEADS_WEBHOOK_CHAVE", "chave-de-teste");
    vi.stubEnv("ATTEMICS_TOKEN", "");
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      expect(url).toBe(CENTRAL);
      envios.push({
        corpo: JSON.parse(init.body as string),
        chave: new Headers(init.headers).get("x-adamas-chave"),
      });
      return new Response(null, { status });
    });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await rm(pasta, { recursive: true, force: true });
  });

  const REF = lead.ref;
  const terminar = (ref = REF) =>
    vi.waitFor(async () =>
      expect(
        (await lerRegistro(pasta, ref))?.tarefas.every((t) => t.envio.estado !== "pendente"),
      ).toBe(true),
    );
  const registrar = () =>
    registrarLead({
      ref: REF,
      origemPedido: "http://localhost",
      resumo: {},
      funil: "simulador-home",
      central: cargaCentral(lead),
      attemics: cadastroAttemics(lead),
    });
  const depois = (minutos: number) => () => Date.now() + minutos * 60_000;

  test("a simulação leva o funil, a referência e a chave só no cabeçalho", async () => {
    const ref = crypto.randomUUID();
    await registrarSimulacao(
      {
        ref,
        nome: "Teste Mock",
        whatsapp: "(11) 90000-0001",
        filtro: { segmento: "imoveis", credito: 80_000_000, fase: "novos", ordem: "taxa" },
        rastreamento: {},
      },
      "http://localhost",
    );
    await terminar(ref);
    expect(envios).toHaveLength(1);
    expect(envios[0].chave).toBe("chave-de-teste");
    expect(envios[0].corpo).toMatchObject({
      funil: "simulador-home",
      referencia: ref,
      nome: "Teste Mock",
      simulacao: { ref },
    });
    expect(JSON.stringify(envios[0].corpo)).not.toContain("chave-de-teste");
  });

  test("sem LEADS_WEBHOOK_CHAVE, o cabeçalho não vai", async () => {
    vi.stubEnv("LEADS_WEBHOOK_CHAVE", " ");
    await registrar();
    await terminar();
    expect(envios.map((e) => e.chave)).toEqual([null]);
  });

  test.each([
    ["interesse-carta", "cartas-contempladas"],
    ["interesse-condicao", "simulador-home"],
  ] as const)("%s entra no funil %s, com a referência do lead", async (evento, funil) => {
    await registrar();
    expect(await anotarInteresse(REF, "Interesse.", { evento })).toEqual({ ok: true });
    await vi.waitFor(() => expect(envios).toHaveLength(2));
    await terminar();
    expect(envios[1].corpo).toMatchObject({ evento, funil, referencia: REF });
    expect(envios[1].chave).toBe("chave-de-teste");
  });

  test("a chave é lida na hora do envio e não fica na caixa: a troca vale para as pendentes", async () => {
    status = 503;
    await registrar();
    await vi.waitFor(async () =>
      expect((await lerRegistro(pasta, REF))?.tarefas[0].envio.tentativas).toBe(1),
    );
    expect(JSON.stringify(await lerRegistro(pasta, REF))).not.toContain("chave-de-teste");

    vi.stubEnv("LEADS_WEBHOOK_CHAVE", "chave-nova");
    status = 200;
    await processar(pasta, REF, entregar, depois(5));
    expect(envios.map((e) => e.chave)).toEqual(["chave-de-teste", "chave-nova"]);
    expect(envios[1].corpo).toEqual(envios[0].corpo);
  });

  test.each([401, 403, 404])(
    "%i do sistema central é configuração: tenta de novo",
    async (erro) => {
      status = erro;
      await registrar();
      await vi.waitFor(async () =>
        expect((await lerRegistro(pasta, REF))?.tarefas[0].envio.tentativas).toBe(1),
      );
      status = 200;
      const r = await processar(pasta, REF, entregar, depois(5));
      expect(r?.tarefas[0].envio.estado).toBe("entregue");
    },
  );

  test("400 do sistema central encerra a entrega na primeira tentativa", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    status = 400;
    await registrar();
    await terminar();
    expect((await lerRegistro(pasta, REF))?.tarefas[0].envio.estado).toBe("desistiu");
    expect(envios).toHaveLength(1);
  });

  test("com referência própria do sistema, o lead e o interesse posterior levam a mesma", async () => {
    const referenciaCentral = crypto.randomUUID();
    await registrarLead({
      ref: REF,
      referenciaCentral,
      origemPedido: "http://localhost",
      resumo: {},
      funil: "chat-site",
      central: { nome: "Teste Mock" },
      attemics: null,
    });
    await anotarInteresse(REF, "Interesse.", { evento: "interesse-carta" });
    await vi.waitFor(() => expect(envios).toHaveLength(2));
    await terminar();
    expect(envios.map((e) => e.corpo.referencia)).toEqual([referenciaCentral, referenciaCentral]);
  });

  test("falha da chamada não leva a chave para o erro nem para o log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    // O fetch de verdade repete o valor do cabeçalho inválido na mensagem do erro.
    vi.stubEnv("LEADS_WEBHOOK_CHAVE", "chave\nsecreta");
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => new Request(url, init));
    await registrar();
    const r = await processar(pasta, REF, entregar, depois(8 * 24 * 60));
    expect(r?.tarefas[0].envio.estado).toBe("desistiu");
    expect(r?.tarefas[0].envio.erro).toBeTruthy();
    expect(r?.tarefas[0].envio.erro).not.toContain("secreta");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secreta");
  });

  test("tarefas gravadas antes da mudança são entregues, com a referência do registro", async () => {
    const antiga = (
      tipo: Tarefa["tipo"],
      destino: Tarefa["destino"],
      dados: Tarefa["dados"],
    ): Tarefa => ({
      id: `${tipo}-${destino}`,
      tipo,
      destino,
      criadaEm: Date.now(),
      dados,
      envio: novoEnvio(true),
    });
    vi.stubEnv("ATTEMICS_TOKEN", "t");
    vi.stubEnv("ATTEMICS_PAINEL_ID", "p");
    vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
    const central = globalThis.fetch;
    const notas: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url === CENTRAL) return central(url, init);
      if (url.endsWith("/note")) notas.push(String(init.body));
      if (url.includes("custom-fields") || url.includes("/agent")) return Response.json([]);
      if (url.includes("/crm/v2/panel/card?")) return Response.json({ items: [] });
      return Response.json({ id: "x", steps: [{ id: "f", title: "Lead Novo" }] });
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    await guardarLead(pasta, {
      ref: REF,
      criadoEm: Date.now(),
      origemPedido: "http://localhost",
      resumo: {},
      tarefas: [
        antiga("lead", "central", { nome: "Teste Mock", telefone: "(11) 90000-0001" }),
        antiga("lead", "attemics", { ...cadastroAttemics(lead) }),
        antiga("interesse", "central", { evento: "interesse-carta", referencia: REF }),
        antiga("interesse", "attemics", { texto: "Interesse." }),
      ],
    });
    const r = await processar(pasta, REF, entregar);
    expect(r?.tarefas.map((t) => t.envio.estado)).toEqual(Array(4).fill("entregue"));
    expect(envios.map((e) => e.corpo)).toEqual([
      { nome: "Teste Mock", telefone: "(11) 90000-0001", referencia: REF },
      { evento: "interesse-carta", referencia: REF },
    ]);
    expect(envios.map((e) => e.chave)).toEqual(["chave-de-teste", "chave-de-teste"]);
    expect(notas).toHaveLength(1);
  });

  test("sem cadastro do Attemics, a tarefa fica desativada mesmo com o Attemics configurado", async () => {
    vi.stubEnv("ATTEMICS_TOKEN", "t");
    vi.stubEnv("ATTEMICS_API", "http://attemics.falso");
    await registrarLead({
      ref: REF,
      origemPedido: "http://localhost",
      resumo: {},
      funil: "formulario-contato",
      central: { nome: "Teste Mock" },
      attemics: null,
    });
    await terminar();
    const r = await lerRegistro(pasta, REF);
    expect(r?.tarefas.map((t) => [t.destino, t.envio.estado, t.dados])).toEqual([
      ["central", "entregue", null],
      ["attemics", "desativado", null],
    ]);
  });
});
