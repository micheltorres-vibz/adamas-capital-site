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

/**
 * Panorama agregado da faixa, para as páginas de solução. Falha de leitura (inclusive o
 * prazo de cada pedido ao Supabase, em `supabase.server.ts`) vira `null`: a página mostra
 * o texto alternativo e nunca quebra por causa dos dados.
 *
 * Não corte a espera aqui com um cronômetro próprio: no Worker, a carga compartilhada
 * criada por esta visita não termina depois que ela acaba, e o radar ficaria sem dados.
 */
export async function consultarPanorama(filtro: FiltroRadar): Promise<PanoramaPublico | null> {
  try {
    return panoramaDaFaixa(montarRadar(await carregarGrupos(), filtro));
  } catch (erro) {
    console.error("[radar] dados de mercado indisponíveis:", erro);
    return null;
  }
}
