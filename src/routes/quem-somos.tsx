import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Indicadores } from "@/components/quem-somos/Indicadores";
import {
  Abertura,
  ComoTrabalhamos,
  Historia,
  Lideranca,
  Parcerias,
  Proposito,
  Valores,
} from "@/components/quem-somos/Secoes";
import { Contato } from "@/components/sections/Contato";
import { INTERESSE_OUTRO } from "@/lib/conteudo";
import type { ContextoContato } from "@/lib/contato";
import { SOCIOS } from "@/lib/quem-somos";
import { capturarRastreamento } from "@/lib/rastreamento";
import { ORG_NAME, SITE_URL, absoluteUrl, jsonLdScript } from "@/lib/seo";

const CAMINHO = "/quem-somos";
const TITULO = "Quem Somos | Adamas Capital";
const DESCRICAO =
  "Conheça a história da Adamas Capital, nossa liderança e como unimos experiência, tecnologia e inteligência de mercado para ajudar você a construir patrimônio.";

/** O formulário desta página identifica a Quem Somos como ponto de origem do contato. */
const CONTEXTO: ContextoContato = { origem: "quem-somos" };

/**
 * AboutPage ligada à Organization que o __root já publica (mesmo @id), com os dois
 * sócios. Só fatos do conteúdo aprovado: nada de datas, endereços ou números extras.
 */
function aboutPageJsonLd() {
  const org = SITE_URL ? { "@id": `${SITE_URL}/#organization` } : { name: ORG_NAME };
  const pessoas = SOCIOS.map((socio) => ({
    "@type": "Person",
    ...(SITE_URL ? { "@id": `${absoluteUrl(CAMINHO)}#${socio.id}` } : {}),
    name: socio.nome,
    jobTitle: socio.cargo,
    ...(socio.id === "henrique-verardo" ? { alternateName: "O Padre do Consórcio" } : {}),
    worksFor: org,
    ...(socio.linkedin ? { sameAs: [socio.linkedin] } : {}),
  }));
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: TITULO,
    description: DESCRICAO,
    inLanguage: "pt-BR",
    ...(SITE_URL ? { url: absoluteUrl(CAMINHO) } : {}),
    about: {
      "@type": "Organization",
      ...org,
      name: ORG_NAME,
      founder: pessoas[0],
    },
    mentions: pessoas,
  };
}

export const Route = createFileRoute("/quem-somos")({
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      ...(SITE_URL ? [{ property: "og:url", content: absoluteUrl(CAMINHO) }] : []),
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRICAO },
    ],
    links: SITE_URL ? [{ rel: "canonical", href: absoluteUrl(CAMINHO) }] : [],
    scripts: [jsonLdScript(aboutPageJsonLd())],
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
