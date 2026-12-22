import { useId, useMemo, useState } from "react";
import { createFileRoute, stripSearchParams, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown } from "lucide-react";

import { ListaDeCartas } from "@/components/contempladas/ListaDeCartas";
import { Contato } from "@/components/sections/Contato";
import { botao } from "@/components/ui/botao";
import { Opcoes } from "@/components/ui/Opcoes";
import type { ContextoContato } from "@/lib/contato";
import {
  FAIXAS_DE_CREDITO,
  FILTRO_DE_CARTAS_PADRAO,
  filtrarCartas,
  filtroDeCartasSchema,
  ORDENS_DE_CARTAS,
  TETOS_DE_ENTRADA,
  TETOS_DE_PARCELA,
  TIPOS,
  type FiltroDeCartas,
} from "@/lib/contempladas/cartas";
import { listarCartas } from "@/lib/contempladas/estoque.functions";
import { INTERESSE_OUTRO } from "@/lib/conteudo";
import { PAGINAS } from "@/lib/paginas";
import { headDaPagina } from "@/lib/seo";

const PAGINA = PAGINAS.cartasContempladas;

const ETAPAS = [
  {
    titulo: "Escolha a carta",
    texto: "Compare crédito, entrada e parcelas e envie o seu interesse pela referência.",
  },
  {
    titulo: "Confirme a cota",
    texto:
      "No atendimento, você conhece a administradora e confirma a disponibilidade e a situação da cota.",
  },
  {
    titulo: "Transfira para o seu nome",
    texto:
      "A cessão é formalizada em contrato e depende da análise e da aprovação da administradora.",
  },
  {
    titulo: "Use o crédito",
    texto:
      "Com a transferência aprovada, a administradora analisa o bem escolhido e paga o vendedor.",
  },
];

const COMO_LER = [
  { termo: "Crédito", texto: "Valor da carta, usado para comprar o bem." },
  { termo: "Entrada", texto: "Valor que você paga para assumir a cota." },
  {
    termo: "Parcelas",
    texto:
      "Quantas ainda faltam e o valor de cada uma. Podem ser reajustadas conforme o contrato do grupo.",
  },
  {
    termo: "Referência",
    texto: "Número da carta na Adamas Capital. Informe-o em qualquer canal de atendimento.",
  },
  {
    termo: "Reservada",
    texto:
      "Carta já reservada para outro comprador. Se a reserva não se concretizar, ela pode voltar a ficar disponível.",
  },
];

const PERGUNTAS = [
  { id: "comprar-carta-contemplada", texto: "Como funciona a compra?" },
  { id: "carta-contemplada-e-segura", texto: "É seguro? Como verificar?" },
  { id: "agio", texto: "O que é ágio?" },
];

export const Route = createFileRoute("/cartas-contempladas")({
  validateSearch: (busca: Partial<FiltroDeCartas>): FiltroDeCartas =>
    filtroDeCartasSchema.parse(busca),
  // Filtros padrão ficam implícitos: o endereço do sitemap responde 200, sem redirecionar.
  search: { middlewares: [stripSearchParams(FILTRO_DE_CARTAS_PADRAO)] },
  loader: () => listarCartas(),
  // Os filtros agem sobre a lista já carregada: mudar um deles não volta ao servidor.
  staleTime: 10 * 60_000,
  // O canonical é sempre o endereço sem filtros.
  head: () => headDaPagina(PAGINA),
  component: PaginaCartas,
});

function PaginaCartas() {
  const estoque = Route.useLoaderData();
  const filtro = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [interesse, setInteresse] = useState<string>(INTERESSE_OUTRO);
  const [mensagem, setMensagem] = useState("");
  const [interesses, setInteresses] = useState<
    React.ComponentProps<typeof ListaDeCartas>["interesses"]
  >({});

  const cartas = useMemo(() => filtrarCartas(estoque.cartas, filtro), [estoque, filtro]);
  const disponiveis = cartas.filter((c) => c.situacao === "disponivel").length;
  const reservadas = cartas.length - disponiveis;
  const filtrado = (Object.keys(FILTRO_DE_CARTAS_PADRAO) as (keyof FiltroDeCartas)[]).some(
    (k) => k !== "ordem" && filtro[k] !== FILTRO_DE_CARTAS_PADRAO[k],
  );

  const contexto: ContextoContato = {
    origem: "cartas-contempladas",
    ferramenta: "cartas-contempladas",
    assunto: "carta-contemplada",
  };

  function filtrar(mudanca: Partial<FiltroDeCartas>) {
    void navigate({
      search: (atual) => ({ ...atual, ...mudanca }),
      replace: true,
      resetScroll: false,
    });
  }

  function pedirCarta() {
    setInteresse("adquirir-bem");
    const partes = [
      filtro.tipo === "todos" ? null : `tipo: ${nomeDe(TIPOS, filtro.tipo)}`,
      filtro.credito === "todas" ? null : `crédito: ${nomeDe(FAIXAS_DE_CREDITO, filtro.credito)}`,
      filtro.entrada === "todas" ? null : `entrada: ${nomeDe(TETOS_DE_ENTRADA, filtro.entrada)}`,
      filtro.parcela === "todas" ? null : `parcela: ${nomeDe(TETOS_DE_PARCELA, filtro.parcela)}`,
    ].filter(Boolean);
    setMensagem(
      `Procuro uma carta contemplada${partes.length > 0 ? ` (${partes.join("; ")})` : ""}.`,
    );
  }

  return (
    <>
      <section className="container-site py-12 md:py-16">
        <h1 className="titulo text-[2.375rem] sm:text-5xl lg:text-[3.4rem]">Cartas contempladas</h1>
        <p className="mt-5 max-w-[60ch] text-lg text-muted">
          Cotas de consórcio que já foram contempladas. Você paga a entrada, assume as parcelas
          restantes e, com a transferência aprovada, usa o crédito sem esperar sorteio ou lance.
        </p>

        {estoque.estado === "disponivel" ? (
          <div className="mt-10 grid gap-7">
            <Opcoes
              rotulo="Tipo de carta"
              opcoes={TIPOS}
              valor={filtro.tipo}
              onChange={(tipo) => filtrar({ tipo })}
            />
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-4">
              <Selecao
                rotulo="Crédito"
                opcoes={FAIXAS_DE_CREDITO}
                valor={filtro.credito}
                onChange={(credito) => filtrar({ credito })}
              />
              <Selecao
                rotulo="Entrada"
                opcoes={TETOS_DE_ENTRADA}
                valor={filtro.entrada}
                onChange={(entrada) => filtrar({ entrada })}
              />
              <Selecao
                rotulo="Parcela"
                opcoes={TETOS_DE_PARCELA}
                valor={filtro.parcela}
                onChange={(parcela) => filtrar({ parcela })}
              />
              <Selecao
                rotulo="Ordenar por"
                opcoes={ORDENS_DE_CARTAS}
                valor={filtro.ordem}
                onChange={(ordem) => filtrar({ ordem })}
              />
            </div>
            <label className="inline-flex w-fit cursor-pointer items-center gap-2.5 text-[0.9375rem] font-medium">
              <input
                type="checkbox"
                checked={filtro.reservadas === "sim"}
                onChange={(e) => filtrar({ reservadas: e.target.checked ? "sim" : "nao" })}
                className="size-4.5 cursor-pointer accent-navy"
              />
              Mostrar cartas reservadas
            </label>
          </div>
        ) : null}
      </section>

      <section
        id="cartas"
        aria-labelledby="cartas-titulo"
        className="scroll-mt-4 border-y border-line bg-white"
      >
        <div className="container-site py-12 md:py-16">
          {estoque.estado === "indisponivel" ? (
            <>
              <h2 id="cartas-titulo" className="text-xl leading-snug font-semibold">
                A lista de cartas está temporariamente indisponível
              </h2>
              <p className="mt-1 max-w-[62ch] text-muted">
                Tente de novo em alguns minutos ou fale com um especialista: ele procura a carta
                para o seu caso.
              </p>
              <a href="#contato" onClick={pedirCarta} className={botao("azul", "mt-6")}>
                Falar com um especialista <ArrowRight aria-hidden="true" />
              </a>
            </>
          ) : (
            <>
              <h2
                id="cartas-titulo"
                aria-live="polite"
                className="text-xl leading-snug font-semibold"
              >
                {cartas.length === 0
                  ? "Nenhuma carta com esses filtros"
                  : [
                      contar(disponiveis, "carta disponível", "cartas disponíveis"),
                      reservadas > 0 ? contar(reservadas, "reservada", "reservadas") : null,
                    ]
                      .filter(Boolean)
                      .join(" e ")}
              </h2>
              <p className="mt-1 max-w-[62ch] text-muted">
                {disponiveis === 0 ? (
                  <>
                    Ajuste os filtros ou{" "}
                    <a
                      href="#contato"
                      onClick={pedirCarta}
                      className="font-semibold text-navy underline decoration-gold-700 decoration-[1.5px] underline-offset-4"
                    >
                      peça a um especialista para procurar a carta
                    </a>
                    .
                  </>
                ) : (
                  "Atualizado diariamente. A administradora de cada carta é apresentada no atendimento."
                )}
              </p>
              {filtrado ? (
                <button
                  type="button"
                  onClick={() => filtrar({ ...FILTRO_DE_CARTAS_PADRAO, ordem: filtro.ordem })}
                  className="mt-3 cursor-pointer text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-4 hover:decoration-navy"
                >
                  Limpar filtros
                </button>
              ) : null}
              {cartas.length > 0 ? (
                <ListaDeCartas
                  key={JSON.stringify(filtro)}
                  cartas={cartas}
                  interesses={interesses}
                  onInteresse={(id, estado) =>
                    setInteresses((atual) => ({ ...atual, [id]: estado }))
                  }
                />
              ) : null}
              <p className="mt-8 max-w-[80ch] text-[0.8125rem] text-muted">
                Os valores podem mudar e a carta pode deixar de estar disponível até a confirmação.
                A transferência depende da aprovação da administradora.
              </p>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="compra-titulo" className="container-site py-16 md:py-20">
        <h2 id="compra-titulo" className="titulo max-w-[18ch] text-3xl md:text-[2.5rem]">
          Da escolha ao uso do crédito
        </h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {ETAPAS.map((etapa, i) => (
            <li key={etapa.titulo} className="border-t-[1.5px] border-navy pt-5">
              <span className="text-sm font-semibold text-gold-700 tabular-nums">
                Etapa {i + 1}
              </span>
              <h3 className="mt-2 text-xl leading-snug font-semibold">{etapa.titulo}</h3>
              <p className="mt-2 text-muted">{etapa.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="ler-titulo" className="border-t border-line bg-white">
        <div className="container-site grid gap-8 py-16 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-20">
          <div>
            <h2 id="ler-titulo" className="titulo text-3xl md:text-[2.5rem]">
              Antes de decidir
            </h2>
            <div className="mt-5 grid max-w-[46ch] gap-4 text-muted">
              <p>
                Some a entrada e todas as parcelas restantes e compare o total com o crédito e com o
                custo de outras alternativas, como o financiamento.
              </p>
              <p>
                Não pague antes de confirmar com a administradora, pelos canais oficiais dela, que a
                cota existe e está contemplada.
              </p>
            </div>
            <ul className="mt-6 grid gap-3">
              {PERGUNTAS.map((p) => (
                <li key={p.id}>
                  <a
                    href={`/perguntas-frequentes#${p.id}`}
                    className="inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
                  >
                    {p.texto} <ArrowRight aria-hidden="true" className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <dl className="border-b border-line">
            {COMO_LER.map((item) => (
              <div
                key={item.termo}
                className="grid gap-1 border-t border-line py-5 sm:grid-cols-[9rem_1fr] sm:gap-6"
              >
                <dt className="font-semibold">{item.termo}</dt>
                <dd className="text-muted">{item.texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Contato
        interesse={interesse}
        onInteresse={setInteresse}
        mensagem={mensagem}
        onMensagem={setMensagem}
        contexto={contexto}
      />
    </>
  );
}

const contar = (n: number, um: string, varios: string) =>
  `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

const nomeDe = (lista: ReadonlyArray<{ id: string; nome: string }>, id: string) =>
  lista.find((item) => item.id === id)?.nome.toLowerCase() ?? id;

function Selecao<T extends string>({
  rotulo,
  opcoes,
  valor,
  onChange,
}: {
  rotulo: string;
  opcoes: ReadonlyArray<{ id: T; nome: string }>;
  valor: T;
  onChange: (valor: T) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      <div className="relative mt-2">
        <select
          id={id}
          value={valor}
          onChange={(e) => onChange(e.target.value as T)}
          className="w-full cursor-pointer appearance-none rounded-lg border-[1.5px] border-line bg-white py-2.5 pr-8 pl-3 text-ellipsis sm:pr-10 sm:pl-3.5 text-[0.9375rem] font-medium transition-colors duration-200 hover:border-navy"
        >
          {opcoes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nome}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 sm:right-3.5 -translate-y-1/2 text-gold-700"
        />
      </div>
    </div>
  );
}
