import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Bike,
  Car,
  Check,
  House,
  LayoutGrid,
  LoaderCircle,
  Minus,
  Plus,
  type LucideIcon,
} from "lucide-react";

import { botao } from "@/components/ui/botao";
import { CATEGORIAS, formatarPercentual, formatarValor } from "@/lib/conteudo";
import {
  CHAVE_SESSAO_LEAD,
  ENDPOINT_SIMULACAO,
  type FiltroSimulacao,
  type LeadDaSessao,
} from "@/lib/leads/simulacao";
import { mascararWhatsapp, nomeValido, whatsappValido } from "@/lib/leads/whatsapp";
import {
  CREDITO_MAXIMO,
  ESCALAS,
  formatarCompacto,
  formatarDigitado,
  formatarNaFrase,
  lerValorDigitado,
  limitesDaEscala,
  paradasDaEscala,
  posicaoMaisProxima,
} from "@/lib/mercado/escalas";
import type { Observacao, RadarPublico, SegmentoId } from "@/lib/mercado/radar";
import { consultarRadar } from "@/lib/mercado/radar.functions";
import { enviarEvento } from "@/lib/gtm";
import { capturarRastreamento } from "@/lib/rastreamento";
import { cn } from "@/lib/utils";

type Principal = "imoveis" | "automoveis" | "motocicletas" | "outros";

const PRINCIPAIS: ReadonlyArray<{ id: Principal; nome: string; Icone: LucideIcon }> = [
  { id: "imoveis", nome: "Imóveis", Icone: House },
  { id: "automoveis", nome: "Carros", Icone: Car },
  { id: "motocicletas", nome: "Motos", Icone: Bike },
  { id: "outros", nome: "Outros", Icone: LayoutGrid },
];

const OUTRAS = CATEGORIAS.filter((c) => c.grupo === "outros");
const nomeDe = (id: SegmentoId) => CATEGORIAS.find((c) => c.id === id)?.nome ?? "";
const principalDe = (id: SegmentoId): Principal =>
  OUTRAS.some((c) => c.id === id) ? "outros" : (id as Principal);

/** "grupos novos de consórcio imobiliário". */
const DO_SEGMENTO: Record<SegmentoId, string> = {
  imoveis: "de consórcio imobiliário",
  automoveis: "de consórcio de automóveis",
  motocicletas: "de consórcio de motos",
  pesados: "de consórcio de veículos pesados",
  servicos: "de consórcio de serviços",
  "outros-bens": "de consórcio de outros bens",
};

/** Ao escolher "Outros", a simulação começa por "Outros bens", a categoria de nome mais próximo. */
const OUTROS_INICIAL: SegmentoId = "outros-bens";

/** Dígitos além disto não cabem em nenhum pedido; evita números absurdos no campo. */
const DIGITOS_MAXIMOS = 10;

/** O número diminui conforme cresce, para caber inteiro no campo até no celular. */
function tamanhoDoValor(texto: string) {
  if (texto.length <= 7) return "text-[2.125rem] sm:text-[2.375rem]";
  if (texto.length <= 9) return "text-[1.875rem] sm:text-[2.25rem]";
  if (texto.length <= 10) return "text-[1.625rem] sm:text-[2rem]";
  return "text-[1.3125rem] sm:text-[1.75rem]";
}

const duasCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Frase de cada observação: só o que os números da consulta mostram. */
function textoDaObservacao(o: Observacao): string {
  switch (o.tipo) {
    case "taxa":
      return `Taxa de administração a partir de ${formatarPercentual(o.menor)}, abaixo da média de ${formatarPercentual(o.media)} dos grupos analisados.`;
    case "contemplacoes":
      return `Histórico de contemplações acima da média: ${duasCasas.format(o.maior)}% das cotas por mês em 12 meses, contra ${duasCasas.format(o.media)}% dos grupos analisados.`;
    case "prazos":
      return `Opções com prazos de ${o.menor} a ${o.maior} meses.`;
  }
}

/** Resultado da etapa 2: a consulta do radar ou, acima do teto do motor, a estruturação direta. */
type Consulta = { estado: "acima-do-limite" } | RadarPublico;

type Etapa =
  | { nome: "configurar" }
  | { nome: "resultado"; consulta: Consulta; filtro: FiltroSimulacao; ref: string }
  | { nome: "recebido"; primeiroNome: string; whatsapp: string; estruturacao: boolean };

const FASE_PADRAO = "novos" as const;
const ORDEM_PADRAO = "taxa" as const;

/**
 * Simulação de consórcio da primeira dobra, em três etapas no mesmo cartão:
 * 1. categoria e valor, sem dado pessoal;
 * 2. o motor do radar consulta os grupos e o visitante informa nome e WhatsApp;
 * 3. com o lead registrado, os resultados abrem no Radar de Grupos.
 * Não calcula nada: números e observações vêm da consulta ao sistema interno.
 */
export function SimuladorConsorcio() {
  const id = useId();
  const navigate = useNavigate();

  // Etapa 1: preservada ao voltar de qualquer etapa.
  const [segmento, setSegmento] = useState<SegmentoId>("imoveis");
  const [valor, setValor] = useState<number | null>(ESCALAS.imoveis.padrao);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erroValor, setErroValor] = useState(false);
  const [consultando, setConsultando] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>({ nome: "configurar" });

  // Etapa 2: o contato só sai do navegador no envio explícito.
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [errosContato, setErrosContato] = useState<{ nome?: string; whatsapp?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [falhaEnvio, setFalhaEnvio] = useState<string | null>(null);
  const envioEmCurso = useRef(false);

  const escala = ESCALAS[segmento];
  const paradas = useMemo(() => paradasDaEscala(escala), [escala]);
  const limites = limitesDaEscala(escala);
  const posicao = posicaoMaisProxima(paradas, valor ?? escala.padrao);
  const principal = principalDe(segmento);
  const texto = valor === null ? "" : formatarDigitado(valor);

  // UTMs e cliques de anúncio ficam guardados desde a chegada, para o lead que converte depois.
  useEffect(() => void capturarRastreamento(), []);

  // Altura acompanha o conteúdo com transição, sem salto entre as etapas.
  const conteudoRef = useRef<HTMLDivElement>(null);
  const [altura, setAltura] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = conteudoRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(() => setAltura(el.offsetHeight));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  // O foco acompanha a troca de etapa, para teclado e leitor de tela.
  const tituloEtapaRef = useRef<HTMLHeadingElement>(null);
  const valorRef = useRef<HTMLInputElement>(null);
  const trocou = useRef(false);
  useEffect(() => {
    if (!trocou.current) return;
    const alvo = etapa.nome === "configurar" ? valorRef.current : tituloEtapaRef.current;
    alvo?.focus({ preventScroll: true });
    alvo?.closest("form, section")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [etapa]);

  function irPara(nova: Etapa) {
    trocou.current = true;
    setEtapa(nova);
  }

  function definirValor(novo: number | null) {
    setValor(novo);
    setErroValor(false);
    setAviso(null);
  }

  function escolher(novo: SegmentoId) {
    if (novo === segmento) return;
    setSegmento(novo);
    setErroValor(false);
    const { min, max } = limitesDaEscala(ESCALAS[novo]);
    // Um valor que não faz sentido para a nova categoria não segue calado.
    if (valor === null || valor < min || valor > max) {
      const padrao = ESCALAS[novo].padrao;
      setValor(padrao);
      setAviso(
        `Ajustamos o valor para ${formatarValor(padrao)}, uma referência para ${nomeDe(novo).toLowerCase()}. Altere se quiser.`,
      );
    } else {
      setAviso(null);
    }
  }

  function passo(direcao: -1 | 1) {
    const atual = valor ?? escala.padrao;
    const proximo =
      direcao === 1
        ? paradas.find((v) => v > atual)
        : [...paradas].reverse().find((v) => v < atual);
    if (proximo !== undefined) definirValor(proximo);
  }

  async function simular(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (consultando) return;
    if (valor === null || valor <= 0) return setErroValor(true);
    setFalhaEnvio(null);
    setErrosContato({});
    await consultar({ segmento, credito: valor, fase: FASE_PADRAO, ordem: ORDEM_PADRAO });
  }

  /** Etapa 2: a consulta real ao motor do radar, sem espera artificial. */
  async function consultar(filtro: FiltroSimulacao) {
    // Acima do teto do motor nenhuma cota única atende: vai direto à estruturação.
    if (filtro.credito > CREDITO_MAXIMO) {
      irPara({
        nome: "resultado",
        consulta: { estado: "acima-do-limite" },
        filtro,
        ref: crypto.randomUUID(),
      });
      return;
    }
    setConsultando(true);
    let consulta: Consulta;
    try {
      consulta = await consultarRadar({ data: filtro });
    } catch {
      const { min, max } = limitesDaEscala(ESCALAS[filtro.segmento]);
      consulta = {
        estado: "indisponivel",
        segmento: filtro.segmento,
        fase: filtro.fase,
        ordem: filtro.ordem,
        credito: filtro.credito,
        faixa: { min, max, passo: 1 },
        total: 0,
        dataBase: null,
        condicoes: [],
        observacoes: [],
      };
    } finally {
      setConsultando(false);
    }
    irPara({ nome: "resultado", consulta, filtro, ref: crypto.randomUUID() });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (etapa.nome !== "resultado" || envioEmCurso.current) return;
    const erros = {
      nome: nomeValido(nome) ? undefined : "Informe nome e sobrenome.",
      whatsapp: whatsappValido(whatsapp) ? undefined : "Informe o WhatsApp com DDD.",
    };
    setErrosContato(erros);
    if (erros.nome || erros.whatsapp) {
      document.getElementById(`${id}-${erros.nome ? "nome" : "whatsapp"}`)?.focus();
      return;
    }

    envioEmCurso.current = true;
    setEnviando(true);
    setFalhaEnvio(null);
    try {
      const resposta = await fetch(ENDPOINT_SIMULACAO, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ref: etapa.ref,
          nome: nome.trim(),
          whatsapp: whatsapp.trim(),
          filtro: etapa.filtro,
          rastreamento: capturarRastreamento(),
        }),
        keepalive: true,
      });
      if (!resposta.ok) {
        setFalhaEnvio(
          resposta.status === 429
            ? "Muitos envios em pouco tempo. Aguarde alguns minutos e tente de novo."
            : "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo em instantes.",
        );
        return;
      }
      // Envio repetido da mesma simulação: o servidor devolve a referência que já existia.
      const { ref } = (await resposta.json().catch(() => ({}))) as { ref?: string };
      const referencia = ref ?? etapa.ref;
      enviarEvento("generate_lead", {
        formulario: "simulacao",
        segmento: etapa.filtro.segmento,
        credito: etapa.filtro.credito,
        resultado: etapa.consulta.estado,
      });
      const primeiroNome = nome.trim().split(/\s+/)[0];
      try {
        const lead: LeadDaSessao = { ref: referencia, primeiroNome };
        sessionStorage.setItem(CHAVE_SESSAO_LEAD, JSON.stringify(lead));
      } catch {
        /* sem armazenamento: o radar só volta a pedir o contato */
      }

      if (etapa.consulta.estado === "resultados") {
        await navigate({
          to: "/radar-de-grupos",
          search: { ...etapa.filtro, origem: "home", ref: referencia },
          hash: "resultados",
        });
        return;
      }
      irPara({
        nome: "recebido",
        primeiroNome,
        whatsapp: whatsapp.trim(),
        estruturacao:
          etapa.consulta.estado === "estruturar" || etapa.consulta.estado === "acima-do-limite",
      });
    } catch {
      setFalhaEnvio(
        "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo em instantes.",
      );
    } finally {
      envioEmCurso.current = false;
      setEnviando(false);
    }
  }

  const foraDaEscala =
    valor !== null &&
    valor > 0 &&
    valor <= CREDITO_MAXIMO &&
    (valor > limites.max || valor < limites.min);
  const ajuda = erroValor
    ? "Informe o valor do crédito que você procura."
    : aviso
      ? aviso
      : foraDaEscala
        ? `${valor > limites.max ? "Acima" : "Abaixo"} da escala do controle: a simulação usa o valor digitado.`
        : null;

  return (
    <div
      className="sobre-azul overflow-hidden rounded-2xl bg-navy text-white shadow-[0_34px_50px_-30px_rgb(17_27_52/0.6)] transition-[height] duration-300 ease-out-expo motion-reduce:transition-none"
      style={altura === null ? undefined : { height: altura }}
    >
      <div ref={conteudoRef} className="p-6 sm:p-7">
        {etapa.nome === "configurar" ? (
          <form
            key="configurar"
            onSubmit={simular}
            noValidate
            aria-labelledby={`${id}-titulo`}
            aria-busy={consultando || undefined}
            className={cn(trocou.current && "motion-safe:animate-surgir")}
          >
            <h2 id={`${id}-titulo`} className="titulo text-[clamp(1.625rem,7.4vw,2rem)]">
              Simule seu consórcio
            </h2>

            <fieldset className="mt-5" disabled={consultando}>
              <legend className="sr-only">Categoria</legend>
              <div className="grid grid-cols-4 gap-2">
                {PRINCIPAIS.map(({ id: opcao, nome: rotulo, Icone }) => {
                  const ativa = principal === opcao;
                  return (
                    <button
                      key={opcao}
                      type="button"
                      aria-pressed={ativa}
                      onClick={() => escolher(opcao === "outros" ? OUTROS_INICIAL : opcao)}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-[1.5px] px-1 pt-3 pb-2.5 text-[0.875rem] leading-none font-semibold transition-colors duration-200 ease-out-expo",
                        ativa
                          ? "border-gold bg-gold text-navy"
                          : "border-white/20 text-white hover:border-white/50 hover:bg-white/5",
                      )}
                    >
                      <Icone aria-hidden="true" strokeWidth={1.75} className="size-5" />
                      {rotulo}
                    </button>
                  );
                })}
              </div>

              {principal === "outros" ? (
                <div
                  role="group"
                  aria-label="Outras categorias"
                  className="mt-3 flex flex-wrap gap-2"
                >
                  {OUTRAS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={segmento === c.id}
                      onClick={() => escolher(c.id)}
                      className={cn(
                        "cursor-pointer rounded-full border-[1.5px] px-3.5 py-2 text-[0.8125rem] leading-none font-semibold transition-colors duration-200 ease-out-expo",
                        segmento === c.id
                          ? "border-white bg-white text-navy"
                          : "border-white/20 text-white hover:border-white/50",
                      )}
                    >
                      {c.nome}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-6">
                <label htmlFor={`${id}-valor`} className="text-sm font-medium text-mist">
                  Valor do crédito
                </label>
                <div
                  className={cn(
                    "mt-1 flex items-center gap-2 border-b-[1.5px] pb-1.5 transition-colors duration-200",
                    erroValor ? "border-gold-300" : "border-white/25 focus-within:border-gold",
                  )}
                >
                  <span aria-hidden="true" className="text-2xl font-semibold text-mist">
                    R$
                  </span>
                  <input
                    ref={valorRef}
                    id={`${id}-valor`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    enterKeyHint="go"
                    value={texto}
                    onChange={(e) => {
                      const digitado = lerValorDigitado(e.target.value);
                      definirValor(
                        digitado === null
                          ? null
                          : Number(String(digitado).slice(0, DIGITOS_MAXIMOS)),
                      );
                    }}
                    aria-invalid={erroValor || undefined}
                    aria-describedby={`${id}-ajuda`}
                    className={cn(
                      "h-12 w-full min-w-0 bg-transparent leading-none font-semibold tracking-[-0.01em] tabular-nums focus:outline-none focus-visible:outline-none",
                      tamanhoDoValor(texto),
                    )}
                  />
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => passo(-1)}
                      disabled={valor !== null && valor <= paradas[0]}
                      aria-label="Diminuir valor"
                      className="grid size-10 cursor-pointer place-items-center rounded-full border-[1.5px] border-white/25 transition-colors duration-200 hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus aria-hidden="true" className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => passo(1)}
                      disabled={valor !== null && valor >= paradas[paradas.length - 1]}
                      aria-label="Aumentar valor"
                      className="grid size-10 cursor-pointer place-items-center rounded-full border-[1.5px] border-white/25 transition-colors duration-200 hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={paradas.length - 1}
                  step={1}
                  value={posicao}
                  onChange={(e) => definirValor(paradas[Number(e.target.value)])}
                  aria-label="Ajustar valor do crédito"
                  aria-valuetext={valor === null ? "sem valor" : formatarValor(valor)}
                  className="mt-4 h-6 w-full"
                />
                <div aria-hidden="true" className="mt-0.5 flex justify-between text-xs text-mist">
                  <span>{formatarCompacto(limites.min)}</span>
                  <span>{formatarCompacto(limites.max)}+</span>
                </div>

                <p
                  id={`${id}-ajuda`}
                  aria-live="polite"
                  className={cn(
                    "text-[0.8125rem]",
                    ajuda && "mt-3",
                    erroValor ? "text-gold-300" : "text-mist",
                  )}
                >
                  {ajuda}
                </p>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={consultando}
              className={botao("dourado", "mt-5 w-full py-4 text-base")}
            >
              {consultando ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                  Analisando grupos de consórcio...
                </>
              ) : (
                <>
                  Simular agora <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
            <p className="mt-3 text-center text-[0.8125rem] text-mist">
              Simulação gratuita e sem compromisso.
            </p>
          </form>
        ) : etapa.nome === "resultado" ? (
          <form
            key={etapa.ref}
            onSubmit={enviar}
            noValidate
            aria-labelledby={`${id}-etapa`}
            aria-busy={enviando || undefined}
            className="motion-safe:animate-surgir"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3 text-[0.8125rem]">
              <p className="min-w-0 truncate text-mist">
                {nomeDe(etapa.filtro.segmento)} ·{" "}
                <span className="font-semibold text-white tabular-nums">
                  {formatarValor(etapa.filtro.credito)}
                </span>
              </p>
              <button
                type="button"
                onClick={() => irPara({ nome: "configurar" })}
                className="shrink-0 cursor-pointer font-semibold underline decoration-gold decoration-[1.5px] underline-offset-4 hover:decoration-white"
              >
                Alterar simulação
              </button>
            </div>

            <Apresentacao
              consulta={etapa.consulta}
              filtro={etapa.filtro}
              tituloId={`${id}-etapa`}
              tituloRef={tituloEtapaRef}
              consultando={consultando}
              onTentarDeNovo={() => void consultar(etapa.filtro)}
            />

            <fieldset className="mt-4" disabled={enviando}>
              <legend className="text-[0.875rem] font-medium">
                Informe seus dados para consultar as condições.
              </legend>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                <Campo
                  id={`${id}-nome`}
                  rotulo="Seu nome"
                  erro={errosContato.nome}
                  value={nome}
                  onChange={(v) => {
                    setNome(v);
                    if (errosContato.nome) setErrosContato((e) => ({ ...e, nome: undefined }));
                  }}
                  autoComplete="name"
                  enterKeyHint="next"
                />
                <Campo
                  id={`${id}-whatsapp`}
                  rotulo="Seu WhatsApp"
                  erro={errosContato.whatsapp}
                  value={whatsapp}
                  onChange={(v) => {
                    setWhatsapp(mascararWhatsapp(v));
                    if (errosContato.whatsapp) {
                      setErrosContato((e) => ({ ...e, whatsapp: undefined }));
                    }
                  }}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder="(00) 00000-0000"
                  enterKeyHint="send"
                />
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={enviando}
              className={botao("dourado", "mt-4 w-full py-3.5 text-base")}
            >
              {enviando ? (
                <>
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  {textoDoBotao(etapa.consulta)} <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
            <p role="alert" className={cn("text-[0.8125rem] text-gold-300", falhaEnvio && "mt-3")}>
              {falhaEnvio}
            </p>
            <p className="mt-2.5 text-center text-xs leading-relaxed text-mist">
              Ao continuar, você concorda em receber contato da Adamas Capital sobre esta simulação.
              Veja a nossa{" "}
              <a
                href="/politica-de-privacidade"
                className="text-white underline decoration-gold decoration-[1.5px] underline-offset-4"
              >
                Política de Privacidade
              </a>
              .
            </p>
          </form>
        ) : (
          <section
            key="recebido"
            aria-labelledby={`${id}-etapa`}
            className="motion-safe:animate-surgir"
          >
            <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-gold">
              <Check aria-hidden="true" className="size-4" />
              Pedido recebido
            </p>
            <h2
              ref={tituloEtapaRef}
              id={`${id}-etapa`}
              tabIndex={-1}
              className="titulo mt-3 text-[clamp(1.5rem,6.4vw,1.875rem)] outline-none"
            >
              Obrigado, {etapa.primeiroNome}.
            </h2>
            <p className="mt-3 text-[0.9375rem] text-mist">
              {etapa.estruturacao
                ? "Um especialista da Adamas Capital vai analisar o seu projeto e falar com você"
                : "Um especialista da Adamas Capital vai consultar as condições e falar com você"}{" "}
              pelo WhatsApp <span className="font-semibold text-white">{etapa.whatsapp}</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                setNome("");
                setWhatsapp("");
                irPara({ nome: "configurar" });
              }}
              className={botao("contornoClaro", "mt-6 w-full")}
            >
              Fazer outra simulação
            </button>
          </section>
        )}
      </div>
    </div>
  );
}

function textoDoBotao(consulta: Consulta) {
  switch (consulta.estado) {
    case "resultados":
      return "Ver minha simulação";
    case "estruturar":
    case "acima-do-limite":
      return "Quero uma análise personalizada";
    default:
      return "Quero falar com um especialista";
  }
}

type ApresentacaoProps = {
  consulta: Consulta;
  filtro: FiltroSimulacao;
  tituloId: string;
  tituloRef: React.RefObject<HTMLHeadingElement | null>;
  consultando: boolean;
  onTentarDeNovo: () => void;
};

/** O que a consulta encontrou, com os números dela e nada além. */
function Apresentacao({
  consulta,
  filtro,
  tituloId,
  tituloRef,
  consultando,
  onTentarDeNovo,
}: ApresentacaoProps) {
  const valorNaFrase = formatarNaFrase(filtro.credito, formatarValor);
  const titulo = (texto: string) => (
    <h2
      ref={tituloRef}
      id={tituloId}
      tabIndex={-1}
      className="titulo mt-4 text-[clamp(1.375rem,6vw,1.625rem)] outline-none"
    >
      {texto}
    </h2>
  );
  const apoio = (texto: ReactNode) => (
    <p className="mt-1.5 text-[0.875rem] leading-snug text-mist">{texto}</p>
  );

  if (consulta.estado === "estruturar" || consulta.estado === "acima-do-limite") {
    return (
      <>
        {titulo("Uma estratégia para o seu projeto.")}
        {apoio(
          `Para uma aquisição de ${valorNaFrase}, podemos avaliar a combinação de diferentes cartas de crédito, considerando prazos, custos e sua capacidade financeira.`,
        )}
      </>
    );
  }

  if (consulta.estado === "indisponivel") {
    return (
      <>
        {titulo("Não conseguimos consultar os grupos agora.")}
        {apoio(
          `Os dados de mercado estão temporariamente indisponíveis. Deixe seu contato e um especialista consulta as condições para ${nomeDe(filtro.segmento).toLowerCase()} de ${valorNaFrase}.`,
        )}
        <button
          type="button"
          onClick={onTentarDeNovo}
          disabled={consultando}
          className="mt-3 inline-flex cursor-pointer items-center gap-2 text-[0.875rem] font-semibold underline decoration-gold decoration-[1.5px] underline-offset-4 hover:decoration-white disabled:cursor-wait disabled:opacity-60"
        >
          {consultando ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Analisando grupos de consórcio...
            </>
          ) : (
            "Tentar a consulta de novo"
          )}
        </button>
      </>
    );
  }

  const novos = consulta.fase === "novos";
  if (consulta.estado === "sem-ofertas" || consulta.condicoes.length === 0) {
    return (
      <>
        {titulo("Não encontramos grupos para esse valor.")}
        {apoio(
          `Nenhum grupo${novos ? " novo" : ""} ${DO_SEGMENTO[filtro.segmento]} analisado atende a uma aquisição de ${valorNaFrase}. Altere a simulação ou deixe seu contato para um especialista procurar alternativas.`,
        )}
      </>
    );
  }

  const opcoes = consulta.condicoes.length;
  const grupos = consulta.total;
  return (
    <>
      {titulo(`Encontramos ${opcoes} ${opcoes === 1 ? "opção" : "opções"} para você.`)}
      {apoio(
        `Analisamos ${grupos} ${grupos === 1 ? `grupo${novos ? " novo" : ""}` : `grupos${novos ? " novos" : ""}`} ${DO_SEGMENTO[filtro.segmento]} para uma aquisição de ${valorNaFrase}.`,
      )}
      {consulta.observacoes.length > 0 ? (
        <ul className="mt-3.5 grid gap-2 text-[0.8125rem] leading-snug">
          {consulta.observacoes.slice(0, 3).map((o) => (
            <li key={o.tipo} className="flex gap-2.5">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gold" />
              <span>{textoDaObservacao(o)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

type CampoProps = {
  id: string;
  rotulo: string;
  erro?: string;
  value: string;
  onChange: (valor: string) => void;
} & Pick<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "autoComplete" | "placeholder" | "enterKeyHint"
>;

function Campo({ id, rotulo, erro, value, onChange, type = "text", ...resto }: CampoProps) {
  return (
    <div>
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-mist">
        {rotulo}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={cn(
          "mt-1 h-11 w-full rounded-lg border-[1.5px] bg-white/[0.06] px-3.5 text-base text-white placeholder:text-white/40 transition-colors duration-200 focus:outline-none focus-visible:border-gold",
          erro ? "border-gold-300" : "border-white/20 hover:border-white/40",
        )}
        {...resto}
      />
      {erro ? (
        <p id={`${id}-erro`} className="mt-1 text-[0.8125rem] text-gold-300">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
