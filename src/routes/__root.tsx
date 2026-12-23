import { useEffect } from "react";
import {
  Outlet,
  createRootRoute,
  HeadContent,
  Scripts,
  useMatches,
  useRouter,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { AvisoCookies } from "@/components/layout/AvisoCookies";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PaginaAviso } from "@/components/layout/PaginaAviso";
import { botao } from "@/components/ui/botao";
import { CHAT_URL } from "@/lib/chat";
import { liberarBotaoDeEnviar } from "@/lib/chat-ajustes";
import { isolarHistoricoDoChat } from "@/lib/chat-historico";
import { GTM_ATIVO, enderecoSemDadosPrivados, enviarEvento, scriptInicialGtm } from "@/lib/gtm";
import {
  ORG_NAME,
  SITE_DESCRIPTION,
  SITE_TITLE,
  grafo,
  jsonLdScript,
  organizacaoJsonLd,
  siteJsonLd,
} from "@/lib/seo";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /**
     * Página de anúncio: sem cabeçalho, menu, rodapé e chat do site. A página traz os
     * seus, inclusive o `<main>`, a Política de Privacidade e as Preferências de cookies.
     */
    semMoldura?: boolean;
  }
}

function useSemMoldura() {
  return useMatches({ select: (rotas) => rotas.some((r) => r.staticData?.semMoldura === true) });
}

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
    ],
    // A empresa e o site, em todas as páginas. Cada rota acrescenta a sua página
    // com `headDaPagina` (src/lib/seo.ts), que também sobrepõe title e description.
    scripts: [jsonLdScript(grafo([organizacaoJsonLd(), siteJsonLd()]))],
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
  const semMoldura = useSemMoldura();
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
        {/* No shell pelo mesmo motivo do GTM: carrega uma vez só, não a cada troca de página. */}
        {CHAT_URL && !semMoldura ? <script id="chat-dm-champ" src={CHAT_URL} defer /> : null}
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

/** Abrir ou fechar o chat não é troca de página (ver src/lib/chat-historico.ts). */
function useHistoricoDoChat() {
  const router = useRouter();
  useEffect(() => {
    if (!CHAT_URL) return;
    return isolarHistoricoDoChat(window, () => router.history.location.state.__TSR_key);
  }, [router]);
}

function RootComponent() {
  useVisualizacoesDePagina();
  useHistoricoDoChat();
  useEffect(() => (CHAT_URL ? liberarBotaoDeEnviar(document) : undefined), []);
  if (useSemMoldura()) {
    return (
      <>
        <Outlet />
        <AvisoCookies compacto />
      </>
    );
  }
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
