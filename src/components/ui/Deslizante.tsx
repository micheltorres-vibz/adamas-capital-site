import { useId, type ReactNode } from "react";

type DeslizanteProps = {
  rotulo: string;
  /** Valor já formatado, mostrado em destaque ao lado do rótulo. */
  exibido: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  onChange: (valor: number) => void;
  /** Linha de apoio abaixo do controle. */
  ajuda?: ReactNode;
};

/** Controle deslizante com rótulo e valor em destaque. */
export function Deslizante({
  rotulo,
  exibido,
  valor,
  min,
  max,
  passo,
  onChange,
  ajuda,
}: DeslizanteProps) {
  const id = useId();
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
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={exibido}
        className="mt-2 h-6 w-full"
      />
      {ajuda ? <p className="mt-1 text-[0.8125rem] text-muted">{ajuda}</p> : null}
    </div>
  );
}
