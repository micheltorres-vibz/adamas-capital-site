import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Car,
  ChevronRight,
  CircleCheck,
  House,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { CartaIlustrativa, type DadosDaCarta } from "@/components/landing/CartaIlustrativa";
import { botao } from "@/components/ui/botao";
import { DeslizanteProgressivo } from "@/components/ui/DeslizanteProgressivo";
import { Opcoes } from "@/components/ui/Opcoes";
import { formatarValor } from "@/lib/conteudo";
import { enviarEvento } from "@/lib/gtm";
import {
  ENDPOINT_LANDING,
  ESCALA_MENSAL,
  ESCALA_VALOR_DO_IMOVEL,
  escalaDoCredito,
  OBJETIVOS,
  PRAZOS,
  VEICULOS,
  type ObjetivoId,
  type PedidoLanding,
  type PrazoId,
  type RespostaLanding,
  type VeiculoId,
} from "@/lib/landing/roteiro";
import { mascararWhatsapp, nomeValido, whatsappValido } from "@/lib/leads/whatsapp";
import { capturarRastreamento } from "@/lib/rastreamento";
import { cn } from "@/lib/utils";

export const PASSOS = ["objetivo", "valor", "prazo", "nome", "whatsapp"] as const;

const ICONES: Record<ObjetivoId, LucideIcon> = {
  imovel: House,
  veiculo: Car,
  renda: TrendingUp,
  lucro: Wallet,
  garantia: KeyRound,
};

const FALHA = "Não foi possível enviar agora. Suas respostas continuam aqui: tente de novo.";

/** Tempo para a pessoa ver a opção marcada antes da próxima pergunta. */
const PAUSA_MS = 220;

/**
 * Formulário da landing page: uma pergunta por tela. `passo` vai de 0 ao total de
 * passos; no último valor, a carta ilustrativa. Nada sai do navegador antes do envio.
 */
export function Formulario({
  passo,
  onPasso,
}: {
  passo: number;
  onPasso: (passo: number) => void;
}) {
  const id = useId();
  const [objetivo, setObjetivo] = useState<ObjetivoId | null>(null);
  const [veiculo, setVeiculo] = useState<VeiculoId>("automoveis");
  const [credito, setCredito] = useState(0);
  const [mensal, setMensal] = useState(ESCALA_MENSAL.padrao);
  const [valorImovel, setValorImovel] = useState(ESCALA_VALOR_DO_IMOVEL.padrao);
  const [prazo, setPrazo] = useState<PrazoId | null>(null);
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [carta, setCarta] = useState<DadosDaCarta | null>(null);
  const envioEmCurso = useRef(false);
  const ref = useRef("");
  const avanco = useRef<ReturnType<typeof setTimeout>>(undefined);

  // UTMs e clique do anúncio guardados na chegada, para quem sai e volta depois.
  useEffect(() => void capturarRastreamento(), []);
  useEffect(() => () => clearTimeout(avanco.current), []);

  // O foco acompanha a troca de pergunta, para teclado e leitor de tela.
  const caixa = useRef<HTMLDivElement>(null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const alvo =
      caixa.current?.querySelector<HTMLElement>("[data-foco]") ??
      caixa.current?.querySelector<HTMLElement>("h1, h2");
    alvo?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [passo]);

  function ir(para: number) {
    clearTimeout(avanco.current);
    setErro(null);
    onPasso(para);
  }

  function avancar() {
    enviarEvento("simulacao_passo", { passo: PASSOS[passo], objetivo: objetivo ?? undefined });
    ir(passo + 1);
  }

  function escolherObjetivo(novo: ObjetivoId) {
    if (novo !== objetivo) {
      setObjetivo(novo);
      setCredito(escalaDoCredito(novo, veiculo).padrao);
    }
    enviarEvento("simulacao_passo", { passo: "objetivo", objetivo: novo });
    clearTimeout(avanco.current);
    avanco.current = setTimeout(() => ir(1), PAUSA_MS);
  }

  function escolherPrazo(novo: PrazoId) {
    setPrazo(novo);
    clearTimeout(avanco.current);
    avanco.current = setTimeout(avancar, PAUSA_MS);
  }

  function confirmarValor(evento: FormEvent) {
    evento.preventDefault();
    if (objetivo === "garantia" && credito > valorImovel) {
      setErro("O crédito não pode passar do valor do imóvel.");
      return;
    }
    avancar();
  }

  function confirmarNome(evento: FormEvent) {
    evento.preventDefault();
    if (!nomeValido(nome)) {
      setErro("Informe nome e sobrenome.");
      caixa.current?.querySelector("input")?.focus();
      return;
    }
    avancar();
  }

  function montarPedido(): PedidoLanding | null {
    if (!objetivo || !prazo) return null;
    ref.current ||= crypto.randomUUID();
    const comum = {
      ref: ref.current,
      nome: nome.trim(),
      whatsapp: whatsapp.trim(),
      prazo,
      rastreamento: capturarRastreamento(),
    };
    switch (objetivo) {
      case "lucro":
        return { ...comum, objetivo, mensal };
      case "garantia":
        return { ...comum, objetivo, credito, valorImovel };
      case "veiculo":
        return { ...comum, objetivo, segmento: veiculo, credito };
      default:
        return { ...comum, objetivo, credito };
    }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (envioEmCurso.current) return;
    if (!whatsappValido(whatsapp)) {
      setErro("Informe o WhatsApp com DDD.");
      caixa.current?.querySelector("input")?.focus();
      return;
    }
    const pedido = montarPedido();
    if (!pedido) return ir(0);

    envioEmCurso.current = true;
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch(ENDPOINT_LANDING, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pedido),
        keepalive: true,
      });
      if (!resposta.ok) {
        setErro(
          resposta.status === 429
            ? "Muitos envios em pouco tempo. Aguarde alguns minutos e tente de novo."
            : FALHA,
        );
        return;
      }
      const { grupos = null } = (await resposta
        .json()
        .catch(() => ({}))) as Partial<RespostaLanding>;
      enviarEvento("generate_lead", {
        formulario: "landing-simulacao",
        objetivo: pedido.objetivo,
        prazo: pedido.prazo,
        credito: pedido.objetivo === "lucro" ? undefined : pedido.credito,
      });
      setCarta({
        titular: pedido.nome.split(/\s+/).slice(0, 2).join(" "),
        objetivo: OBJETIVOS.find((o) => o.id === pedido.objetivo)!.resumo,
        rotuloDoValor:
          pedido.objetivo === "lucro" ? "Investimento mensal pretendido" : "Crédito pretendido",
        valor: formatarValor(pedido.objetivo === "lucro" ? pedido.mensal : pedido.credito),
        prazo: PRAZOS.find((p) => p.id === pedido.prazo)!.titulo,
        grupos,
      });
      ir(PASSOS.length);
    } catch {
      setErro(FALHA);
    } finally {
      envioEmCurso.current = false;
      setEnviando(false);
    }
  }

  function recomecar() {
    ref.current = "";
    setCarta(null);
    setObjetivo(null);
    setPrazo(null);
    ir(0);
  }

  const primeiroNome = nome.trim().split(/\s+/)[0];
  const etapa = PASSOS[passo];

  return (
    <div ref={caixa}>
      {passo > 0 ? <h1 className="sr-only">Simulação gratuita da Adamas Capital</h1> : null}
      {passo > 0 && etapa ? (
        <button
          type="button"
          onClick={() => ir(passo - 1)}
          disabled={enviando}
          className="-ml-2 mb-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-2 text-[0.9375rem] font-semibold text-muted transition-colors hover:text-navy"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar
        </button>
      ) : null}

      <div key={passo} className={cn(!primeira.current && "motion-safe:animate-surgir")}>
        {etapa === "objetivo" ? (
          <>
            <h1
              tabIndex={-1}
              className="titulo text-[clamp(1.875rem,7.6vw,2.375rem)] outline-none lg:text-[2.75rem]"
            >
              E se você pudesse conquistar mais{" "}
              <span className="text-gold-700">com o dinheiro que já tem?</span>
            </h1>
            <p className="mt-4 max-w-[58ch] text-base text-muted md:text-[1.0625rem]">
              Na Adamas Capital, analisamos seu momento financeiro e seus objetivos para encontrar
              uma estratégia de crédito que faça sentido para você.
            </p>
            <h2
              id={`${id}-objetivo`}
              className="mt-6 flex items-center gap-2.5 text-[1.0625rem] font-semibold"
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full bg-gold ring-4 ring-gold/25"
              />
              Qual é o seu principal objetivo hoje?
            </h2>
            <Lista rotuloId={`${id}-objetivo`}>
              {OBJETIVOS.map((o) => (
                <Opcao
                  key={o.id}
                  Icone={ICONES[o.id]}
                  titulo={o.titulo}
                  apoio={o.apoio}
                  marcada={objetivo === o.id}
                  onClick={() => escolherObjetivo(o.id)}
                />
              ))}
            </Lista>
          </>
        ) : null}

        {etapa === "valor" && objetivo ? (
          <form onSubmit={confirmarValor}>
            <Pergunta
              titulo={
                objetivo === "lucro"
                  ? "Quanto você quer investir por mês?"
                  : objetivo === "garantia"
                    ? "De quanto crédito você precisa?"
                    : "Qual valor de crédito você procura?"
              }
              apoio="Um valor aproximado já ajuda. Você ajusta tudo depois, no atendimento."
            />
            <Cartao className="grid gap-7">
              {objetivo === "veiculo" ? (
                <Opcoes
                  rotulo="Que tipo de veículo?"
                  opcoes={VEICULOS}
                  valor={veiculo}
                  onChange={(novo) => {
                    setVeiculo(novo);
                    setCredito(escalaDoCredito(objetivo, novo).padrao);
                  }}
                />
              ) : null}
              {objetivo === "garantia" ? (
                <DeslizanteProgressivo
                  rotulo="Valor aproximado do imóvel"
                  escala={ESCALA_VALOR_DO_IMOVEL}
                  valor={valorImovel}
                  onChange={(v) => {
                    setValorImovel(v);
                    setErro(null);
                  }}
                />
              ) : null}
              {objetivo === "lucro" ? (
                <DeslizanteProgressivo
                  rotulo="Investimento mensal"
                  escala={ESCALA_MENSAL}
                  valor={mensal}
                  onChange={setMensal}
                  ajuda="O ganho na venda de uma carta depende da contemplação e do mercado, e não é garantido."
                />
              ) : (
                <DeslizanteProgressivo
                  rotulo="Valor do crédito"
                  escala={escalaDoCredito(objetivo, veiculo)}
                  valor={credito}
                  onChange={(v) => {
                    setCredito(v);
                    setErro(null);
                  }}
                  ajuda={
                    objetivo === "garantia"
                      ? "O valor liberado depende da avaliação do imóvel e da análise de crédito."
                      : undefined
                  }
                />
              )}
              <Erro texto={erro} />
              <button type="submit" className={botao("azul", "w-full py-4 text-base")}>
                Continuar <ArrowRight aria-hidden="true" />
              </button>
            </Cartao>
          </form>
        ) : null}

        {etapa === "prazo" ? (
          <>
            <Pergunta
              id={`${id}-prazo`}
              titulo="Quando você pretende começar?"
              apoio="Isso ajuda a definir a melhor estratégia para o seu caso."
            />
            <Lista rotuloId={`${id}-prazo`}>
              {PRAZOS.map((p) => (
                <Opcao
                  key={p.id}
                  titulo={p.titulo}
                  apoio={p.apoio}
                  marcada={prazo === p.id}
                  onClick={() => escolherPrazo(p.id)}
                />
              ))}
            </Lista>
          </>
        ) : null}

        {etapa === "nome" ? (
          <form onSubmit={confirmarNome} noValidate>
            <Pergunta
              titulo="Sua simulação está quase pronta."
              apoio="Em nome de quem podemos montá-la?"
            />
            <Cartao>
              <Campo
                id={`${id}-nome`}
                rotulo="Nome e sobrenome"
                erro={erro}
                value={nome}
                onChange={(v) => {
                  setNome(v);
                  setErro(null);
                }}
                autoComplete="name"
                maxLength={120}
                enterKeyHint="next"
              />
              <button type="submit" className={botao("azul", "mt-6 w-full py-4 text-base")}>
                Continuar <ArrowRight aria-hidden="true" />
              </button>
            </Cartao>
          </form>
        ) : null}

        {etapa === "whatsapp" ? (
          <form onSubmit={enviar} noValidate aria-busy={enviando || undefined}>
            <Pergunta
              titulo={`${primeiroNome}, para onde enviamos a sua simulação?`}
              apoio="Um especialista da Adamas Capital fala com você pelo WhatsApp."
            />
            <Cartao>
              <Campo
                id={`${id}-whatsapp`}
                rotulo="WhatsApp com DDD"
                erro={erro}
                value={whatsapp}
                onChange={(v) => {
                  setWhatsapp(mascararWhatsapp(v));
                  setErro(null);
                }}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(00) 00000-0000"
                maxLength={40}
                enterKeyHint="send"
              />
              <button
                type="submit"
                disabled={enviando}
                className={botao("azul", "mt-6 w-full py-4 text-base")}
              >
                {enviando ? (
                  <>
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    Ver minha simulação <ArrowRight aria-hidden="true" />
                  </>
                )}
              </button>
              <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted">
                Ao continuar, você concorda em receber contato da Adamas Capital sobre esta
                simulação. Veja a nossa{" "}
                <a
                  href="/politica-de-privacidade"
                  target="_blank"
                  rel="noopener"
                  className="link font-medium"
                >
                  Política de Privacidade
                </a>
                .
              </p>
            </Cartao>
          </form>
        ) : null}

        {!etapa && carta ? (
          <section aria-label="Simulação enviada">
            <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-gold-700">
              <CircleCheck aria-hidden="true" className="size-5" />
              Pedido recebido
            </p>
            <Pergunta
              titulo={`Parabéns pelo primeiro passo, ${primeiroNome}.`}
              apoio={`Um especialista da Adamas Capital vai falar com você pelo WhatsApp ${whatsapp.trim()} para entender o seu momento e apresentar as opções.`}
            />
            <div className="mt-6">
              <CartaIlustrativa dados={carta} />
            </div>
          </section>
        ) : null}
      </div>

      {etapa ? (
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-[0.875rem] text-muted">
          <LockKeyhole aria-hidden="true" className="size-4 shrink-0 text-gold-700" />
          Atendimento personalizado, gratuito e sem compromisso.
        </p>
      ) : (
        <button
          type="button"
          onClick={recomecar}
          className="link mx-auto mt-5 block min-h-11 cursor-pointer text-[0.9375rem]"
        >
          Fazer outra simulação
        </button>
      )}
    </div>
  );
}

function Pergunta({ id, titulo, apoio }: { id?: string; titulo: string; apoio: string }) {
  return (
    <>
      <h2
        id={id}
        tabIndex={-1}
        className="titulo mt-1 text-[clamp(1.75rem,7vw,2.25rem)] break-words outline-none"
      >
        {titulo}
      </h2>
      <p className="mt-3 text-base text-muted">{apoio}</p>
    </>
  );
}

const CARTAO =
  "mt-5 rounded-3xl border border-line bg-white shadow-[0_24px_48px_-32px_rgb(17_27_52/0.35)]";

function Cartao({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn(CARTAO, "p-5 sm:p-7", className)}>{children}</div>;
}

function Lista({ rotuloId, children }: { rotuloId: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-labelledby={rotuloId}
      className={cn(CARTAO, "divide-y divide-line overflow-hidden")}
    >
      {children}
    </div>
  );
}

function Opcao({
  Icone,
  titulo,
  apoio,
  marcada,
  onClick,
}: {
  Icone?: LucideIcon;
  titulo: string;
  apoio: string;
  marcada: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={marcada}
      onClick={onClick}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left transition-colors duration-200 ease-out-expo focus-visible:outline-offset-[-4px] sm:px-5",
        marcada ? "bg-gold/15" : "hover:bg-paper",
      )}
    >
      {Icone ? (
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-xl transition-colors duration-200",
            marcada
              ? "bg-navy text-gold"
              : "bg-gold/20 text-gold-700 group-hover:bg-navy group-hover:text-gold",
          )}
        >
          <Icone aria-hidden="true" strokeWidth={1.75} className="size-5.5" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">{titulo}</span>
        <span className="mt-0.5 block text-[0.875rem] leading-snug text-muted">{apoio}</span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-gold-700 transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5"
      />
    </button>
  );
}

function Erro({ id, texto }: { id?: string; texto: string | null }) {
  return (
    <p
      id={id}
      role="alert"
      className={cn("text-[0.875rem] font-medium text-[#a3281c]", !texto && "hidden")}
    >
      {texto}
    </p>
  );
}

type CampoProps = Omit<React.ComponentProps<"input">, "onChange" | "id"> & {
  id: string;
  rotulo: string;
  erro: string | null;
  onChange: (valor: string) => void;
};

function Campo({ id, rotulo, erro, onChange, ...resto }: CampoProps) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-[0.9375rem] font-medium">
        {rotulo}
      </label>
      <input
        id={id}
        type="text"
        data-foco
        aria-invalid={erro ? true : undefined}
        aria-describedby={`${id}-erro`}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-14 w-full min-w-0 rounded-xl border-[1.5px] bg-white px-4 text-lg focus:border-navy focus:outline-none",
          erro ? "border-[#a3281c]" : "border-line",
        )}
        {...resto}
      />
      <Erro id={`${id}-erro`} texto={erro} />
    </div>
  );
}
