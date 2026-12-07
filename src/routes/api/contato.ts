import { createFileRoute } from "@tanstack/react-router";

import { contatoSchema } from "@/lib/contato";

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export const Route = createFileRoute("/api/contato")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let corpo: unknown;
        try {
          corpo = await request.json();
        } catch {
          return json({ error: "Payload inválido." }, 400);
        }

        const resultado = contatoSchema.safeParse(corpo);
        if (!resultado.success) {
          return json(
            { error: "Dados inválidos.", campos: resultado.error.flatten().fieldErrors },
            422,
          );
        }

        const destino = process.env.LEADS_WEBHOOK_URL;
        if (!destino) {
          // Sem destino configurado: em desenvolvimento apenas registra, para
          // permitir testar o fluxo; em produção recusa, para nenhum contato se perder
          // em silêncio.
          if (import.meta.env.DEV) {
            console.info("[contato] LEADS_WEBHOOK_URL ausente; contato recebido:", resultado.data);
            return json({ success: true }, 200);
          }
          console.error("[contato] LEADS_WEBHOOK_URL não configurada; contato recusado.");
          return json({ error: "Envio indisponível." }, 503);
        }

        try {
          const resposta = await fetch(destino, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...resultado.data,
              origem: "site",
              recebidoEm: new Date().toISOString(),
            }),
          });
          if (!resposta.ok) {
            console.error("[contato] destino respondeu", resposta.status);
            return json({ error: "Falha ao registrar o contato." }, 502);
          }
        } catch (erro) {
          console.error("[contato] falha ao enviar ao destino:", erro);
          return json({ error: "Falha ao registrar o contato." }, 502);
        }

        return json({ success: true }, 200);
      },
    },
  },
});
