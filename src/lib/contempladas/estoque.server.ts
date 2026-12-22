import { cartaSchema, type Carta, type EstoquePublico } from "@/lib/contempladas/cartas";
import { comMemoria, lerVisao } from "@/lib/mercado/visoes.server";

const COLUNAS = ["id", "tipo", "credito", "entrada", "parcela", "prazo", "situacao"];

/** Linha fora do contrato sai da lista e vai ao log; as demais continuam valendo. */
export function validarCartas(linhas: readonly unknown[]): Carta[] {
  const cartas: Carta[] = [];
  const recusadas: unknown[] = [];
  for (const linha of linhas) {
    const carta = cartaSchema.safeParse(linha);
    if (carta.success) cartas.push(carta.data);
    else recusadas.push((linha as { id?: unknown } | null)?.id ?? null);
  }
  if (recusadas.length > 0) {
    console.error(
      `[contempladas] ${recusadas.length} carta(s) fora do contrato, ids:`,
      recusadas.slice(0, 20),
    );
  }
  return cartas;
}

/** O estoque de cartas contempladas, guardado em memória por uma hora. */
export const carregarCartas = comMemoria(async () => {
  const linhas = await lerVisao<unknown>("v_site_contempladas", COLUNAS, "credito.desc,id");
  const cartas = validarCartas(linhas);
  // Todas recusadas é contrato quebrado, não estoque vazio.
  if (linhas.length > 0 && cartas.length === 0) {
    throw new Error("Nenhuma carta de v_site_contempladas segue o contrato.");
  }
  return cartas;
});

/** O estoque para a página. Falha de leitura vira `indisponivel`, nunca erro. */
export async function consultarEstoque(): Promise<EstoquePublico> {
  try {
    return { estado: "disponivel", cartas: await carregarCartas() };
  } catch (erro) {
    console.error("[contempladas] estoque indisponível:", erro);
    return { estado: "indisponivel", cartas: [] };
  }
}
