import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Carta } from "@/lib/contempladas/cartas";
import { lerRegistro } from "@/lib/leads/caixa.server";
import { registrarInteresseNaCarta } from "@/lib/leads/carta.server";
import { referenciaDoChat, registrarContatoDoChat } from "@/lib/leads/chat.server";
import { registrarLanding } from "@/lib/leads/landing.server";
import { registrarInteresse, registrarSimulacao } from "@/lib/leads/registro.server";
import type { GrupoSite } from "@/lib/mercado/radar";
import { Route } from "@/routes/api/contato";

import exemplos from "./exemplos-central.json";

/**
 * O contrato com o sistema da Adamas: `exemplos-central.json` guarda um corpo de cada envio, com
 * dados fictícios, e é usado também no teste de quem recebe (repositório adamas-capital). Se um
 * envio mudar de propósito, atualize o arquivo aqui e lá.
 */
const SITE = "http://site";
/** Uma referência por lead, para quem recebe poder gravar todos os exemplos no mesmo banco. */
const REF = {
  simulador: "00000000-0000-4000-8000-000000000001",
  carta: "00000000-0000-4000-8000-000000000002",
  chat: "00000000-0000-4000-8000-000000000003",
  contato: "00000000-0000-4000-8000-000000000004",
  landing: "00000000-0000-4000-8000-000000000005",
};
const CENTRAL = "https://central.falso/receber-lead";

const carta: Carta = {
  id: 999,
  tipo: "imovel",
  credito: 250_000,
  entrada: 90_000,
  parcela: 1_800,
  prazo: 120,
  situacao: "disponivel",
};
const grupo: GrupoSite = {
  cnpj8: "11111111",
  nome_exibicao: "Administradora Teste",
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
vi.mock("@/lib/contempladas/estoque.server", () => ({ carregarCartas: async () => [carta] }));
vi.mock("@/lib/mercado/supabase.server", () => ({ carregarGrupos: async () => [grupo] }));
vi.mock("@/lib/leads/registro.server", async (original) => ({
  ...(await original<object>()),
  iniciarTrabalhador: () => {},
}));

const contato = { nome: "Teste Mock", whatsapp: "(11) 90000-0001" };
const rastreamento = { utm_source: "google", utm_campaign: "teste" };
const filtro = { segmento: "imoveis", credito: 300_000, fase: "novos", ordem: "taxa" } as const;

let pasta: string;
let corpos: unknown[];
beforeEach(async () => {
  pasta = await mkdtemp(path.join(tmpdir(), "leads-exemplos-"));
  corpos = [];
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T12:00:00.000Z") });
  vi.stubEnv("LEADS_DIR", pasta);
  vi.stubEnv("LEADS_WEBHOOK_URL", CENTRAL);
  vi.stubEnv("ATTEMICS_TOKEN", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(url).toBe(CENTRAL);
    corpos.push(JSON.parse(init.body as string));
    return new Response(null);
  });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(pasta, { recursive: true, force: true });
});

/** Espera a caixa entregar tudo e devolve o que o sistema central recebeu. */
async function recebidos(ref: string, quantos: number) {
  await vi.waitFor(async () => {
    expect(corpos).toHaveLength(quantos);
    const tarefas = (await lerRegistro(pasta, ref))?.tarefas;
    expect(tarefas?.every((t) => t.envio.estado !== "pendente")).toBe(true);
  });
  return corpos;
}

test("simulador da home e interesse em condição", async () => {
  await registrarSimulacao({ ref: REF.simulador, ...contato, filtro, rastreamento }, SITE);
  await registrarInteresse({ ref: REF.simulador, filtro, condicao: 0 }, filtro);
  expect(await recebidos(REF.simulador, 2)).toEqual([
    exemplos.simulador,
    exemplos.interesseCondicao,
  ]);
});

test("carta contemplada e interesse em outra carta", async () => {
  await registrarInteresseNaCarta({ ref: REF.carta, carta: 999, ...contato, rastreamento }, SITE);
  await registrarInteresseNaCarta({ ref: REF.carta, carta: 999 }, SITE);
  expect(await recebidos(REF.carta, 2)).toEqual([exemplos.carta, exemplos.interesseCarta]);
});

test("chat", async () => {
  vi.spyOn(crypto, "randomUUID").mockReturnValue(REF.chat as ReturnType<Crypto["randomUUID"]>);
  await registrarContatoDoChat(
    {
      ...contato,
      bem: "imoveis",
      credito: "",
      parcela: "2500",
      prioridade: "ritmo",
      resumo: "Quer sair do aluguel.",
      system: { contactId: "contato-teste" },
    },
    SITE,
  );
  const ref = referenciaDoChat("contato-teste", "+5511900000001");
  expect(await recebidos(ref, 1)).toEqual([exemplos.chat]);
});

test("landing page de simulação", async () => {
  await registrarLanding(
    {
      ref: REF.landing,
      ...contato,
      objetivo: "garantia",
      credito: 200_000,
      valorImovel: 600_000,
      prazo: "agora",
      rastreamento,
    },
    SITE,
  );
  expect(await recebidos(REF.landing, 1)).toEqual([exemplos.landing]);
});

test("formulário de contato", async () => {
  vi.spyOn(crypto, "randomUUID").mockReturnValue(REF.contato as ReturnType<Crypto["randomUUID"]>);
  const POST = (
    Route.options.server as unknown as {
      handlers: { POST: (ctx: { request: Request }) => Promise<Response> };
    }
  ).handlers.POST;
  await POST({
    request: new Request(`${SITE}/api/contato`, {
      method: "POST",
      headers: { origin: SITE },
      body: JSON.stringify({
        nome: contato.nome,
        telefone: contato.whatsapp,
        email: "teste@exemplo.com",
        interesse: "cota-consorcio",
        mensagem: "Tenho uma cota parada.",
        contexto: { origem: "home" },
      }),
    }),
  });
  expect(await recebidos(REF.contato, 1)).toEqual([exemplos.contato]);
});
