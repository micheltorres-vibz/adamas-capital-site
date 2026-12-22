import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { PaginaSolucao } from "@/components/solucao/PaginaSolucao";
import type { ContextoContato } from "@/lib/contato";
import { consultarPanoramaDoMercado } from "@/lib/mercado/radar.functions";
import { PAGINAS } from "@/lib/paginas";
import { capturarRastreamento } from "@/lib/rastreamento";
import { headDaPagina, servicoJsonLd } from "@/lib/seo";
import { INVESTIMENTO_IMOBILIARIO } from "@/lib/solucoes/investimento-imobiliario";

const PAGINA = PAGINAS.investimentoImobiliario;

/** O formulário desta página identifica o guia como ponto de origem do contato. */
const CONTATO: { contexto: ContextoContato; interesse: string } = {
  contexto: { origem: "investimento-imobiliario" },
  interesse: "rendimentos",
};

export const Route = createFileRoute("/investimento-imobiliario")({
  // Só agregados saem do servidor; falha de leitura vira `null` e o bloco mostra o texto
  // alternativo.
  loader: () => consultarPanoramaDoMercado(),
  head: () =>
    headDaPagina(PAGINA, { entidades: [servicoJsonLd(PAGINA, INVESTIMENTO_IMOBILIARIO.servico)] }),
  component: PaginaInvestimentoImobiliario,
});

function PaginaInvestimentoImobiliario() {
  const panorama = Route.useLoaderData();
  // UTMs de quem chega direto nesta página ficam guardados para a simulação da home.
  useEffect(() => void capturarRastreamento(), []);
  return <PaginaSolucao solucao={INVESTIMENTO_IMOBILIARIO} panorama={panorama} contato={CONTATO} />;
}
