import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { Rotulo } from "@/components/quem-somos/Rotulo";
import { Contato } from "@/components/sections/Contato";
import { DadosDoMercado } from "@/components/solucao/DadosDoMercado";
import { TabelaSolucao } from "@/components/solucao/TabelaSolucao";
import { botao } from "@/components/ui/botao";
import type { ContextoContato } from "@/lib/contato";
import type { PanoramaPublico } from "@/lib/mercado/radar";
import type { BlocoSolucao, Link, Solucao } from "@/lib/solucoes/tipos";
import { cn } from "@/lib/utils";

const LINK =
  "inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]";

const externo = (href: string) => /^https?:\/\//.test(href);

function LinkDeTexto({ link, className }: { link: Link; className?: string }) {
  return externo(link.href) ? (
    <a href={link.href} target="_blank" rel="noopener" className={cn(LINK, className)}>
      {link.rotulo} <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
    </a>
  ) : (
    <a href={link.href} className={cn(LINK, className)}>
      {link.rotulo} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </a>
  );
}

function Bloco({ bloco, panorama }: { bloco: BlocoSolucao; panorama: PanoramaPublico | null }) {
  switch (bloco.tipo) {
    case "paragrafo":
      return <p className="max-w-[64ch]">{bloco.texto}</p>;

    case "lista":
      return (
        <ul className="grid max-w-[64ch] gap-2 pl-5 marker:text-gold-700 [list-style:disc]">
          {bloco.itens.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );

    case "termos":
      return (
        <dl className="border-b border-line">
          {bloco.itens.map((item) => (
            <div
              key={item.termo}
              className="grid gap-1 border-t border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6"
            >
              <dt className="font-semibold text-navy">{item.termo}</dt>
              <dd className="grid gap-2 text-muted">
                <span>{item.texto}</span>
                {item.link ? (
                  <span className="text-[0.9375rem]">
                    <LinkDeTexto link={item.link} className="text-navy" />
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      );

    case "passos":
      return (
        <ol className="border-b border-line">
          {bloco.itens.map((passo, i) => (
            <li
              key={passo.titulo}
              className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-line py-5 sm:grid-cols-[3.5rem_1fr]"
            >
              <span
                aria-hidden="true"
                className="titulo text-[1.5rem] text-gold-700 tabular-nums sm:text-[1.75rem]"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="grid gap-1">
                <h3 className="font-semibold text-navy">{passo.titulo}</h3>
                <p className="text-muted">{passo.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      );

    case "colunas":
      return (
        <div className="grid gap-5 sm:grid-cols-2">
          {bloco.colunas.map((coluna, i) => (
            <div
              key={coluna.titulo}
              className={cn(
                "rounded-2xl p-6 md:p-7",
                i === 0 ? "bg-navy text-white" : "border border-line bg-white",
              )}
            >
              <h3 className={cn("font-semibold", i === 0 ? "text-gold" : "text-navy")}>
                {coluna.titulo}
              </h3>
              <ul
                className={cn(
                  "mt-4 grid gap-2.5 pl-5 [list-style:disc]",
                  i === 0 ? "text-white/85 marker:text-gold" : "text-muted marker:text-gold-700",
                )}
              >
                {coluna.itens.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );

    case "tabela":
      return <TabelaSolucao tabela={bloco} />;

    case "riscos":
      return (
        <dl className="border-b border-line">
          {bloco.itens.map((item) => (
            <div
              key={item.risco}
              className="grid gap-1 border-t border-line py-5 sm:grid-cols-[14rem_1fr] sm:gap-6"
            >
              <dt className="font-semibold text-navy">{item.risco}</dt>
              <dd className="text-muted">{item.cuidado}</dd>
            </div>
          ))}
        </dl>
      );

    case "links":
      return (
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {bloco.itens.map((link) => (
            <li key={link.href}>
              <LinkDeTexto link={link} className="text-navy" />
            </li>
          ))}
        </ul>
      );

    case "dados-do-mercado":
      return <DadosDoMercado panorama={panorama} />;
  }
}

/**
 * Página de solução montada a partir do texto (`Solucao`): abertura com a resposta
 * direta, uma seção por bloco editorial, fontes e contato. Todo o texto fica visível no
 * HTML do servidor; nada recolhido.
 */
export function PaginaSolucao({
  solucao,
  panorama,
  contato,
}: {
  solucao: Solucao;
  panorama: PanoramaPublico | null;
  contato: { contexto: ContextoContato; interesse: string };
}) {
  const [interesse, setInteresse] = useState(contato.interesse);
  const [mensagem, setMensagem] = useState("");

  return (
    <>
      <section
        aria-labelledby="solucao-titulo"
        className="container-site pt-10 pb-14 md:pt-14 md:pb-20"
      >
        <Rotulo>{solucao.rotulo}</Rotulo>
        <h1
          id="solucao-titulo"
          className="titulo mt-5 max-w-[18ch] text-[2.5rem] sm:text-[3.25rem] lg:text-[4rem]"
        >
          {solucao.h1}
        </h1>
        <p className="mt-7 max-w-[58ch] text-[1.125rem] leading-relaxed md:mt-9 md:text-[1.25rem]">
          {solucao.resposta}
        </p>
        <div className="mt-8 flex flex-wrap gap-3 md:mt-10">
          {solucao.acoes.map((acao, i) => (
            <a key={acao.href} href={acao.href} className={botao(i === 0 ? "azul" : "contorno")}>
              {acao.rotulo} <ArrowRight aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {solucao.secoes.map((secao, i) => (
        <section
          key={secao.id}
          id={secao.id}
          aria-labelledby={`${secao.id}-titulo`}
          className={cn("scroll-mt-6 border-t border-line", i % 2 === 0 && "bg-white")}
        >
          <div className="container-site grid gap-8 py-16 md:grid-cols-[0.75fr_1.25fr] md:gap-14 md:py-20">
            <div>
              <Rotulo>{secao.rotulo}</Rotulo>
              <h2 id={`${secao.id}-titulo`} className="titulo mt-4 text-3xl md:text-[2.5rem]">
                {secao.titulo}
              </h2>
            </div>
            <div className="grid content-start gap-6 text-[1.0625rem] leading-relaxed">
              {secao.blocos.map((bloco, j) => (
                <Bloco key={j} bloco={bloco} panorama={panorama} />
              ))}
            </div>
          </div>
        </section>
      ))}

      <section
        aria-labelledby="fontes-titulo"
        className="container-site border-t border-line py-12 md:py-14"
      >
        <h2
          id="fontes-titulo"
          className="text-[0.8125rem] font-semibold tracking-[0.08em] text-navy uppercase"
        >
          Fontes
        </h2>
        <ul className="mt-4 grid gap-2 text-[0.9375rem]">
          {solucao.fontes.map((fonte) => (
            <li key={fonte.href}>
              <LinkDeTexto link={fonte} />
            </li>
          ))}
        </ul>
      </section>

      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
        contexto={contato.contexto}
      />
    </>
  );
}
