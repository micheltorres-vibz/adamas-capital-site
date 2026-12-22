/**
 * Modelo das páginas de solução (Fase 2 de `docs/seo-geo-aio.md`). O texto de cada
 * página fica num arquivo próprio desta pasta, no tipo `Solucao`; as seções genéricas
 * de `src/components/solucao/` montam qualquer uma delas.
 *
 * Regras de redação (as mesmas de `src/lib/duvidas.ts`): exemplos numéricos são
 * hipotéticos e dizem isso; regra legal só com fonte conferida; a Adamas é assessoria
 * multimarca, nunca quem empresta, financia, administra consórcio ou vende imóvel.
 */

export type Link = { href: string; rotulo: string };

export type BlocoSolucao =
  | { tipo: "paragrafo"; texto: string }
  | { tipo: "lista"; itens: readonly string[] }
  /** Definições curtas (termo e texto), com link opcional para a resposta completa. */
  | { tipo: "termos"; itens: readonly { termo: string; texto: string; link?: Link }[] }
  | { tipo: "passos"; itens: readonly { titulo: string; texto: string }[] }
  | {
      tipo: "colunas";
      colunas: readonly [
        { titulo: string; itens: readonly string[] },
        { titulo: string; itens: readonly string[] },
      ];
    }
  | {
      tipo: "tabela";
      legenda: string;
      cabecalho: readonly string[];
      linhas: readonly (readonly string[])[];
      nota?: string;
    }
  | { tipo: "riscos"; itens: readonly { risco: string; cuidado: string }[] }
  | { tipo: "links"; itens: readonly Link[] }
  /** Lugar do bloco "O que os grupos mostram hoje", com dados atuais do radar. */
  | { tipo: "dados-do-mercado" };

export type SecaoSolucao = {
  /** Âncora da seção; estável depois de publicada. */
  id: string;
  rotulo: string;
  titulo: string;
  blocos: readonly BlocoSolucao[];
};

export type Solucao = {
  /** Rótulo acima do H1. */
  rotulo: string;
  h1: string;
  /** Resposta direta, até 2 frases e 320 caracteres: o trecho citável. */
  resposta: string;
  acoes: readonly Link[];
  secoes: readonly SecaoSolucao[];
  fontes: readonly Link[];
  servico: { nome: string; tipo: string };
};
