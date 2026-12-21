import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import {
  DESISTIR_APOS_MS,
  acrescentarTarefas,
  guardarLead,
  lerRegistro,
  novoEnvio,
  processar,
  varrer,
  type Entregador,
  type Registro,
  type Tarefa,
} from "./caixa.server";

const REF = "00000000-0000-4000-8000-000000000002";
let pasta: string;
beforeEach(async () => {
  pasta = await mkdtemp(path.join(os.tmpdir(), "caixa-"));
});
afterEach(() => rm(pasta, { recursive: true, force: true }));

const tarefa = (
  destino: Tarefa["destino"],
  tipo: Tarefa["tipo"] = "lead",
  ativo = true,
): Tarefa => ({
  id: `${tipo}-${destino}`,
  tipo,
  destino,
  criadaEm: 0,
  dados: ativo ? { nome: "Teste Mock" } : null,
  envio: novoEnvio(ativo, 0),
});

const registro = (tarefas: Tarefa[]): Registro => ({
  ref: REF,
  criadoEm: 0,
  origemPedido: "http://localhost",
  resumo: {},
  tarefas,
});

describe("caixa de saída", () => {
  test("a mesma referência não vira dois leads", async () => {
    expect(await guardarLead(pasta, registro([tarefa("central")]))).toBe(true);
    expect(await guardarLead(pasta, registro([tarefa("central")]))).toBe(false);
  });

  test("Attemics fora do ar não impede o sistema central, e tenta de novo depois", async () => {
    await guardarLead(pasta, registro([tarefa("central"), tarefa("attemics")]));
    const fora: Entregador = async (t) =>
      t.destino === "central" ? { ok: true } : { ok: false, retentar: true, erro: "503" };
    const r = await processar(pasta, REF, fora, () => 1_000);
    expect(r?.tarefas.map((t) => t.envio.estado)).toEqual(["entregue", "pendente"]);
    expect(r?.tarefas[0].dados).toBeNull();
    expect(r?.tarefas[1].dados).not.toBeNull();
    expect(r?.tarefas[1].envio.proxima).toBeGreaterThan(1_000);

    // Antes da hora, não tenta.
    let tentou = false;
    await processar(
      pasta,
      REF,
      async () => ((tentou = true), { ok: true }),
      () => 1_001,
    );
    expect(tentou).toBe(false);

    const volta = await processar(
      pasta,
      REF,
      async () => ({ ok: true }),
      () => 10 * 3_600_000,
    );
    expect(volta?.tarefas.map((t) => t.envio.estado)).toEqual(["entregue", "entregue"]);
    expect(volta?.tarefas.every((t) => t.dados === null)).toBe(true);
  });

  test("erro definitivo e prazo de 7 dias encerram as tentativas, preservando os dados", async () => {
    await guardarLead(pasta, registro([tarefa("central"), tarefa("attemics")]));
    const r = await processar(
      pasta,
      REF,
      async (t) =>
        t.destino === "central"
          ? { ok: false, retentar: false, erro: "400" }
          : { ok: false, retentar: true, erro: "503" },
      () => DESISTIR_APOS_MS + 1,
    );
    expect(r?.tarefas.map((t) => t.envio.estado)).toEqual(["desistiu", "desistiu"]);
    expect(r?.tarefas[0].dados).not.toBeNull();
  });

  test("interesse espera o cartão e é limitado por simulação", async () => {
    await guardarLead(pasta, registro([tarefa("attemics")]));
    expect(await acrescentarTarefas(pasta, REF, 1, [tarefa("attemics", "interesse")])).toBe(true);
    expect(await acrescentarTarefas(pasta, REF, 1, [tarefa("central", "interesse")])).toBe(true);
    expect(await acrescentarTarefas(pasta, "00000000-0000-4000-8000-00000000000f", 1, [])).toBe(
      false,
    );

    const ordem: string[] = [];
    const r = await processar(pasta, REF, async (t) => {
      ordem.push(t.id);
      return t.tipo === "lead"
        ? { ok: true, attemics: { contatoId: "c", cartaoId: "k" } }
        : { ok: true };
    });
    expect(ordem).toEqual(["lead-attemics", "interesse-attemics", "interesse-central"]);
    expect(r?.attemics?.cartaoId).toBe("k");
  });

  test("o interesse espera o lead do mesmo destino", async () => {
    await guardarLead(pasta, registro([tarefa("central")]));
    await acrescentarTarefas(pasta, REF, 5, [tarefa("central", "interesse")]);
    const vistos: string[] = [];
    const r = await processar(
      pasta,
      REF,
      async (t) => {
        vistos.push(t.id);
        return t.tipo === "lead" ? { ok: false, retentar: true, erro: "503" } : { ok: true };
      },
      () => 1_000,
    );
    expect(vistos).toEqual(["lead-central"]);
    expect(r?.tarefas.map((t) => t.envio.estado)).toEqual(["pendente", "pendente"]);
  });

  test("sem destino configurado, nada fica com dados pessoais e o resumo expira", async () => {
    await guardarLead(pasta, registro([tarefa("central", "lead", false)]));
    await varrer(
      pasta,
      async () => ({ ok: true }),
      () => 1,
    );
    expect((await lerRegistro(pasta, REF))?.tarefas[0].dados).toBeNull();
    await varrer(
      pasta,
      async () => ({ ok: true }),
      () => 31 * 864e5,
    );
    expect(await readdir(pasta)).toEqual([]);
  });
});
