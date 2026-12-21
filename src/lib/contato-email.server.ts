/**
 * E-mail do formulário de contato, enviado pelo Resend.
 *
 * Vai para o administrativo da Adamas e sai do mesmo endereço (o domínio é o verificado
 * no Resend). "Responder" vai direto ao visitante quando ele informa o e-mail.
 * Só roda no servidor: a chave do Resend nunca chega ao navegador.
 */
import { CAMINHOS, CATEGORIAS, INTERESSE_OUTRO } from "@/lib/conteudo";
import type { Contato } from "@/lib/contato";

export const EMAIL_ADMINISTRATIVO = "administrativo@adamascapital.com.br";
const REMETENTE_PADRAO = `Site Adamas Capital <${EMAIL_ADMINISTRATIVO}>`;
const API_RESEND = "https://api.resend.com/emails";

export type ConfigEmail = { chave: string; para: string[]; de: string };

/**
 * Lê a configuração do ambiente. Sem `RESEND_API_KEY`, não há envio por e-mail.
 * `CONTATO_EMAIL_PARA` (lista separada por vírgula) e `CONTATO_EMAIL_DE` só existem para
 * testes: em produção ficam vazios e valem os padrões.
 */
export function configEmail(env: Record<string, string | undefined>): ConfigEmail | null {
  const chave = env.RESEND_API_KEY?.trim();
  if (!chave) return null;
  const para = (env.CONTATO_EMAIL_PARA ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  return {
    chave,
    para: para.length ? para : [EMAIL_ADMINISTRATIVO],
    de: env.CONTATO_EMAIL_DE?.trim() || REMETENTE_PADRAO,
  };
}

export type EmailContato = {
  assunto: string;
  texto: string;
  html: string;
  responderPara?: string;
};

function rotuloInteresse(id: string) {
  if (id === INTERESSE_OUTRO) return "Outro assunto";
  return CAMINHOS.find((c) => c.id === id)?.texto ?? id;
}

function rotuloSegmento(id: string) {
  return CATEGORIAS.find((c) => c.id === id)?.nome ?? id;
}

const real = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

function escapar(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Monta o e-mail a partir de um contato já validado por `contatoSchema`. */
export function montarEmailContato(contato: Contato, recebidoEm: Date): EmailContato {
  const interesse = rotuloInteresse(contato.interesse);
  const { contexto } = contato;

  const linhas: [string, string][] = [
    ["Nome", contato.nome],
    ["Telefone", contato.telefone],
    ["E-mail", contato.email || "não informado"],
    ["Interesse", interesse],
  ];
  if (contexto?.origem) linhas.push(["Página de origem", contexto.origem]);
  if (contexto?.ferramenta) linhas.push(["Ferramenta", contexto.ferramenta]);
  if (contexto?.assunto) linhas.push(["Assunto", contexto.assunto]);
  if (contexto?.segmento) linhas.push(["Segmento", rotuloSegmento(contexto.segmento)]);
  if (contexto?.credito) linhas.push(["Crédito informado", real.format(contexto.credito)]);
  linhas.push(["Recebido em", `${dataHora.format(recebidoEm)} (horário de Brasília)`]);

  const mensagem = contato.mensagem || "(sem mensagem)";

  const texto = [
    "Novo contato pelo formulário do site.",
    "",
    ...linhas.map(([rotulo, valor]) => `${rotulo}: ${valor}`),
    "",
    "Mensagem:",
    mensagem,
  ].join("\n");

  const celula = "padding:6px 16px 6px 0;vertical-align:top;";
  const html = `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#111b34;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:3px solid #dbad74;padding:28px;">
    <p style="margin:0 0 20px;font-size:16px;font-weight:bold;">Novo contato pelo formulário do site</p>
    <table style="border-collapse:collapse;font-size:14px;line-height:1.5;">
${linhas
  .map(
    ([rotulo, valor]) =>
      `      <tr><td style="${celula}color:#5b6478;white-space:nowrap;">${escapar(rotulo)}</td><td style="${celula}">${escapar(valor)}</td></tr>`,
  )
  .join("\n")}
    </table>
    <p style="margin:24px 0 6px;font-size:14px;color:#5b6478;">Mensagem</p>
    <p style="margin:0;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapar(mensagem)}</p>
  </div>
</body>
</html>`;

  return {
    assunto: `Contato pelo site: ${contato.nome} · ${interesse}`,
    texto,
    html,
    responderPara: contato.email || undefined,
  };
}

export type ResultadoEnvio = { ok: true; id: string } | { ok: false; erro: string };

/** Envia pelo Resend. Não lança: devolve o erro para o chamador registrar. */
export async function enviarEmail(
  config: ConfigEmail,
  email: EmailContato,
  executar: typeof fetch = fetch,
): Promise<ResultadoEnvio> {
  try {
    const resposta = await executar(API_RESEND, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.chave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.de,
        to: config.para,
        subject: email.assunto,
        text: email.texto,
        html: email.html,
        ...(email.responderPara ? { reply_to: email.responderPara } : {}),
      }),
    });
    const corpo = (await resposta.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!resposta.ok || !corpo.id) {
      return { ok: false, erro: `Resend ${resposta.status}: ${corpo.message ?? "sem detalhe"}` };
    }
    return { ok: true, id: corpo.id };
  } catch (erro) {
    return { ok: false, erro: erro instanceof Error ? erro.message : String(erro) };
  }
}
