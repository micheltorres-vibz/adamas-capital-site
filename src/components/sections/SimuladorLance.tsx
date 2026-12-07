import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { botao } from "@/components/ui/botao";
import { Deslizante } from "@/components/ui/Deslizante";
import { Opcoes } from "@/components/ui/Opcoes";
import { formatarParcela, formatarPercentual, formatarValor } from "@/lib/conteudo";
import { calcularConta } from "@/lib/simulador/conta";
import { FAIXAS_LANCE as F } from "@/lib/simulador/faixas";

type Situacao = "nova" | "andamento";
type Embutido = "nao" | "sim";

const SITUACOES = [
  { id: "nova", nome: "Vou entrar em um grupo" },
  { id: "andamento", nome: "Já tenho uma cota" },
] as const;

const EMBUTIDOS = [
  { id: "nao", nome: "Só recursos próprios" },
  { id: "sim", nome: "Usar parte da carta" },
] as const;

type SimuladorLanceProps = {
  /** Recebe o resumo da simulação para pré-preencher o formulário de contato. */
  onSolicitar: (resumo: string) => void;
};

export function SimuladorLance({ onSolicitar }: SimuladorLanceProps) {
  const [situacao, setSituacao] = useState<Situacao>("nova");
  const [carta, setCarta] = useState<number>(F.carta.padrao);
  const [prazo, setPrazo] = useState<number>(F.prazo.padrao);
  const [pagas, setPagas] = useState<number>(F.parcelasPagas.padrao);
  const [lancePct, setLancePct] = useState<number>(F.lancePct.padrao);
  const [embutir, setEmbutir] = useState<Embutido>("nao");
  const [embutidoPct, setEmbutidoPct] = useState<number>(F.embutidoPct.padrao);
  const [taxaAdmPct, setTaxaAdmPct] = useState<number>(F.taxaAdmPct.padrao);
  const [fundoReservaPct, setFundoReservaPct] = useState<number>(F.fundoReservaPct.padrao);

  // Quem já tem a cota pagou uma parcela por mês; quem vai entrar começa do zero.
  const parcelasPagas = situacao === "andamento" ? Math.min(pagas, prazo - 1) : 0;

  const conta = calcularConta({
    carta,
    prazo,
    mesAtual: parcelasPagas,
    parcelasPagas,
    taxaAdmPct,
    fundoReservaPct,
    lancePct,
    base: "credito",
    embutido: embutir === "sim" ? (carta * embutidoPct) / 100 : 0,
    tetoEmbutidoPct: F.embutidoPct.max,
  });

  const resumo = conta
    ? [
        `Simulação de lance de consórcio: carta de ${formatarValor(carta)}, plano de ${prazo} meses`,
        situacao === "andamento" ? `, ${parcelasPagas} parcelas pagas` : ", cota nova",
        `. Lance de ${formatarPercentual(lancePct)} (${formatarValor(conta.lance)})`,
        conta.embutido > 0 ? `, sendo ${formatarValor(conta.embutido)} da própria carta` : "",
        `. Taxa de administração ${formatarPercentual(taxaAdmPct)}`,
        fundoReservaPct > 0 ? `, fundo de reserva ${formatarPercentual(fundoReservaPct)}` : "",
        ".",
      ].join("")
    : "";

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
      <form className="grid gap-8" onSubmit={(e) => e.preventDefault()}>
        <Opcoes rotulo="Sua situação" opcoes={SITUACOES} valor={situacao} onChange={setSituacao} />

        <Deslizante
          rotulo="Valor da carta de crédito"
          exibido={formatarValor(carta)}
          valor={carta}
          min={F.carta.min}
          max={F.carta.max}
          passo={F.carta.passo}
          onChange={setCarta}
        />

        <Deslizante
          rotulo="Prazo do plano"
          exibido={`${prazo} meses`}
          valor={prazo}
          min={F.prazo.min}
          max={F.prazo.max}
          passo={F.prazo.passo}
          onChange={setPrazo}
        />

        {situacao === "andamento" ? (
          <Deslizante
            rotulo="Parcelas já pagas"
            exibido={String(parcelasPagas)}
            valor={parcelasPagas}
            min={F.parcelasPagas.min}
            max={prazo - 1}
            passo={1}
            onChange={setPagas}
          />
        ) : null}

        <Deslizante
          rotulo="Lance"
          exibido={formatarPercentual(lancePct)}
          valor={lancePct}
          min={F.lancePct.min}
          max={F.lancePct.max}
          passo={F.lancePct.passo}
          onChange={setLancePct}
          ajuda={
            conta
              ? `${formatarPercentual(lancePct)} da carta = ${formatarValor(conta.lance)}${
                  conta.lance < (carta * lancePct) / 100 - 0.5 ? " (limitado ao saldo devedor)" : ""
                }`
              : undefined
          }
        />

        <div className="grid gap-5">
          <Opcoes
            rotulo="De onde sai o lance"
            opcoes={EMBUTIDOS}
            valor={embutir}
            onChange={setEmbutir}
          />
          {embutir === "sim" ? (
            <Deslizante
              rotulo="Lance embutido"
              exibido={formatarPercentual(embutidoPct)}
              valor={embutidoPct}
              min={F.embutidoPct.min}
              max={F.embutidoPct.max}
              passo={F.embutidoPct.passo}
              onChange={setEmbutidoPct}
              ajuda={
                conta
                  ? `${formatarValor(conta.embutido)} saem da própria carta. O limite varia por administradora.`
                  : undefined
              }
            />
          ) : null}
        </div>

        <details className="group border-t border-line pt-5">
          <summary className="cursor-pointer text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-4">
            Ajustar taxas do plano
          </summary>
          <div className="mt-6 grid gap-8">
            <Deslizante
              rotulo="Taxa de administração"
              exibido={formatarPercentual(taxaAdmPct)}
              valor={taxaAdmPct}
              min={F.taxaAdmPct.min}
              max={F.taxaAdmPct.max}
              passo={F.taxaAdmPct.passo}
              onChange={setTaxaAdmPct}
              ajuda="Total do plano, diluída nas parcelas."
            />
            <Deslizante
              rotulo="Fundo de reserva"
              exibido={formatarPercentual(fundoReservaPct)}
              valor={fundoReservaPct}
              min={F.fundoReservaPct.min}
              max={F.fundoReservaPct.max}
              passo={F.fundoReservaPct.passo}
              onChange={setFundoReservaPct}
            />
          </div>
        </details>
      </form>

      <div
        aria-live="polite"
        className="sobre-azul rounded-2xl bg-navy p-6 text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.6)] md:p-8 lg:sticky lg:top-6"
      >
        {conta ? (
          <>
            <h2 className="text-lg font-semibold">Resultado da simulação</h2>

            <dl className="mt-5 grid gap-5">
              <div>
                <dt className="text-sm text-mist">Sai do seu bolso</dt>
                <dd className="text-[2.25rem] leading-tight font-semibold tabular-nums">
                  {formatarValor(conta.doBolso)}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-5 border-t border-white/15 pt-5">
                <div>
                  <dt className="text-sm text-mist">Carta que você recebe</dt>
                  <dd className="text-xl font-semibold tabular-nums">
                    {formatarValor(conta.cartaRecebida)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-mist">Saldo depois do lance</dt>
                  <dd className="text-xl font-semibold tabular-nums">
                    {formatarValor(conta.saldoAposLance)}
                  </dd>
                </div>
              </div>
            </dl>

            <h3 className="mt-7 text-sm font-semibold text-gold">Depois do lance, você escolhe</h3>
            <dl className="mt-3 grid gap-4">
              <div className="border-t border-white/15 pt-4">
                <dt className="text-sm text-mist">Reduzir a parcela</dt>
                <dd className="font-semibold tabular-nums">
                  {formatarParcela(conta.parcelaReduzida)} por {conta.mesesRestantes} meses
                </dd>
              </div>
              <div className="border-t border-white/15 pt-4">
                <dt className="text-sm text-mist">Encurtar o prazo</dt>
                <dd className="font-semibold tabular-nums">
                  {formatarParcela(conta.parcela)} por {conta.parcelasComPrazoEncurtado} meses
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[0.8125rem] text-mist">
              Parcela antes do lance: {formatarParcela(conta.parcela)}.
            </p>

            <a
              href="#contato"
              onClick={() => onSolicitar(resumo)}
              className={botao("dourado", "mt-6 w-full")}
            >
              Falar sobre esta simulação <ArrowRight aria-hidden="true" />
            </a>
            <p className="mt-4 text-xs text-mist">
              Estimativa. Taxa linear diluída no prazo, sem correção da carta, seguro nem parcela
              reduzida. Não substitui a simulação da administradora.
            </p>
          </>
        ) : (
          <p className="text-mist">Ajuste os valores para ver o resultado.</p>
        )}
      </div>
    </div>
  );
}
