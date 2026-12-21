import { ArrowRight } from "lucide-react";

import { SimuladorConsorcio } from "@/components/sections/SimuladorConsorcio";
import { botao } from "@/components/ui/botao";

/**
 * Primeira dobra: título e apoio à esquerda, simulação de consórcio à direita.
 * O simulador de home equity (Simulador.tsx) saiu daqui e fica guardado para a
 * futura página da solução.
 */
export function Hero() {
  return (
    <section className="container-site grid gap-x-14 gap-y-8 pt-8 pb-14 md:pt-12 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:grid-rows-[auto_1fr] lg:pt-16 lg:pb-20">
      <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
        <p className="text-[0.75rem] font-semibold tracking-[0.12em] text-gold-700 uppercase sm:text-[0.8125rem]">
          Consórcios multimarca e operações estruturadas
        </p>
        <h1 className="titulo mt-4 max-w-[15ch] text-[2.5rem] sm:text-[3.25rem] lg:text-[4rem] xl:text-[4.375rem]">
          Seu patrimônio pode ir mais longe com a estratégia certa.
        </h1>
      </div>

      <div
        id="simulador"
        className="scroll-mt-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
      >
        <SimuladorConsorcio />
      </div>

      <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
        <p className="max-w-[46ch] text-[1.0625rem] text-muted md:text-[1.1875rem]">
          Da compra do seu próximo carro à construção de um patrimônio imobiliário, combinamos
          inteligência de dados e assessoria especializada para encontrar alternativas adequadas aos
          seus objetivos.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href="#contato" className={botao("azul")}>
            Falar com um especialista <ArrowRight aria-hidden="true" />
          </a>
          <a
            href="#caminhos"
            className="group inline-flex items-center gap-2 px-2 py-3.5 text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px] hover:decoration-navy"
          >
            Conheça nossas soluções
          </a>
        </div>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {["Diferentes administradoras", "Atendimento personalizado"].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
