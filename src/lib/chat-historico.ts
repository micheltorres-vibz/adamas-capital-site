/**
 * O chat empilha uma entrada no histórico ao abrir (`{ chatOpen: true }`, mesmo
 * endereço), para o "voltar" do celular fechar a conversa em vez de sair da página.
 * O roteador escuta `history.pushState` e `popstate`, tomaria essa entrada por
 * página nova e rolaria para o topo.
 *
 * Aqui a entrada do chat herda a chave da página e o roteador não a vê, nem na
 * ida nem na volta.
 *
 * Enquanto o chat está aberto a rolagem suave do site fica desligada: no celular o
 * widget prende a página e, ao fechar, a devolve à posição com `scrollTo`; animada,
 * essa rolagem é cancelada pela volta no histórico e a página fica no topo.
 */

type EstadoDaPagina = { __TSR_key?: string; chatOpen?: boolean } | null;

type InstanciaDoChat = { isOpen?: boolean; closeChat?: () => void };

type Janela = Pick<
  Window,
  "history" | "location" | "document" | "addEventListener" | "removeEventListener"
> & {
  /** Lista publicada pelo próprio widget. */
  __waiWidgetInstances?: InstanciaDoChat[];
};

/** `chaveAtual`: a chave da página em que o roteador está. Devolve a função que desfaz. */
export function isolarHistoricoDoChat(
  janela: Janela,
  chaveAtual: () => string | undefined,
): () => void {
  const { history } = janela;
  const anterior = history.pushState;
  // O método do navegador, sem a escuta que o roteador pôs por cima.
  const nativo = Object.getPrototypeOf(history).pushState as History["pushState"];

  // Página recarregada com o chat aberto: ele volta fechado, então a marca não vale mais.
  // Com ela, o widget voltaria duas entradas ao fechar.
  if (history.state?.chatOpen) {
    const { chatOpen: _, ...estado } = history.state;
    Object.getPrototypeOf(history).replaceState.call(history, estado, "");
  }

  const rolagemSuave = (ligada: boolean) => {
    janela.document.documentElement.style.scrollBehavior = ligada ? "" : "auto";
  };

  history.pushState = function (estado: EstadoDaPagina, titulo, url) {
    if (estado?.chatOpen) {
      rolagemSuave(false);
      nativo.call(history, { ...history.state, ...estado }, titulo, url);
      return;
    }
    // O widget repõe o endereço atual com estado nulo depois de um "voltar". O roteador
    // nunca usa estado nulo; deixar passar apagaria a chave da página.
    if (estado === null && String(url) === janela.location.href) return;
    rolagemSuave(true);
    anterior.call(history, estado, titulo, url);
  };

  function aoVoltar(evento: PopStateEvent) {
    const chave = (evento.state as EstadoDaPagina)?.__TSR_key;
    if (!chave || chave !== chaveAtual()) return;
    // Mesma página: só entrou ou saiu a entrada do chat. O roteador não precisa saber.
    evento.stopImmediatePropagation();
    for (const chat of janela.__waiWidgetInstances ?? []) {
      if (chat.isOpen) chat.closeChat?.();
    }
    rolagemSuave(true);
  }
  // Na captura, para rodar antes do roteador e do widget.
  janela.addEventListener("popstate", aoVoltar, true);

  return () => {
    rolagemSuave(true);
    history.pushState = anterior;
    janela.removeEventListener("popstate", aoVoltar, true);
  };
}
