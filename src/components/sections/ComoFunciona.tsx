const ETAPAS = [
  {
    titulo: "Você conta o que precisa",
    texto: "Pela simulação ou pelo formulário de contato, em poucos minutos.",
  },
  {
    titulo: "Estruturamos a operação",
    texto:
      "Analisamos o seu caso e desenhamos a operação com consórcio, home equity ou a combinação das modalidades.",
  },
  {
    titulo: "Conectamos você à instituição certa",
    texto: "Apresentamos a operação às instituições parceiras adequadas ao seu perfil.",
  },
];

export function ComoFunciona() {
  return (
    <section id="como-funciona" className="container-site py-16 md:py-24">
      <h2 className="titulo max-w-[18ch] text-3xl md:text-[2.5rem]">
        Da primeira conversa à operação estruturada
      </h2>
      <ol className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-10">
        {ETAPAS.map((etapa, indice) => (
          <li key={etapa.titulo} className="border-t-[1.5px] border-navy pt-5">
            <span className="text-sm font-semibold text-gold-700 tabular-nums">
              Etapa {indice + 1}
            </span>
            <h3 className="mt-2 text-xl leading-snug font-semibold">{etapa.titulo}</h3>
            <p className="mt-2 text-muted">{etapa.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
