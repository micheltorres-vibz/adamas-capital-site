import { useId, useState } from "react";
import { ArrowRight } from "lucide-react";

import { botao } from "@/components/ui/botao";
import { FAIXAS_SIMULADOR, MODALIDADES, formatarValor, type ModalidadeId } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

type SimuladorProps = {
  /** Recebe o resumo do pedido para pré-preencher o formulário de contato. */
  onSolicitar: (resumo: string) => void;
};

export function Simulador({ onSolicitar }: SimuladorProps) {
  const id = useId();
  const [modalidade, setModalidade] = useState<ModalidadeId>(MODALIDADES[0].id);
  const [valor, setValor] = useState<number>(FAIXAS_SIMULADOR.valor.padrao);
  const [prazo, setPrazo] = useState<number>(FAIXAS_SIMULADOR.prazo.padrao);

  const nomeModalidade = MODALIDADES.find((m) => m.id === modalidade)?.nome ?? "";

  return (
    <div
      id="simulador"
      className="sobre-azul rounded-2xl bg-navy p-6 text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.6)] md:p-7"
    >
      <h2 className="text-lg font-semibold">Simule sua operação</h2>

      <div
        role="group"
        aria-label="Modalidade"
        className="mt-4 grid grid-cols-2 gap-1.5 rounded-full bg-white/10 p-1"
      >
        {MODALIDADES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modalidade === m.id}
            onClick={() => setModalidade(m.id)}
            className={cn(
              "cursor-pointer rounded-full py-2.5 text-sm font-semibold transition-colors duration-200 ease-out-expo",
              modalidade === m.id ? "bg-gold text-navy" : "text-white hover:bg-white/10",
            )}
          >
            {m.nome}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <label htmlFor={`${id}-valor`} className="block text-[0.8125rem] text-mist">
          De quanto você precisa?
        </label>
        <output
          htmlFor={`${id}-valor`}
          className="mt-1 block text-[1.625rem] leading-tight font-semibold tabular-nums"
        >
          {formatarValor(valor)}
        </output>
        <input
          id={`${id}-valor`}
          type="range"
          min={FAIXAS_SIMULADOR.valor.min}
          max={FAIXAS_SIMULADOR.valor.max}
          step={FAIXAS_SIMULADOR.valor.passo}
          value={valor}
          onChange={(e) => setValor(Number(e.target.value))}
          aria-valuetext={formatarValor(valor)}
          className="mt-2 w-full"
        />
      </div>

      <div className="mt-5">
        <label htmlFor={`${id}-prazo`} className="block text-[0.8125rem] text-mist">
          Em quanto tempo quer pagar?
        </label>
        <output
          htmlFor={`${id}-prazo`}
          className="mt-1 block text-[1.625rem] leading-tight font-semibold tabular-nums"
        >
          {prazo} meses
        </output>
        <input
          id={`${id}-prazo`}
          type="range"
          min={FAIXAS_SIMULADOR.prazo.min}
          max={FAIXAS_SIMULADOR.prazo.max}
          step={FAIXAS_SIMULADOR.prazo.passo}
          value={prazo}
          onChange={(e) => setPrazo(Number(e.target.value))}
          aria-valuetext={`${prazo} meses`}
          className="mt-2 w-full"
        />
      </div>

      <a
        href="#contato"
        onClick={() =>
          onSolicitar(
            `Quero uma simulação de ${nomeModalidade}: ${formatarValor(valor)} em ${prazo} meses.`,
          )
        }
        className={botao("dourado", "mt-6 w-full")}
      >
        Receber minha simulação <ArrowRight aria-hidden="true" />
      </a>
      <p className="mt-3 text-center text-xs text-mist">
        Um especialista retorna com as condições para o seu caso.
      </p>
      <p className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-sm">
        <a
          href="/simulador-de-lance"
          className="font-semibold underline decoration-gold decoration-[1.5px] underline-offset-4 hover:decoration-white"
        >
          Calcular um lance
        </a>
        <a
          href="/radar-de-grupos"
          className="font-semibold underline decoration-gold decoration-[1.5px] underline-offset-4 hover:decoration-white"
        >
          Ver as melhores condições
        </a>
      </p>
    </div>
  );
}
