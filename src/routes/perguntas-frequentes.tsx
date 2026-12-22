import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Busca } from "@/components/duvidas/Busca";
import {
  ItemDuvida,
  ListaDeDuvidas,
  type FiltroCategoria,
} from "@/components/duvidas/ListaDeDuvidas";
import { Rotulo } from "@/components/quem-somos/Rotulo";
import { Contato } from "@/components/sections/Contato";
import { INTERESSE_OUTRO } from "@/lib/conteudo";
import type { ContextoContato } from "@/lib/contato";
import { DUVIDAS, faqJsonLd, itemBuscavel } from "@/lib/duvidas";
import { buscarDuvidas, termoParaMedir } from "@/lib/duvidas-busca";
import { enviarEvento, lerConsentimento } from "@/lib/gtm";
import { PAGINAS } from "@/lib/paginas";
import { capturarRastreamento } from "@/lib/rastreamento";
import { headDaPagina } from "@/lib/seo";

const ITENS = DUVIDAS.map(itemBuscavel);
const POR_ID = new Map(DUVIDAS.map((d) => [d.id, d]));
const ORIGEM = "perguntas-frequentes";
/** Tempo sem digitar antes de contar uma busca sem resposta. */
const ESPERA_MEDICAO_MS = 1500;

export const Route = createFileRoute("/perguntas-frequentes")({
  head: () => headDaPagina(PAGINAS.perguntasFrequentes, { entidades: [faqJsonLd()] }),
  component: PaginaDuvidas,
});

function PaginaDuvidas() {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<FiltroCategoria>("todas");
  const [alvo, setAlvo] = useState<string | null>(null);
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");
  const [contexto, setContexto] = useState<ContextoContato>({ origem: ORIGEM });

  const resultados = useMemo(() => buscarDuvidas(ITENS, busca), [busca]);
  const buscando = resultados !== null;

  useEffect(() => void capturarRastreamento(), []);

  // Buscas sem resposta viram pauta de novas perguntas: só com a estatística aceita,
  // sem números nem e-mails, uma vez por termo.
  const medidos = useRef(new Set<string>());
  useEffect(() => {
    if (resultados === null || resultados.length > 0) return;
    const espera = setTimeout(() => {
      const termo = termoParaMedir(busca, resultados, lerConsentimento(), medidos.current);
      if (!termo) return;
      medidos.current.add(termo);
      enviarEvento("busca_perguntas_sem_resultado", { termo });
    }, ESPERA_MEDICAO_MS);
    return () => clearTimeout(espera);
  }, [busca, resultados]);

  // Âncora de uma pergunta (/perguntas-frequentes#lance-embutido): volta à lista completa e abre a pergunta.
  useEffect(() => {
    function lerAncora() {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!POR_ID.has(id)) return;
      setBusca("");
      setCategoria("todas");
      setAlvo(id);
    }
    lerAncora();
    window.addEventListener("hashchange", lerAncora);
    return () => window.removeEventListener("hashchange", lerAncora);
  }, []);

  useEffect(() => {
    if (!alvo) return;
    const item = document.getElementById(alvo);
    setAlvo(null);
    if (!(item instanceof HTMLDetailsElement)) return;
    item.open = true;
    // O roteador ajusta a rolagem ao fim da navegação (hash incluído): rola depois dele.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => item.scrollIntoView({ block: "start" })),
    );
  }, [alvo]);

  const irParaContato = useCallback((assunto: string) => {
    setInteresse(INTERESSE_OUTRO);
    setContexto({ origem: ORIGEM, assunto });
  }, []);

  /** Só a busca sem resultado vira "pergunta sem resposta", com o termo já na mensagem. */
  function enviarPergunta() {
    const semResposta = resultados !== null && resultados.length === 0;
    irParaContato(semResposta ? "pergunta-sem-resposta" : "pergunta");
    const termo = busca.trim();
    if (semResposta && termo) setMensagem((atual) => atual || `Minha pergunta: ${termo}`);
  }

  return (
    <>
      <section
        aria-labelledby="perguntas-titulo"
        className="container-site grid gap-10 pt-10 pb-12 md:pt-14 md:pb-16"
      >
        <div>
          <Rotulo>Perguntas frequentes</Rotulo>
          <h1
            id="perguntas-titulo"
            className="titulo mt-5 max-w-[18ch] text-[2.5rem] sm:text-[3.25rem] lg:text-[4rem]"
          >
            Consórcio explicado em respostas diretas.
          </h1>
          <p className="mt-6 max-w-[58ch] text-[1.125rem] leading-relaxed text-muted md:text-[1.25rem]">
            Como funciona, quanto custa, como usar lances e cartas contempladas e como planejar a
            compra de imóveis com consórcio. Cada resposta começa pelo essencial.
          </p>
        </div>
        <Busca
          busca={busca}
          onBusca={setBusca}
          categoria={categoria}
          onCategoria={setCategoria}
          buscando={buscando}
        />
      </section>

      <div className="container-site pb-16 md:pb-28">
        <p aria-live="polite" className="sr-only">
          {buscando
            ? `${resultados.length} ${resultados.length === 1 ? "resposta" : "respostas"} para ${busca}`
            : ""}
        </p>

        {buscando ? (
          resultados.length > 0 ? (
            <div className="border-b border-line">
              {resultados.map((id) => (
                <ItemDuvida
                  key={id}
                  duvida={POR_ID.get(id)!}
                  ancora={false}
                  aberto
                  onContato={irParaContato}
                />
              ))}
            </div>
          ) : (
            <div className="max-w-[56ch] border-t border-line pt-8">
              <p className="text-[1.125rem] text-navy">
                Nenhuma resposta para &ldquo;{busca.trim()}&rdquo;.
              </p>
              <p className="mt-2 text-muted">
                Tente outras palavras ou envie a sua pergunta: um especialista responde.
              </p>
              <a
                href="#contato"
                onClick={enviarPergunta}
                className="mt-5 inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
              >
                Enviar minha pergunta <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </div>
          )
        ) : null}

        <ListaDeDuvidas categoria={categoria} escondida={buscando} onContato={irParaContato} />
      </div>

      <section className="border-t border-line bg-white">
        <div className="container-site grid gap-6 py-14 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-16">
          <h2 className="titulo text-3xl md:text-[2.5rem]">Não encontrou sua pergunta?</h2>
          <div className="max-w-[52ch]">
            <p className="text-[1.0625rem] text-muted">
              Escreva para a nossa equipe. Um especialista entende o seu momento e responde com as
              alternativas que fazem sentido para você.
            </p>
            <a
              href="#contato"
              onClick={enviarPergunta}
              className="mt-5 inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
            >
              Enviar minha pergunta <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </section>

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
