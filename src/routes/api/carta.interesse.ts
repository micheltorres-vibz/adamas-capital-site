import { createFileRoute } from "@tanstack/react-router";

import { pedidoCartaSchema } from "@/lib/leads/carta";
import { registrarInteresseNaCarta } from "@/lib/leads/carta.server";
import { criarLimite, json, lerJson, origemDoSite } from "@/lib/leads/http.server";
import { haDestino, iniciarTrabalhador } from "@/lib/leads/registro.server";

const dentroDoLimite = criarLimite(20, 10 * 60_000);

export const Route = createFileRoute("/api/carta/interesse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        iniciarTrabalhador();
        const origem = origemDoSite(request);
        if (!origem) return json({ error: "Origem não permitida." }, 403);

        const pedido = pedidoCartaSchema.safeParse(await lerJson(request));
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
          const resultado = await registrarInteresseNaCarta(pedido.data, origem);
          if (resultado.ok) return json({ success: true, duplicado: !resultado.novo });
          return resultado.motivo === "lead"
            ? json({ error: "Contato não encontrado." }, 404)
            : json({ error: "Limite de interesses atingido." }, 429);
        } catch (erro) {
          console.error("[leads] falha ao registrar interesse em carta:", erro);
          return json({ error: "Falha ao registrar o interesse." }, 500);
        }
      },
    },
  },
});
