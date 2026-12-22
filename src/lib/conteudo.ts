import { enderecoDoRadar } from "@/lib/mercado/radar";

/** Situações em que o visitante se reconhece. A ordem é a da página inicial. */
export const CAMINHOS = [
  { id: "adquirir-bem", texto: "Quero adquirir um imóvel ou outro bem" },
  { id: "alavancar-empresa", texto: "Quero alavancar recursos para a minha empresa" },
  { id: "rendimentos", texto: "Quero rendimentos melhores para o meu capital" },
  { id: "cota-consorcio", texto: "Tenho uma cota de consórcio e busco uma solução" },
  { id: "operacao-estruturada", texto: "Preciso de uma operação estruturada" },
] as const;

export type CaminhoId = (typeof CAMINHOS)[number]["id"];

export const INTERESSE_OUTRO = "outro";

export const MODALIDADES = [
  { id: "home-equity", nome: "Home equity" },
  { id: "consorcio", nome: "Consórcio" },
] as const;

export type ModalidadeId = (typeof MODALIDADES)[number]["id"];

/**
 * Faixas do simulador da página inicial. PROVISÓRIAS: ainda não há regras de
 * cálculo nem limites definidos pela Adamas; o simulador apenas qualifica o
 * pedido e o encaminha ao formulário de contato.
 */
export const FAIXAS_SIMULADOR = {
  valor: { min: 50_000, max: 3_000_000, passo: 10_000, padrao: 350_000 },
  prazo: { min: 12, max: 240, passo: 12, padrao: 180 },
} as const;

/**
 * Administradoras de consórcio credenciadas pela Adamas (lista do Michel,
 * 07/12/2026). Os logos ficam em `public/administradoras/`, em cinza escuro
 * neutro sobre fundo claro: nunca nas cores da Adamas, para não alterar a marca
 * de terceiros (decisão do Michel). `proporcao` é largura/altura do
 * desenho e `peso` compensa logos de massa cheia (como o quadrado do Itaú),
 * para que todos pareçam do mesmo tamanho.
 */
export const ADMINISTRADORAS = [
  { id: "bradesco", nome: "Bradesco Consórcios", proporcao: 123 / 23.1, peso: 1 },
  { id: "canopus", nome: "Consórcio Canopus", proporcao: 420 / 224, peso: 1.45 },
  { id: "itau", nome: "Itaú Consórcio", proporcao: 300 / 303.75, peso: 0.9 },
  { id: "magalu", nome: "Consórcio Magalu", proporcao: 490 / 140, peso: 1 },
  { id: "mycon", nome: "Mycon", proporcao: 124 / 42, peso: 1 },
  { id: "rodobens", nome: "Rodobens Consórcio", proporcao: 154 / 24, peso: 0.9 },
  { id: "servopa", nome: "Consórcio Servopa", proporcao: 166 / 43, peso: 1 },
  { id: "tradicao", nome: "Consórcio Tradição", proporcao: 227 / 60, peso: 0.92 },
  { id: "volkswagen", nome: "Consórcio Volkswagen", proporcao: 1900 / 306, peso: 1.08 },
] as const;

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatarValor(valor: number): string {
  return moeda.format(valor);
}

const moedaComCentavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarParcela(valor: number): string {
  return moedaComCentavos.format(valor);
}

const percentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function formatarPercentual(valor: number): string {
  return `${percentual.format(valor)}%`;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-09-01" → "set/2026". */
export function mesAno(data: string) {
  const [ano, mes] = data.split("-");
  return `${MESES[Number(mes) - 1] ?? mes}/${ano}`;
}

/**
 * Categorias de consórcio como o visitante as chama. Os ids são os segmentos do
 * radar (`SEGMENTOS` em `src/lib/mercado/radar.ts`); "outros" agrupa as demais.
 */
export const CATEGORIAS = [
  { id: "imoveis", nome: "Imóveis", grupo: "principal" },
  { id: "automoveis", nome: "Carros", grupo: "principal" },
  { id: "motocicletas", nome: "Motos", grupo: "principal" },
  { id: "pesados", nome: "Veículos pesados", grupo: "outros" },
  { id: "servicos", nome: "Serviços", grupo: "outros" },
  { id: "outros-bens", nome: "Outros bens", grupo: "outros" },
] as const;

type ItemMenu = {
  rotulo: string;
  /** null = página ainda não existe; o item fica fora do menu até ganhar destino. */
  href: string | null;
  descricao?: string;
};

type GrupoMenu = { id: string; rotulo: string; itens: readonly ItemMenu[] };

/**
 * Arquitetura completa do menu principal (docs/estrategia-site-adamas.md, seção 8).
 * Só aparecem os itens com destino; um grupo sem nenhum item com destino some.
 * Para publicar uma página nova, basta preencher o `href` do item.
 */
export const MENU_PRINCIPAL: readonly GrupoMenu[] = [
  {
    id: "consorcios",
    rotulo: "Consórcios",
    itens: [
      ...CATEGORIAS.map((c) => ({ rotulo: c.nome, href: enderecoDoRadar(c.id) })),
      { rotulo: "Máquinas e equipamentos", href: null },
    ],
  },
  {
    id: "solucoes",
    rotulo: "Soluções",
    itens: [
      {
        rotulo: "Home equity",
        descricao: "Crédito com garantia de imóvel",
        // Sem página própria por enquanto: o simulador saiu da home e o endereço antigo
        // (/?simulacao=home-equity) leva ao contato. Volta a ter destino com a página.
        href: null,
      },
      { rotulo: "Operações estruturadas", href: null },
      {
        rotulo: "Investimento imobiliário",
        descricao: "Consórcio para formar patrimônio em imóveis",
        href: "/investimento-imobiliario",
      },
      { rotulo: "Estratégias patrimoniais", href: null },
    ],
  },
  {
    id: "oportunidades",
    rotulo: "Oportunidades",
    itens: [
      {
        rotulo: "Cartas contempladas",
        descricao: "Crédito já contemplado, com entrada e parcelas",
        href: "/cartas-contempladas",
      },
      { rotulo: "Imóveis disponíveis", href: null },
    ],
  },
  {
    id: "simuladores",
    rotulo: "Simuladores",
    itens: [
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
    ],
  },
  {
    id: "a-adamas",
    rotulo: "A Adamas",
    itens: [
      {
        rotulo: "Quem Somos",
        descricao: "História, liderança e como trabalhamos",
        href: "/quem-somos",
      },
      { rotulo: "Tecnologia", href: null },
      { rotulo: "Metodologia", href: null },
      { rotulo: "Como trabalhamos", href: "/#como-funciona" },
      {
        rotulo: "Perguntas frequentes",
        descricao: "Consórcio explicado em respostas diretas",
        href: "/perguntas-frequentes",
      },
      { rotulo: "Administradoras credenciadas", href: "/#administradoras" },
      { rotulo: "Parceiros", href: null },
    ],
  },
];

export type ItemMenuPublicado = ItemMenu & { href: string };

/** O menu como é exibido: só itens com destino e grupos não vazios. */
export function menuPublicado() {
  return MENU_PRINCIPAL.map((grupo) => ({
    ...grupo,
    itens: grupo.itens.filter((item): item is ItemMenuPublicado => item.href !== null),
  })).filter((grupo) => grupo.itens.length > 0);
}

/** Lista simples usada no rodapé. */
export const NAVEGACAO = [
  { href: "/quem-somos", rotulo: "Quem Somos" },
  { href: "/cartas-contempladas", rotulo: "Cartas contempladas" },
  { href: "/simulador-de-lance", rotulo: "Simulador de lance" },
  { href: "/radar-de-grupos", rotulo: "Radar de grupos" },
  { href: "/perguntas-frequentes", rotulo: "Perguntas frequentes" },
  { href: "/#caminhos", rotulo: "O que você procura" },
  { href: "/#como-funciona", rotulo: "Como funciona" },
] as const;
