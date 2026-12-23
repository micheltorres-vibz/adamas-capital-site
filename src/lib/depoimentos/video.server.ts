/**
 * Vídeos dos depoimentos com suporte a Range (206).
 *
 * Os arquivos estáticos do Workers ignoram o cabeçalho Range e devolvem sempre o
 * arquivo inteiro; o Safari do iPhone exige Range para tocar vídeo. Por isso o MP4
 * mora em `/_media/depoimentos/` e a página usa `/depoimentos/<id>.mp4`, que chega
 * aqui: o Worker lê o arquivo no binding ASSETS e devolve só os bytes pedidos.
 * Mesma solução do projeto `../opadredoconsorcio`.
 */
import { DEPOIMENTOS } from "@/lib/depoimentos/depoimentos";

type Arquivos = { fetch: (request: Request) => Promise<Response> };

function arquivosDoWorker(): Arquivos | undefined {
  return (globalThis as { __env__?: { ASSETS?: Arquivos } }).__env__?.ASSETS;
}

export type Intervalo = { inicio: number; fim: number };

/** Lê um intervalo de bytes. `null`: ausente, múltiplo ou inválido (vale o arquivo inteiro). */
export function lerIntervalo(cabecalho: string | null, tamanho: number): Intervalo | "fora" | null {
  const m = cabecalho?.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (m[1] === "") {
    // Sufixo: os últimos N bytes.
    const n = Number(m[2]);
    return n === 0 ? "fora" : { inicio: Math.max(0, tamanho - n), fim: tamanho - 1 };
  }
  const inicio = Number(m[1]);
  if (m[2] !== "" && Number(m[2]) < inicio) return null;
  if (inicio >= tamanho) return "fora";
  return { inicio, fim: m[2] === "" ? tamanho - 1 : Math.min(Number(m[2]), tamanho - 1) };
}

/** Repassa só os bytes do intervalo, sem guardar o arquivo em memória. */
function recortar(corpo: ReadableStream<Uint8Array>, { inicio, fim }: Intervalo) {
  const leitor = corpo.getReader();
  let posicao = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controle) {
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) return controle.close();
        const comeco = posicao;
        posicao += value.byteLength;
        if (posicao <= inicio) continue;
        controle.enqueue(value.subarray(Math.max(0, inicio - comeco), fim + 1 - comeco));
        if (posicao > fim) {
          controle.close();
          await leitor.cancel();
        }
        return;
      }
    },
    cancel: (motivo) => leitor.cancel(motivo),
  });
}

/** No Worker, mantém o Content-Length exato (um stream sem tamanho sairia sem ele). */
function comTamanho(corpo: ReadableStream<Uint8Array>, tamanho: number) {
  const Fixo = (
    globalThis as {
      FixedLengthStream?: new (n: number) => TransformStream<Uint8Array, Uint8Array>;
    }
  ).FixedLengthStream;
  return Fixo ? corpo.pipeThrough(new Fixo(tamanho)) : corpo;
}

export async function servirVideo(
  request: Request,
  arquivo: string,
  arquivos = arquivosDoWorker(),
): Promise<Response> {
  const depoimento = DEPOIMENTOS.find((d) => `${d.id}.mp4` === arquivo);
  if (!depoimento) return new Response("Não encontrado", { status: 404 });

  const caminho = `/_media/depoimentos/${arquivo}`;
  // Fora do Worker (`vite dev`) o próprio servidor entrega o arquivo, já com Range.
  if (!arquivos) return new Response(null, { status: 307, headers: { Location: caminho } });

  const pedido = new Headers();
  const seMudou = request.headers.get("if-none-match");
  if (seMudou) pedido.set("if-none-match", seMudou);
  const original = await arquivos.fetch(
    new Request(new URL(caminho, request.url), { headers: pedido }),
  );
  if (original.status !== 200 || !original.body) return original;

  const tamanho = depoimento.bytes;
  const etag = original.headers.get("etag");
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
  });
  if (etag) headers.set("ETag", etag);

  // If-Range de outra versão: o arquivo mudou, vale o arquivo inteiro.
  const seFor = request.headers.get("if-range");
  const intervalo =
    !seFor || seFor === etag ? lerIntervalo(request.headers.get("range"), tamanho) : null;

  if (intervalo === "fora") {
    await original.body.cancel();
    headers.set("Content-Range", `bytes */${tamanho}`);
    return new Response(null, { status: 416, headers });
  }

  const { inicio, fim } = intervalo ?? { inicio: 0, fim: tamanho - 1 };
  const status = intervalo ? 206 : 200;
  headers.set("Content-Length", String(fim - inicio + 1));
  if (intervalo) headers.set("Content-Range", `bytes ${inicio}-${fim}/${tamanho}`);

  if (request.method === "HEAD") {
    await original.body.cancel();
    return new Response(null, { status, headers });
  }
  const corpo = intervalo ? recortar(original.body, intervalo) : original.body;
  return new Response(comTamanho(corpo, fim - inicio + 1), { status, headers });
}
