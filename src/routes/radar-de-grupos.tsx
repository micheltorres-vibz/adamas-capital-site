import { useEffect, useRef, useState } from "react";
import { createFileRoute, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";

import { Contato } from "@/components/sections/Contato";
import { botao } from "@/components/ui/botao";
import { DeslizanteProgressivo } from "@/components/ui/DeslizanteProgressivo";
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
  FILTRO_PADRAO,
  ORDENS,
  SEGMENTOS,
  TOLERANCIA_CREDITO,
  type CondicaoPublica,
} from "@/lib/mercado/radar";
import { consultarRadar, filtroRadarSchema, type FiltroRadar } from "@/lib/mercado/radar.functions";
import { ESCALAS } from "@/lib/mercado/escalas";
import { CHAVE_SESSAO_LEAD, ENDPOINT_INTERESSE, type LeadDaSessao } from "@/lib/leads/simulacao";
import type { ContextoContato } from "@/lib/contato";
import { enviarEvento } from "@/lib/gtm";
import { PAGINAS } from "@/lib/paginas";
import { ferramentaJsonLd, headDaPagina } from "@/lib/seo";

const PAGINA = PAGINAS.radarDeGrupos;

/** O que cada indicador significa, na seção "Como ler o radar". */
const INDICADORES_DO_RADAR = [
  {
    termo: "Parcela estimada",
    texto:
      "Crédito desejado mais taxa de administração, dividido pelos meses que restam no grupo. Sem fundo de reserva, seguro nem correção.",
  },
  { termo: "Prazo", texto: "Meses que restam até o encerramento do grupo." },
  {
    termo: "Taxa de administração",
    texto: "Percentual sobre o crédito cobrado pela administradora ao longo do plano.",
  },
  {
    termo: "Contemplações por mês",
    texto:
      "Média dos últimos 12 meses, em percentual das cotas ativas do grupo. Mostra o ritmo passado, não garante contemplação.",
  },
  {
    termo: "Grupos novos",
    texto: `Grupos com até ${ASSEMBLEIAS_GRUPO_NOVO} assembleias e ainda na primeira metade do prazo.`,
  },
];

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
  validateSearch: (busca: Partial<FiltroRadar>): FiltroRadar => filtroRadarSchema.parse(busca),
  /*
   * Os filtros padrão ficam implícitos no endereço. Sem isto o servidor responde 307
   * de `/radar-de-grupos` para a versão com `?segmento=…&fase=…&ordem=…`, e o
   * endereço do sitemap e do canonical deixa de responder 200.
   */
  search: { middlewares: [stripSearchParams(FILTRO_PADRAO)] },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => consultarRadar({ data: deps }),
  // O canonical é sempre o endereço sem filtros: as combinações não viram páginas novas.
  head: () =>
    headDaPagina(PAGINA, {
      entidades: [
        ferramentaJsonLd(PAGINA, {
          nome: "Radar de grupos de consórcio",
          descricao: PAGINA.descricao,
        }),
      ],
    }),
  component: PaginaRadar,
});

function PaginaRadar() {
  const radar = Route.useLoaderData();
  const { origem, ref } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");
  const [assunto, setAssunto] = useState<string | undefined>(undefined);

  // O controle responde na hora; a consulta só parte quando o arrasto sossega.
  const [credito, setCredito] = useState(radar.credito);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setCredito(radar.credito), [radar.credito, radar.segmento, radar.fase]);
  useEffect(() => () => void (espera.current && clearTimeout(espera.current)), []);

  // Quem chegou pela simulação da home já deixou o contato: o radar não pede de novo.
  // Só vale no navegador que fez o envio (a referência sozinha, num link repassado, não basta).
  const [lead, setLead] = useState<LeadDaSessao | null>(null);
  const [outroContato, setOutroContato] = useState(false);
  useEffect(() => {
    let salvo: LeadDaSessao | null = null;
    try {
      salvo = JSON.parse(
        sessionStorage.getItem(CHAVE_SESSAO_LEAD) ?? "null",
      ) as LeadDaSessao | null;
    } catch {
      /* sem armazenamento */
    }
    setLead(ref && salvo?.ref === ref ? salvo : null);
  }, [ref]);
  const comLead = lead !== null && !outroContato;
  const [interesses, setInteresses] = useState<Record<string, "enviando" | "ok" | "erro">>({});
  const interessesEmCurso = useRef(new Set<string>());
  const chaveDaCondicao = (i: number) =>
    `${radar.segmento}|${radar.credito}|${radar.fase}|${radar.ordem}|${i}`;

  async function registrarInteresse(i: number) {
    if (!lead) return;
    const chave = chaveDaCondicao(i);
    // Trava síncrona: dois cliques seguidos não chegam a ver o estado "enviando".
    if (interessesEmCurso.current.has(chave) || interesses[chave] === "ok") return;
    interessesEmCurso.current.add(chave);
    setInteresses((atual) => ({ ...atual, [chave]: "enviando" }));
    try {
      const resposta = await fetch(ENDPOINT_INTERESSE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ref: lead.ref,
          filtro: {
            segmento: radar.segmento,
            credito: radar.credito,
            fase: radar.fase,
            ordem: radar.ordem,
          },
          condicao: i,
        }),
      });
      setInteresses((atual) => ({ ...atual, [chave]: resposta.ok ? "ok" : "erro" }));
      if (resposta.ok) {
        enviarEvento("interesse_condicao", {
          segmento: radar.segmento,
          credito: radar.credito,
          fase: radar.fase,
        });
      }
    } catch {
      setInteresses((atual) => ({ ...atual, [chave]: "erro" }));
    } finally {
      interessesEmCurso.current.delete(chave);
    }
  }

  const nomeSegmento = SEGMENTOS.find((s) => s.id === radar.segmento)?.nome ?? "";
  const segmentoMinusculo = nomeSegmento.toLowerCase();

  // O que o visitante já informou segue com o contato, para o atendimento não perguntar de novo.
  const contexto: ContextoContato = {
    origem: origem ?? "radar-de-grupos",
    ferramenta: "radar",
    assunto,
    segmento: radar.segmento,
    credito: radar.credito,
  };

  function pedirEstruturacao() {
    setInteresse("operacao-estruturada");
    setAssunto("estruturacao");
    setMensagem(
      `Quero estruturar uma operação de consórcio de ${segmentoMinusculo} de ${formatarValor(radar.credito)}, com mais de uma carta de crédito se for preciso.`,
    );
  }

  function pedirSemDados() {
    setInteresse("adquirir-bem");
    setAssunto(radar.estado === "indisponivel" ? "dados-indisponiveis" : "sem-ofertas");
    setMensagem(
      `Procuro um consórcio de ${segmentoMinusculo} com crédito de ${formatarValor(radar.credito)}.`,
    );
  }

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
    setAssunto("condicao");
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
      `Tenho interesse em um consórcio de ${segmentoMinusculo} com crédito de ${formatarValor(radar.credito)}: ${partes.join(", ")}.`,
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
          <DeslizanteProgressivo
            rotulo="Valor do crédito"
            escala={ESCALAS[radar.segmento]}
            valor={credito}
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

      <section id="resultados" className="scroll-mt-4 border-y border-line bg-white">
        <div className="container-site py-12 md:py-16">
          {radar.estado === "estruturar" ? (
            <div aria-live="polite">
              <h2 className="titulo max-w-[22ch] text-3xl md:text-[2.5rem]">
                Seu projeto pode ser estruturado com mais de uma carta de crédito.
              </h2>
              <p className="mt-4 max-w-[60ch] text-lg text-muted">
                Para operações desse porte, nossos especialistas avaliam a combinação de diferentes
                cotas, considerando custos, prazos e estratégias de contemplação.
              </p>
              <p className="mt-3 max-w-[60ch] text-[0.9375rem] text-muted">
                {nomeSegmento}, crédito pretendido de {formatarValor(radar.credito)}. Nenhum grupo
                {radar.fase === "novos" ? " novo" : ""} analisado tem crédito desse porte numa única
                cota.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                <a href="#contato" onClick={pedirEstruturacao} className={botao("azul")}>
                  Quero estruturar uma operação de {formatarValor(radar.credito)}
                  <ArrowRight aria-hidden="true" />
                </a>
                {radar.fase === "novos" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void navigate({
                        search: (atual) => ({ ...atual, fase: "todos" }),
                        replace: true,
                        resetScroll: false,
                      })
                    }
                    className="cursor-pointer text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-4 hover:decoration-navy"
                  >
                    Incluir grupos em andamento
                  </button>
                ) : null}
              </div>
            </div>
          ) : radar.estado === "indisponivel" ? (
            <div aria-live="polite">
              <h2 className="text-xl leading-snug font-semibold">
                Os dados de mercado estão temporariamente indisponíveis
              </h2>
              <p className="mt-1 max-w-[62ch] text-muted">
                Não conseguimos consultar os grupos agora. Tente de novo em alguns minutos ou fale
                com um especialista: ele pesquisa as condições para {segmentoMinusculo} com crédito
                de {formatarValor(radar.credito)}.
              </p>
              <a href="#contato" onClick={pedirSemDados} className={botao("azul", "mt-6")}>
                Falar com um especialista <ArrowRight aria-hidden="true" />
              </a>
            </div>
          ) : (
            <>
              <h2 className="text-xl leading-snug font-semibold" aria-live="polite">
                {radar.total === 0
                  ? "Nenhum grupo nessa faixa de crédito"
                  : radar.condicoes.length === 1
                    ? "A melhor condição encontrada"
                    : `As ${radar.condicoes.length} melhores condições entre ${radar.total} grupos`}
              </h2>
              <p className="mt-1 max-w-[62ch] text-muted">
                {radar.total === 0 ? (
                  <>
                    Ajuste o valor do crédito ou inclua todos os grupos. Se preferir,{" "}
                    <a
                      href="#contato"
                      onClick={pedirSemDados}
                      className="font-semibold text-navy underline decoration-gold-700 decoration-[1.5px] underline-offset-4"
                    >
                      um especialista procura alternativas para o seu caso
                    </a>
                    .
                  </>
                ) : (
                  `${nomeSegmento}, crédito de ${formatarValor(radar.credito)}. A administradora e o grupo de cada condição são apresentados no atendimento.`
                )}
              </p>
            </>
          )}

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
                    {comLead ? (
                      <BotaoInteresse
                        estado={interesses[chaveDaCondicao(i)]}
                        onClick={() => void registrarInteresse(i)}
                      />
                    ) : (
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
                    )}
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
              O histórico de um grupo não garante contemplação. A disponibilidade de cada condição é
              confirmada no atendimento.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="como-ler-titulo" className="bg-paper">
        <div className="container-site grid gap-8 py-16 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-20">
          <div>
            <h2 id="como-ler-titulo" className="titulo text-3xl md:text-[2.5rem]">
              Como ler o radar
            </h2>
            <div className="mt-5 grid max-w-[46ch] gap-4 text-muted">
              <p>
                O Radar de grupos é uma ferramenta gratuita da Adamas Capital que compara condições
                de consórcio com dados públicos do Banco Central do Brasil. Para o tipo de bem e o
                valor de crédito escolhidos, mostra até cinco condições entre os grupos das
                administradoras credenciadas pela Adamas Capital.
              </p>
              <p>
                Os indicadores são calculados pela Adamas Capital. A administradora e o grupo de
                cada condição são apresentados no atendimento.
              </p>
              <p>
                <a
                  href="/perguntas-frequentes#taxa-de-administracao"
                  className="inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px] text-navy"
                >
                  O que é taxa de administração?{" "}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              </p>
            </div>
          </div>
          <dl className="border-b border-line">
            {INDICADORES_DO_RADAR.map((item) => (
              <div
                key={item.termo}
                className="grid gap-1 border-t border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6"
              >
                <dt className="font-semibold">{item.termo}</dt>
                <dd className="text-muted">{item.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {comLead ? (
        <section id="contato" className="scroll-mt-4 bg-paper">
          <div className="container-site py-14 md:py-20">
            <h2 className="titulo max-w-[24ch] text-3xl md:text-[2.5rem]">
              Seus dados já estão com a gente, {lead.primeiroNome}.
            </h2>
            <p className="mt-4 max-w-[60ch] text-lg text-muted">
              Um especialista da Adamas Capital vai falar com você pelo WhatsApp informado na
              simulação. Se uma condição chamou sua atenção, use “Quero esta condição”: ela segue
              junto com o seu pedido.
            </p>
            <button
              type="button"
              onClick={() => setOutroContato(true)}
              className="mt-6 cursor-pointer text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-4 hover:decoration-navy"
            >
              Quero informar outro contato
            </button>
          </div>
        </section>
      ) : (
        <Contato
          interesse={interesse}
          onInteresse={setInteresse}
          mensagem={mensagem}
          onMensagem={setMensagem}
          contexto={contexto}
        />
      )}
    </>
  );
}

/** "Quero esta condição" para quem já deixou o contato: liga a condição ao lead existente. */
function BotaoInteresse({
  estado,
  onClick,
}: {
  estado?: "enviando" | "ok" | "erro";
  onClick: () => void;
}) {
  if (estado === "ok") {
    return (
      <p
        role="status"
        className="col-span-2 inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-navy lg:col-span-1 lg:w-48 lg:justify-end"
      >
        <Check aria-hidden="true" className="size-4 text-gold-700" />
        Interesse registrado
      </p>
    );
  }
  return (
    <div className="col-span-2 lg:col-span-1 lg:w-48 lg:text-right">
      <button
        type="button"
        onClick={onClick}
        disabled={estado === "enviando"}
        className="group inline-flex cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold text-gold-700 disabled:cursor-wait disabled:opacity-60"
      >
        {estado === "enviando" ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : null}
        Quero esta condição
        {estado === "enviando" ? null : (
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
          />
        )}
      </button>
      {estado === "erro" ? (
        <p role="alert" className="mt-1 text-[0.8125rem] text-muted">
          Não foi possível registrar agora. Tente de novo.
        </p>
      ) : null}
    </div>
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
