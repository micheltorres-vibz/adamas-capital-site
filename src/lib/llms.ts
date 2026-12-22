import { DUVIDAS_PROPRIAS } from "@/lib/duvidas";
import { LISTA_DE_PAGINAS, PAGINAS } from "@/lib/paginas";
import { CNPJ, DESCRICAO_INSTITUCIONAL, ORG_NAME, RAZAO_SOCIAL, type Pagina } from "@/lib/seo";

/** Páginas que vão para a seção "Optional" do llms.txt: úteis, mas não essenciais. */
const OPCIONAIS = new Set<string>([PAGINAS.politicaDePrivacidade.caminho]);

const item = (origem: string, pagina: Pagina) =>
  `- [${pagina.nome}](${origem}${pagina.caminho}): ${pagina.descricao}`;

/**
 * `llms.txt` (formato de llmstxt.org), montado do mesmo registro do sitemap: não há
 * texto a manter à parte. Recurso experimental, não é requisito de indexação.
 */
export function textoLlms(origem: string): string {
  const principais = LISTA_DE_PAGINAS.filter((p) => !OPCIONAIS.has(p.caminho));
  const opcionais = LISTA_DE_PAGINAS.filter((p) => OPCIONAIS.has(p.caminho));
  return [
    `# ${ORG_NAME}`,
    "",
    `> ${DESCRICAO_INSTITUCIONAL[0]}`,
    "",
    DESCRICAO_INSTITUCIONAL[1],
    "",
    `${RAZAO_SOCIAL}, CNPJ ${CNPJ}, Vitória (ES). Fundada por Henrique Verardo, conhecido como O Padre do Consórcio; sócio Michel Torres. Operações sujeitas a análise e aprovação das instituições parceiras.`,
    "",
    "## Páginas",
    "",
    ...principais.map((p) => item(origem, p)),
    "",
    "## Perguntas frequentes",
    "",
    ...DUVIDAS_PROPRIAS.map(
      (d) =>
        `- [${d.pergunta}](${origem}${PAGINAS.perguntasFrequentes.caminho}#${d.id}): ${d.resposta}`,
    ),
    "",
    "## Optional",
    "",
    ...opcionais.map((p) => item(origem, p)),
    "",
  ].join("\n");
}
