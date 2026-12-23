import type { CSSProperties } from "react";

import { ADMINISTRADORAS } from "@/lib/conteudo";
import { larguraLogo } from "@/lib/logos";
import { cn } from "@/lib/utils";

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

/** Faixa contínua dos logos, usada na home e na landing page. Defina `--escala-logo` na classe. */
export function LogosCredenciadas({ className }: { className?: string }) {
  return (
    <div className={cn("faixa-logos overflow-hidden motion-reduce:overflow-x-auto", className)}>
      <div className="flex w-max animate-rolagem py-2 hover:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:px-6">
        <Logos />
        <Logos copia />
      </div>
    </div>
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

      <LogosCredenciadas className="mt-9 [--escala-logo:0.8] md:mt-11 md:[--escala-logo:1]" />
    </section>
  );
}
