import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Contato } from "@/components/sections/Contato";
import { Deslizante } from "@/components/ui/Deslizante";
import { Opcoes } from "@/components/ui/Opcoes";
import {
  INTERESSE_OUTRO,
  formatarParcela,
  formatarPercentual,
  formatarValor,
} from "@/lib/conteudo";
import {
  ASSEMBLEIAS_GRUPO_NOVO,
  FASES,
  ORDENS,
  SEGMENTOS,
  TOLERANCIA_CREDITO,
  type CondicaoPublica,
} from "@/lib/mercado/radar";
import { consultarRadar, filtroRadarSchema } from "@/lib/mercado/radar.functions";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

const TITULO = "Radar de grupos de consórcio | Adamas Capital";
const DESCRICAO =
  "Veja as condições de consórcio mais atrativas para o crédito que você procura: parcela estimada, prazo, taxa de administração e ritmo de contemplação, com dados do Banco Central.";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-09-01" → "set/2026". */
function mesAno(data: string) {
  const [ano, mes] = data.split("-");
  return `${MESES[Number(mes) - 1] ?? mes}/${ano}`;
}

const ritmoFormatado = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const Route = createFileRoute("/radar-de-grupos")({
  validateSearch: (busca) => filtroRadarSchema.parse(busca),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => consultarRadar({ data: deps }),
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRICAO },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRICAO },
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRICAO },
    ],
    links: SITE_URL ? [{ rel: "canonical", href: absoluteUrl("/radar-de-grupos") }] : [],
  }),
  component: PaginaRadar,
});

function PaginaRadar() {
  const radar = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");

  // O controle responde na hora; a consulta só parte quando o arrasto sossega.
  const [credito, setCredito] = useState(radar.credito);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setCredito(radar.credito), [radar.credito, radar.segmento, radar.fase]);
  useEffect(() => () => void (espera.current && clearTimeout(espera.current)), []);

  const nomeSegmento = SEGMENTOS.find((s) => s.id === radar.segmento)?.nome ?? "";

  function mudarCredito(valor: number) {
    setCredito(valor);
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      void navigate({
        search: (atual) => ({ ...atual, credito: valor }),
        replace: true,
        resetScroll: false,
      });
    }, 250);
  }

  function demonstrarInteresse(condicao: CondicaoPublica) {
    setInteresse("adquirir-bem");
    const partes = [
      condicao.parcelaEstimada === null
        ? null
        : `parcela estimada de ${formatarParcela(condicao.parcelaEstimada)}`,
      `prazo de ${condicao.mesesRestantes} meses`,
      condicao.taxaAdm === null
        ? null
        : `taxa de administração de ${formatarPercentual(condicao.taxaAdm)}`,
    ].filter(Boolean);
    setMensagem(
      `Tenho interesse em um consórcio de ${nomeSegmento.toLowerCase()} com crédito de ${formatarValor(radar.credito)}: ${partes.join(", ")}.`,
    );
  }

  return (
    <>
      <section className="container-site py-12 md:py-16">
        <h1 className="titulo max-w-[16ch] text-[2.375rem] sm:text-5xl lg:text-[3.4rem]">
          Radar de grupos de consórcio
        </h1>
        <p className="mt-5 max-w-[58ch] text-lg text-muted">
          Escolha o tipo de bem e o valor que você procura. O radar mostra as condições mais
          atrativas entre os grupos das administradoras credenciadas pela Adamas Capital.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-2 lg:gap-x-14">
          <div className="lg:col-span-2">
            <Opcoes
              rotulo="Tipo de bem"
              opcoes={SEGMENTOS}
              valor={radar.segmento}
              onChange={(segmento) =>
                void navigate({
                  // O valor volta ao típico do novo segmento.
                  search: (atual) => ({ ...atual, segmento, credito: undefined }),
                  replace: true,
                  resetScroll: false,
                })
              }
            />
          </div>
          <Deslizante
            rotulo="Valor do crédito"
            exibido={formatarValor(credito)}
            valor={credito}
            min={radar.faixa.min}
            max={radar.faixa.max}
            passo={radar.faixa.passo}
            onChange={mudarCredito}
            ajuda={`Entram grupos com crédito médio até ${Math.round(TOLERANCIA_CREDITO * 100)}% acima ou abaixo.`}
          />
          <Opcoes
            rotulo="Fase do grupo"
            opcoes={FASES}
            valor={radar.fase}
            onChange={(fase) =>
              void navigate({
                search: (atual) => ({ ...atual, fase }),
                replace: true,
                resetScroll: false,
              })
            }
          />
          <div className="lg:col-span-2">
            <Opcoes
              rotulo="Ordenar por"
              opcoes={ORDENS}
              valor={radar.ordem}
              onChange={(ordem) =>
                void navigate({
                  search: (atual) => ({ ...atual, ordem }),
                  replace: true,
                  resetScroll: false,
                })
              }
            />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-site py-12 md:py-16">
          <h2 className="text-xl leading-snug font-semibold" aria-live="polite">
            {radar.total === 0
              ? "Nenhum grupo nessa faixa de crédito"
              : radar.condicoes.length === 1
                ? "A melhor condição encontrada"
                : `As ${radar.condicoes.length} melhores condições entre ${radar.total} grupos`}
          </h2>
          <p className="mt-1 max-w-[62ch] text-muted">
            {radar.total === 0
              ? "Ajuste o valor do crédito ou inclua todos os grupos."
              : `${nomeSegmento}, crédito de ${formatarValor(radar.credito)}. A administradora e o grupo de cada condição são apresentados no atendimento.`}
          </p>

          {radar.condicoes.length > 0 ? (
            <>
              <div
                aria-hidden="true"
                className="mt-8 hidden grid-cols-[1.2fr_1fr_1fr_1.2fr_auto] gap-6 border-b border-navy pb-3 text-[0.8125rem] font-semibold lg:grid"
              >
                <span>Parcela estimada</span>
                <span>Prazo</span>
                <span>Taxa de administração</span>
                <span>Contemplações por mês</span>
                <span className="w-48" />
              </div>
              <ul className="mt-6 lg:mt-0">
                {radar.condicoes.map((condicao, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-2 gap-x-5 gap-y-3 border-b border-line py-5 lg:grid-cols-[1.2fr_1fr_1fr_1.2fr_auto] lg:items-center lg:gap-x-6"
                  >
                    <div className="col-span-2 lg:col-span-1">
                      <p className="text-[0.8125rem] text-muted lg:hidden">Parcela estimada</p>
                      <p className="text-2xl leading-tight font-semibold tabular-nums">
                        {condicao.parcelaEstimada === null
                          ? "A consultar"
                          : formatarParcela(condicao.parcelaEstimada)}
                      </p>
                    </div>
                    <Celula rotulo="Prazo">{condicao.mesesRestantes} meses</Celula>
                    <Celula rotulo="Taxa de administração">
                      {condicao.taxaAdm === null
                        ? "não informada"
                        : formatarPercentual(condicao.taxaAdm)}
                    </Celula>
                    <Celula rotulo="Contemplações por mês">
                      {condicao.ritmo === null
                        ? "—"
                        : `${ritmoFormatado.format(condicao.ritmo)}% das cotas`}
                    </Celula>
                    <a
                      href="#contato"
                      onClick={() => demonstrarInteresse(condicao)}
                      className="group col-span-2 inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-gold-700 lg:col-span-1 lg:w-48 lg:justify-end"
                    >
                      Quero esta condição
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <div className="mt-8 grid gap-2 text-[0.8125rem] text-muted md:max-w-[80ch]">
            {radar.dataBase ? (
              <p>
                Fonte: Banco Central do Brasil, base de consórcios, data-base{" "}
                {mesAno(radar.dataBase)}. Indicadores calculados pela Adamas Capital.
              </p>
            ) : null}
            <p>
              Grupos novos são os que tiveram até {ASSEMBLEIAS_GRUPO_NOVO} assembleias e ainda estão
              na primeira metade do prazo. A parcela é uma estimativa: crédito desejado mais taxa de
              administração, dividido pelos meses que restam no grupo, sem fundo de reserva, seguro
              nem correção. Contemplações por mês é a média dos últimos 12 meses sobre as cotas
              ativas; o histórico de um grupo não garante contemplação. A disponibilidade de cada
              condição é confirmada no atendimento.
            </p>
          </div>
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

function Celula({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.8125rem] text-muted lg:hidden">{rotulo}</p>
      <p className="font-medium tabular-nums">{children}</p>
    </div>
  );
}
