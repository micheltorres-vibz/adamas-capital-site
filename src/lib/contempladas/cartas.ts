import { z } from "zod";

/**
 * Cartas contempladas do estoque, como a visão `v_site_contempladas` as entrega
 * (docs/integracao-supabase.md). Os valores são os da origem: o site formata, mas não
 * recalcula nem arredonda.
 */
export const cartaSchema = z.object({
  /** Referência Adamas: o número que o visitante informa e a equipe procura. */
  id: z.number().int().positive(),
  tipo: z.enum(["imovel", "veiculo"]),
  credito: z.number().positive(),
  entrada: z.number().positive(),
  parcela: z.number().positive(),
  prazo: z.number().int().positive(),
  situacao: z.enum(["disponivel", "reservada"]),
});

export type Carta = z.infer<typeof cartaSchema>;

export const NOME_DO_TIPO: Record<Carta["tipo"], string> = {
  imovel: "Imóvel",
  veiculo: "Veículo",
};

const inteiro = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});
const comCentavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** O valor da carta como ele é: centavos só quando existem, nunca arredondado para inteiro. */
export function formatarReais(valor: number): string {
  return (Number.isInteger(valor) ? inteiro : comCentavos).format(valor);
}

export const TIPOS = [
  { id: "todos", nome: "Todas" },
  { id: "imovel", nome: "Imóvel" },
  { id: "veiculo", nome: "Veículo" },
] as const;

/** Limites inclusivos nas duas pontas. */
export const FAIXAS_DE_CREDITO = [
  { id: "todas", nome: "Qualquer valor", min: 0, max: Infinity },
  { id: "ate-50", nome: "Até R$ 50 mil", min: 0, max: 50_000 },
  { id: "50-100", nome: "R$ 50 mil a R$ 100 mil", min: 50_000, max: 100_000 },
  { id: "100-200", nome: "R$ 100 mil a R$ 200 mil", min: 100_000, max: 200_000 },
  { id: "200-500", nome: "R$ 200 mil a R$ 500 mil", min: 200_000, max: 500_000 },
  { id: "acima-500", nome: "Acima de R$ 500 mil", min: 500_000, max: Infinity },
] as const;

export const TETOS_DE_ENTRADA = [
  { id: "todas", nome: "Qualquer valor", max: Infinity },
  { id: "25", nome: "Até R$ 25 mil", max: 25_000 },
  { id: "50", nome: "Até R$ 50 mil", max: 50_000 },
  { id: "100", nome: "Até R$ 100 mil", max: 100_000 },
  { id: "250", nome: "Até R$ 250 mil", max: 250_000 },
  { id: "500", nome: "Até R$ 500 mil", max: 500_000 },
] as const;

export const TETOS_DE_PARCELA = [
  { id: "todas", nome: "Qualquer valor", max: Infinity },
  { id: "750", nome: "Até R$ 750", max: 750 },
  { id: "1000", nome: "Até R$ 1.000", max: 1_000 },
  { id: "2000", nome: "Até R$ 2.000", max: 2_000 },
  { id: "5000", nome: "Até R$ 5.000", max: 5_000 },
] as const;

export const ORDENS_DE_CARTAS = [
  { id: "maior-credito", nome: "Maior crédito" },
  { id: "menor-credito", nome: "Menor crédito" },
  { id: "menor-entrada", nome: "Menor entrada" },
  { id: "menor-parcela", nome: "Menor parcela" },
] as const;

const ids = <T extends string>(lista: ReadonlyArray<{ id: T }>) =>
  lista.map((item) => item.id) as [T, ...T[]];

/** Filtros no endereço. Valor inválido cai no padrão, sem erro. */
export const FILTRO_DE_CARTAS_PADRAO = {
  tipo: "todos",
  credito: "todas",
  entrada: "todas",
  parcela: "todas",
  ordem: "maior-credito",
  reservadas: "sim",
} as const;

// Um número solto no endereço (?entrada=50) chega já convertido: volta a ser texto.
const opcao = <T extends string>(lista: ReadonlyArray<{ id: T }>, padrao: NoInfer<T>) =>
  z.preprocess((v) => (typeof v === "number" ? String(v) : v), z.enum(ids(lista))).catch(padrao);

export const filtroDeCartasSchema = z.object({
  tipo: opcao(TIPOS, "todos"),
  credito: opcao(FAIXAS_DE_CREDITO, "todas"),
  entrada: opcao(TETOS_DE_ENTRADA, "todas"),
  parcela: opcao(TETOS_DE_PARCELA, "todas"),
  ordem: opcao(ORDENS_DE_CARTAS, "maior-credito"),
  reservadas: z.enum(["sim", "nao"]).catch("sim"),
});

export type FiltroDeCartas = z.infer<typeof filtroDeCartasSchema>;

const COMPARAR: Record<FiltroDeCartas["ordem"], (a: Carta, b: Carta) => number> = {
  "maior-credito": (a, b) => b.credito - a.credito,
  "menor-credito": (a, b) => a.credito - b.credito,
  "menor-entrada": (a, b) => a.entrada - b.entrada,
  "menor-parcela": (a, b) => a.parcela - b.parcela,
};

const achar = <T extends { id: string }>(lista: readonly T[], id: string) =>
  lista.find((item) => item.id === id) ?? lista[0];

/** Cartas do filtro, com as disponíveis sempre antes das reservadas. */
export function filtrarCartas(cartas: readonly Carta[], filtro: FiltroDeCartas): Carta[] {
  const credito = achar(FAIXAS_DE_CREDITO, filtro.credito);
  const entrada = achar(TETOS_DE_ENTRADA, filtro.entrada);
  const parcela = achar(TETOS_DE_PARCELA, filtro.parcela);
  const comparar = COMPARAR[filtro.ordem];
  const reservada = (c: Carta) => Number(c.situacao === "reservada");
  return cartas
    .filter(
      (c) =>
        (filtro.tipo === "todos" || c.tipo === filtro.tipo) &&
        (filtro.reservadas === "sim" || c.situacao === "disponivel") &&
        c.credito >= credito.min &&
        c.credito <= credito.max &&
        c.entrada <= entrada.max &&
        c.parcela <= parcela.max,
    )
    .sort((a, b) => reservada(a) - reservada(b) || comparar(a, b) || a.id - b.id);
}

export type EstoquePublico =
  { estado: "disponivel"; cartas: Carta[] } | { estado: "indisponivel"; cartas: [] };
