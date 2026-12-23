/**
 * Fonte única dos dados institucionais e dos metadados de busca e compartilhamento.
 *
 * Só fatos já públicos no site (rodapé, Quem Somos). Dado que não estiver confirmado
 * fica de fora, nunca com valor provisório: ver as pendências em `docs/seo-geo-aio.md`.
 */

/** URL pública do site, sem barra final. Vazia enquanto o domínio não for definido. */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? "").replace(
  /\/+$/,
  "",
);

export const ORG_NAME = "Adamas Capital";

/** Razão social e CNPJ, como aparecem no rodapé. */
export const RAZAO_SOCIAL = "ADAMAS INTERMEDIAÇÕES LTDA.";
export const CNPJ = "55.716.712/0001-01";

export const SITE_TITLE = "Adamas Capital | Consórcios e Construção de Patrimônio";

/** Descrição curta da home, para resultados de busca. */
export const SITE_DESCRIPTION =
  "Consórcios, cartas contempladas, home equity e operações estruturadas. Planeje suas conquistas e construa patrimônio com tecnologia e orientação especializada.";

/**
 * Descrição institucional de referência (aprovada pelo Michel em 21/12/2026): a mesma
 * em dados estruturados, llms.txt, Quem Somos, perfis sociais e materiais. A Adamas é
 * assessoria multimarca: não empresta, não financia nem administra consórcios.
 */
export const DESCRICAO_INSTITUCIONAL = [
  "A Adamas Capital é uma assessoria multimarca especializada em consórcios e operações estruturadas para aquisição de bens e construção de patrimônio.",
  "Credenciada junto a diferentes administradoras de consórcio, combina inteligência de mercado, tecnologia, análise de dados e atendimento especializado para desenvolver estratégias personalizadas de acordo com os objetivos e a capacidade financeira de cada cliente.",
] as const;

/** Assinatura institucional. Por ora só no compartilhamento da home. */
export const ASSINATURA = "Inteligência e estratégia para construir patrimônio";

/** Logo em PNG para os dados estruturados: buscadores e redes não leem SVG em todo lugar. */
export const LOGO = { caminho: "/brand/adamas-capital-logo-600.png", largura: 600, altura: 600 };

/** Diretriz de robôs das páginas públicas: prévias grandes de imagem e trecho sem limite. */
export const ROBOTS_INDEXAVEL =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

export type ImagemSocial = {
  caminho: string;
  largura: number;
  altura: number;
  tipo: "image/jpeg" | "image/png";
  alt: string;
};

/**
 * Imagem padrão de compartilhamento (1200 × 630), feita com os SVGs de `public/brand/`.
 * Página com imagem própria (produto, oportunidade, artigo) passa a sua em `imagem`.
 */
export const IMAGEM_SOCIAL_PADRAO: ImagemSocial = {
  caminho: "/og/adamas-capital.jpg",
  largura: 1200,
  altura: 630,
  tipo: "image/jpeg",
  alt: "Adamas Capital: consórcios, home equity e operações estruturadas",
};

/** URL absoluta quando o domínio está configurado; caso contrário, o próprio caminho. */
export function absoluteUrl(path = "/"): string {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Identificadores permanentes das entidades. Mudar um deles desfaz as ligações já lidas. */
export const IDS = {
  organizacao: absoluteUrl("/#organization"),
  site: absoluteUrl("/#website"),
  logo: absoluteUrl("/#logo"),
  pessoa: (id: string) => `${absoluteUrl("/quem-somos")}#${id}`,
  pagina: (caminho: string) => `${absoluteUrl(caminho)}#webpage`,
  trilha: (caminho: string) => `${absoluteUrl(caminho)}#breadcrumb`,
};

/** O que cada página pública declara de si. O registro fica em `src/lib/paginas.ts`. */
export type Pagina = {
  caminho: string;
  /** Nome curto, para a trilha de navegação e o llms.txt. */
  nome: string;
  titulo: string;
  descricao: string;
  /** Data (AAAA-MM-DD) da última mudança real de conteúdo. Nunca a data do build. */
  atualizadoEm: string;
  tipo: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";
  /** Título e descrição próprios para o compartilhamento, quando diferem dos da busca. */
  social?: { titulo: string; descricao: string };
  imagem?: ImagemSocial;
  sitemap: { prioridade: string; frequencia: "weekly" | "monthly" | "yearly" };
};

type Meta = Record<string, string>;
type Script = { type: string; children: string };

/**
 * JSON-LD pronto para ir num `<script>`. Escapa `<` (e com ele `</script>`) e os
 * separadores de linha que o JavaScript antigo não aceita, para que conteúdo dinâmico
 * nunca feche a tag nem injete HTML.
 */
export function jsonLdScript(data: unknown): Script {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data)
      .replace(/</g, "\\u003c")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029"),
  };
}

export function grafo(entidades: unknown[]) {
  return { "@context": "https://schema.org", "@graph": entidades };
}

/** A Adamas Capital, publicada em todas as páginas pelo `__root`. */
export function organizacaoJsonLd() {
  return {
    "@type": "Organization",
    "@id": IDS.organizacao,
    name: ORG_NAME,
    legalName: RAZAO_SOCIAL,
    taxID: CNPJ,
    url: absoluteUrl("/"),
    description: DESCRICAO_INSTITUCIONAL.join(" "),
    logo: {
      "@type": "ImageObject",
      "@id": IDS.logo,
      url: absoluteUrl(LOGO.caminho),
      contentUrl: absoluteUrl(LOGO.caminho),
      width: LOGO.largura,
      height: LOGO.altura,
      caption: ORG_NAME,
    },
    image: { "@id": IDS.logo },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Vitória",
      addressRegion: "ES",
      addressCountry: "BR",
    },
    areaServed: { "@type": "Country", name: "Brasil" },
    founder: { "@id": IDS.pessoa("henrique-verardo") },
    knowsAbout: ["Consórcios", "Home equity", "Operações estruturadas com consórcios"],
  };
}

export function siteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": IDS.site,
    url: absoluteUrl("/"),
    name: ORG_NAME,
    inLanguage: "pt-BR",
    publisher: { "@id": IDS.organizacao },
  };
}

/** A página em si (WebPage, AboutPage…), ligada ao site e, fora da home, à trilha. */
export function paginaJsonLd(pagina: Pagina, extra: Record<string, unknown> = {}) {
  const home = pagina.caminho === "/";
  const imagem = pagina.imagem ?? IMAGEM_SOCIAL_PADRAO;
  return {
    "@type": pagina.tipo,
    "@id": IDS.pagina(pagina.caminho),
    url: absoluteUrl(pagina.caminho),
    name: pagina.titulo,
    description: pagina.descricao,
    inLanguage: "pt-BR",
    isPartOf: { "@id": IDS.site },
    dateModified: pagina.atualizadoEm,
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl(imagem.caminho),
      width: imagem.largura,
      height: imagem.altura,
    },
    ...(home ? {} : { breadcrumb: { "@id": IDS.trilha(pagina.caminho) } }),
    ...extra,
  };
}

/** Início › página. A home não tem trilha. */
export function trilhaJsonLd(pagina: Pagina) {
  return {
    "@type": "BreadcrumbList",
    "@id": IDS.trilha(pagina.caminho),
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: pagina.nome, item: absoluteUrl(pagina.caminho) },
    ],
  };
}

/** Ferramenta gratuita do site (simulador, radar), oferecida pela Adamas. */
export function ferramentaJsonLd(pagina: Pagina, dados: { nome: string; descricao: string }) {
  return {
    "@type": "WebApplication",
    "@id": `${absoluteUrl(pagina.caminho)}#ferramenta`,
    name: dados.nome,
    description: dados.descricao,
    url: absoluteUrl(pagina.caminho),
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
    provider: { "@id": IDS.organizacao },
    mainEntityOfPage: { "@id": IDS.pagina(pagina.caminho) },
  };
}

/**
 * Serviço de assessoria descrito numa página de solução. A Adamas é quem presta a
 * assessoria; sem preço, oferta de crédito ou avaliação.
 */
export function servicoJsonLd(pagina: Pagina, servico: { nome: string; tipo: string }) {
  return {
    "@type": "Service",
    "@id": `${absoluteUrl(pagina.caminho)}#servico`,
    name: servico.nome,
    serviceType: servico.tipo,
    description: pagina.descricao,
    url: absoluteUrl(pagina.caminho),
    inLanguage: "pt-BR",
    provider: { "@id": IDS.organizacao },
    areaServed: { "@type": "Country", name: "Brasil" },
    mainEntityOfPage: { "@id": IDS.pagina(pagina.caminho) },
  };
}

/**
 * Open Graph e Twitter Card. Sem domínio configurado, os endereços absolutos ficam de fora.
 * `headDaPagina` já usa; página fora do registro (landing page) chama direto.
 */
export function metaSocial({
  titulo,
  descricao,
  caminho,
  imagem = IMAGEM_SOCIAL_PADRAO,
}: {
  titulo: string;
  descricao: string;
  caminho: string;
  imagem?: ImagemSocial;
}): Meta[] {
  const comDominio = Boolean(SITE_URL);
  return [
    { property: "og:type", content: "website" },
    { property: "og:title", content: titulo },
    { property: "og:description", content: descricao },
    ...(comDominio
      ? [
          { property: "og:url", content: absoluteUrl(caminho) },
          { property: "og:image", content: absoluteUrl(imagem.caminho) },
          { property: "og:image:secure_url", content: absoluteUrl(imagem.caminho) },
        ]
      : []),
    { property: "og:image:width", content: String(imagem.largura) },
    { property: "og:image:height", content: String(imagem.altura) },
    { property: "og:image:type", content: imagem.tipo },
    { property: "og:image:alt", content: imagem.alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: titulo },
    { name: "twitter:description", content: descricao },
    ...(comDominio ? [{ name: "twitter:image", content: absoluteUrl(imagem.caminho) }] : []),
    { name: "twitter:image:alt", content: imagem.alt },
  ];
}

/**
 * `head` completo de uma página pública: title, description, canonical, Open Graph,
 * Twitter Card e JSON-LD (a página, a trilha e as `entidades` extras).
 *
 * Sem domínio configurado (desenvolvimento), canonical e endereços absolutos ficam de
 * fora, para nunca publicar `localhost`.
 */
export function headDaPagina(
  pagina: Pagina,
  opcoes: {
    /** Outras entidades do grafo da página (pessoas, ferramentas, serviços). */
    entidades?: unknown[];
    /** Propriedades a mais da própria página, ex.: `mainEntity`. */
    sobreAPagina?: Record<string, unknown>;
  } = {},
) {
  const imagem = pagina.imagem ?? IMAGEM_SOCIAL_PADRAO;
  const url = absoluteUrl(pagina.caminho);
  const comDominio = Boolean(SITE_URL);
  const home = pagina.caminho === "/";
  const social = pagina.social ?? { titulo: pagina.titulo, descricao: pagina.descricao };

  const meta: Meta[] = [
    { title: pagina.titulo },
    { name: "description", content: pagina.descricao },
    { name: "robots", content: ROBOTS_INDEXAVEL },
    ...metaSocial({ ...social, caminho: pagina.caminho, imagem }),
  ];

  const entidades = [
    paginaJsonLd(pagina, {
      ...(home ? { about: { "@id": IDS.organizacao } } : {}),
      ...opcoes.sobreAPagina,
    }),
    ...(home ? [] : [trilhaJsonLd(pagina)]),
    ...(opcoes.entidades ?? []),
  ];

  return {
    meta,
    links: comDominio ? [{ rel: "canonical", href: url }] : [],
    scripts: [jsonLdScript(grafo(entidades))],
  };
}

/** Origem a usar em robots.txt, sitemap.xml e llms.txt: o domínio configurado ou o da requisição. */
export function origemDoSite(request: Request): string {
  return SITE_URL || new URL(request.url).origin;
}
