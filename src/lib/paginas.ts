import { ASSINATURA, SITE_DESCRIPTION, SITE_TITLE, type Pagina } from "@/lib/seo";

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
    social: {
      titulo: `Adamas Capital | ${ASSINATURA}`,
      descricao:
        "Da aquisição do primeiro imóvel à expansão do seu patrimônio. Conheça soluções personalizadas de consórcio e crédito, com tecnologia e acompanhamento especializado.",
    },
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "1.0", frequencia: "monthly" },
  },
  quemSomos: {
    caminho: "/quem-somos",
    nome: "Quem Somos",
    titulo: "Quem Somos | Conheça a Adamas Capital e sua história",
    descricao:
      "Conheça a Adamas Capital, fundada por Henrique Verardo, o Padre do Consórcio, e nossa atuação em consórcios, crédito e estratégias patrimoniais.",
    atualizadoEm: "2026-12-21",
    tipo: "AboutPage",
    sitemap: { prioridade: "0.7", frequencia: "monthly" },
  },
  simuladorDeLance: {
    caminho: "/simulador-de-lance",
    nome: "Simulador de lance",
    titulo: "Simulador de Lance de Consórcio | Adamas Capital",
    descricao:
      "Calcule diferentes cenários de lance próprio e embutido. Entenda como cada alternativa pode afetar o crédito disponível e o saldo devedor.",
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "0.8", frequencia: "monthly" },
  },
  radarDeGrupos: {
    caminho: "/radar-de-grupos",
    nome: "Radar de grupos",
    titulo: "Radar de Grupos: Análise de Consórcios | Adamas Capital",
    descricao:
      "Explore dados de grupos de consórcio e conheça indicadores que ajudam a comparar alternativas e orientar sua decisão de contratação.",
    atualizadoEm: "2026-12-21",
    tipo: "WebPage",
    sitemap: { prioridade: "0.8", frequencia: "monthly" },
  },
  cartasContempladas: {
    caminho: "/cartas-contempladas",
    nome: "Cartas contempladas",
    titulo: "Cartas Contempladas à Venda: Imóvel e Veículo | Adamas Capital",
    descricao:
      "Veja cartas contempladas de imóvel e veículo com crédito, entrada, parcelas e prazo. Lista atualizada diariamente e atendimento especializado na transferência.",
    atualizadoEm: "2026-12-22",
    tipo: "CollectionPage",
    sitemap: { prioridade: "0.9", frequencia: "weekly" },
  },
  investimentoImobiliario: {
    caminho: "/investimento-imobiliario",
    nome: "Investimento imobiliário",
    titulo: "Investimento Imobiliário com Consórcio | Adamas",
    descricao:
      "Entenda como utilizar o consórcio imobiliário para adquirir imóveis destinados à locação e planejar a formação de patrimônio no longo prazo.",
    atualizadoEm: "2026-12-22",
    tipo: "WebPage",
    sitemap: { prioridade: "0.8", frequencia: "monthly" },
  },
  perguntasFrequentes: {
    caminho: "/perguntas-frequentes",
    nome: "Perguntas frequentes",
    titulo: "Perguntas sobre Consórcio: Lances, Custos e Cartas Contempladas | Adamas Capital",
    descricao:
      "Respostas diretas sobre como funciona o consórcio, custos, lances, contemplação, cartas contempladas e como usá-lo para construir patrimônio.",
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
