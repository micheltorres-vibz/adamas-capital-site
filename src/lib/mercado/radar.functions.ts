import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { FASES, ORDENS, SEGMENTOS, condicoesPublicas, montarRadar } from "@/lib/mercado/radar";
import { carregarGrupos } from "@/lib/mercado/supabase.server";

const ids = <T extends string>(lista: ReadonlyArray<{ id: T }>) =>
  lista.map((item) => item.id) as [T, ...T[]];

export const filtroRadarSchema = z.object({
  segmento: z.enum(ids(SEGMENTOS)).catch("imoveis"),
  credito: z.coerce.number().int().positive().max(50_000_000).optional().catch(undefined),
  fase: z.enum(ids(FASES)).catch("novos"),
  ordem: z.enum(ids(ORDENS)).catch("taxa"),
});

export const consultarRadar = createServerFn({ method: "GET" })
  .inputValidator((entrada: unknown) => filtroRadarSchema.parse(entrada))
  // Só as condições saem do servidor; administradora e grupo nunca vão ao navegador.
  .handler(async ({ data }) => condicoesPublicas(montarRadar(await carregarGrupos(), data)));
