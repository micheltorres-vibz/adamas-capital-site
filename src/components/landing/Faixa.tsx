import { cn } from "@/lib/utils";

/** "Sem juros" vale só para consórcio: crédito com garantia de imóvel tem juros. */
const FRASES = [
  "Grupos reais",
  "Simulação grátis",
  "Consórcio sem juros",
  "Parcela que cabe no mês",
  "Imóvel, carro ou moto",
];

/** Frases repetidas o bastante para cobrir telas largas; a trilha desliza metade de si. */
function Metade({ copia = false }: { copia?: boolean }) {
  return (
    <div aria-hidden={copia || undefined} className={cn("flex", copia && "motion-reduce:hidden")}>
      {[0, 1].map((volta) => (
        <ul
          key={volta}
          aria-hidden={volta > 0 || undefined}
          className={cn("flex shrink-0", volta > 0 && "motion-reduce:hidden")}
        >
          {FRASES.map((frase) => (
            <li
              key={frase}
              className="flex shrink-0 items-center text-[0.875rem] font-bold tracking-[0.08em] whitespace-nowrap text-white uppercase md:text-base"
            >
              {frase}
              <span aria-hidden="true" className="mx-7 size-2 rounded-full bg-gold md:mx-10" />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function Faixa() {
  return (
    <section
      aria-label="Destaques"
      className="overflow-hidden bg-black py-5 motion-reduce:overflow-x-auto"
    >
      <div className="flex w-max animate-rolagem hover:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:px-6">
        <Metade />
        <Metade copia />
      </div>
    </section>
  );
}
