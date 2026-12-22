/**
 * Leitura das visões públicas `v_site_*` do Supabase do sistema interno
 * (adamas-capital), sempre pelo servidor e com a chave anônima.
 */

const BLOCO = 1000;
/** Os dados mudam no máximo uma vez por dia; uma hora de memória é folga de sobra. */
const VALIDADE_MS = 60 * 60 * 1000;
/**
 * Prazo de cada pedido ao Supabase. Sem ele, um Supabase que não responde prende a
 * renderização da página; e, no Worker, a promessa guardada em memória fica presa à
 * visita que a criou. Com o prazo, a falha acontece dentro dessa visita, a memória é
 * limpa e a página mostra o texto alternativo.
 */
const PRAZO_POR_PEDIDO_MS = 6000;

/** Todas as linhas de uma visão, em blocos (o Supabase devolve no máximo 1.000 por pedido). */
export async function lerVisao<T>(
  visao: string,
  colunas: readonly string[],
  ordem: string,
): Promise<T[]> {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_ANON_KEY;
  if (!url || !chave) {
    throw new Error("SUPABASE_URL e SUPABASE_ANON_KEY não configuradas.");
  }

  const todas: T[] = [];
  for (let inicio = 0; ; inicio += BLOCO) {
    const resposta = await fetch(
      `${url.replace(/\/+$/, "")}/rest/v1/${visao}?select=${colunas.join(",")}&order=${ordem}`,
      {
        signal: AbortSignal.timeout(PRAZO_POR_PEDIDO_MS),
        headers: {
          apikey: chave,
          Authorization: `Bearer ${chave}`,
          "Range-Unit": "items",
          Range: `${inicio}-${inicio + BLOCO - 1}`,
        },
      },
    );
    if (!resposta.ok) {
      throw new Error(`Supabase respondeu ${resposta.status} ao ler ${visao}.`);
    }
    const bloco = (await resposta.json()) as T[];
    todas.push(...bloco);
    if (bloco.length < BLOCO) return todas;
  }
}

/** Guarda o resultado em memória por uma hora. Falha não fica guardada: a próxima visita tenta de novo. */
export function comMemoria<T>(buscar: () => Promise<T>): () => Promise<T> {
  let memoria: { ate: number; dados: Promise<T> } | null = null;
  return () => {
    const agora = Date.now();
    if (memoria && memoria.ate > agora) return memoria.dados;
    const dados = buscar();
    memoria = { ate: agora + VALIDADE_MS, dados };
    dados.catch(() => {
      if (memoria?.dados === dados) memoria = null;
    });
    return dados;
  };
}
