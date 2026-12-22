import { ArrowRight } from "lucide-react";

import { ItemDuvida } from "@/components/duvidas/ListaDeDuvidas";
import { Rotulo } from "@/components/quem-somos/Rotulo";
import { DUVIDAS_DA_HOME } from "@/lib/duvidas";
import { PAGINAS } from "@/lib/paginas";

/**
 * Seis perguntas da base, com a resposta inteira no HTML, e o caminho para as outras.
 * Sem âncora (`id`) nos itens: o endereço de cada pergunta é o da página de perguntas.
 */
export function PerguntasFrequentes({ onContato }: { onContato: (assunto: string) => void }) {
  return (
    <section
      id="perguntas-frequentes"
      aria-labelledby="perguntas-frequentes-titulo"
      className="container-site py-16 md:py-24"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div className="self-start lg:sticky lg:top-8">
          <Rotulo>Perguntas frequentes</Rotulo>
          <h2
            id="perguntas-frequentes-titulo"
            className="titulo mt-4 max-w-[16ch] text-3xl md:text-[2.5rem]"
          >
            O essencial sobre consórcio.
          </h2>
          <p className="mt-3 max-w-[38ch] text-muted">
            Respostas diretas para o que mais nos perguntam antes de começar.
          </p>
          <a
            href={PAGINAS.perguntasFrequentes.caminho}
            className="mt-6 inline-flex items-center gap-1.5 font-medium text-navy underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
          >
            Ver todas as perguntas <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </div>
        <div className="border-b border-line">
          {DUVIDAS_DA_HOME.map((d) => (
            <ItemDuvida key={d.id} duvida={d} ancora={false} onContato={onContato} />
          ))}
        </div>
      </div>
    </section>
  );
}
