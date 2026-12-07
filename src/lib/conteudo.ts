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

export const NAVEGACAO = [
  { href: "/simulador-de-lance", rotulo: "Simulador de lance" },
  { href: "/radar-de-grupos", rotulo: "Radar de grupos" },
  { href: "/#caminhos", rotulo: "O que você procura" },
  { href: "/#como-funciona", rotulo: "Como funciona" },
] as const;
