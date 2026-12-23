import { useEffect, useId, useRef, useState } from "react";

import { botao } from "@/components/ui/botao";
import {
  EVENTO_ABRIR_PREFERENCIAS,
  GTM_ATIVO,
  lerConsentimento,
  salvarConsentimento,
  type Consentimento,
} from "@/lib/gtm";
import { cn } from "@/lib/utils";

const TUDO_NEGADO: Consentimento = { estatistica: false, publicidade: false };
const TUDO_PERMITIDO: Consentimento = { estatistica: true, publicidade: true };

/**
 * Aviso de cookies, em baixo da tela, sem bloquear a leitura. Aceitar e recusar
 * têm o mesmo peso (orientação da ANPD sobre cookies); "Escolher" abre as duas
 * categorias. Some depois da escolha e volta pelo link do rodapé. Fica acima do
 * balão do chat (z-index 9999), que no celular cobriria os botões.
 *
 * `compacto`: texto curto e menos respiro no celular, para páginas de anúncio em que o
 * aviso cobriria a primeira pergunta. As escolhas e o peso delas são os mesmos.
 */
export function AvisoCookies({ compacto = false }: { compacto?: boolean }) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [detalhes, setDetalhes] = useState(false);
  const [escolha, setEscolha] = useState<Consentimento>(TUDO_NEGADO);
  const caixa = useRef<HTMLElement>(null);
  const focarAoAbrir = useRef(false);

  useEffect(() => {
    if (!GTM_ATIVO) return;
    if (!lerConsentimento()) setAberto(true);
    const reabrir = () => {
      setEscolha(lerConsentimento() ?? TUDO_NEGADO);
      setDetalhes(true);
      focarAoAbrir.current = true;
      setAberto(true);
    };
    window.addEventListener(EVENTO_ABRIR_PREFERENCIAS, reabrir);
    return () => window.removeEventListener(EVENTO_ABRIR_PREFERENCIAS, reabrir);
  }, []);

  useEffect(() => {
    if (aberto && focarAoAbrir.current) {
      focarAoAbrir.current = false;
      caixa.current?.focus();
    }
  }, [aberto]);

  if (!aberto) return null;

  function decidir(c: Consentimento) {
    salvarConsentimento(c);
    setAberto(false);
    setDetalhes(false);
  }

  return (
    <section
      ref={caixa}
      tabIndex={-1}
      aria-labelledby={`${id}-titulo`}
      className={cn(
        "fixed inset-x-3 bottom-3 z-[10000] max-w-[34rem] rounded-2xl border border-line bg-white p-5 text-navy shadow-[0_18px_48px_-12px_rgb(17_27_52/0.28)] focus:outline-none sm:inset-x-auto sm:left-5 sm:bottom-5 md:p-6",
        compacto && "p-3.5 sm:max-w-[24rem] sm:p-4 md:p-4",
      )}
    >
      <h2
        id={`${id}-titulo`}
        className={cn("text-[1.0625rem] font-semibold", compacto && "sr-only")}
      >
        Cookies neste site
      </h2>
      <p
        className={cn(
          "text-muted",
          compacto ? "text-[0.8125rem] leading-snug" : "mt-2 text-[0.9375rem] leading-relaxed",
        )}
      >
        {compacto
          ? "Com a sua permissão, usamos cookies do Google e de plataformas de anúncio para medir visitas e campanhas."
          : "Com a sua permissão, usamos cookies do Google e de plataformas de anúncio para medir as visitas e o resultado das nossas campanhas. Nada disso é necessário para usar o site."}{" "}
        <a
          href="/politica-de-privacidade#monitoramento"
          className="font-medium text-navy underline decoration-gold-700 decoration-[1.5px] underline-offset-4"
        >
          Saiba mais
        </a>
      </p>

      {detalhes ? (
        <fieldset className="mt-4 grid gap-3 border-t border-line pt-4">
          <legend className="sr-only">Categorias de cookies</legend>
          <p className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
            <span>
              <span className="font-medium">Necessários</span>
              <span className="block text-[0.8125rem] text-muted">
                Guardam a sua escolha, a origem da visita e, se você usar o chat, a conversa.
              </span>
            </span>
            <span className="shrink-0 text-[0.8125rem] text-muted">Sempre ativos</span>
          </p>
          <Categoria
            id={`${id}-estatistica`}
            rotulo="Estatística"
            apoio="Contam visitas e páginas vistas (Google Analytics)."
            marcado={escolha.estatistica}
            onChange={(v) => setEscolha((e) => ({ ...e, estatistica: v }))}
          />
          <Categoria
            id={`${id}-publicidade`}
            rotulo="Publicidade"
            apoio="Medem o resultado dos anúncios e permitem anúncios para quem já visitou o site."
            marcado={escolha.publicidade}
            onChange={(v) => setEscolha((e) => ({ ...e, publicidade: v }))}
          />
        </fieldset>
      ) : null}

      <div className={cn("flex flex-wrap items-center gap-3", compacto ? "mt-2.5 gap-2" : "mt-5")}>
        {detalhes ? (
          <button type="button" onClick={() => decidir(escolha)} className={botao("azul")}>
            Salvar escolhas
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => decidir(TUDO_NEGADO)}
              className={botao("contorno", cn("py-3", compacto && "px-5 text-[0.875rem]"))}
            >
              Recusar
            </button>
            <button
              type="button"
              onClick={() => decidir(TUDO_PERMITIDO)}
              className={botao("contorno", cn("py-3", compacto && "px-5 text-[0.875rem]"))}
            >
              Aceitar
            </button>
            <button
              type="button"
              onClick={() => {
                setEscolha(lerConsentimento() ?? TUDO_NEGADO);
                setDetalhes(true);
              }}
              className="px-2 py-3 text-[0.9375rem] font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-4 cursor-pointer"
            >
              Escolher
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function Categoria({
  id,
  rotulo,
  apoio,
  marcado,
  onChange,
}: {
  id: string;
  rotulo: string;
  apoio: string;
  marcado: boolean;
  onChange: (valor: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-4">
      <span className="text-[0.9375rem]">
        <span className="font-medium">{rotulo}</span>
        <span className="block text-[0.8125rem] text-muted">{apoio}</span>
      </span>
      <input
        id={id}
        type="checkbox"
        checked={marcado}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 size-5 shrink-0 cursor-pointer accent-navy"
      />
    </label>
  );
}
