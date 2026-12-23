import { useRef, useState } from "react";
import { Play } from "lucide-react";

import {
  capaDoDepoimento,
  DEPOIMENTOS,
  INICIO_DO_VIDEO,
  videoDoDepoimento,
} from "@/lib/depoimentos/depoimentos";

type Depoimento = (typeof DEPOIMENTOS)[number];
type Estado = "capa" | "carregando" | "aberto" | "erro";

/**
 * Capa que vira vídeo no clique. A capa é uma imagem própria (e não o `poster`), para
 * carregar só perto da tela; o vídeo não baixa nada antes do clique. A capa fica até o
 * primeiro quadro, para não piscar em preto.
 */
function Cartao({ depoimento, onTocar }: { depoimento: Depoimento; onTocar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const [estado, setEstado] = useState<Estado>("capa");
  const aberto = estado === "aberto";

  const assistir = () => {
    const v = video.current;
    if (!v) return;
    if (estado === "erro") v.load();
    setEstado("carregando");
    // Direto no clique: o iPhone só libera o som dentro do gesto do visitante.
    v.play().catch((erro: DOMException) => {
      // Interrompido porque outro vídeo começou: volta à capa, sem aviso.
      setEstado(erro.name === "AbortError" ? "capa" : "erro");
    });
  };

  return (
    <figure className="w-[72vw] max-w-72 shrink-0 snap-start md:w-auto md:max-w-none">
      <div className="relative aspect-9/16 overflow-hidden rounded-2xl bg-navy">
        <video
          ref={video}
          src={`${videoDoDepoimento(depoimento.id)}#t=${INICIO_DO_VIDEO}`}
          preload="none"
          playsInline
          controls={aberto}
          tabIndex={aberto ? 0 : -1}
          aria-label={`Depoimento de ${depoimento.nome}`}
          aria-hidden={!aberto}
          className="absolute inset-0 size-full object-cover"
          onPlay={onTocar}
          onPlaying={() => {
            const comFoco = document.activeElement === botao.current;
            setEstado("aberto");
            if (comFoco) requestAnimationFrame(() => video.current?.focus({ preventScroll: true }));
          }}
          onEnded={() => {
            if (video.current) video.current.currentTime = INICIO_DO_VIDEO;
            setEstado("capa");
          }}
        />
        {!aberto && (
          <button
            ref={botao}
            type="button"
            onClick={assistir}
            aria-label={`Assistir ao depoimento de ${depoimento.nome}, ${depoimento.duracao}`}
            aria-busy={estado === "carregando"}
            className="group absolute inset-0 cursor-pointer rounded-2xl focus-visible:-outline-offset-4 focus-visible:outline-gold"
          >
            <img
              src={capaDoDepoimento(depoimento.id)}
              alt=""
              width={540}
              height={960}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-linear-to-t from-navy-950/80 to-transparent p-4 pt-16 text-sm font-semibold text-white"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-navy transition-colors duration-200 group-hover:bg-gold-300">
                <Play className="ml-0.5 size-5 fill-current" />
              </span>
              {estado === "carregando" ? "Carregando..." : `Assistir · ${depoimento.duracao}`}
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-4">
        <span className="block text-xl leading-snug font-semibold">{depoimento.nome}</span>
        <span className="mt-0.5 block text-muted">{depoimento.profissao}</span>
        <span role="status" className="block text-sm text-gold-700">
          {estado === "erro" && "O vídeo não carregou. Toque nele para tentar de novo."}
        </span>
      </figcaption>
    </figure>
  );
}

export function Depoimentos() {
  const secao = useRef<HTMLElement>(null);

  /** Um vídeo toca por vez. */
  const pausarOutros = (id: string) => {
    secao.current?.querySelectorAll("video").forEach((v, i) => {
      if (DEPOIMENTOS[i].id !== id) v.pause();
    });
  };

  return (
    <section
      ref={secao}
      id="depoimentos"
      aria-labelledby="depoimentos-titulo"
      className="bg-stone py-16 md:py-24"
    >
      <div className="container-site lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:gap-16">
        <div>
          <h2 id="depoimentos-titulo" className="titulo max-w-[18ch] text-3xl md:text-[2.5rem]">
            Quem já planejou com a gente conta como foi
          </h2>
          <p className="mt-3 max-w-[52ch] text-muted">
            Clientes atendidos por Henrique Verardo, O&nbsp;Padre do Consórcio, fundador da Adamas
            Capital.
          </p>
        </div>
        {/* No celular a faixa desliza até a borda da tela. */}
        <div className="-mx-[1.375rem] mt-10 flex snap-x snap-mandatory scroll-px-[1.375rem] gap-4 overflow-x-auto px-[1.375rem] pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:mt-0">
          {DEPOIMENTOS.map((d) => (
            <Cartao key={d.id} depoimento={d} onTocar={() => pausarOutros(d.id)} />
          ))}
        </div>
      </div>
    </section>
  );
}
