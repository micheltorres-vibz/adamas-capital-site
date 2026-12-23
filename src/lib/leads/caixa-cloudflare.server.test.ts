import { beforeEach, describe, expect, test, vi } from "vitest";

import { MANTER_RESUMO_MS, novoEnvio, type Registro, type Tarefa } from "./caixa.server";

const entregar = vi.fn();
vi.mock("@/lib/leads/registro.server", () => ({ entregar: (...a: unknown[]) => entregar(...a) }));
const { CaixaLeads } = await import("./caixa-cloudflare.server");

const REF = "00000000-0000-4000-8000-000000000003";

/** Armazenamento de Durable Object em memória, com o alarme exposto. */
function armazenamentoFalso() {
  const dados = new Map<string, unknown>();
  const s = {
    alarme: undefined as number | undefined,
    get: async <T>(k: string) => structuredClone(dados.get(k)) as T | undefined,
    put: async (k: string, v: unknown) => void dados.set(k, structuredClone(v)),
    deleteAll: async () => {
      dados.clear();
      s.alarme = undefined;
    },
    setAlarm: async (t: number) => void (s.alarme = t),
    vazio: () => dados.size === 0,
  };
  return s;
}

const tarefa = (destino: Tarefa["destino"], tipo: Tarefa["tipo"] = "lead"): Tarefa => ({
  id: `${tipo}-${destino}`,
  tipo,
  destino,
  criadaEm: Date.now(),
  dados: { nome: "Teste Mock" },
  envio: novoEnvio(true),
});

const registro = (): Registro => ({
  ref: REF,
  criadoEm: Date.now(),
  origemPedido: "http://localhost",
  resumo: {},
  tarefas: [tarefa("central"), tarefa("attemics")],
});

const pedir = (caixa: InstanceType<typeof CaixaLeads>, corpo: unknown) =>
  caixa.fetch(new Request("https://caixa-leads/", { method: "POST", body: JSON.stringify(corpo) }));

describe("caixa de leads no Cloudflare", () => {
  beforeEach(() => entregar.mockReset());

  test("guarda uma vez, agenda a entrega e não duplica a referência", async () => {
    const s = armazenamentoFalso();
    const caixa = new CaixaLeads({ storage: s }, {});
    expect(await (await pedir(caixa, { acao: "guardar", registro: registro() })).json()).toEqual({
      novo: true,
    });
    expect(s.alarme).toBeDefined();
    expect(await (await pedir(caixa, { acao: "guardar", registro: registro() })).json()).toEqual({
      novo: false,
    });
  });

  test("o alarme entrega, reagenda o destino que falhou e apaga os dados no fim", async () => {
    const s = armazenamentoFalso();
    const caixa = new CaixaLeads({ storage: s }, {});
    await pedir(caixa, { acao: "guardar", registro: registro() });

    entregar.mockImplementation(async (t: Tarefa) =>
      t.destino === "central" ? { ok: true } : { ok: false, retentar: true, erro: "503" },
    );
    await caixa.alarm();
    let r = (await s.get<Registro>("registro"))!;
    expect(r.tarefas.map((t) => t.envio.estado)).toEqual(["entregue", "pendente"]);
    expect(s.alarme).toBe(r.tarefas[1].envio.proxima);

    entregar.mockResolvedValue({ ok: true, attemics: { contatoId: "c", cartaoId: "k" } });
    r.tarefas[1].envio.proxima = 0; // venceu
    await s.put("registro", r);
    await caixa.alarm();
    r = (await s.get<Registro>("registro"))!;
    expect(r.tarefas.every((t) => t.envio.estado === "entregue" && t.dados === null)).toBe(true);
    expect(r.attemics?.cartaoId).toBe("k");
    // Sem pendências: o próximo alarme é o fim do prazo do resumo.
    expect(s.alarme).toBe(r.criadoEm + MANTER_RESUMO_MS + 1);
  });

  test("interesse entra no lead existente e respeita o limite", async () => {
    const s = armazenamentoFalso();
    const caixa = new CaixaLeads({ storage: s }, {});
    const interesse = {
      acao: "acrescentar",
      ref: REF,
      limite: 1,
      tarefas: [tarefa("central", "interesse")],
    };
    expect(await (await pedir(caixa, interesse)).json()).toEqual({ resultado: false });
    await pedir(caixa, { acao: "guardar", registro: registro() });
    expect(await (await pedir(caixa, interesse)).json()).toEqual({ resultado: true });
    const outro = {
      ...interesse,
      tarefas: [{ ...tarefa("central", "interesse"), id: "x", chave: "y" }],
    };
    expect(await (await pedir(caixa, outro)).json()).toEqual({ resultado: "limite" });
  });

  test("contato do formulário que esgotou as tentativas não tem os dados postos no log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const s = armazenamentoFalso();
    const caixa = new CaixaLeads({ storage: s }, {});
    const r = registro();
    r.tarefas = [
      { ...tarefa("central"), dados: { nome: "Teste Mock", funil: "formulario-contato" } },
    ];
    await pedir(caixa, { acao: "guardar", registro: r });
    entregar.mockResolvedValue({ ok: false, retentar: false, erro: "404" });
    await caixa.alarm();
    expect(JSON.stringify(log.mock.calls)).toContain(REF);
    expect(JSON.stringify(log.mock.calls)).not.toContain("Teste Mock");
    log.mockRestore();
  });

  test("ao desistir do sistema central, o log traz a referência que ele conhece, quando é outra", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    entregar.mockResolvedValue({ ok: false, retentar: false, erro: "400" });
    const referenciaCentral = "00000000-0000-4000-8000-000000000009";
    const recuperacao = async (r: Registro) => {
      log.mockClear();
      const caixa = new CaixaLeads({ storage: armazenamentoFalso() }, {});
      await pedir(caixa, { acao: "guardar", registro: r });
      await caixa.alarm();
      return log.mock.calls
        .map(([texto]) => String(texto))
        .filter((t) => t.includes("recuperação"));
    };
    const [central, attemics] = await recuperacao({ ...registro(), referenciaCentral });
    expect(central).toContain(`${REF} (no sistema central: ${referenciaCentral})`);
    expect(attemics).not.toContain(referenciaCentral);
    const [semOutra] = await recuperacao(registro());
    expect(semOutra).toContain(`${REF}: lead não entregue a central`);
    log.mockRestore();
  });

  test("resumo vencido e sem dados sai da caixa", async () => {
    const s = armazenamentoFalso();
    const caixa = new CaixaLeads({ storage: s }, {});
    const velho = registro();
    velho.criadoEm = Date.now() - MANTER_RESUMO_MS - 1;
    velho.tarefas.forEach((t) => {
      t.envio.estado = "entregue";
      t.dados = null;
    });
    await s.put("registro", velho);
    await caixa.alarm();
    expect(s.vazio()).toBe(true);
  });
});
