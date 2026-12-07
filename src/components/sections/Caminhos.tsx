import { ArrowRight } from "lucide-react";

import { CAMINHOS, type CaminhoId } from "@/lib/conteudo";

type CaminhosProps = {
  onEscolher: (id: CaminhoId) => void;
};

export function Caminhos({ onEscolher }: CaminhosProps) {
  return (
    <section id="caminhos" className="border-y border-line bg-white">
      <div className="container-site grid gap-8 py-16 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-24">
        <div>
          <h2 className="titulo text-3xl md:text-[2.5rem]">O que você procura?</h2>
          <p className="mt-4 max-w-[34ch] text-muted">
            Escolha a situação mais próxima da sua e siga direto para o próximo passo.
          </p>
        </div>
        <ul className="border-b border-line">
          {CAMINHOS.map((caminho) => (
            <li key={caminho.id} className="border-t border-line">
              <a
                href="#contato"
                onClick={() => onEscolher(caminho.id)}
                className="group flex items-center gap-5 px-1.5 py-5 text-lg leading-snug font-medium transition-[padding,background-color] duration-300 ease-out-expo hover:bg-paper hover:px-4"
              >
                {caminho.texto}
                <ArrowRight
                  aria-hidden="true"
                  className="ml-auto size-5 shrink-0 text-gold-700 transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
