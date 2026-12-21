import { SITE_DESCRIPTION, SITE_TITLE, type Pagina } from "@/lib/seo";

/**
 * Registro das páginas públicas indexáveis. Daqui saem o `head` de cada rota, o
 * sitemap.xml e o llms.txt: página nova entra aqui quando estiver pronta, nunca antes.
 *
 * `atualizadoEm` é a data da última mudança real de conteúdo da página (texto, dados
 * exibidos ou ferramenta). Atualize ao mudar o conteúdo, não a cada deploy.
 */
export const PAGINAS = {
  home: {
    caminho: "/",
    nome: "Início",
    titulo: SITE_TITLE,
    descricao: SITE_DESCRIPTION,
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "1.0", frequencia: "monthly" },
  },
  quemSomos: {
    caminho: "/quem-somos",
    nome: "Quem Somos",
    titulo: "Quem Somos | Adamas Capital",
    descricao:
      "Conheça a história da Adamas Capital, nossa liderança e como unimos experiência, tecnologia e inteligência de mercado para ajudar você a construir patrimônio.",
    atualizadoEm: "2026-12-21",
    tipo: "AboutPage",
    sitemap: { prioridade: "0.7", frequencia: "monthly" },
  },
  simuladorDeLance: {
    caminho: "/simulador-de-lance",
    nome: "Simulador de lance",
    titulo: "Simulador de lance de consórcio | Adamas Capital",
    descricao:
      "Calcule o lance do seu consórcio: quanto sai do bolso, quanto pode sair da própria carta, o saldo que resta e como ficam as parcelas depois do lance.",
    atualizadoEm: "2026-12-07",
    tipo: "WebPage",
    sitemap: { prioridade: "0.8", frequencia: "monthly" },
  },
  radarDeGrupos: {
    caminho: "/radar-de-grupos",
    nome: "Radar de grupos",
    titulo: "Radar de grupos de consórcio | Adamas Capital",
    descricao:
      "Veja as condições de consórcio mais atrativas para o crédito que você procura: parcela estimada, prazo, taxa de administração e ritmo de contemplação, com dados do Banco Central.",
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "0.8", frequencia: "monthly" },
  },
  politicaDePrivacidade: {
    caminho: "/politica-de-privacidade",
    nome: "Política de Privacidade",
    titulo: "Política de Privacidade | Adamas Capital",
    descricao:
      "Como a Adamas Capital trata as informações de quem usa o site: medição das visitas, dados dos formulários e simulações, e o compromisso de não compartilhar os seus dados.",
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "0.3", frequencia: "yearly" },
  },
} as const satisfies Record<string, Pagina>;

/** Na ordem do sitemap e do llms.txt. */
export const LISTA_DE_PAGINAS: readonly Pagina[] = Object.values(PAGINAS);
