/** URL pública do site, sem barra final. Vazia enquanto o domínio não for definido. */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? "").replace(
  /\/+$/,
  "",
);

export const ORG_NAME = "Adamas Capital";

export const SITE_TITLE = "Adamas Capital — Operações com consórcios e home equity";

export const SITE_DESCRIPTION =
  "A Adamas Capital estrutura operações financeiras com consórcios, home equity e produtos derivados do sistema de consórcios, conectando você às instituições parceiras.";

export const LOGO_PATH = "/brand/adamas-capital-horizontal-on-light.svg";

/** URL absoluta quando o domínio está configurado; caso contrário, o próprio caminho. */
export function absoluteUrl(path = "/"): string {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildOrgJsonLd(extra: Record<string, unknown> = {}) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    ...(SITE_URL
      ? { "@id": `${SITE_URL}/#organization`, url: SITE_URL, logo: absoluteUrl(LOGO_PATH) }
      : {}),
    name: ORG_NAME,
    description: SITE_DESCRIPTION,
    areaServed: { "@type": "Country", name: "Brasil" },
    knowsAbout: ["Consórcios", "Home equity", "Operações estruturadas com consórcios"],
    ...extra,
  };
}

export function jsonLdScript(data: unknown) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data),
  };
}

/** Origem a usar em robots.txt e sitemap.xml: o domínio configurado ou o da requisição. */
export function origemDoSite(request: Request): string {
  return SITE_URL || new URL(request.url).origin;
}
