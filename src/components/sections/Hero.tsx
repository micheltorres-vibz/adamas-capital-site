import { ArrowRight } from "lucide-react";

import { Simulador } from "@/components/sections/Simulador";
import { botao } from "@/components/ui/botao";

type HeroProps = {
  onSolicitarSimulacao: (resumo: string) => void;
};

export function Hero({ onSolicitarSimulacao }: HeroProps) {
  return (
    <section className="container-site grid items-center gap-10 py-12 md:grid-cols-[1.15fr_0.85fr] md:gap-14 md:py-20">
      <div>
        <h1 className="titulo text-[2.375rem] sm:text-5xl lg:text-[3.6rem]">
          Transforme patrimônio e consórcio em capital disponível
        </h1>
        <p className="mt-5 max-w-[44ch] text-lg text-muted md:text-[1.1875rem]">
          A Adamas Capital estrutura operações com consórcios e home equity e conecta você às
          instituições certas para o seu caso.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#simulador" className={botao("azul")}>
            Simular agora <ArrowRight aria-hidden="true" />
          </a>
          <a href="#contato" className={botao("contorno")}>
            Falar com especialista
          </a>
        </div>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {["Sem compromisso", "Atendimento consultivo"].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <Simulador onSolicitar={onSolicitarSimulacao} />
    </section>
  );
}
