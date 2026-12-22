import { createFileRoute } from "@tanstack/react-router";

import { criarLimite, json } from "@/lib/leads/http.server";
import { lerSegmento, lerValor, montarPrevia, previaIndisponivel } from "@/lib/mercado/previa";
import { carregarGrupos } from "@/lib/mercado/supabase.server";

// O DM Champ chama sempre do mesmo endereço IP: o limite vale para todas as conversas juntas.
const dentroDoLimite = criarLimite(600, 10 * 60_000);

/**
 * Prévia de condições para o assistente do chat (função personalizada do DM Champ).
 * Só leitura e só dados que o radar já publica, por isso não exige chave. É GET para o
 * DM Champ não enviar junto os dados do contato. Ver docs/chat-dm-champ.md.
 */
export const Route = createFileRoute("/api/chat/previa")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!dentroDoLimite(request)) return json(previaIndisponivel(), 429);
        const busca = new URL(request.url).searchParams;
        try {
          return json(
            montarPrevia(await carregarGrupos(), {
              segmento: lerSegmento(busca.get("bem")),
              credito: lerValor(busca.get("credito")),
              parcela: lerValor(busca.get("parcela")),
              prioridade: busca.get("prioridade") === "ritmo" ? "ritmo" : "parcela",
            }),
          );
        } catch (erro) {
          console.error("[chat] dados de mercado indisponíveis:", erro);
          // 200 de propósito: o assistente lê a orientação em vez de tratar como falha.
          return json(previaIndisponivel());
        }
      },
    },
  },
});
