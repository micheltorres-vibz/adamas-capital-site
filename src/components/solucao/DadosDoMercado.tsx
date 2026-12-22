import { ArrowRight } from "lucide-react";

import { formatarPercentual, formatarValor, mesAno } from "@/lib/conteudo";
import { FILTRO_DO_PANORAMA, type PanoramaPublico } from "@/lib/mercado/radar";

const LINK =
  "inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]";

const meses = (n: number) => `${n} meses`;
const faixa = (menor: string, maior: string) => (menor === maior ? menor : `${menor} a ${maior}`);

/**
 * "O que os grupos mostram hoje": só agregados da faixa (nunca administradora ou grupo),
 * sempre com fonte e data-base. Sem panorama (dados indisponíveis ou faixa pequena
 * demais), um texto curto leva ao radar; a página nunca depende destes números.
 */
export function DadosDoMercado({ panorama }: { panorama: PanoramaPublico | null }) {
  const credito = panorama?.credito ?? FILTRO_DO_PANORAMA.credito ?? 300_000;
  const linkDoRadar = (
    <p>
      <a href={`/radar-de-grupos?credito=${credito}&ordem=parcela`} className={LINK}>
        Ver as condições no Radar de grupos <ArrowRight aria-hidden="true" className="size-4" />
      </a>
    </p>
  );

  if (!panorama) {
    return (
      <div className="grid gap-4">
        <p className="text-muted">
          O resumo atualizado dos grupos não está disponível neste momento. As condições de cada
          faixa de crédito podem ser consultadas no Radar de grupos.
        </p>
        {linkDoRadar}
      </div>
    );
  }

  const itens = [
    { termo: "Grupos analisados", valor: String(panorama.gruposAnalisados) },
    {
      termo: "Menores parcelas estimadas",
      valor: faixa(formatarValor(panorama.parcela.menor), formatarValor(panorama.parcela.maior)),
    },
    {
      termo: "Prazo restante dessas opções",
      valor: faixa(meses(panorama.mesesRestantes.menor), meses(panorama.mesesRestantes.maior)),
    },
    ...(panorama.taxaMedia !== null
      ? [{ termo: "Taxa de administração média", valor: formatarPercentual(panorama.taxaMedia) }]
      : []),
  ];

  return (
    <div className="grid gap-6">
      <p className="text-muted">
        Crédito de {formatarValor(panorama.credito)} em grupos novos de imóveis das administradoras
        credenciadas pela Adamas Capital. Parcelas e prazos são os das opções de menor parcela, as
        mesmas que o Radar de grupos mostra primeiro.
      </p>
      <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
        {itens.map((item) => (
          <div key={item.termo} className="grid gap-1 bg-white p-5 md:p-6">
            <dt className="text-[0.875rem] text-muted">{item.termo}</dt>
            <dd className="titulo text-[1.5rem] tabular-nums md:text-[1.75rem]">{item.valor}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2 text-[0.875rem] text-muted">
        {panorama.dataBase ? (
          <p>
            Fonte: Banco Central do Brasil, base de consórcios, data-base{" "}
            {mesAno(panorama.dataBase)}. Indicadores calculados pela Adamas Capital.
          </p>
        ) : null}
        <p>
          A parcela é uma estimativa: crédito mais taxa de administração, divididos pelos meses
          restantes, sem fundo de reserva, seguro ou reajustes. O histórico de um grupo não garante
          contemplação.
        </p>
      </div>
      {linkDoRadar}
    </div>
  );
}
