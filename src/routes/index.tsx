import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { Administradoras } from "@/components/sections/Administradoras";
import { Caminhos } from "@/components/sections/Caminhos";
import { ComoFunciona } from "@/components/sections/ComoFunciona";
import { Contato } from "@/components/sections/Contato";
import { Depoimentos } from "@/components/sections/Depoimentos";
import { Hero } from "@/components/sections/Hero";
import { PerguntasFrequentes } from "@/components/sections/PerguntasFrequentes";
import { CAMINHOS, INTERESSE_OUTRO } from "@/lib/conteudo";
import type { ContextoContato } from "@/lib/contato";
import { PAGINAS } from "@/lib/paginas";
import { headDaPagina } from "@/lib/seo";

const buscaHome = z.object({
  /**
   * Endereço antigo de Soluções › Home equity. Não reabre o simulador antigo: leva
   * ao contato, já com o assunto, até a página da solução existir.
   */
  simulacao: z.enum(["home-equity"]).optional().catch(undefined),
});

const PEDIDO_HOME_EQUITY = "Quero saber mais sobre crédito com garantia de imóvel (home equity).";

export const Route = createFileRoute("/")({
  validateSearch: (busca) => buscaHome.parse(busca),
  head: () => headDaPagina(PAGINAS.home),
  component: Home,
});

function Home() {
  const { simulacao } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const homeEquity = simulacao === "home-equity";
  const [interesse, setInteresse] = useState<string>(homeEquity ? INTERESSE_OUTRO : CAMINHOS[0].id);
  const [mensagem, setMensagem] = useState(homeEquity ? PEDIDO_HOME_EQUITY : "");
  const [contexto, setContexto] = useState<ContextoContato>(
    homeEquity
      ? { origem: "home", ferramenta: "home-equity", assunto: "home-equity" }
      : { origem: "home" },
  );

  // O endereço antigo vira o contato pré-preenchido, sem o parâmetro na barra.
  useEffect(() => {
    if (!homeEquity) return;
    // A restauração de rolagem do roteador roda ao fim da navegação: rola depois dela.
    void navigate({ search: {}, hash: "contato", replace: true }).then(() =>
      requestAnimationFrame(() => document.getElementById("contato")?.scrollIntoView()),
    );
  }, [homeEquity, navigate]);

  return (
    <>
      <Hero />
      <Caminhos onEscolher={setInteresse} />
      <ComoFunciona />
      <Depoimentos />
      <Administradoras />
      <PerguntasFrequentes onContato={(assunto) => setContexto({ origem: "home", assunto })} />
      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
        contexto={contexto}
      />
    </>
  );
}
