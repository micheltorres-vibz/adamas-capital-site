import { useId, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";

import { botao } from "@/components/ui/botao";
import { CAMINHOS, INTERESSE_OUTRO } from "@/lib/conteudo";
import { contatoSchema, type ContextoContato } from "@/lib/contato";
import { enviarEvento } from "@/lib/gtm";

type ContatoProps = {
  interesse: string;
  onInteresse: (valor: string) => void;
  mensagem: string;
  onMensagem: (valor: string) => void;
  /** Origem e dados da simulação, enviados junto com o contato. */
  contexto?: ContextoContato;
};

type Estado = "parado" | "enviando" | "enviado";

const FALHA =
  "Não foi possível enviar agora. Confira a sua conexão e tente novamente em instantes.";

const CAMPO =
  "mt-1.5 w-full rounded-lg border border-white/25 bg-white/5 px-3.5 py-3 text-white placeholder:text-mist/70 transition-colors duration-200 hover:border-white/45 focus:border-gold focus:outline-none aria-invalid:border-gold-300";

export function Contato({ interesse, onInteresse, mensagem, onMensagem, contexto }: ContatoProps) {
  const id = useId();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [estado, setEstado] = useState<Estado>("parado");
  const [falha, setFalha] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const resultado = contatoSchema.safeParse({
      nome,
      telefone,
      email,
      interesse,
      mensagem,
      contexto,
    });
    if (!resultado.success) {
      const campos = resultado.error.flatten().fieldErrors;
      setErros(Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, v?.[0] ?? ""])));
      return;
    }
    setErros({});
    setFalha(null);
    setEstado("enviando");
    try {
      const resposta = await fetch("/api/contato", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resultado.data),
      });
      if (!resposta.ok) {
        setFalha(
          resposta.status === 429
            ? "Muitos envios em pouco tempo. Aguarde alguns minutos e tente de novo."
            : FALHA,
        );
        setEstado("parado");
        return;
      }
      setEstado("enviado");
      // Só categorias: nada de nome, telefone ou e-mail no dataLayer.
      enviarEvento("generate_lead", {
        formulario: "contato",
        interesse: resultado.data.interesse,
        origem: resultado.data.contexto?.origem,
      });
    } catch {
      setFalha(FALHA);
      setEstado("parado");
    }
  }

  return (
    <section id="contato" className="sobre-azul bg-navy text-white">
      <div className="container-site grid gap-10 py-16 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-24">
        <div>
          <h2 className="titulo text-3xl md:text-[2.5rem]">Fale com a Adamas Capital</h2>
          <p className="mt-4 max-w-[36ch] text-mist">
            Conte o que você precisa. Um especialista analisa o seu caso e retorna com o caminho
            mais adequado.
          </p>
        </div>

        {estado === "enviado" ? (
          <div role="status" className="self-center border-t-[1.5px] border-gold pt-6">
            <h3 className="text-2xl font-semibold">Recebemos o seu contato.</h3>
            <p className="mt-2 max-w-[44ch] text-mist">
              Um especialista da Adamas Capital vai falar com você pelo telefone informado.
            </p>
          </div>
        ) : (
          <form onSubmit={enviar} noValidate className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-nome`} className="text-sm font-medium">
                Nome
              </label>
              <input
                id={`${id}-nome`}
                name="nome"
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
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
              <label htmlFor={`${id}-telefone`} className="text-sm font-medium">
                Telefone ou WhatsApp
              </label>
              <input
                id={`${id}-telefone`}
                name="telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(00) 00000-0000"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                aria-invalid={erros.telefone ? true : undefined}
                aria-describedby={erros.telefone ? `${id}-telefone-erro` : undefined}
                className={CAMPO}
              />
              {erros.telefone ? (
                <p id={`${id}-telefone-erro`} className="mt-1.5 text-sm text-gold-300">
                  {erros.telefone}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor={`${id}-email`} className="text-sm font-medium">
                E-mail <span className="font-normal text-mist">(opcional)</span>
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={erros.email ? true : undefined}
                aria-describedby={erros.email ? `${id}-email-erro` : undefined}
                className={CAMPO}
              />
              {erros.email ? (
                <p id={`${id}-email-erro`} className="mt-1.5 text-sm text-gold-300">
                  {erros.email}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor={`${id}-interesse`} className="text-sm font-medium">
                O que você procura
              </label>
              <select
                id={`${id}-interesse`}
                name="interesse"
                value={interesse}
                onChange={(e) => onInteresse(e.target.value)}
                className={`${CAMPO} [&>option]:text-navy`}
              >
                {CAMINHOS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.texto}
                  </option>
                ))}
                <option value={INTERESSE_OUTRO}>Outro assunto</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-mensagem`} className="text-sm font-medium">
                Mensagem <span className="font-normal text-mist">(opcional)</span>
              </label>
              <textarea
                id={`${id}-mensagem`}
                name="mensagem"
                rows={4}
                value={mensagem}
                onChange={(e) => onMensagem(e.target.value)}
                className={CAMPO}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
              <button type="submit" disabled={estado === "enviando"} className={botao("dourado")}>
                {estado === "enviando" ? "Enviando…" : "Enviar contato"}
                <ArrowRight aria-hidden="true" />
              </button>
              <p className="text-[0.8125rem] text-mist">
                Ao enviar, você concorda em ser contatado pela Adamas Capital. Veja a nossa{" "}
                <a
                  href="/politica-de-privacidade"
                  className="text-white underline decoration-gold decoration-[1.5px] underline-offset-4"
                >
                  Política de Privacidade
                </a>
                .
              </p>
            </div>
            {falha ? (
              <p role="alert" className="text-sm text-gold-300 sm:col-span-2">
                {falha}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </section>
  );
}
