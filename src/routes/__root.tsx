import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PaginaAviso } from "@/components/layout/PaginaAviso";
import { botao } from "@/components/ui/botao";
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
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
