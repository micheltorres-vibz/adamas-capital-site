import type { CSSProperties } from "react";
import { ArrowRight, Linkedin } from "lucide-react";

import { Rotulo } from "@/components/quem-somos/Rotulo";
import { botao } from "@/components/ui/botao";
import { larguraLogo } from "@/lib/logos";
import {
  COMPETENCIAS,
  FERRAMENTAS,
  FOTOS_HISTORIA,
  PARCEIROS,
  PERGUNTAS,
  SOCIOS,
  VALORES,
  srcPadrao,
  srcset,
  type Socio,
} from "@/lib/quem-somos";
import { cn } from "@/lib/utils";

const SIMBOLO_DOURADO = "/brand/adamas-capital-symbol-gold.svg";
const SIMBOLO_AZUL = "/brand/adamas-capital-symbol-navy.svg";
/** Largura ÷ altura do símbolo (viewBox 260,4 × 301,06). */
const PROPORCAO_SIMBOLO = 260.4 / 301.06;

/** Flor-de-lis como marca-d'água dentro do azul: decorativa, fora da leitura. */
function MarcaDagua({ className }: { className?: string }) {
  return (
    <img
      src={SIMBOLO_DOURADO}
      alt=""
      aria-hidden="true"
      width={260}
      height={301}
      decoding="async"
      className={cn("pointer-events-none absolute select-none", className)}
      style={{ aspectRatio: String(PROPORCAO_SIMBOLO) }}
    />
  );
}

/* 01 · Abertura ------------------------------------------------------------ */

export function Abertura() {
  return (
    <section
      aria-labelledby="quem-somos-titulo"
      className="container-site grid gap-x-16 gap-y-10 pt-10 pb-12 md:pt-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:pt-14 lg:pb-12"
    >
      <div>
        <Rotulo>Quem somos</Rotulo>
        <h1
          id="quem-somos-titulo"
          className="titulo mt-5 max-w-[15ch] text-[2.5rem] sm:text-[3.25rem] lg:text-[4rem] xl:text-[4.5rem]"
        >
          Grandes conquistas começam com boas decisões.
        </h1>
        <div className="mt-7 grid max-w-[58ch] gap-4 md:mt-9">
          <p className="text-[1.125rem] leading-relaxed md:text-[1.25rem]">
            A Adamas Capital nasceu para ajudar pessoas a realizar seus projetos, construir
            patrimônio e ampliar suas possibilidades financeiras.
          </p>
          <p className="text-[1.0625rem] text-muted">
            Reunimos experiência no mercado de consórcios e crédito, inteligência de dados,
            tecnologia e atendimento especializado para desenvolver estratégias que respeitam o
            momento de vida, os recursos e as ambições de cada cliente.
          </p>
        </div>
        <a href="/#caminhos" className={botao("azul", "mt-8 md:mt-10")}>
          Conheça nossas soluções <ArrowRight aria-hidden="true" />
        </a>
      </div>

      <div className="sobre-azul relative isolate flex min-h-[15rem] flex-col justify-end overflow-hidden rounded-2xl bg-navy p-7 text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.6)] sm:min-h-[17rem] md:p-9 lg:min-h-[21rem] lg:self-end">
        <MarcaDagua className="-top-10 -right-12 -z-10 w-[13rem] opacity-[0.14] sm:w-[15rem] lg:-top-6 lg:w-[17rem]" />
        <p className="titulo text-[1.75rem] text-pretty md:text-[2rem]">
          Porque cada conquista tem uma história.{" "}
          <span className="text-gold">E cada história merece uma estratégia própria.</span>
        </p>
      </div>
    </section>
  );
}

/* 03 · Nossa história ------------------------------------------------------ */

export function Historia() {
  const { hoje, vocacao } = FOTOS_HISTORIA;
  return (
    <section
      id="historia"
      aria-labelledby="historia-titulo"
      className="scroll-mt-6 border-y border-line bg-white"
    >
      {/*
       * No celular: título, fotos, texto. No desktop: fotos fixas à esquerda,
       * título e texto à direita.
       */}
      <div className="container-site grid gap-y-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-8 xl:gap-x-24">
        <div className="lg:col-start-2 lg:row-start-1">
          <Rotulo>Nossa história</Rotulo>
          <h2
            id="historia-titulo"
            className="titulo mt-5 max-w-[18ch] text-3xl md:text-[2.5rem] lg:text-[2.75rem]"
          >
            Uma história que começou com uma vocação para servir.
          </h2>
        </div>
        {/*
         * A foto de hoje manda; a de 2016 entra menor, sobreposta no canto, com moldura
         * branca. A folga embaixo do conjunto reserva a altura da foto menor.
         */}
        <div className="relative self-start pb-[calc(31%+2.5rem)] lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <figure>
            <img
              src={srcPadrao(hoje)}
              srcSet={srcset(hoje)}
              sizes="(min-width: 74rem) 34rem, (min-width: 64rem) 46vw, 100vw"
              alt={hoje.alt}
              width={1200}
              height={800}
              loading="lazy"
              decoding="async"
              className="aspect-[3/2] w-full rounded-lg bg-navy-950 object-cover"
            />
            <figcaption className="mt-3 pl-[44%] text-right text-[0.8125rem] leading-snug text-muted">
              {hoje.legenda}
            </figcaption>
          </figure>
          <figure className="absolute bottom-0 left-0 w-[38%]">
            <div className="rounded-lg bg-white p-1.5 sm:p-2">
              <img
                src={srcPadrao(vocacao)}
                srcSet={srcset(vocacao)}
                sizes="(min-width: 64rem) 13rem, 38vw"
                alt={vocacao.alt}
                width={412}
                height={786}
                loading="lazy"
                decoding="async"
                className="aspect-[3/4] w-full rounded-md bg-stone object-cover object-top"
              />
            </div>
            <figcaption className="mt-1.5 pl-1.5 text-[0.8125rem] leading-snug text-muted sm:pl-2">
              {vocacao.legenda}
            </figcaption>
          </figure>
        </div>

        <div className="lg:col-start-2 lg:row-start-2">
          <div className="grid max-w-[60ch] gap-5 text-[1.0625rem] leading-relaxed text-muted">
            <p>
              Antes de ingressar no mercado de consórcios, Henrique Verardo dedicou quase dez anos
              de sua vida à formação religiosa como irmão consagrado, período em que estudou
              filosofia e teologia e desenvolveu valores que até hoje orientam sua trajetória
              profissional.
            </p>
            <p>
              A disciplina, a escuta e o compromisso com as pessoas encontraram um novo propósito
              quando Henrique ingressou no mercado de consórcios.
            </p>
            <p>
              Ao longo dessa jornada, percebeu que muitas pessoas contratavam produtos financeiros
              sem compreender plenamente suas possibilidades, sem uma estratégia definida e,
              frequentemente, sem o acompanhamento necessário para tomar as decisões seguintes.
            </p>
            <p className="titulo my-4 border-l-[1.5px] border-gold-700 py-1 pl-5 text-[1.875rem] text-navy md:pl-7 md:text-[2.25rem]">
              Foi dessa percepção que nasceu a Adamas Capital.
            </p>
            <p>
              Conhecido como O Padre do Consórcio, Henrique construiu sua reputação ajudando pessoas
              a enxergar novas possibilidades de aquisição de bens, construção patrimonial e geração
              de renda por meio de operações planejadas.
            </p>
            <p>
              Hoje, essa experiência é a base de uma empresa que reúne profissionais de diferentes
              especialidades e investe continuamente em tecnologia para ampliar sua capacidade de
              análise, atendimento e acompanhamento.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 04 · Como trabalhamos ---------------------------------------------------- */

export function ComoTrabalhamos() {
  return (
    <section
      id="como-trabalhamos"
      aria-labelledby="como-trabalhamos-titulo"
      className="sobre-azul relative isolate scroll-mt-6 overflow-hidden bg-navy text-white"
    >
      <MarcaDagua className="-top-24 -right-40 -z-10 w-[26rem] opacity-[0.07] md:-right-28 md:w-[38rem]" />
      <div className="container-site py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <Rotulo sobreAzul>Como trabalhamos</Rotulo>
            <h2
              id="como-trabalhamos-titulo"
              className="titulo mt-5 max-w-[16ch] text-3xl md:text-[2.5rem] lg:text-[2.875rem]"
            >
              Experiência humana, potencializada pela tecnologia.
            </h2>
          </div>
          <div className="grid max-w-[60ch] gap-5 text-[1.0625rem] leading-relaxed text-mist lg:pt-11">
            <p>
              O mercado oferece inúmeras possibilidades de crédito, aquisição de bens e construção
              patrimonial. Identificar quais delas fazem sentido para cada pessoa exige
              conhecimento, capacidade de análise e acompanhamento constante.
            </p>
            <p>
              Por isso, investimos no desenvolvimento de tecnologias próprias, inteligência
              artificial e ferramentas de análise de mercado que apoiam o trabalho dos nossos
              especialistas.
            </p>
            <p>
              Essa estrutura nos permite avaliar diferentes possibilidades, comparar condições,
              simular cenários e desenvolver estratégias personalizadas.
            </p>
            <p className="mt-2 text-[1.1875rem] leading-snug font-medium text-white md:text-[1.3125rem]">
              E, principalmente, dedicar mais tempo ao que realmente importa. Entender nossos
              clientes e ajudá-los a tomar decisões bem fundamentadas.
            </p>
          </div>
        </div>

        <ol className="mt-14 grid border-t border-white/15 sm:grid-cols-2 md:mt-20">
          {COMPETENCIAS.map((competencia, indice) => (
            <li
              key={competencia.titulo}
              className={cn(
                "border-b border-white/15 py-8 sm:py-10",
                indice % 2 === 0 ? "sm:border-r sm:pr-8 lg:pr-14" : "sm:pl-8 lg:pl-14",
              )}
            >
              <span className="text-sm font-semibold text-gold tabular-nums">
                {String(indice + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-xl leading-snug font-semibold md:text-[1.375rem]">
                {competencia.titulo}
              </h3>
              <p className="mt-2.5 max-w-[46ch] text-mist">{competencia.texto}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 grid gap-4 md:mt-14 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
          <p className="text-[0.8125rem] font-semibold tracking-[0.08em] text-mist uppercase">
            Ferramentas da Adamas
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {FERRAMENTAS.map((ferramenta) => (
              <li key={ferramenta.href}>
                <a
                  href={ferramenta.href}
                  className="group flex items-center gap-4 rounded-xl border border-white/20 px-5 py-4 transition-colors duration-200 ease-out-expo hover:border-gold/70 hover:bg-white/5"
                >
                  <span>
                    <span className="block font-semibold">{ferramenta.rotulo}</span>
                    <span className="mt-0.5 block text-[0.875rem] leading-snug text-mist">
                      {ferramenta.descricao}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="ml-auto size-5 shrink-0 text-gold transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* 05 · Liderança ----------------------------------------------------------- */

function Retrato({ socio }: { socio: Socio }) {
  const { foto } = socio;
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-navy-950">
      {foto ? (
        <img
          src={srcPadrao(foto)}
          srcSet={srcset(foto)}
          sizes="(min-width: 74rem) 33rem, (min-width: 48rem) 45vw, 100vw"
          alt={foto.alt}
          width={800}
          height={1000}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        // Enquanto a foto não chega: o símbolo da marca, sem rosto genérico.
        <div className="flex size-full items-center justify-center bg-stone">
          <img
            src={SIMBOLO_AZUL}
            alt=""
            aria-hidden="true"
            width={260}
            height={301}
            className="w-1/4 opacity-25"
          />
        </div>
      )}
    </div>
  );
}

export function Lideranca() {
  return (
    <section
      id="lideranca"
      aria-labelledby="lideranca-titulo"
      className="container-site scroll-mt-6 py-16 md:py-24"
    >
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
        <div>
          <Rotulo>Nossa liderança</Rotulo>
          <h2
            id="lideranca-titulo"
            className="titulo mt-5 text-3xl md:text-[2.5rem] lg:text-[2.875rem]"
          >
            À frente da Adamas Capital.
          </h2>
        </div>
        <p className="max-w-[46ch] text-[1.0625rem] text-muted">
          Experiências complementares que conectam conhecimento do mercado financeiro, estratégia de
          negócios, inovação e tecnologia.
        </p>
      </div>

      <div className="mt-12 grid gap-16 md:mt-16 md:grid-cols-2 md:gap-10 lg:gap-16">
        {SOCIOS.map((socio) => (
          <article key={socio.id} aria-labelledby={`${socio.id}-nome`}>
            <Retrato socio={socio} />
            <h3 id={`${socio.id}-nome`} className="titulo mt-7 text-[2rem] md:text-[2.25rem]">
              {socio.nome}
            </h3>
            <p className="mt-2 text-[0.9375rem] leading-snug">
              <span className="font-semibold text-gold-700">{socio.cargo}</span>
              <span aria-hidden="true" className="mx-2 text-line">
                |
              </span>
              <span className="font-medium">{socio.area}</span>
            </p>
            <div className="mt-5 grid max-w-[58ch] gap-3.5 text-muted">
              {socio.bio.map((paragrafo) => (
                <p key={paragrafo.slice(0, 24)}>{paragrafo}</p>
              ))}
            </div>
            {socio.linkedin ? (
              <a
                href={socio.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 py-2 text-[0.9375rem] font-semibold underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px] hover:decoration-navy"
              >
                <Linkedin aria-hidden="true" className="size-4 text-gold-700" />
                LinkedIn
                <span className="sr-only">de {socio.nome} (abre em nova aba)</span>
              </a>
            ) : null}
          </article>
        ))}
      </div>

      <div className="mt-16 grid gap-4 border-t-[1.5px] border-navy pt-8 md:mt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <h3 className="titulo max-w-[20ch] text-[1.875rem] md:text-[2.125rem]">
          Proximidade de quem entende e participa das decisões.
        </h3>
        <p className="max-w-[56ch] text-[1.0625rem] text-muted lg:pt-1">
          Na Adamas Capital, nossos sócios participam diretamente da construção das estratégias e do
          desenvolvimento das soluções oferecidas aos clientes. Uma atuação que aproxima
          experiência, responsabilidade e capacidade de decisão.
        </p>
      </div>
    </section>
  );
}

/* 06 · Parcerias ----------------------------------------------------------- */

const COLUNAS_LOGOS = 3;

export function Parcerias() {
  // Sem instituições confirmadas, a seção não aparece.
  if (PARCEIROS.length === 0) return null;
  const vazias = (COLUNAS_LOGOS - (PARCEIROS.length % COLUNAS_LOGOS)) % COLUNAS_LOGOS;

  return (
    <section
      id="parcerias"
      aria-labelledby="parcerias-titulo"
      className="scroll-mt-6 border-y border-line bg-white"
    >
      <div className="container-site grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <Rotulo>Nossas parcerias</Rotulo>
          <h2 id="parcerias-titulo" className="titulo mt-5 max-w-[18ch] text-3xl md:text-[2.5rem]">
            Conectados a importantes instituições do mercado financeiro.
          </h2>
          <p className="mt-5 max-w-[44ch] text-[1.0625rem] text-muted">
            Trabalhamos com diferentes instituições e administradoras para ampliar as possibilidades
            de escolha e identificar soluções adequadas aos objetivos de cada cliente.
          </p>
        </div>

        {/* Grade fixa, sem movimento: filetes só entre as marcas, nunca molduras. */}
        <ul className="grid grid-cols-3 gap-px self-center overflow-hidden bg-line [--escala-logo:0.56] sm:[--escala-logo:0.78] lg:[--escala-logo:0.82]">
          {PARCEIROS.map((parceiro) => (
            <li
              key={parceiro.id}
              className="flex aspect-[3/2] items-center justify-center bg-white p-3 sm:aspect-[16/9] sm:p-5"
            >
              <img
                src={`/administradoras/${parceiro.id}.svg`}
                alt={parceiro.nome}
                title={parceiro.nome}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="h-auto max-w-full select-none"
                style={
                  {
                    width: larguraLogo(parceiro.proporcao, parceiro.peso),
                    aspectRatio: String(parceiro.proporcao),
                  } as CSSProperties
                }
              />
            </li>
          ))}
          {Array.from({ length: vazias }, (_, i) => (
            <li key={`vazia-${i}`} aria-hidden="true" className="bg-white" />
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 07 · Valores ------------------------------------------------------------- */

export function Valores() {
  return (
    <section
      id="valores"
      aria-labelledby="valores-titulo"
      className="container-site scroll-mt-6 py-16 md:py-28"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div className="self-start lg:sticky lg:top-8">
          <Rotulo>O que nos orienta</Rotulo>
          <h2
            id="valores-titulo"
            className="titulo mt-5 max-w-[17ch] text-3xl md:text-[2.5rem] lg:text-[2.75rem]"
          >
            As decisões que tomamos hoje ajudam a construir o futuro que desejamos.
          </h2>
          <p className="mt-5 max-w-[40ch] text-[1.0625rem] text-muted">
            É com essa responsabilidade que conduzimos cada relacionamento na Adamas Capital.
          </p>
        </div>

        <dl className="border-b border-line">
          {VALORES.map((valor) => (
            <div
              key={valor.titulo}
              className="grid gap-2 border-t border-line py-8 sm:grid-cols-[16rem_1fr] sm:gap-8 md:py-10"
            >
              <dt className="titulo text-[1.875rem]">{valor.titulo}</dt>
              <dd className="text-[1.0625rem] leading-relaxed text-muted sm:pt-1.5">
                {valor.texto}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* 07b · Perguntas frequentes -------------------------------------------- */

/**
 * Respostas diretas às perguntas mais comuns sobre a empresa, sempre visíveis (nada
 * recolhido): é o trecho que buscadores e assistentes de IA conseguem citar sozinho.
 * O mesmo texto vai para o FAQPage da rota.
 */
export function Perguntas() {
  return (
    <section
      id="perguntas"
      aria-labelledby="perguntas-titulo"
      className="container-site scroll-mt-6 pb-16 md:pb-28"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
        <div className="self-start lg:sticky lg:top-8">
          <Rotulo>Perguntas frequentes</Rotulo>
          <h2
            id="perguntas-titulo"
            className="titulo mt-5 max-w-[17ch] text-3xl md:text-[2.5rem] lg:text-[2.75rem]"
          >
            A Adamas Capital em perguntas e respostas.
          </h2>
        </div>

        <div className="border-b border-line">
          {PERGUNTAS.map((item) => (
            <div key={item.pergunta} className="border-t border-line py-7 md:py-8">
              <h3 className="text-[1.1875rem] font-semibold md:text-xl">{item.pergunta}</h3>
              <p className="mt-3 max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted">
                {item.resposta}
              </p>
              {item.link ? (
                <p className="mt-3 text-[0.9375rem]">
                  <a
                    href={item.link.href}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
                  >
                    {item.link.rotulo} <ArrowRight aria-hidden="true" className="size-4" />
                  </a>
                </p>
              ) : null}
            </div>
          ))}
          <p className="border-t border-line py-7 text-[0.9375rem]">
            <a
              href="/perguntas-frequentes"
              className="inline-flex items-center gap-1.5 font-medium underline decoration-gold-700 decoration-[1.5px] underline-offset-[6px]"
            >
              Mais perguntas sobre consórcio <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

/* 08 · Propósito ----------------------------------------------------------- */

/** Em telas de 375px o texto do botão principal cabe numa linha só assim. */
const BOTAO_ESTREITO = "max-sm:gap-2 max-sm:px-4 max-sm:text-[0.875rem]";

export function Proposito() {
  return (
    <section aria-labelledby="proposito-titulo" className="container-site pb-16 md:pb-24">
      <div className="sobre-azul rounded-2xl bg-navy px-6 py-12 text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.6)] sm:px-10 md:py-16 lg:px-16 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          <div>
            <Rotulo sobreAzul>Nosso propósito</Rotulo>
            <h2
              id="proposito-titulo"
              className="titulo mt-5 max-w-[17ch] text-[2.25rem] sm:text-[2.75rem] lg:text-[3.25rem]"
            >
              Ajudar pessoas a construir um patrimônio que faça sentido para suas vidas.
            </h2>
          </div>
          <div className="lg:pt-11">
            <div className="grid max-w-[52ch] gap-4 text-[1.0625rem] leading-relaxed text-mist">
              <p>Para algumas pessoas, isso significa conquistar a casa própria.</p>
              <p>
                Para outras, adquirir o primeiro imóvel de renda, ampliar o patrimônio da família,
                viabilizar um projeto empresarial ou preparar uma aposentadoria mais confortável.
              </p>
              <p className="font-medium text-white">
                Cada uma dessas conquistas começa com uma decisão.
              </p>
              <p>
                Nosso trabalho é ajudar você a tomar as melhores decisões possíveis ao longo desse
                caminho.
              </p>
            </div>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a href="/#simulador" className={botao("dourado", BOTAO_ESTREITO)}>
                Planejar minha próxima conquista <ArrowRight aria-hidden="true" />
              </a>
              <a href="#contato" className={botao("contornoClaro", BOTAO_ESTREITO)}>
                Falar com um especialista
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
