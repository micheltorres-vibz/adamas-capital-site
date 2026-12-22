/**
 * Conteúdo da página Quem Somos (/quem-somos) sujeito a atualização: indicadores,
 * fotos, competências, sócios, valores e parceiros. Os textos são o conteúdo
 * editorial aprovado pelos sócios em 21/12/2026: não reescrever, não acrescentar
 * superlativos nem promessas de resultado.
 *
 * Fotos em `public/quem-somos/`, em WebP:
 * - henrique-*: originais do site O Padre do Consórcio (projeto `../opadredoconsorcio`,
 *   `public/assets/`). Mesmo fundador e mesma operação; uso autorizado pelos sócios.
 *   A de 2016 perdeu a faixa de outra foto à direita e a data gravada embaixo.
 * - michel-torres-*: recorte do site pessoal do Michel (`../micheltorres-3689db15`,
 *   `src/assets/michel-torres-cutout.webp`), sobre fundo escuro. Aprovada pelo Michel
 *   como foto definitiva (21/12/2026).
 * Os dois retratos estão em preto e branco, 4:5, para terem o mesmo tratamento.
 */

import { ADMINISTRADORAS } from "@/lib/conteudo";
import { DESCRICAO_INSTITUCIONAL } from "@/lib/seo";

export type Imagem = {
  /** Caminho base, sem a largura nem a extensão: `${base}-${largura}.webp`. */
  base: string;
  /** Larguras geradas, da menor para a maior. */
  larguras: readonly number[];
  /** Largura ÷ altura do arquivo, para reservar o espaço antes de carregar. */
  proporcao: number;
  alt: string;
};

export function srcset(imagem: Imagem) {
  return imagem.larguras.map((w) => `${imagem.base}-${w}.webp ${w}w`).join(", ");
}

export function srcPadrao(imagem: Imagem) {
  return `${imagem.base}-${imagem.larguras[imagem.larguras.length - 1]}.webp`;
}

/**
 * Indicadores da Adamas Capital, confirmados pelos sócios (21/12/2026). São da
 * empresa, não só do fundador. "Patrimônio estruturado" não é patrimônio sob gestão.
 * Os 5 anos são de experiência no mercado, não necessariamente idade do CNPJ.
 */
export const INDICADORES = [
  {
    id: "patrimonio",
    prefixo: "+R$",
    valor: 100,
    sufixo: "milhões",
    rotulo: "Em patrimônio estruturado",
    destaque: true,
  },
  { id: "clientes", prefixo: "+", valor: 150, sufixo: "", rotulo: "Clientes atendidos" },
  {
    id: "experiencia",
    prefixo: "",
    valor: 5,
    sufixo: "anos",
    rotulo: "De experiência no mercado de consórcios",
  },
] as const satisfies readonly {
  id: string;
  prefixo: string;
  valor: number;
  sufixo: string;
  rotulo: string;
  destaque?: boolean;
}[];

/** O indicador por extenso, como fica no HTML para buscadores e leitores de tela. */
export function indicadorPorExtenso(indicador: (typeof INDICADORES)[number]) {
  const numero = `${indicador.prefixo}${indicador.prefixo.endsWith("$") ? " " : ""}${indicador.valor}`;
  return [numero, indicador.sufixo].filter(Boolean).join(" ");
}

export const FOTOS_HISTORIA = {
  hoje: {
    base: "/quem-somos/henrique-palestra",
    larguras: [720, 1200],
    proporcao: 1200 / 800,
    alt: "Henrique Verardo, de microfone na mão, em uma palestra sobre patrimônio",
    legenda: "Henrique Verardo, fundador da Adamas Capital",
  },
  vocacao: {
    base: "/quem-somos/henrique-irmao-consagrado",
    larguras: [412],
    proporcao: 412 / 786,
    alt: "Henrique Verardo jovem, como irmão consagrado, fazendo uma leitura ao púlpito em 2016",
    legenda: "Irmão consagrado, 2016",
  },
} as const satisfies Record<string, Imagem & { legenda: string }>;

export const COMPETENCIAS = [
  {
    titulo: "Relacionamento e atendimento",
    texto:
      "Entendemos seus objetivos, suas expectativas e seu momento financeiro para identificar as possibilidades mais adequadas ao seu perfil.",
  },
  {
    titulo: "Inteligência e estratégia patrimonial",
    texto:
      "Analisamos alternativas, comparamos condições e estruturamos operações alinhadas aos seus objetivos de curto, médio e longo prazo.",
  },
  {
    titulo: "Gestão e acompanhamento de operações",
    texto:
      "Cuidamos dos processos administrativos, da documentação, do relacionamento com as administradoras e do acompanhamento das operações contratadas.",
  },
  {
    titulo: "Tecnologia e inteligência de dados",
    texto:
      "Desenvolvemos soluções próprias que integram dados de mercado, automação e inteligência artificial para apoiar análises e decisões.",
  },
] as const;

/**
 * Ferramentas próprias que o visitante já pode usar no site: a prova concreta da
 * tecnologia, sem telas ou números inventados.
 */
export const FERRAMENTAS = [
  {
    rotulo: "Radar de grupos",
    descricao: "Compare condições de consórcio",
    href: "/radar-de-grupos",
  },
  {
    rotulo: "Simulador de lance",
    descricao: "Veja quanto sai do bolso e como ficam as parcelas",
    href: "/simulador-de-lance",
  },
] as const;

export type Socio = {
  id: string;
  nome: string;
  cargo: string;
  area: string;
  bio: readonly string[];
  /** Sem foto, o retrato vira uma composição com o símbolo da marca. */
  foto: Imagem | null;
  /** Só endereços confirmados. Não inventar. */
  linkedin: string | null;
};

/** Os dois sócios, com o mesmo peso. A página não apresenta outros colaboradores. */
export const SOCIOS: readonly Socio[] = [
  {
    id: "henrique-verardo",
    nome: "Henrique Verardo",
    cargo: "Sócio-fundador",
    area: "Estratégias Patrimoniais e Desenvolvimento Comercial",
    bio: [
      "Especialista em consórcios e estruturação de operações patrimoniais, Henrique é o fundador da Adamas Capital.",
      "Conhecido como O Padre do Consórcio, desenvolveu uma abordagem de atendimento baseada no planejamento individualizado, na construção de relacionamentos de longo prazo e no acompanhamento próximo de seus clientes.",
      "É responsável pela estratégia comercial, pelo relacionamento com as instituições parceiras e pela estruturação das operações.",
    ],
    foto: {
      base: "/quem-somos/henrique-verardo-retrato",
      larguras: [480, 800],
      proporcao: 4 / 5,
      alt: "Retrato de Henrique Verardo, sócio-fundador da Adamas Capital",
    },
    linkedin: "https://www.linkedin.com/in/henrique-pereira-verardo-3687182ba/",
  },
  {
    id: "michel-torres",
    nome: "Michel Torres",
    cargo: "Sócio",
    area: "Estratégia, Gestão e Tecnologia",
    bio: [
      "Empreendedor e executivo com mais de 27 anos de experiência em desenvolvimento de negócios, gestão, inovação e tecnologia, com atuação em projetos no Brasil e no exterior.",
      "À frente da estratégia empresarial e da transformação digital da Adamas Capital, lidera o desenvolvimento de soluções tecnológicas, inteligência de mercado e processos que ampliam a capacidade operacional e analítica da empresa.",
    ],
    foto: {
      base: "/quem-somos/michel-torres-retrato",
      larguras: [480, 660],
      proporcao: 4 / 5,
      alt: "Retrato de Michel Torres, sócio da Adamas Capital",
    },
    linkedin: "https://www.linkedin.com/in/micheltorreslopes/",
  },
];

export const VALORES = [
  {
    titulo: "Transparência",
    texto:
      "Apresentamos as possibilidades, os custos, os riscos e as condições de cada operação para que nossos clientes possam decidir com clareza.",
  },
  {
    titulo: "Responsabilidade",
    texto:
      "Consideramos a realidade financeira, os compromissos e os objetivos de longo prazo de cada pessoa antes de recomendar uma solução.",
  },
  {
    titulo: "Proximidade",
    texto:
      "Construímos relacionamentos duradouros, com disponibilidade para ouvir, orientar e acompanhar.",
  },
  {
    titulo: "Inovação",
    texto:
      "Buscamos continuamente novas formas de utilizar dados, conhecimento e tecnologia para melhorar a qualidade das nossas análises e dos nossos serviços.",
  },
] as const;

/**
 * Instituições da seção "Nossas parcerias": por ora, as administradoras
 * credenciadas, a única lista confirmada (a mesma da home). Lista vazia esconde
 * a seção. Para incluir outra instituição, só com nome e logo confirmados.
 */
export const PARCEIROS: readonly (typeof ADMINISTRADORAS)[number][] = ADMINISTRADORAS;

export type Pergunta = {
  /** Âncora permanente na página de perguntas frequentes (/perguntas-frequentes#id). Não muda depois de publicado. */
  id: string;
  pergunta: string;
  /** Texto corrido, igual na página e nos dados estruturados (FAQPage). */
  resposta: string;
  link?: { href: string; rotulo: string };
};

/** "a, b e c". */
function emLista(itens: readonly string[]) {
  return itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

const [HENRIQUE, MICHEL] = SOCIOS;

/**
 * Perguntas e respostas da Quem Somos, aprovadas pelo Michel em 21/12/2026. Reúnem o
 * conteúdo já aprovado da página, sem fatos novos. Sócios e parceiros vêm dos dados
 * acima, para não divergirem.
 */
export const PERGUNTAS: readonly Pergunta[] = [
  {
    id: "o-que-e-a-adamas",
    pergunta: "O que é a Adamas Capital?",
    resposta: DESCRICAO_INSTITUCIONAL.join(" "),
  },
  {
    id: "quem-fundou-a-adamas",
    pergunta: "Quem fundou a Adamas Capital?",
    resposta:
      "Henrique Verardo, especialista em consórcios e estruturação de operações patrimoniais. Antes do mercado de consórcios, dedicou quase dez anos à formação religiosa como irmão consagrado.",
  },
  {
    id: "padre-do-consorcio",
    pergunta: "Quem é O Padre do Consórcio?",
    resposta:
      "É Henrique Verardo, fundador da Adamas Capital. Com esse nome, construiu sua reputação ajudando pessoas a enxergar novas possibilidades de aquisição de bens, construção patrimonial e geração de renda por meio de operações planejadas.",
    link: { href: "https://opadredoconsorcio.com.br/", rotulo: "Site O Padre do Consórcio" },
  },
  {
    id: "responsaveis-pela-adamas",
    pergunta: "Quem são os responsáveis pela empresa?",
    resposta: `Os sócios ${HENRIQUE.nome} (${HENRIQUE.area.toLowerCase()}) e ${MICHEL.nome} (${MICHEL.area.toLowerCase()}).`,
  },
  {
    id: "como-a-adamas-trabalha",
    pergunta: "Como a Adamas Capital trabalha?",
    resposta:
      "Entende os objetivos e o momento financeiro de cada cliente, compara alternativas, estrutura a operação e cuida da documentação, do relacionamento com as administradoras e do acompanhamento das operações contratadas.",
  },
  {
    id: "solucoes-da-adamas",
    pergunta: "Quais soluções a Adamas Capital oferece?",
    resposta:
      "Consórcios de imóveis, veículos e outros bens; home equity; compra e venda de cartas contempladas; e operações estruturadas que combinam essas modalidades. As operações estão sujeitas a análise e aprovação das instituições parceiras.",
  },
  {
    id: "tecnologia-da-adamas",
    pergunta: "Como a Adamas Capital utiliza tecnologia?",
    resposta:
      "Com soluções próprias que integram dados de mercado, automação e inteligência artificial para apoiar análises e decisões. Duas delas estão abertas no site: o Radar de grupos, que compara condições de consórcio com dados do Banco Central, e o Simulador de lance.",
  },
  {
    id: "instituicoes-parceiras",
    pergunta: "Com quais instituições a Adamas Capital trabalha?",
    resposta: `Com as administradoras credenciadas: ${emLista(PARCEIROS.map((p) => p.nome))}.`,
  },
];
