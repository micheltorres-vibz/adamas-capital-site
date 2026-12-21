import { createFileRoute } from "@tanstack/react-router";

import { criarLimite, json, lerJson, origemDoSite } from "@/lib/leads/http.server";
import { haDestino, iniciarTrabalhador, registrarSimulacao } from "@/lib/leads/registro.server";
import { pedidoSimulacaoSchema } from "@/lib/leads/simulacao";

const dentroDoLimite = criarLimite(8, 10 * 60_000);

export const Route = createFileRoute("/api/simulacao")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        iniciarTrabalhador();
        const origem = origemDoSite(request);
        if (!origem) return json({ error: "Origem não permitida." }, 403);

        const pedido = pedidoSimulacaoSchema.safeParse(await lerJson(request));
        if (!pedido.success) {
          return json(
            { error: "Dados inválidos.", campos: pedido.error.flatten().fieldErrors },
            422,
          );
        }
        if (!dentroDoLimite(request)) {
          return json(
            { error: "Muitos envios em pouco tempo. Tente de novo em alguns minutos." },
            429,
          );
        }
        // Como no formulário de contato: em produção, sem destino, recusa em vez de perder em silêncio.
        if (!haDestino() && !import.meta.env.DEV) {
          console.error("[leads] nenhum destino configurado (LEADS_WEBHOOK_URL / ATTEMICS_*).");
          return json({ error: "Envio indisponível." }, 503);
        }

        try {
          const { novo, ref } = await registrarSimulacao(pedido.data, origem);
          return json({ success: true, duplicado: !novo, ref });
        } catch (erro) {
          console.error("[leads] falha ao guardar a simulação:", erro);
          return json({ error: "Falha ao registrar a simulação." }, 500);
        }
      },
    },
  },
});
