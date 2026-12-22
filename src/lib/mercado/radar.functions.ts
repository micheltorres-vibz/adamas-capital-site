import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { CREDITO_MAXIMO } from "@/lib/mercado/escalas";
import { consultarCondicoes, consultarPanorama } from "@/lib/mercado/consulta.server";
import { FASES, FILTRO_DO_PANORAMA, FILTRO_PADRAO, ORDENS, SEGMENTOS } from "@/lib/mercado/radar";

const ids = <T extends string>(lista: ReadonlyArray<{ id: T }>) =>
  lista.map((item) => item.id) as [T, ...T[]];

export const filtroRadarSchema = z.object({
  segmento: z.enum(ids(SEGMENTOS)).catch(FILTRO_PADRAO.segmento),
  credito: z.coerce.number().int().positive().max(CREDITO_MAXIMO).optional().catch(undefined),
  fase: z.enum(ids(FASES)).catch(FILTRO_PADRAO.fase),
  ordem: z.enum(ids(ORDENS)).catch(FILTRO_PADRAO.ordem),
  /** De onde o visitante veio (ex.: "home"); segue para o lead, não para a consulta. */
  origem: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .optional()
    .catch(undefined),
  /** Referência da simulação que gerou um lead (busca da home). */
  ref: z.string().uuid().optional().catch(undefined),
});

export type FiltroRadar = z.infer<typeof filtroRadarSchema>;

export const consultarRadar = createServerFn({ method: "GET" })
  .inputValidator((entrada: unknown) => filtroRadarSchema.parse(entrada))
  // Só as condições saem do servidor; administradora e grupo nunca vão ao navegador.
  .handler(({ data }) => {
    const { segmento, credito, fase, ordem } = data;
    return consultarCondicoes({ segmento, credito, fase, ordem });
  });

/** Panorama fixo das páginas de solução (R$ 300 mil, grupos novos de imóveis). Só agregados. */
export const consultarPanoramaDoMercado = createServerFn({ method: "GET" }).handler(() =>
  consultarPanorama(FILTRO_DO_PANORAMA),
);
