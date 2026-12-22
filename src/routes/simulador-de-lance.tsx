import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Contato } from "@/components/sections/Contato";
import { SimuladorLance } from "@/components/sections/SimuladorLance";
import { INTERESSE_OUTRO } from "@/lib/conteudo";
import { PAGINAS } from "@/lib/paginas";
import { ferramentaJsonLd, headDaPagina } from "@/lib/seo";

const PAGINA = PAGINAS.simuladorDeLance;

const CONTA = [
  {
    termo: "Total do plano",
    texto: "Valor da carta somado à taxa de administração e ao fundo de reserva.",
  },
  {
    termo: "Parcela",
    texto:
      "Total do plano dividido pelos meses do plano. Para quem já tem a cota, o saldo devedor é o total menos as parcelas pagas.",
  },
  {
    termo: "Lance",
    texto: "Percentual escolhido sobre o valor da carta, limitado ao saldo devedor.",
  },
  {
    termo: "Lance embutido",
    texto:
      "Parte do lance paga com a própria carta. Diminui o que sai do bolso e também o crédito recebido. O limite varia por administradora.",
  },
  {
    termo: "Depois do lance",
    texto:
      "O saldo que resta pode reduzir a parcela, mantendo o prazo, ou encurtar o prazo, mantendo a parcela.",
  },
];

export const Route = createFileRoute("/simulador-de-lance")({
  head: () =>
    headDaPagina(PAGINA, {
      entidades: [
        ferramentaJsonLd(PAGINA, {
          nome: "Simulador de lance de consórcio",
          descricao: PAGINA.descricao,
        }),
      ],
    }),
  component: PaginaSimuladorLance,
});

function PaginaSimuladorLance() {
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");

  return (
    <>
      <section className="container-site py-12 md:py-16">
        <h1 className="titulo max-w-[16ch] text-[2.375rem] sm:text-5xl lg:text-[3.4rem]">
          Simulador de lance de consórcio
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg text-muted">
          Arraste os controles e veja quanto sai do seu bolso, quanto pode sair da própria carta e
          como ficam as parcelas depois do lance.
        </p>
        <div className="mt-10 md:mt-14">
          <SimuladorLance onSolicitar={setMensagem} />
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className="container-site grid gap-8 py-16 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-20">
          <div>
            <h2 className="titulo text-3xl md:text-[2.5rem]">Como a conta é feita</h2>
            <p className="mt-5 max-w-[46ch] text-muted">
              O lance é um adiantamento de parte do saldo devedor, oferecido para antecipar a
              contemplação. Pode sair de recursos próprios ou, no lance embutido, da própria carta
              de crédito. As regras e os limites variam por administradora.
            </p>
            <p className="mt-5">
              <a
                href="/perguntas-frequentes#lance-embutido"
                className="inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
              >
                O que é lance embutido? <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </p>
          </div>
          <dl className="border-b border-line">
            {CONTA.map((item) => (
              <div
                key={item.termo}
                className="grid gap-1 border-t border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6"
              >
                <dt className="font-semibold">{item.termo}</dt>
                <dd className="text-muted">{item.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
      />
    </>
  );
}
