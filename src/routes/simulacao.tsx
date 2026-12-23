import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";

import { Faixa } from "@/components/landing/Faixa";
import { Formulario, PASSOS } from "@/components/landing/Formulario";
import { Logo } from "@/components/layout/Logo";
import { LogosCredenciadas } from "@/components/sections/Administradoras";
import { GTM_ATIVO, abrirPreferenciasDeCookies } from "@/lib/gtm";
import { CNPJ, metaSocial, RAZAO_SOCIAL, type ImagemSocial } from "@/lib/seo";
import { cn } from "@/lib/utils";

const TITULO = "Simulação gratuita | Adamas Capital";
const DESCRICAO =
  "Conte o seu objetivo e receba uma estratégia de crédito para imóvel, veículo ou renda. Atendimento personalizado, gratuito e sem compromisso.";

/** Outra arte pede outro nome de arquivo: as redes guardam a imagem pelo endereço. */
const IMAGEM_SOCIAL: ImagemSocial = {
  caminho: "/og/simulacao-henrique-verardo.jpg",
  largura: 1200,
  altura: 630,
  tipo: "image/jpeg",
  alt: "Henrique Verardo, O Padre do Consórcio, fundador da Adamas Capital",
};

const FOTO = "/simulacao/henrique-verardo";
const FOTO_SRCSET = [240, 560, 1024].map((w) => `${FOTO}-${w}.webp ${w}w`).join(", ");
const FOTO_SIZES = "(min-width: 64rem) 29rem, 6rem";

/**
 * Landing page de anúncios. Fora de `PAGINAS` de propósito: não entra no sitemap nem no
 * llms.txt e pede `noindex`, para não competir com as páginas do site.
 */
export const Route = createFileRoute("/simulacao")({
  staticData: { semMoldura: true },
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { name: "robots", content: "noindex, follow" },
      ...metaSocial({
        titulo: "E se você pudesse conquistar mais com o dinheiro que já tem?",
        descricao: DESCRICAO,
        caminho: "/simulacao",
        imagem: IMAGEM_SOCIAL,
      }),
    ],
    links: [
      {
        rel: "preload",
        as: "image",
        href: `${FOTO}-560.webp`,
        imageSrcSet: FOTO_SRCSET,
        imageSizes: FOTO_SIZES,
        fetchPriority: "high",
      },
    ],
  }),
  component: Simulacao,
});

function Simulacao() {
  const [passo, setPasso] = useState(0);
  return (
    <>
      <header className="container-site flex items-center justify-between gap-3 py-5 md:py-7">
        <Logo className="h-8 w-auto min-[23rem]:h-9 md:h-11" />
        <Progresso passo={passo} />
      </header>

      <main>
        <div className="container-site grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:pt-3 xl:gap-x-20">
          <div className="flex items-center gap-4 lg:block">
            <img
              src={`${FOTO}-560.webp`}
              srcSet={FOTO_SRCSET}
              sizes={FOTO_SIZES}
              width={1024}
              height={1536}
              fetchPriority="high"
              alt="Henrique Verardo, fundador da Adamas Capital"
              className="size-20 shrink-0 rounded-2xl object-cover object-[50%_18%] lg:aspect-[4/5] lg:size-auto lg:w-full lg:rounded-[2rem] lg:object-[50%_30%] lg:shadow-[0_34px_50px_-34px_rgb(17_27_52/0.55)]"
            />
            <div className="lg:mt-5">
              <p className="text-lg leading-tight font-semibold lg:text-2xl">Henrique Verardo</p>
              <p className="mt-1 text-[0.875rem] leading-snug text-muted lg:text-base">
                <span className="font-semibold text-gold-700">O Padre do Consórcio</span>
                <br />
                Fundador da Adamas Capital
              </p>
            </div>
          </div>

          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <Formulario passo={passo} onPasso={setPasso} />
          </div>

          <div className="min-w-0">
            <ul className="grid grid-cols-[1.35fr_1fr] gap-3">
              <Destaque
                prefixo="+R$"
                numero="100"
                sufixo="milhões"
                texto="em patrimônio estruturado"
              />
              <Destaque numero="1 a 1" texto="atendimento do planejamento à compra" />
            </ul>
          </div>
        </div>

        <div className="container-site grid gap-4 pt-7 pb-14 lg:pt-12 lg:pb-16">
          <section
            aria-labelledby="credenciadas"
            className="min-w-0 rounded-3xl border border-line bg-white py-6 md:py-7"
          >
            <h2 id="credenciadas" className="px-5 text-center font-semibold text-muted">
              Administradoras credenciadas
            </h2>
            <LogosCredenciadas className="mt-4 [--escala-logo:0.75] md:[--escala-logo:0.9]" />
          </section>
          <SemCusto />
        </div>
        <Faixa />
      </main>

      <footer className="container-site py-9 text-[0.8125rem] leading-relaxed text-muted">
        <p className="max-w-[110ch]">
          Consórcio regulado pela Lei 11.795/2008. Administradoras autorizadas e fiscalizadas pelo
          Banco Central. Há taxa de administração e fundo de reserva. Contemplação por sorteio ou
          lance, sem data garantida. Condições conforme o regulamento de cada grupo. A carta exibida
          ao final é uma ilustração das suas respostas, não uma proposta de crédito.
        </p>
        <p className="mt-2 max-w-[110ch]">
          Crédito com garantia de imóvel tem juros e depende de análise da instituição parceira. A
          venda de cartas contempladas não tem ganho garantido.
        </p>
        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 md:flex-row md:justify-between">
          <p>
            {RAZAO_SOCIAL} · CNPJ {CNPJ} · Vitória (ES)
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-2">
            <a
              href="/politica-de-privacidade"
              target="_blank"
              rel="noopener"
              className="underline underline-offset-4 hover:text-navy"
            >
              Política de Privacidade
            </a>
            {GTM_ATIVO ? (
              <button
                type="button"
                onClick={abrirPreferenciasDeCookies}
                className="cursor-pointer underline underline-offset-4 hover:text-navy"
              >
                Preferências de cookies
              </button>
            ) : null}
          </p>
        </div>
      </footer>
    </>
  );
}

/** Mensagem obrigatória da página (briefing de 23/12/2026), visível em todos os passos. */
function SemCusto() {
  return (
    <p className="flex items-start gap-3 rounded-3xl border border-gold/60 bg-gold/15 px-5 py-5 text-base leading-snug md:items-center md:justify-center md:px-8 md:text-[1.0625rem]">
      <CircleCheck
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-gold-700 md:mt-0 md:size-6"
      />
      <span>
        <strong className="font-semibold">Você não paga nada à Adamas pelo atendimento.</strong>{" "}
        Nosso trabalho não tem custo para você, do planejamento à compra.
      </span>
    </p>
  );
}

function Progresso({ passo }: { passo: number }) {
  const total = PASSOS.length;
  const pronto = passo >= total;
  return (
    <div
      role="progressbar"
      aria-label="Progresso da simulação"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={Math.min(passo + 1, total)}
      aria-valuetext={pronto ? "Concluído" : `Passo ${passo + 1} de ${total}`}
      className="flex items-center gap-3"
    >
      <span aria-hidden="true" className="flex gap-1.5">
        {PASSOS.map((p, i) => (
          <span
            key={p}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300 ease-out-expo",
              i === passo ? "w-7 md:w-9" : "w-2.5 min-[23rem]:w-3.5 md:w-5",
              i <= passo ? "bg-gold-700" : "bg-line",
            )}
          />
        ))}
      </span>
      <span aria-hidden="true" className="text-[0.9375rem] font-semibold tabular-nums">
        {pronto ? "Pronto" : `${passo + 1}/${total}`}
      </span>
    </div>
  );
}

/** Número em Gloock; o prefixo fica em Figtree, porque o "$" da Gloock se confunde com um "S". */
function Destaque({
  prefixo,
  numero,
  sufixo,
  texto,
}: {
  prefixo?: string;
  numero: string;
  sufixo?: string;
  texto: string;
}) {
  const apoio = "text-[clamp(0.8125rem,3.8vw,1.0625rem)] leading-none font-semibold";
  return (
    <li className="rounded-2xl border border-line bg-white bg-linear-to-br from-white from-40% to-gold/25 px-3.5 py-3.5 shadow-[0_14px_28px_-24px_rgb(17_27_52/0.45)] sm:px-4.5">
      <p className="flex items-baseline gap-1 whitespace-nowrap">
        {prefixo ? <span className={cn(apoio, "text-gold-700")}>{prefixo}</span> : null}{" "}
        <span className="titulo text-[clamp(1.5rem,7.5vw,2.25rem)] leading-none">{numero}</span>{" "}
        {sufixo ? <span className={apoio}>{sufixo}</span> : null}
      </p>
      <p className="mt-1.5 text-[0.8125rem] leading-snug text-muted">{texto}</p>
    </li>
  );
}
