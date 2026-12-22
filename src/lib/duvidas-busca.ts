import type { Consentimento } from "@/lib/gtm";

/** O que a busca da página de dúvidas lê de cada pergunta. */
export type ItemBuscavel = {
  id: string;
  pergunta: string;
  termos: readonly string[];
  corpo: string;
};

/**
 * Palavras que, sozinhas, não distinguem uma dúvida da outra. "Consórcio" entra aqui
 * porque aparece em quase todas: buscar só por ele mostra tudo, não "sem resposta".
 */
const PALAVRAS_VAZIAS = new Set([
  "que",
  "como",
  "para",
  "com",
  "uma",
  "umas",
  "uns",
  "dos",
  "das",
  "nos",
  "nas",
  "por",
  "pelo",
  "pela",
  "meu",
  "minha",
  "meus",
  "minhas",
  "seu",
  "sua",
  "qual",
  "quais",
  "quando",
  "onde",
  "posso",
  "pode",
  "isso",
  "esse",
  "essa",
  "este",
  "esta",
  "ter",
  "tem",
  "tenho",
  "usar",
  "fazer",
  "quero",
  "preciso",
  "existe",
  "sobre",
  "mais",
  "nao",
  "ser",
  "sao",
  "voce",
  "funciona",
  "funcionam",
  "consorcio",
  "consorcios",
]);

/** Terminações tiradas para achar as flexões, das mais longas às mais curtas. */
const SUFIXOS = [
  "amento",
  "imento",
  "encia",
  "ancia",
  "coes",
  "cao",
  "ados",
  "adas",
  "idos",
  "idas",
  "eis",
  "ado",
  "ada",
  "ido",
  "ida",
  "ar",
  "er",
  "ir",
  "os",
  "as",
  "es",
  "s",
];

/** O radical nunca fica com menos letras que isto: "carro" não vira "car" (de "carta"). */
const RADICAL_MINIMO = 4;

/** Minúsculas, sem acento e sem pontuação, com um espaço entre as palavras. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Começo da palavra que basta para achar as flexões: "contemplação" e "contemplar" →
 * "contempla"/"contempl", "desistência" → "desist", "imóveis" → "imov".
 */
function radical(palavra: string): string {
  const sufixo = SUFIXOS.find(
    (s) => palavra.endsWith(s) && palavra.length - s.length >= RADICAL_MINIMO,
  );
  return sufixo ? palavra.slice(0, -sufixo.length) : palavra;
}

function tokens(texto: string): string[] {
  const normal = normalizar(texto);
  return normal ? normal.split(" ") : [];
}

function casa(campo: readonly string[], raiz: string): boolean {
  return campo.some((token) => token.startsWith(raiz));
}

/**
 * Ids das dúvidas que contêm pelo menos metade das palavras significativas da consulta,
 * das que têm mais palavras às que têm menos; no empate, pela pontuação (pergunta >
 * termos > corpo) e depois pela ordem original. `null` quando a consulta não tem
 * palavra significativa: a página mostra tudo.
 */
export function buscarDuvidas(itens: readonly ItemBuscavel[], consulta: string): string[] | null {
  const raizes = [
    ...new Set(
      tokens(consulta)
        .filter((p) => p.length >= 3 && !PALAVRAS_VAZIAS.has(p))
        .map(radical),
    ),
  ];
  if (raizes.length === 0) return null;
  const minimo = Math.ceil(raizes.length / 2);

  const achados: { id: string; palavras: number; pontos: number; ordem: number }[] = [];
  itens.forEach((item, ordem) => {
    const pergunta = tokens(item.pergunta);
    const termos = item.termos.flatMap(tokens);
    const corpo = tokens(item.corpo);
    let palavras = 0;
    let pontos = 0;
    for (const raiz of raizes) {
      const valor = casa(pergunta, raiz) ? 3 : casa(termos, raiz) ? 2 : casa(corpo, raiz) ? 1 : 0;
      if (valor) palavras += 1;
      pontos += valor;
    }
    if (palavras >= minimo) achados.push({ id: item.id, palavras, pontos, ordem });
  });

  return achados
    .sort((a, b) => b.palavras - a.palavras || b.pontos - a.pontos || a.ordem - b.ordem)
    .map((a) => a.id);
}

/**
 * O termo buscado como pode ir para a medição: sem e-mail, sem números (telefone, CPF),
 * até 60 caracteres. `null` quando sobra pouco para ser útil.
 */
export function limparTermo(termo: string): string | null {
  const limpo = termo
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => !t.includes("@"))
    .map((t) => t.replace(/\d/g, ""))
    .filter((t) => /\p{L}/u.test(t))
    .join(" ")
    .slice(0, 60)
    .trim();
  const letras = limpo.match(/\p{L}/gu)?.length ?? 0;
  return letras >= 3 ? limpo : null;
}

/** A busca só é medida com a medição de estatística aceita no aviso de cookies. */
export function podeMedir(c: Consentimento | null): boolean {
  return c?.estatistica === true;
}

/**
 * O termo a enviar como "busca sem resposta", ou `null` para não enviar: só quando a
 * busca não achou nada, a estatística foi aceita e o termo limpo ainda não foi medido.
 */
export function termoParaMedir(
  busca: string,
  resultados: readonly string[] | null,
  consentimento: Consentimento | null,
  medidos: ReadonlySet<string>,
): string | null {
  if (resultados === null || resultados.length > 0 || !podeMedir(consentimento)) return null;
  const termo = limparTermo(busca);
  return termo && !medidos.has(termo) ? termo : null;
}
