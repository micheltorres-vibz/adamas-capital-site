import type { ReactNode } from "react";

type PaginaAvisoProps = {
  titulo: string;
  descricao: string;
  children?: ReactNode;
};

/** Tela simples para 404 e erros inesperados. */
export function PaginaAviso({ titulo, descricao, children }: PaginaAvisoProps) {
  return (
    <section className="container-site py-24 md:py-32">
      <h1 className="titulo text-4xl md:text-6xl">{titulo}</h1>
      <p className="mt-5 max-w-[52ch] text-lg text-muted">{descricao}</p>
      {children ? <div className="mt-9 flex flex-wrap gap-3">{children}</div> : null}
    </section>
  );
}
