import { createFileRoute } from "@tanstack/react-router";

import { criarLimite, json, lerJson, origemDoSite } from "@/lib/leads/http.server";
import { iniciarTrabalhador, registrarInteresse } from "@/lib/leads/registro.server";
import { pedidoInteresseSchema } from "@/lib/leads/simulacao";

const dentroDoLimite = criarLimite(20, 10 * 60_000);

export const Route = createFileRoute("/api/simulacao/interesse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        iniciarTrabalhador();
        if (!origemDoSite(request)) return json({ error: "Origem não permitida." }, 403);

        const pedido = pedidoInteresseSchema.safeParse(await lerJson(request));
        if (!pedido.success) return json({ error: "Dados inválidos." }, 422);
        if (!dentroDoLimite(request)) return json({ error: "Muitos envios em pouco tempo." }, 429);

        try {
          const resultado = await registrarInteresse(pedido.data, pedido.data.filtro);
          if (resultado.ok) return json({ success: true });
          if (resultado.motivo === "lead") return json({ error: "Simulação não encontrada." }, 404);
          if (resultado.motivo === "limite")
            return json({ error: "Limite de interesses atingido." }, 429);
          return json({ error: "Condição não encontrada." }, 409);
        } catch (erro) {
          console.error("[leads] falha ao registrar interesse:", erro);
          return json({ error: "Falha ao registrar o interesse." }, 500);
        }
      },
    },
  },
});
