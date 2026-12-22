import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";

import { Rotulo } from "@/components/quem-somos/Rotulo";
import { CATEGORIAS, DUVIDAS, type Bloco, type Duvida, type IdCategoria } from "@/lib/duvidas";
import { cn } from "@/lib/utils";

export type FiltroCategoria = IdCategoria | "todas";

/** Chamado quando a dúvida leva ao contato, com o assunto a registrar. */
type AoContato = (assunto: string) => void;

const LINK =
  "inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]";

function BlocoDeTexto({ bloco }: { bloco: Bloco }) {
  switch (bloco.tipo) {
    case "paragrafo":
      return <p>{bloco.texto}</p>;
    case "lista":
      return (
        <ul className="grid gap-1.5 pl-5 marker:text-gold-700 [list-style:disc]">
          {bloco.itens.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "tabela":
      return (
        <table className="w-full max-w-[34rem] border-collapse text-[0.9375rem]">
          <caption className="pb-2 text-left text-[0.8125rem] font-semibold tracking-[0.04em] text-navy uppercase">
            {bloco.legenda}
          </caption>
          <tbody>
            {bloco.linhas.map(([rotulo, valor], i) => (
              <tr
                key={rotulo}
                className={cn(
                  "border-t border-line",
                  i === bloco.linhas.length - 1 && "border-b font-semibold text-navy",
                )}
              >
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  {rotulo}
                </th>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">{valor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
  }
}

/** Uma pergunta, recolhida, com a resposta inteira no HTML (buscadores e IAs a leem). */
export function ItemDuvida({
  duvida,
  ancora = true,
  aberto = false,
  onContato,
}: {
  duvida: Duvida;
  /** Fora da lista principal (resultados da busca), sem `id`, para não duplicar a âncora. */
  ancora?: boolean;
  aberto?: boolean;
  onContato: AoContato;
}) {
  const { acao, aprofundar, fonte } = duvida;
  return (
    <details
      id={ancora ? duvida.id : undefined}
      open={aberto || undefined}
      className="group scroll-mt-6 border-t border-line"
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 md:py-7 [&::-webkit-details-marker]:hidden">
        <h3 className="text-[1.0625rem] font-semibold text-navy md:text-[1.1875rem]">
          {duvida.pergunta}
        </h3>
        <Plus
          aria-hidden="true"
          className="mt-1 size-5 shrink-0 text-gold-700 transition-transform duration-300 ease-out-expo group-open:rotate-45"
        />
      </summary>
      <div className="grid max-w-[64ch] gap-4 pb-8 text-[1.0625rem] leading-relaxed text-muted">
        <p className="text-navy">{duvida.resposta}</p>
        {duvida.detalhe?.map((bloco, i) => (
          <BlocoDeTexto key={i} bloco={bloco} />
        ))}
        {acao || aprofundar || fonte ? (
          <p className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 text-[0.9375rem]">
            {acao ? (
              "contato" in acao ? (
                <a
                  href="#contato"
                  onClick={() => onContato(acao.contato)}
                  className={cn(LINK, "text-navy")}
                >
                  {acao.rotulo} <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              ) : acao.href.startsWith("/") ? (
                <a href={acao.href} className={cn(LINK, "text-navy")}>
                  {acao.rotulo} <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              ) : (
                <a
                  href={acao.href}
                  target="_blank"
                  rel="noopener"
                  className={cn(LINK, "text-navy")}
                >
                  {acao.rotulo} <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              )
            ) : null}
            {aprofundar ? (
              <a href={aprofundar.href} className={cn(LINK, "text-navy")}>
                {aprofundar.rotulo} <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            ) : null}
            {fonte ? (
              <span className="text-[0.875rem]">
                Fonte:{" "}
                <a
                  href={fonte.href}
                  target="_blank"
                  rel="noopener"
                  className="underline decoration-line underline-offset-4 hover:decoration-current"
                >
                  {fonte.rotulo}
                </a>
              </span>
            ) : null}
          </p>
        ) : null}
      </div>
    </details>
  );
}

/** Todas as dúvidas, agrupadas por categoria. O filtro só esconde; tudo fica no HTML. */
export function ListaDeDuvidas({
  categoria,
  escondida,
  onContato,
}: {
  categoria: FiltroCategoria;
  escondida: boolean;
  onContato: AoContato;
}) {
  return (
    <div hidden={escondida} className="grid gap-16 md:gap-24">
      {CATEGORIAS.map((c, i) => (
        <section
          key={c.id}
          aria-labelledby={`categoria-${c.id}`}
          hidden={categoria !== "todas" && categoria !== c.id}
          className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20"
        >
          <div className="self-start lg:sticky lg:top-8">
            <Rotulo>{String(i + 1).padStart(2, "0")}</Rotulo>
            <h2 id={`categoria-${c.id}`} className="titulo mt-4 text-[1.875rem] md:text-[2.25rem]">
              {c.nome}
            </h2>
            <p className="mt-3 max-w-[34ch] text-muted">{c.descricao}</p>
          </div>
          <div className="border-b border-line">
            {DUVIDAS.filter((d) => d.categoria === c.id).map((d) => (
              <ItemDuvida key={d.id} duvida={d} onContato={onContato} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
