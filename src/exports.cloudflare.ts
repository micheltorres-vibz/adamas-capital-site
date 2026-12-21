// Classes que o Worker publica além do fetch (opção cloudflare.exports do Nitro, vite.config.ts).
// O binding (CAIXA_LEADS) e a migração ficam no wrangler.jsonc.
export { CaixaLeads } from "./lib/leads/caixa-cloudflare.server";
