import { useId } from "react";
import { Search, X } from "lucide-react";

import type { FiltroCategoria } from "@/components/duvidas/ListaDeDuvidas";
import { Opcoes } from "@/components/ui/Opcoes";
import { CATEGORIAS } from "@/lib/duvidas";

const FILTROS: ReadonlyArray<{ id: FiltroCategoria; nome: string }> = [
  { id: "todas", nome: "Todas" },
  ...CATEGORIAS.map((c) => ({ id: c.id, nome: c.nome })),
];

/** Campo de busca e filtro por tema. Nada disso vai para a URL. */
export function Busca({
  busca,
  onBusca,
  categoria,
  onCategoria,
  buscando,
}: {
  busca: string;
  onBusca: (valor: string) => void;
  categoria: FiltroCategoria;
  onCategoria: (valor: FiltroCategoria) => void;
  /** Com busca ativa, o filtro por tema sai de cena. */
  buscando: boolean;
}) {
  const id = useId();
  return (
    <div className="grid gap-7">
      <div>
        <label htmlFor={id} className="text-[0.9375rem] font-medium">
          Busque sua pergunta
        </label>
        <div className="relative mt-2.5 max-w-[40rem]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
          />
          <input
            id={id}
            type="search"
            value={busca}
            onChange={(e) => onBusca(e.target.value)}
            placeholder="Ex.: lance embutido"
            autoComplete="off"
            enterKeyHint="search"
            className="w-full rounded-full border-[1.5px] border-line bg-white py-3.5 pr-12 pl-12 text-[1.0625rem] text-navy transition-colors duration-200 placeholder:text-muted/80 hover:border-navy/50 focus:border-navy focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {busca ? (
            <button
              type="button"
              onClick={() => onBusca("")}
              aria-label="Limpar a busca"
              className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-navy"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
      {buscando ? null : (
        <Opcoes rotulo="Temas" opcoes={FILTROS} valor={categoria} onChange={onCategoria} />
      )}
    </div>
  );
}
