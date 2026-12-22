import type { BlocoSolucao } from "@/lib/solucoes/tipos";

type Tabela = Extract<BlocoSolucao, { tipo: "tabela" }>;

/**
 * Tabela das páginas de solução. Em telas estreitas (classe `tabela-empilhada`, em
 * `src/styles.css`), cada linha vira um bloco e cada célula mostra o título da coluna
 * (`data-rotulo`), sem rolagem lateral. Esse rótulo é só visual: o leitor de tela já
 * recebe o título pela própria tabela.
 */
export function TabelaSolucao({ tabela }: { tabela: Tabela }) {
  return (
    <div className="grid gap-3">
      <table className="tabela-empilhada w-full border-collapse text-[0.9375rem]">
        <caption className="pb-3 text-left text-[0.8125rem] font-semibold tracking-[0.04em] text-navy uppercase">
          {tabela.legenda}
        </caption>
        <thead className="max-sm:sr-only">
          <tr className="border-b border-navy/30">
            {tabela.cabecalho.map((titulo, i) =>
              // Canto vazio (acima dos títulos das linhas): célula comum, não um cabeçalho sem nome.
              titulo ? (
                <th
                  key={titulo}
                  scope="col"
                  className="py-2.5 pr-4 text-left align-bottom font-semibold text-navy"
                >
                  {titulo}
                </th>
              ) : (
                <td key={i} />
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {tabela.linhas.map((linha) => (
            <tr key={linha[0]} className="border-b border-line align-top max-sm:block max-sm:py-3">
              {linha.map((celula, i) =>
                i === 0 ? (
                  <th
                    key={i}
                    scope="row"
                    className="py-3 pr-4 text-left font-semibold text-navy max-sm:block max-sm:py-1"
                  >
                    {celula}
                  </th>
                ) : (
                  <td
                    key={i}
                    data-rotulo={tabela.cabecalho[i]}
                    className="py-3 pr-4 text-muted tabular-nums max-sm:block max-sm:py-1.5"
                  >
                    {celula}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {tabela.nota ? <p className="text-[0.875rem] text-muted">{tabela.nota}</p> : null}
    </div>
  );
}
