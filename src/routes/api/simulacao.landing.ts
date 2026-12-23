import { createFileRoute } from "@tanstack/react-router";

import { pedidoLandingSchema, type RespostaLanding } from "@/lib/landing/roteiro";
import { criarLimite, json, lerJson, origemDoSite } from "@/lib/leads/http.server";
import { registrarLanding } from "@/lib/leads/landing.server";
import { haDestino, iniciarTrabalhador } from "@/lib/leads/registro.server";

const dentroDoLimite = criarLimite(8, 10 * 60_000);

export const Route = createFileRoute("/api/simulacao/landing")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        iniciarTrabalhador();
        const origem = origemDoSite(request);
        if (!origem) return json({ error: "Origem não permitida." }, 403);

        const pedido = pedidoLandingSchema.safeParse(await lerJson(request));
        if (!pedido.success) return json({ error: "Dados inválidos." }, 422);
        if (!dentroDoLimite(request)) {
          return json(
            { error: "Muitos envios em pouco tempo. Tente de novo em alguns minutos." },
            429,
          );
        }
        // Em produção, sem destino, recusa em vez de perder em silêncio.
        if (!haDestino() && !import.meta.env.DEV) {
          console.error("[leads] nenhum destino configurado (LEADS_WEBHOOK_URL / ATTEMICS_*).");
          return json({ error: "Envio indisponível." }, 503);
        }

        try {
          const { grupos } = await registrarLanding(pedido.data, origem);
          return json({ success: true, grupos } satisfies RespostaLanding);
        } catch (erro) {
          console.error("[leads] falha ao guardar o lead da landing page:", erro);
          return json({ error: "Falha ao registrar a simulação." }, 500);
        }
      },
    },
  },
});
