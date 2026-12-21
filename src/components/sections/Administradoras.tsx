import type { CSSProperties } from "react";

import { ADMINISTRADORAS } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

/**
 * Área ótica de cada logo, em rem². A largura sai de √(área × proporção), de
 * modo que logos compridos e logos quadrados ocupem a mesma massa na faixa.
 */
const AREA_LOGO = 9;

function larguraLogo(proporcao: number, peso: number): string {
  return `calc(${(Math.sqrt(AREA_LOGO * proporcao) * peso).toFixed(2)}rem * var(--escala-logo))`;
}

/** Uma volta completa da lista. A faixa repete a lista e desliza metade de si. */
function Logos({ copia = false }: { copia?: boolean }) {
  return (
    <ul
      aria-hidden={copia || undefined}
      className={cn(
        "flex shrink-0 items-center gap-12 pr-12 md:gap-20 md:pr-20",
        copia && "motion-reduce:hidden",
      )}
    >
      {ADMINISTRADORAS.map((administradora) => (
        <li key={administradora.id} className="shrink-0">
          <img
            src={`/administradoras/${administradora.id}.svg`}
            alt={copia ? "" : administradora.nome}
            title={administradora.nome}
            decoding="async"
            draggable={false}
            className="h-auto select-none"
            style={
              {
                width: larguraLogo(administradora.proporcao, administradora.peso),
                aspectRatio: String(administradora.proporcao),
              } as CSSProperties
            }
          />
        </li>
      ))}
    </ul>
  );
}

export function Administradoras() {
  return (
    <section
      id="administradoras"
      aria-labelledby="administradoras-titulo"
      className="border-y border-line bg-white py-12 md:py-16"
    >
      <div className="container-site">
        <h2 id="administradoras-titulo" className="titulo text-3xl md:text-[2.5rem]">
          Administradoras credenciadas
        </h2>
        <p className="mt-3 max-w-[52ch] text-muted">
          As operações com consórcio que estruturamos envolvem as administradoras credenciadas pela
          Adamas Capital.
        </p>
      </div>

      <div className="faixa-logos mt-9 overflow-hidden motion-reduce:overflow-x-auto md:mt-11">
        <div className="flex w-max animate-rolagem py-2 [--escala-logo:0.8] hover:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:px-6 md:[--escala-logo:1]">
          <Logos />
          <Logos copia />
        </div>
      </div>
    </section>
  );
}
