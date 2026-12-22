import type { GrupoSite } from "@/lib/mercado/radar";
import { comMemoria, lerVisao } from "@/lib/mercado/visoes.server";

/**
 * Grupos de consórcio da visão `v_site_grupos`: só administradoras credenciadas e
 * dados derivados do Banco Central.
 */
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
];

/** Todos os grupos das credenciadas, guardados em memória por uma hora. */
export const carregarGrupos = comMemoria(() =>
  lerVisao<GrupoSite>("v_site_grupos", COLUNAS, "cnpj8,segmento,codigo_grupo"),
);
