import {
  condicoesPublicas,
  montarRadar,
  panoramaDaFaixa,
  radarIndisponivel,
  selecionarCondicoes,
  type FiltroRadar,
  type LinhaRadar,
  type PanoramaPublico,
  type RadarPublico,
} from "@/lib/mercado/radar";
import { carregarGrupos } from "@/lib/mercado/supabase.server";

/**
 * A consulta do radar como o site a faz: dados do sistema interno (com cache de uma
 * hora), filtro e anonimização. Falha de leitura vira o estado `indisponivel`.
 */
export async function consultarCondicoes(filtro: FiltroRadar): Promise<RadarPublico> {
  return (await consultarParaAtendimento(filtro)).publico;
}

/**
 * A mesma consulta, com a origem de cada condição exibida (administradora e grupo)
 * para o registro do lead no CRM. Nunca devolva `origens` ao navegador.
 */
export async function consultarParaAtendimento(filtro: FiltroRadar): Promise<{
  publico: RadarPublico;
  origens: Pick<LinhaRadar, "administradora" | "grupo" | "creditoMedio">[];
}> {
  try {
    const resultado = montarRadar(await carregarGrupos(), filtro);
    return {
      publico: condicoesPublicas(resultado),
      origens: selecionarCondicoes(resultado).map(({ linha }) => ({
        administradora: linha.administradora,
        grupo: linha.grupo,
        creditoMedio: linha.creditoMedio,
      })),
    };
  } catch (erro) {
    console.error("[radar] dados de mercado indisponíveis:", erro);
    return { publico: radarIndisponivel(filtro), origens: [] };
  }
}

/** Quanto uma página de solução espera pelos dados antes de mostrar o texto alternativo. */
const LIMITE_DO_PANORAMA_MS = 2500;

/**
 * Panorama agregado da faixa, para as páginas de solução. Falha de leitura ou demora
 * acima de `limiteMs` vira `null`: a página mostra o texto alternativo e nunca quebra nem
 * trava por causa dos dados.
 */
export async function consultarPanorama(
  filtro: FiltroRadar,
  limiteMs = LIMITE_DO_PANORAMA_MS,
): Promise<PanoramaPublico | null> {
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const esgotado = new Promise<null>((resolve) => {
    relogio = setTimeout(() => resolve(null), limiteMs);
  });
  try {
    const grupos = await Promise.race([carregarGrupos(), esgotado]);
    if (grupos === null) {
      console.error(`[radar] dados de mercado sem resposta em ${limiteMs} ms.`);
      return null;
    }
    return panoramaDaFaixa(montarRadar(grupos, filtro));
  } catch (erro) {
    console.error("[radar] dados de mercado indisponíveis:", erro);
    return null;
  } finally {
    clearTimeout(relogio);
  }
}
