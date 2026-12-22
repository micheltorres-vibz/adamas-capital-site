import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";

import { FormularioInteresse } from "@/components/contempladas/FormularioInteresse";
import { botao } from "@/components/ui/botao";
import { NOME_DO_TIPO, formatarReais, type Carta } from "@/lib/contempladas/cartas";
import { enviarEvento } from "@/lib/gtm";
import { ENDPOINT_CARTA } from "@/lib/leads/carta";
import { CHAVE_SESSAO_LEAD, type LeadDaSessao } from "@/lib/leads/simulacao";

/** Quantas cartas aparecem de início e a cada "Mostrar mais". */
const POR_VEZ = 20;

const COLUNAS = "lg:grid-cols-[1.25fr_1fr_1.35fr_0.95fr_11rem]";

type EstadoDoInteresse = "enviando" | "ok" | "erro" | "limite";

function lerLead(): LeadDaSessao | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO_LEAD) ?? "null") as LeadDaSessao | null;
  } catch {
    return null;
  }
}

/** A lista já filtrada. Use uma `key` por filtro, para ela recomeçar do início. */
export function ListaDeCartas({
  cartas,
  interesses,
  onInteresse,
}: {
  cartas: Carta[];
  interesses: Record<number, EstadoDoInteresse>;
  onInteresse: (id: number, estado: EstadoDoInteresse) => void;
}) {
  const [visiveis, setVisiveis] = useState(POR_VEZ);
  const [aberta, setAberta] = useState<number | null>(null);
  const emCurso = useRef(new Set<number>());

  // Quem já deixou o contato nesta sessão (aqui ou na simulação da home) não o digita de novo.
  const [lead, setLead] = useState<LeadDaSessao | null>(null);
  useEffect(() => setLead(lerLead()), []);

  function guardarLead(novo: LeadDaSessao | null) {
    setLead(novo);
    try {
      if (novo) sessionStorage.setItem(CHAVE_SESSAO_LEAD, JSON.stringify(novo));
      else sessionStorage.removeItem(CHAVE_SESSAO_LEAD);
    } catch {
      /* sem armazenamento: vale só para esta visita à página */
    }
  }

  async function demonstrarInteresse(carta: Carta) {
    if (!lead) return setAberta(carta.id);
    if (emCurso.current.has(carta.id)) return;
    emCurso.current.add(carta.id);
    onInteresse(carta.id, "enviando");
    try {
      const resposta = await fetch(ENDPOINT_CARTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: lead.ref, carta: carta.id }),
      });
      if (resposta.ok) {
        onInteresse(carta.id, "ok");
        enviarEvento("interesse_carta", { tipo: carta.tipo, credito: carta.credito });
      } else if (resposta.status === 404) {
        // O registro anterior já não existe: pede o contato, como na primeira vez.
        guardarLead(null);
        onInteresse(carta.id, "erro");
        setAberta(carta.id);
      } else {
        onInteresse(carta.id, resposta.status === 429 ? "limite" : "erro");
      }
    } catch {
      onInteresse(carta.id, "erro");
    } finally {
      emCurso.current.delete(carta.id);
    }
  }

  return (
    <>
      {lead ? (
        <p className="mt-6 max-w-[70ch] border-t-[1.5px] border-gold-700 pt-4 text-[0.9375rem] text-muted">
          Seus dados já estão com a gente, {lead.primeiroNome}. Use “Tenho interesse” e a carta
          segue junto com o seu pedido.{" "}
          <button
            type="button"
            onClick={() => guardarLead(null)}
            className="cursor-pointer font-semibold text-navy underline decoration-gold-700 decoration-[1.5px] underline-offset-4"
          >
            Usar outro contato
          </button>
        </p>
      ) : null}

      <div
        aria-hidden="true"
        className={`mt-8 hidden gap-6 border-b border-navy pb-3 text-[0.8125rem] font-semibold lg:grid ${COLUNAS}`}
      >
        <span>Crédito</span>
        <span>Entrada</span>
        <span>Parcelas</span>
        <span>Tipo e referência</span>
        <span />
      </div>
      <ul className="mt-6 lg:mt-0">
        {cartas.slice(0, visiveis).map((carta) => (
          <li key={carta.id} className="border-b border-line py-5">
            <div
              className={`grid grid-cols-2 gap-x-5 gap-y-3 lg:items-center lg:gap-x-6 ${COLUNAS}`}
            >
              <div className="col-span-2 lg:col-span-1">
                <p className="text-[0.8125rem] text-muted lg:hidden">Crédito</p>
                <p className="text-2xl leading-tight font-semibold tabular-nums">
                  {formatarReais(carta.credito)}
                </p>
              </div>
              <Celula rotulo="Entrada">{formatarReais(carta.entrada)}</Celula>
              <Celula rotulo="Parcelas">
                {carta.prazo}x de {formatarReais(carta.parcela)}
              </Celula>
              <Celula rotulo="Tipo e referência">
                {NOME_DO_TIPO[carta.tipo]}{" "}
                <span className="font-normal whitespace-nowrap text-muted">Ref. {carta.id}</span>
              </Celula>
              <div className="self-end lg:self-auto lg:text-right">
                <Acao
                  carta={carta}
                  aberta={aberta === carta.id}
                  estado={interesses[carta.id]}
                  onClick={() => void demonstrarInteresse(carta)}
                />
              </div>
            </div>
            {aberta === carta.id && carta.situacao === "disponivel" ? (
              <div className="mt-5">
                <FormularioInteresse
                  carta={carta}
                  onCancelar={() => {
                    setAberta(null);
                    document.getElementById(`interesse-${carta.id}`)?.focus();
                  }}
                  onEnviado={(novo) => {
                    guardarLead(novo);
                    onInteresse(carta.id, "ok");
                    setAberta(null);
                  }}
                />
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {cartas.length > visiveis ? (
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={() => setVisiveis((n) => n + POR_VEZ)}
            className={botao("contorno")}
          >
            Mostrar mais cartas
          </button>
          <p className="text-[0.9375rem] text-muted tabular-nums">
            {visiveis} de {cartas.length}
          </p>
        </div>
      ) : null}
    </>
  );
}

function Acao({
  carta,
  aberta,
  estado,
  onClick,
}: {
  carta: Carta;
  aberta: boolean;
  estado?: EstadoDoInteresse;
  onClick: () => void;
}) {
  if (carta.situacao === "reservada") {
    return (
      <span className="inline-block rounded-full bg-stone px-3.5 py-1.5 text-[0.8125rem] font-semibold text-muted">
        Reservada
      </span>
    );
  }
  if (estado === "ok") {
    return (
      <p role="status" className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold">
        <Check aria-hidden="true" className="size-4 shrink-0 text-gold-700" />
        Interesse registrado
      </p>
    );
  }
  return (
    <>
      <button
        id={`interesse-${carta.id}`}
        type="button"
        onClick={onClick}
        disabled={estado === "enviando"}
        aria-expanded={aberta}
        aria-label={`Tenho interesse na carta Ref. ${carta.id}`}
        className="group inline-flex cursor-pointer items-center gap-2 py-1 text-[0.9375rem] font-semibold text-gold-700 disabled:cursor-wait disabled:opacity-60"
      >
        Tenho interesse
        {estado === "enviando" ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
          />
        )}
      </button>
      {!aberta && (estado === "erro" || estado === "limite") ? (
        <p role="alert" className="mt-1 text-[0.8125rem] text-muted">
          {estado === "limite"
            ? "Você já marcou várias cartas. Um especialista vai falar com você."
            : "Não foi possível registrar agora. Tente de novo."}
        </p>
      ) : null}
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
