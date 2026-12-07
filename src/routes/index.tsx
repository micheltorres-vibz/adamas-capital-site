import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { Caminhos } from "@/components/sections/Caminhos";
import { ComoFunciona } from "@/components/sections/ComoFunciona";
import { Contato } from "@/components/sections/Contato";
import { Hero } from "@/components/sections/Hero";
import { CAMINHOS, INTERESSE_OUTRO } from "@/lib/conteudo";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    links: SITE_URL ? [{ rel: "canonical", href: absoluteUrl("/") }] : [],
  }),
  component: Home,
});

function Home() {
  const [interesse, setInteresse] = useState<string>(CAMINHOS[0].id);
  const [mensagem, setMensagem] = useState("");

  return (
    <>
      <Hero
        onSolicitarSimulacao={(resumo) => {
          setInteresse(INTERESSE_OUTRO);
          setMensagem(resumo);
        }}
      />
      <Caminhos onEscolher={setInteresse} />
      <ComoFunciona />
      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
      />
    </>
  );
}
