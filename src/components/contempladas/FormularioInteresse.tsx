import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";

import { botao } from "@/components/ui/botao";
import { NOME_DO_TIPO, formatarReais, type Carta } from "@/lib/contempladas/cartas";
import { enviarEvento } from "@/lib/gtm";
import { ENDPOINT_CARTA } from "@/lib/leads/carta";
import type { LeadDaSessao } from "@/lib/leads/simulacao";
import { mascararWhatsapp, nomeValido, whatsappValido } from "@/lib/leads/whatsapp";
import { capturarRastreamento } from "@/lib/rastreamento";

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-white/25 bg-white/5 px-3.5 py-3 text-white placeholder:text-mist/70 transition-colors duration-200 hover:border-white/45 focus:border-gold focus:outline-none aria-invalid:border-gold-300";

type Props = {
  carta: Carta;
  onEnviado: (lead: LeadDaSessao) => void;
  onCancelar: () => void;
};

/** Nome e WhatsApp, abertos na própria carta. A referência do envio é de uma carta só. */
export function FormularioInteresse({ carta, onEnviado, onCancelar }: Props) {
  const id = useId();
  const [ref] = useState(() => crypto.randomUUID());
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [erros, setErros] = useState<{ nome?: string; whatsapp?: string }>({});
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const emCurso = useRef(false);
  const nomeRef = useRef<HTMLInputElement>(null);

  useEffect(() => nomeRef.current?.focus(), []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    // Trava síncrona: dois cliques seguidos não chegam a ver o estado "enviando".
    if (emCurso.current) return;
    const novos = {
      nome: nomeValido(nome) ? undefined : "Informe nome e sobrenome.",
      whatsapp: whatsappValido(whatsapp) ? undefined : "Informe o WhatsApp com DDD.",
    };
    setErros(novos);
    if (novos.nome || novos.whatsapp) {
      document.getElementById(`${id}-${novos.nome ? "nome" : "whatsapp"}`)?.focus();
      return;
    }
    emCurso.current = true;
    setEnviando(true);
    setFalha(null);
    try {
      const resposta = await fetch(ENDPOINT_CARTA, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ref,
          carta: carta.id,
          nome: nome.trim(),
          whatsapp: whatsapp.trim(),
          rastreamento: capturarRastreamento(),
        }),
        keepalive: true,
      });
      if (!resposta.ok) {
        setFalha(
          resposta.status === 429
            ? "Muitos envios em pouco tempo. Aguarde alguns minutos e tente de novo."
            : "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo em instantes.",
        );
        return;
      }
      enviarEvento("generate_lead", {
        formulario: "carta-contemplada",
        tipo: carta.tipo,
        credito: carta.credito,
      });
      onEnviado({ ref, primeiroNome: nome.trim().split(/\s+/)[0] });
    } catch {
      setFalha(
        "Não foi possível enviar agora. Seus dados continuam aqui: tente de novo em instantes.",
      );
    } finally {
      emCurso.current = false;
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      aria-labelledby={`${id}-titulo`}
      className="sobre-azul animate-surgir rounded-2xl bg-navy p-5 text-white sm:p-7"
    >
      <h3 id={`${id}-titulo`} className="text-xl leading-snug font-semibold">
        Quero a carta Ref. {carta.id}
      </h3>
      <p className="mt-1 text-[0.9375rem] text-mist">
        {NOME_DO_TIPO[carta.tipo]}, crédito de {formatarReais(carta.credito)}. Um especialista
        confirma a disponibilidade e apresenta a administradora.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-nome`} className="text-sm font-medium">
            Nome e sobrenome
          </label>
          <input
            ref={nomeRef}
            id={`${id}-nome`}
            name="nome"
            autoComplete="name"
            maxLength={120}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setErros((atual) => ({ ...atual, nome: undefined }));
            }}
            aria-invalid={erros.nome ? true : undefined}
            aria-describedby={erros.nome ? `${id}-nome-erro` : undefined}
            className={CAMPO}
          />
          {erros.nome ? (
            <p id={`${id}-nome-erro`} className="mt-1.5 text-sm text-gold-300">
              {erros.nome}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor={`${id}-whatsapp`} className="text-sm font-medium">
            WhatsApp
          </label>
          <input
            id={`${id}-whatsapp`}
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={40}
            placeholder="(00) 00000-0000"
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(mascararWhatsapp(e.target.value));
              setErros((atual) => ({ ...atual, whatsapp: undefined }));
            }}
            aria-invalid={erros.whatsapp ? true : undefined}
            aria-describedby={erros.whatsapp ? `${id}-whatsapp-erro` : undefined}
            className={CAMPO}
          />
          {erros.whatsapp ? (
            <p id={`${id}-whatsapp-erro`} className="mt-1.5 text-sm text-gold-300">
              {erros.whatsapp}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <button type="submit" disabled={enviando} className={botao("dourado")}>
          {enviando ? "Enviando…" : "Enviar interesse"}
          {enviando ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <ArrowRight aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="cursor-pointer text-[0.9375rem] font-semibold underline decoration-gold decoration-[1.5px] underline-offset-4"
        >
          Cancelar
        </button>
      </div>
      {falha ? (
        <p role="alert" className="mt-4 text-sm text-gold-300">
          {falha}
        </p>
      ) : null}
      <p className="mt-4 text-xs text-mist">
        Ao enviar, você concorda em ser contatado pela Adamas Capital. Veja a nossa{" "}
        <a
          href="/politica-de-privacidade"
          className="text-white underline decoration-gold decoration-[1.5px] underline-offset-4"
        >
          Política de Privacidade
        </a>
        .
      </p>
    </form>
  );
}
