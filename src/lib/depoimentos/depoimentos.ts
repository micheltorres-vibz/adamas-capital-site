/**
 * Depoimentos em vídeo da home. São clientes atendidos por Henrique Verardo, os
 * mesmos do site O Padre do Consórcio (`../opadredoconsorcio`), de onde vieram os
 * arquivos (Michel, 22/12/2026).
 *
 * Para incluir um: vídeo em `public/_media/depoimentos/<id>.mp4` (até 25 MB, com
 * "faststart"), capa 9:16 em `public/depoimentos-capas/<id>.webp` (o quadro de
 * `INICIO_DO_VIDEO`) e uma linha aqui, com o tamanho exato do vídeo em bytes.
 */
export const DEPOIMENTOS = [
  {
    id: "rafael-dornelles",
    nome: "Dr. Rafael Dornelles",
    profissao: "Médico",
    duracao: "50 s",
    bytes: 6825206,
  },
  {
    id: "silvia-vargas",
    nome: "Dra. Silvia Vargas",
    profissao: "Advogada",
    duracao: "1 min",
    bytes: 8301178,
  },
  {
    id: "otavio-fraz",
    nome: "Dr. Otávio Fraz",
    profissao: "Advogado",
    duracao: "1 min 53 s",
    bytes: 12646360,
  },
] as const satisfies readonly {
  id: string;
  nome: string;
  profissao: string;
  duracao: string;
  bytes: number;
}[];

/** Segundo em que o vídeo começa: o quadro da capa. */
export const INICIO_DO_VIDEO = 0.8;

export const capaDoDepoimento = (id: string) => `/depoimentos-capas/${id}.webp`;

export const videoDoDepoimento = (id: string) => `/depoimentos/${id}.mp4`;
