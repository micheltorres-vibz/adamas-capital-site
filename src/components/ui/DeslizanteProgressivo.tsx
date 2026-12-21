import { useId, useMemo, type ReactNode } from "react";

import { formatarValor } from "@/lib/conteudo";
import {
  formatarCompacto,
  limitesDaEscala,
  paradasDaEscala,
  posicaoMaisProxima,
  type Escala,
} from "@/lib/mercado/escalas";

type DeslizanteProgressivoProps = {
  rotulo: string;
  escala: Escala;
  /** Valor pedido. Pode estar fora da escala: aparece como foi pedido, nunca reduzido. */
  valor: number;
  onChange: (valor: number) => void;
  ajuda?: ReactNode;
};

/**
 * Controle de valor com a mesma escala progressiva da busca da home: passos curtos
 * nos valores baixos e largos nos altos. O controle anda pelas paradas da escala; o
 * valor exibido é sempre o pedido, mesmo quando fica entre paradas ou além delas.
 */
export function DeslizanteProgressivo({
  rotulo,
  escala,
  valor,
  onChange,
  ajuda,
}: DeslizanteProgressivoProps) {
  const id = useId();
  const paradas = useMemo(() => paradasDaEscala(escala), [escala]);
  const { min, max } = limitesDaEscala(escala);
  const exibido = formatarValor(valor);
  const fora = valor > max ? "acima" : valor < min ? "abaixo" : null;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[0.9375rem] font-medium">
          {rotulo}
        </label>
        <output htmlFor={id} className="text-xl leading-tight font-semibold tabular-nums">
          {exibido}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={paradas.length - 1}
        step={1}
        value={posicaoMaisProxima(paradas, valor)}
        onChange={(e) => onChange(paradas[Number(e.target.value)])}
        aria-valuetext={exibido}
        className="mt-2 h-6 w-full"
      />
      <div aria-hidden="true" className="flex justify-between text-xs text-muted">
        <span>{formatarCompacto(min)}</span>
        <span>{formatarCompacto(max)}+</span>
      </div>
      {fora || ajuda ? (
        <p className="mt-1 text-[0.8125rem] text-muted">
          {fora
            ? `${fora === "acima" ? "Acima" : "Abaixo"} da escala do controle: a consulta usa ${exibido}. `
            : null}
          {ajuda}
        </p>
      ) : null}
    </div>
  );
}
