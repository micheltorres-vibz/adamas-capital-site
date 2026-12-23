import { existsSync, readFileSync, statSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { capaDoDepoimento, DEPOIMENTOS } from "@/lib/depoimentos/depoimentos";
import { lerIntervalo, servirVideo } from "@/lib/depoimentos/video.server";

const LIMITE_DO_WORKERS = 25 * 1024 * 1024;
const [primeiro] = DEPOIMENTOS;
const ARQUIVO = `${primeiro.id}.mp4`;
const conteudo = readFileSync(`public/_media/depoimentos/${ARQUIVO}`);

/** Imita o binding ASSETS: arquivo inteiro, em pedaços, sem Range. */
const arquivos = {
  fetch: async () => {
    let i = 0;
    const corpo = new ReadableStream<Uint8Array>({
      pull(c) {
        if (i >= conteudo.length) return c.close();
        c.enqueue(new Uint8Array(conteudo.subarray(i, i + 65_536)));
        i += 65_536;
      },
    });
    return new Response(corpo, { headers: { etag: '"v1"' } });
  },
};

const pedir = (headers: Record<string, string> = {}, method = "GET") =>
  servirVideo(
    new Request(`https://exemplo.test/depoimentos/${ARQUIVO}`, { headers, method }),
    ARQUIVO,
    arquivos,
  );

describe("arquivos dos depoimentos", () => {
  it.each(DEPOIMENTOS)("$id: vídeo com o tamanho registrado e capa", (d) => {
    const { size } = statSync(`public/_media/depoimentos/${d.id}.mp4`);
    expect(size).toBe(d.bytes);
    expect(size).toBeLessThan(LIMITE_DO_WORKERS);
    expect(existsSync(`public${capaDoDepoimento(d.id)}`)).toBe(true);
  });
});

describe("lerIntervalo", () => {
  it.each([
    ["bytes=0-1", { inicio: 0, fim: 1 }],
    ["bytes=90-", { inicio: 90, fim: 99 }],
    ["bytes=90-500", { inicio: 90, fim: 99 }],
    ["bytes=-10", { inicio: 90, fim: 99 }],
    ["bytes=100-", "fora"],
    ["bytes=-0", "fora"],
    ["bytes=5-2", null],
    ["bytes=0-1,4-5", null],
    ["bytes=-", null],
    [null, null],
  ])("%s", (cabecalho, esperado) => {
    expect(lerIntervalo(cabecalho, 100)).toEqual(esperado);
  });
});

describe("servirVideo", () => {
  it("devolve exatamente os bytes pedidos, mesmo entre dois pedaços", async () => {
    const r = await pedir({ range: "bytes=65000-140000" });
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe(`bytes 65000-140000/${primeiro.bytes}`);
    expect(r.headers.get("content-length")).toBe("75001");
    const recebido = Buffer.from(await r.arrayBuffer());
    expect(recebido.equals(conteudo.subarray(65_000, 140_001))).toBe(true);
  });

  it("sem Range, ou com If-Range de outra versão, devolve o arquivo inteiro", async () => {
    for (const h of [{}, { range: "bytes=0-1", "if-range": '"v0"' }]) {
      const r = await pedir(h as Record<string, string>);
      expect(r.status).toBe(200);
      expect((await r.arrayBuffer()).byteLength).toBe(primeiro.bytes);
    }
  });

  it("HEAD não leva corpo; intervalo além do fim dá 416", async () => {
    const head = await pedir({}, "HEAD");
    expect(head.headers.get("content-length")).toBe(String(primeiro.bytes));
    expect(head.body).toBeNull();
    expect((await pedir({ range: "bytes=99999999-" })).status).toBe(416);
  });

  it("só atende vídeos da lista", async () => {
    const r = await servirVideo(new Request("https://exemplo.test/x"), "outro.mp4", arquivos);
    expect(r.status).toBe(404);
  });
});
