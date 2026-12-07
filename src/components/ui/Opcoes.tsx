import { cn } from "@/lib/utils";

type OpcoesProps<T extends string> = {
  rotulo: string;
  opcoes: ReadonlyArray<{ id: T; nome: string }>;
  valor: T;
  onChange: (valor: T) => void;
};

/** Escolha única entre poucas opções, em botões. */
export function Opcoes<T extends string>({ rotulo, opcoes, valor, onChange }: OpcoesProps<T>) {
  return (
    <fieldset>
      <legend className="text-[0.9375rem] font-medium">{rotulo}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {opcoes.map((opcao) => (
          <button
            key={opcao.id}
            type="button"
            aria-pressed={valor === opcao.id}
            onClick={() => onChange(opcao.id)}
            className={cn(
              "cursor-pointer rounded-full border-[1.5px] px-4.5 py-2.5 text-[0.9375rem] leading-none font-semibold transition-colors duration-200 ease-out-expo",
              valor === opcao.id
                ? "border-navy bg-navy text-white"
                : "border-line bg-white text-navy hover:border-navy",
            )}
          >
            {opcao.nome}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
