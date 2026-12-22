/**
 * Correção de um defeito do widget do DM Champ (visto em 22/12/2026): o aviso dele
 * (`.wai-toast`) fica vazio e invisível por cima do centro do botão de enviar, e o toque
 * não envia a mensagem. O aviso só mostra texto, então pode deixar o toque passar.
 */
const CSS = ".wai-toast{pointer-events:none!important}";

/** Espera o widget entrar na página e aplica o ajuste. Devolve a função que desiste. */
export function liberarBotaoDeEnviar(documento: Document): () => void {
  const aplicar = () => {
    const raiz = documento.querySelector(".wai-shadow-host")?.shadowRoot;
    if (!raiz) return false;
    if ("adoptedStyleSheets" in raiz) {
      // Folha adotada: continua valendo se o widget refizer o próprio HTML.
      const folha = new CSSStyleSheet();
      folha.replaceSync(CSS);
      raiz.adoptedStyleSheets = [...raiz.adoptedStyleSheets, folha];
    } else {
      // Safari anterior ao 16.4.
      const estilo = documento.createElement("style");
      estilo.textContent = CSS;
      (raiz as ShadowRoot).append(estilo);
    }
    return true;
  };
  if (aplicar()) return () => {};
  const observador = new MutationObserver(() => {
    if (aplicar()) observador.disconnect();
  });
  observador.observe(documento.body, { childList: true });
  return () => observador.disconnect();
}
