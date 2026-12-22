import type { GrupoSite } from "@/lib/mercado/radar";

/**
 * Leitura das visões públicas `v_site_*` do Supabase do sistema interno
 * (adamas-capital), sempre pelo servidor e com a chave anônima. Essas visões só
 * trazem administradoras credenciadas e dados derivados do Banco Central.
 */

const BLOCO = 1000;
/** O Banco Central publica uma data-base por mês; uma hora de memória é folga de sobra. */
const VALIDADE_MS = 60 * 60 * 1000;
/**
 * Prazo de cada pedido ao Supabase. Sem ele, um Supabase que não responde prende a
 * renderização da página; e, no Worker, a promessa guardada em memória fica presa à
 * visita que a criou. Com o prazo, a falha acontece dentro dessa visita, a memória é
 * limpa e a página mostra o texto alternativo.
 */
const PRAZO_POR_PEDIDO_MS = 6000;

const COLUNAS = [
  "cnpj8",
  "nome_exibicao",
  "codigo_grupo",
  "segmento",
  "data_base",
  "assembleias",
  "prazo_meses",
  "meses_restantes",
  "valor_medio_bem",
  "taxa_adm",
  "cotas_ativas",
  "pct_atraso",
  "pct_excluidas",
  "ritmo_12m",
  "bases_12m",
  "data_base_referencia",
  "defasada",
].join(",");

async function buscarGrupos(): Promise<GrupoSite[]> {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_ANON_KEY;
  if (!url || !chave) {
    throw new Error("SUPABASE_URL e SUPABASE_ANON_KEY não configuradas.");
  }

  const todos: GrupoSite[] = [];
  for (let inicio = 0; ; inicio += BLOCO) {
    const resposta = await fetch(
      `${url.replace(/\/+$/, "")}/rest/v1/v_site_grupos?select=${COLUNAS}&order=cnpj8,segmento,codigo_grupo`,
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
      throw new Error(`Supabase respondeu ${resposta.status} ao ler v_site_grupos.`);
    }
    const bloco = (await resposta.json()) as GrupoSite[];
    todos.push(...bloco);
    if (bloco.length < BLOCO) return todos;
  }
}

let memoria: { ate: number; grupos: Promise<GrupoSite[]> } | null = null;

/** Todos os grupos das credenciadas, guardados em memória por uma hora. */
export function carregarGrupos(): Promise<GrupoSite[]> {
  const agora = Date.now();
  if (memoria && memoria.ate > agora) return memoria.grupos;
  const grupos = buscarGrupos();
  memoria = { ate: agora + VALIDADE_MS, grupos };
  // Falha não fica guardada: a próxima visita tenta de novo.
  grupos.catch(() => {
    if (memoria?.grupos === grupos) memoria = null;
  });
  return grupos;
}
