import { createFileRoute } from "@tanstack/react-router";

import { contatoSchema, type Contato } from "@/lib/contato";
import { configEmail, enviarEmail, montarEmailContato } from "@/lib/contato-email.server";

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** Envia ao sistema central, no formato que ele já recebe. Devolve se foi aceito. */
async function enviarWebhook(url: string, contato: Contato, recebidoEm: Date) {
  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...contato, origem: "site", recebidoEm: recebidoEm.toISOString() }),
    });
    if (!resposta.ok) console.error("[contato] webhook respondeu", resposta.status);
    return resposta.ok;
  } catch (erro) {
    console.error("[contato] falha ao enviar ao webhook:", erro);
    return false;
  }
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

        const contato = resultado.data;
        const recebidoEm = new Date();
        const email = configEmail(process.env);
        const webhook = process.env.LEADS_WEBHOOK_URL?.trim() || undefined;

        if (!email && !webhook) {
          // Sem destino configurado: em desenvolvimento apenas registra, para
          // permitir testar o fluxo; em produção recusa, para nenhum contato se perder
          // em silêncio.
          if (import.meta.env.DEV) {
            console.info("[contato] sem RESEND_API_KEY nem LEADS_WEBHOOK_URL; contato:", contato);
            return json({ success: true }, 200);
          }
          console.error("[contato] nenhum destino configurado; contato recusado.");
          return json({ error: "Envio indisponível." }, 503);
        }

        // Os dois destinos são independentes: basta um entregar para o contato não se perder.
        const [porEmail, porWebhook] = await Promise.all([
          email ? enviarEmail(email, montarEmailContato(contato, recebidoEm)) : null,
          webhook ? enviarWebhook(webhook, contato, recebidoEm) : null,
        ]);
        if (porEmail && !porEmail.ok) console.error("[contato] e-mail não enviado:", porEmail.erro);
        if (porWebhook === false) console.error("[contato] webhook não recebeu o contato.");

        if (!porEmail?.ok && porWebhook !== true) {
          return json({ error: "Falha ao registrar o contato." }, 502);
        }

        return json({ success: true }, 200);
      },
    },
  },
});
