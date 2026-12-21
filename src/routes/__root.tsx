import { useEffect } from "react";
import { Outlet, createRootRoute, HeadContent, Scripts, useRouter } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { AvisoCookies } from "@/components/layout/AvisoCookies";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PaginaAviso } from "@/components/layout/PaginaAviso";
import { botao } from "@/components/ui/botao";
import { GTM_ATIVO, enderecoSemDadosPrivados, enviarEvento, scriptInicialGtm } from "@/lib/gtm";
import { ORG_NAME, SITE_DESCRIPTION, SITE_TITLE, buildOrgJsonLd, jsonLdScript } from "@/lib/seo";

function NotFoundComponent() {
  return (
    <PaginaAviso
      titulo="Página não encontrada"
      descricao="A página que você procura não existe ou foi movida."
    >
      <a href="/" className={botao("azul")}>
        Voltar para o início
      </a>
      <a href="/#contato" className={botao("contorno")}>
        Falar com especialista
      </a>
    </PaginaAviso>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_TITLE },
      { name: "description", content: SITE_DESCRIPTION },
      { name: "theme-color", content: "#111b34" },
      { property: "og:site_name", content: ORG_NAME },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: SITE_TITLE },
      { name: "twitter:description", content: SITE_DESCRIPTION },
    ],
    scripts: [jsonLdScript(buildOrgJsonLd())],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/brand/favicon.svg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
        {/*
         * GTM fica no shell, fora do `head` das rotas: lá o roteador recria os scripts
         * a cada troca de página, e o contêiner carregaria de novo (visitas em dobro).
         * Aqui o React só hidrata e não executa outra vez.
         */}
        {GTM_ATIVO ? (
          <script
            id="gtm-inicial"
            dangerouslySetInnerHTML={{ __html: scriptInicialGtm() }}
            suppressHydrationWarning
          />
        ) : null}
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * A primeira página o próprio GTM conta (gtm.js). As trocas de página feitas
 * pelo roteador, sem recarregar, viram `virtual_page_view` no dataLayer. Só
 * conta mudança de caminho: filtros do radar e âncoras não são página nova.
 */
function useVisualizacoesDePagina() {
  const router = useRouter();
  useEffect(() => {
    if (!GTM_ATIVO) return;
    return router.subscribe("onResolved", ({ fromLocation, pathChanged }) => {
      if (!fromLocation || !pathChanged) return;
      // O título da página nova é aplicado logo depois da renderização.
      requestAnimationFrame(() =>
        enviarEvento("virtual_page_view", {
          page_location: enderecoSemDadosPrivados(),
          page_path: location.pathname,
          page_title: document.title,
        }),
      );
    });
  }, [router]);
}

function RootComponent() {
  useVisualizacoesDePagina();
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <AvisoCookies />
    </>
  );
}
