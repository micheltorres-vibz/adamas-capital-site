import { useEffect, useRef, useState } from "react";

import { INDICADORES, indicadorPorExtenso } from "@/lib/quem-somos";
import { cn } from "@/lib/utils";

const DURACAO_MS = 900;

/**
 * O número final sai no HTML do servidor. A contagem só acontece uma vez, quando
 * a faixa entra na tela pela primeira vez: se ela já está visível ao carregar, ou
 * se o visitante pede menos movimento, o número fica parado (sem piscar do valor
 * final para zero).
 */
function useContagem(final: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const [valor, setValor] = useState(final);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;

    setValor(0);
    let quadro = 0;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada?.isIntersecting) return;
        observador.disconnect();
        const inicio = performance.now();
        const passo = (agora: number) => {
          const t = Math.min(1, (agora - inicio) / DURACAO_MS);
          // ease-out-expo, a mesma curva das transições do site.
          const curva = t === 1 ? 1 : 1 - 2 ** (-10 * t);
          setValor(Math.round(final * curva));
          if (t < 1) quadro = requestAnimationFrame(passo);
        };
        quadro = requestAnimationFrame(passo);
      },
      { threshold: 0.6 },
    );
    observador.observe(el);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [final]);

  return { ref, valor };
}

function Indicador({
  indicador,
  aDireita,
}: {
  indicador: (typeof INDICADORES)[number];
  /** No celular os dois menores dividem uma linha: o da direita leva o filete. */
  aDireita: boolean;
}) {
  const { ref, valor } = useContagem(indicador.valor);
  const destaque = "destaque" in indicador && indicador.destaque;

  return (
    <li
      className={cn(
        "border-line pt-7 lg:py-2",
        destaque
          ? "col-span-2 pb-8 lg:col-span-1 lg:pr-12 lg:pb-2"
          : "border-t pb-1 lg:border-t-0 lg:border-l lg:px-10 xl:px-12",
        !destaque && (aDireita ? "border-l pl-5 sm:pl-8" : "pr-4"),
      )}
    >
      <p className="sr-only">
        {indicadorPorExtenso(indicador)} {indicador.rotulo.toLowerCase()}
      </p>
      <div aria-hidden="true">
        <p
          className={cn(
            "titulo flex items-baseline leading-none whitespace-nowrap tabular-nums",
            destaque
              ? "text-[4.25rem] sm:text-[5.5rem] lg:text-[6rem] xl:text-[7.25rem]"
              : "text-[3rem] sm:text-[3.75rem] lg:text-[4rem] xl:text-[4.5rem]",
          )}
        >
          {indicador.prefixo ? (
            <span
              className={cn(
                // Figtree no prefixo: o "$" da Gloock se confunde com um "S".
                "self-start font-sans font-semibold tracking-normal text-gold-700",
                destaque ? "mt-[0.16em] mr-2.5 text-[0.26em]" : "mt-[0.14em] mr-1 text-[0.36em]",
              )}
            >
              {indicador.prefixo}
            </span>
          ) : null}
          <span ref={ref}>{valor}</span>
          {indicador.sufixo ? (
            <span className={cn("ml-2.5", destaque ? "text-[0.4em]" : "text-[0.45em]")}>
              {indicador.sufixo}
            </span>
          ) : null}
        </p>
        <p
          className={cn(
            "mt-3 leading-snug text-muted",
            destaque
              ? "border-t-[1.5px] border-navy pt-3 text-[1.0625rem] font-semibold text-navy"
              : "max-w-[18ch] text-[0.9375rem]",
          )}
        >
          {indicador.rotulo}
        </p>
      </div>
    </li>
  );
}

/** Faixa logo abaixo da abertura: o patrimônio estruturado em destaque, os outros dois ao lado. */
export function Indicadores() {
  return (
    <section aria-labelledby="numeros-titulo" className="container-site pb-14 md:pb-20">
      <h2 id="numeros-titulo" className="sr-only">
        A Adamas em números
      </h2>
      <ul className="grid grid-cols-2 border-t border-line pt-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:pt-12">
        {INDICADORES.map((indicador, indice) => (
          <Indicador key={indicador.id} indicador={indicador} aDireita={indice === 2} />
        ))}
      </ul>
    </section>
  );
}
