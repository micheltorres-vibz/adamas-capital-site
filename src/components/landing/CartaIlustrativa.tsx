import type { ReactNode } from "react";

export type DadosDaCarta = {
  titular: string;
  objetivo: string;
  rotuloDoValor: string;
  valor: string;
  prazo: string;
  /** Total de grupos do radar na faixa; `null` quando não se aplica ou não foi possível consultar. */
  grupos: number | null;
};

/** Resumo das respostas em forma de carta. É ilustração, e diz isso nela mesma. */
export function CartaIlustrativa({ dados }: { dados: DadosDaCarta }) {
  return (
    <figure className="motion-safe:animate-carta">
      <div className="sobre-azul relative overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.7)] sm:p-7">
        <img
          src="/brand/adamas-capital-symbol-gold.svg"
          alt=""
          className="pointer-events-none absolute -right-8 -bottom-10 h-56 w-auto opacity-10"
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[0.9375rem] font-semibold text-gold">{dados.objetivo}</p>
            <img src="/brand/adamas-capital-symbol-gold.svg" alt="" className="h-8 w-auto" />
          </div>
          <p className="mt-6 text-[0.8125rem] text-mist">{dados.rotuloDoValor}</p>
          <p className="mt-1 text-[clamp(1.875rem,8vw,2.625rem)] leading-tight font-semibold tabular-nums">
            {dados.valor}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-5">
            <Item rotulo="Titular">{dados.titular}</Item>
            <Item rotulo="Quando">{dados.prazo}</Item>
            {dados.grupos ? (
              <div className="col-span-2">
                <Item rotulo="Radar de grupos">
                  {dados.grupos === 1
                    ? "1 grupo novo na faixa do seu crédito"
                    : `${dados.grupos.toLocaleString("pt-BR")} grupos novos na faixa do seu crédito`}
                </Item>
              </div>
            ) : null}
          </dl>
        </div>
      </div>
      <figcaption className="mt-3 text-[0.8125rem] text-muted">
        Ilustração das suas respostas, não uma proposta de crédito.
      </figcaption>
    </figure>
  );
}

function Item({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.8125rem] text-mist">{rotulo}</dt>
      <dd className="mt-0.5 font-semibold break-words">{children}</dd>
    </div>
  );
}
