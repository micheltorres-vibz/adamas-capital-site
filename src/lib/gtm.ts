/**
 * Google Tag Manager com Consent Mode v2.
 *
 * O contêiner carrega em toda página, mas os sinais de consentimento começam
 * negados: as tags do Google só gravam cookies depois que o visitante aceita no
 * aviso (`AvisoCookies`). A escolha fica no localStorage, e não em cookie, para o
 * HTML continuar igual para todos e seguir em cache na borda (src/start.ts).
 *
 * Sem `VITE_GTM_ID` (desenvolvimento, por padrão) nada disso é carregado.
 * Ver docs/google-tag-manager.md.
 */

const ID_BRUTO = ((import.meta.env.VITE_GTM_ID as string | undefined) ?? "").trim();

/** O ID entra num script inline: só o formato oficial passa. */
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/.test(ID_BRUTO) ? ID_BRUTO : "";

export const GTM_ATIVO = GTM_ID !== "";

export const CHAVE_CONSENTIMENTO = "adamas_consentimento";

/** Versão do aviso. Mudou o que o site usa? Suba o número e todos respondem de novo. */
export const VERSAO_CONSENTIMENTO = 1;

/** A escolha vale 12 meses; depois o aviso volta. */
export const VALIDADE_CONSENTIMENTO_MS = 365 * 864e5;

export type Consentimento = {
  /** Google Analytics e afins: `analytics_storage`. */
  estatistica: boolean;
  /** Google Ads, Meta e afins: `ad_storage`, `ad_user_data`, `ad_personalization`. */
  publicidade: boolean;
};

type ConsentimentoSalvo = Consentimento & { v: number; t: number };

type Sinal = "granted" | "denied";

function sinal(permitido: boolean): Sinal {
  return permitido ? "granted" : "denied";
}

/** Sinais do Consent Mode v2 para uma escolha. */
export function sinaisDoConsentimento(c: Consentimento): Record<string, Sinal> {
  return {
    analytics_storage: sinal(c.estatistica),
    ad_storage: sinal(c.publicidade),
    ad_user_data: sinal(c.publicidade),
    ad_personalization: sinal(c.publicidade),
  };
}

/**
 * Script do <head>, antes de qualquer outro: cria o dataLayer, registra o
 * padrão negado, reaplica a escolha salva e só então pede o gtm.js. Roda no
 * HTML do servidor, antes da hidratação, para a primeira página já sair com o
 * consentimento certo.
 */
export function scriptInicialGtm(): string {
  const negado = sinaisDoConsentimento({ estatistica: false, publicidade: false });
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    `gtag('consent','default',${JSON.stringify({ ...negado, security_storage: "granted", wait_for_update: 500 })});`,
    "gtag('set','ads_data_redaction',true);",
    "try{",
    `var c=JSON.parse(localStorage.getItem(${JSON.stringify(CHAVE_CONSENTIMENTO)})||'null');`,
    `if(c&&c.v===${VERSAO_CONSENTIMENTO}&&Date.now()-c.t<${VALIDADE_CONSENTIMENTO_MS}){`,
    "var g=function(b){return b?'granted':'denied'};",
    "gtag('consent','update',{analytics_storage:g(c.estatistica),ad_storage:g(c.publicidade),ad_user_data:g(c.publicidade),ad_personalization:g(c.publicidade)});",
    "}}catch(e){}",
    "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});",
    "var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';",
    "j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);",
    `})(window,document,'script','dataLayer',${JSON.stringify(GTM_ID)});`,
  ].join("");
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** O Consent Mode só aceita comandos no formato `arguments`, como o gtag oficial. */
function gtag(..._args: unknown[]) {
  if (window.gtag) {
    window.gtag(..._args);
    return;
  }
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function lerConsentimento(): Consentimento | null {
  try {
    const salvo = JSON.parse(
      localStorage.getItem(CHAVE_CONSENTIMENTO) || "null",
    ) as ConsentimentoSalvo | null;
    if (
      !salvo ||
      salvo.v !== VERSAO_CONSENTIMENTO ||
      Date.now() - salvo.t > VALIDADE_CONSENTIMENTO_MS
    ) {
      return null;
    }
    return { estatistica: Boolean(salvo.estatistica), publicidade: Boolean(salvo.publicidade) };
  } catch {
    return null;
  }
}

export function salvarConsentimento(c: Consentimento) {
  try {
    const salvo: ConsentimentoSalvo = { ...c, v: VERSAO_CONSENTIMENTO, t: Date.now() };
    localStorage.setItem(CHAVE_CONSENTIMENTO, JSON.stringify(salvo));
  } catch {
    /* sem armazenamento: vale só para esta página */
  }
  if (!GTM_ATIVO) return;
  gtag("consent", "update", sinaisDoConsentimento(c));
  enviarEvento("consentimento_atualizado", {
    consentimento_estatistica: c.estatistica,
    consentimento_publicidade: c.publicidade,
  });
}

/** Parâmetros que identificam um lead ou uma simulação não vão para o Google. */
const PARAMETROS_PRIVADOS = ["ref"];

export function enderecoSemDadosPrivados(href = location.href): string {
  const url = new URL(href);
  for (const p of PARAMETROS_PRIVADOS) url.searchParams.delete(p);
  return url.toString();
}

/**
 * Evento no dataLayer para o GTM usar como gatilho. Nunca envie nome, telefone,
 * e-mail nem outro dado pessoal: o Google proíbe, e a política de privacidade
 * não prevê.
 */
export function enviarEvento(
  evento: string,
  parametros: Record<string, string | number | boolean | undefined> = {},
) {
  if (!GTM_ATIVO || typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: evento, ...parametros });
}

/** Avisa o `AvisoCookies` para abrir de novo (link "Preferências de cookies"). */
export const EVENTO_ABRIR_PREFERENCIAS = "adamas:preferencias-cookies";

export function abrirPreferenciasDeCookies() {
  window.dispatchEvent(new Event(EVENTO_ABRIR_PREFERENCIAS));
}
