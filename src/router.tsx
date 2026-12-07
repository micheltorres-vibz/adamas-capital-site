import { createRouter, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen";
import { PaginaAviso } from "@/components/layout/PaginaAviso";
import { botao } from "@/components/ui/botao";

function DefaultErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <PaginaAviso
      titulo="Algo deu errado"
      descricao={
        import.meta.env.DEV && error instanceof Error && error.message
          ? error.message
          : "Ocorreu um erro inesperado. Tente novamente em instantes."
      }
    >
      <button
        type="button"
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className={botao("azul")}
      >
        Tentar novamente
      </button>
      <a href="/" className={botao("contorno")}>
        Voltar para o início
      </a>
    </PaginaAviso>
  );
}

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: {},
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: DefaultErrorComponent,
  });

  return router;
};
