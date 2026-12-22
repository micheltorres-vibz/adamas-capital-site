/**
 * Endereços que mudaram depois de publicados → endereço atual. Respondem 301 (src/start.ts),
 * para o Google transferir a relevância e os links antigos continuarem funcionando. A âncora
 * (#id) não chega ao servidor: o navegador a mantém no redirecionamento.
 */
const PERMANENTES: Readonly<Record<string, string>> = {
  "/duvidas": "/perguntas-frequentes",
};

/** Destino do 301 (com a mesma consulta) ou `null` quando o endereço não mudou. */
export function destinoPermanente(url: URL): string | null {
  const destino = PERMANENTES[url.pathname];
  return destino ? `${destino}${url.search}` : null;
}
