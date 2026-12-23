import { createFileRoute } from "@tanstack/react-router";

import { contatoSchema, type Contato } from "@/lib/contato";
import { configEmail, enviarEmail, montarEmailContato } from "@/lib/contato-email.server";
import { criarLimite, json, lerJson, origemDoSite } from "@/lib/leads/http.server";
import { iniciarTrabalhador, registrarLead, urlCentral } from "@/lib/leads/registro.server";

/** O mesmo das cartas, folgado para quem reenvia depois de um erro. */
const dentroDoLimite = criarLimite(20, 10 * 60_000);

/**
 * Põe o contato na caixa de saída, que o entrega ao sistema central com novas tentativas
 * (docs/leads-e-attemics.md). O formulário não vai ao Attemics. Devolve se ficou guardado.
 */
async function guardarNaCaixa(contato: Contato, recebidoEm: Date, origemPedido: string) {
  try {
    iniciarTrabalhador();
    return await registrarLead({
      ref: crypto.randomUUID(),
      origemPedido,
      resumo: { origem: "formulario-contato", interesse: contato.interesse },
      funil: "formulario-contato",
      central: { ...contato, origem: "site", recebidoEm: recebidoEm.toISOString() },
      attemics: null,
    });
  } catch (erro) {
    console.error("[contato] falha ao guardar na caixa de saída:", erro);
    return false;
  }
}

export const Route = createFileRoute("/api/contato")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origem = origemDoSite(request);
        if (!origem) return json({ error: "Origem não permitida." }, 403);

        const corpo = await lerJson(request);
        if (corpo === undefined) return json({ error: "Payload inválido." }, 400);

        const resultado = contatoSchema.safeParse(corpo);
        if (!resultado.success) {
          return json(
            { error: "Dados inválidos.", campos: resultado.error.flatten().fieldErrors },
            422,
          );
        }

        if (!dentroDoLimite(request)) {
          return json(
            { error: "Muitos envios em pouco tempo. Tente de novo em alguns minutos." },
            429,
          );
        }

        const contato = resultado.data;
        const recebidoEm = new Date();
        const email = configEmail(process.env);
        const central = Boolean(urlCentral());

        if (!email && !central) {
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
        const [porEmail, naCaixa] = await Promise.all([
          email ? enviarEmail(email, montarEmailContato(contato, recebidoEm)) : null,
          central ? guardarNaCaixa(contato, recebidoEm, origem) : false,
        ]);
        if (porEmail && !porEmail.ok) console.error("[contato] e-mail não enviado:", porEmail.erro);

        if (!porEmail?.ok && !naCaixa) {
          return json({ error: "Falha ao registrar o contato." }, 502);
        }

        return json({ success: true }, 200);
      },
    },
  },
});
