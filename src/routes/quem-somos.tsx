import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Indicadores } from "@/components/quem-somos/Indicadores";
import {
  Abertura,
  ComoTrabalhamos,
  Historia,
  Lideranca,
  Parcerias,
  Perguntas,
  Proposito,
  Valores,
} from "@/components/quem-somos/Secoes";
import { Contato } from "@/components/sections/Contato";
import { INTERESSE_OUTRO } from "@/lib/conteudo";
import type { ContextoContato } from "@/lib/contato";
import { PERGUNTAS, SOCIOS, srcPadrao } from "@/lib/quem-somos";
import { capturarRastreamento } from "@/lib/rastreamento";
import { PAGINAS } from "@/lib/paginas";
import { IDS, absoluteUrl, headDaPagina } from "@/lib/seo";

const PAGINA = PAGINAS.quemSomos;

/** O formulário desta página identifica a Quem Somos como ponto de origem do contato. */
const CONTEXTO: ContextoContato = { origem: "quem-somos" };

/**
 * Os dois sócios, com os mesmos `@id` que a Organization do __root usa em `founder`.
 * Só fatos do conteúdo aprovado e perfis confirmados: nada de datas, endereços ou
 * números extras.
 */
function pessoasJsonLd() {
  return SOCIOS.map((socio) => ({
    "@type": "Person",
    "@id": IDS.pessoa(socio.id),
    name: socio.nome,
    ...(socio.id === "henrique-verardo" ? { alternateName: "O Padre do Consórcio" } : {}),
    jobTitle: socio.cargo,
    description: socio.bio[0],
    url: `${absoluteUrl(PAGINA.caminho)}#${socio.id}`,
    ...(socio.foto ? { image: absoluteUrl(srcPadrao(socio.foto)) } : {}),
    worksFor: { "@id": IDS.organizacao },
    ...(socio.linkedin ? { sameAs: [socio.linkedin] } : {}),
  }));
}

/** As mesmas perguntas e respostas visíveis na seção Perguntas. */
function perguntasJsonLd() {
  return {
    "@type": "FAQPage",
    "@id": `${absoluteUrl(PAGINA.caminho)}#perguntas`,
    isPartOf: { "@id": IDS.pagina(PAGINA.caminho) },
    inLanguage: "pt-BR",
    mainEntity: PERGUNTAS.map((item) => ({
      "@type": "Question",
      name: item.pergunta,
      acceptedAnswer: { "@type": "Answer", text: item.resposta },
    })),
  };
}

export const Route = createFileRoute("/quem-somos")({
  head: () =>
    headDaPagina(PAGINA, {
      sobreAPagina: {
        about: { "@id": IDS.organizacao },
        mainEntity: { "@id": IDS.organizacao },
        mentions: SOCIOS.map((socio) => ({ "@id": IDS.pessoa(socio.id) })),
      },
      entidades: [...pessoasJsonLd(), perguntasJsonLd()],
    }),
  component: PaginaQuemSomos,
});

function PaginaQuemSomos() {
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");

  // UTMs de quem chega direto nesta página ficam guardados para a simulação da home.
  useEffect(() => void capturarRastreamento(), []);

  return (
    <>
      <Abertura />
      <Indicadores />
      <Historia />
      <ComoTrabalhamos />
      <Lideranca />
      <Parcerias />
      <Valores />
      <Perguntas />
      <Proposito />
      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
        contexto={CONTEXTO}
      />
    </>
  );
}
