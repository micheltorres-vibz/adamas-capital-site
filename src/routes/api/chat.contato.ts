import { createFileRoute } from "@tanstack/react-router";

import { assinaturaValida } from "@/lib/leads/assinatura-dmchamp.server";
import { pedidoChatSchema, registrarContatoDoChat } from "@/lib/leads/chat.server";
import { criarLimite, json } from "@/lib/leads/http.server";
import { haDestino, iniciarTrabalhador } from "@/lib/leads/registro.server";

// O DM Champ chama sempre do mesmo endereço IP: o limite vale para todas as conversas juntas.
const dentroDoLimite = criarLimite(60, 10 * 60_000);
/** O DM Champ anexa as configurações do agente ao pedido, por isso o teto é folgado. */
const TAMANHO_MAXIMO = 200_000;

/**
 * Registro do contato que a pessoa deixou no chat (função personalizada do DM Champ).
 * Cria lead no CRM, então só aceita pedido assinado pelo DM Champ. Ver docs/chat-dm-champ.md.
 */
export const Route = createFileRoute("/api/chat/contato")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const segredo = process.env.DMCHAMP_ASSINATURA?.trim();
        if (!segredo) {
          console.error("[chat] DMCHAMP_ASSINATURA não configurada: contato recusado.");
          return json({ error: "Registro indisponível." }, 503);
        }
        const corpo = await request.text();
        if (corpo.length > TAMANHO_MAXIMO) return json({ error: "Pedido grande demais." }, 413);
        if (!assinaturaValida(segredo, request.headers, corpo)) {
          return json({ error: "Assinatura inválida." }, 401);
        }
        if (!dentroDoLimite(request)) return json({ error: "Muitos envios." }, 429);

        let dados: unknown;
        try {
          dados = JSON.parse(corpo);
        } catch {
          return json({ error: "Dados inválidos." }, 422);
        }
        const pedido = pedidoChatSchema.safeParse(dados);
        if (!pedido.success) return json({ error: "Dados inválidos." }, 422);
        if (!haDestino() && !import.meta.env.DEV) {
          console.error("[leads] nenhum destino configurado (LEADS_WEBHOOK_URL / ATTEMICS_*).");
          return json({ error: "Registro indisponível." }, 503);
        }

        iniciarTrabalhador();
        try {
          const resposta = await registrarContatoDoChat(pedido.data, new URL(request.url).origin);
          // Visível na aba "Testar" do DM Champ: confirma que dali nada vira lead.
          return json(pedido.data.system.test ? { ...resposta, teste: true } : resposta);
        } catch (erro) {
          console.error("[leads] falha ao guardar o contato do chat:", erro);
          return json({ error: "Falha ao registrar." }, 500);
        }
      },
    },
  },
});
