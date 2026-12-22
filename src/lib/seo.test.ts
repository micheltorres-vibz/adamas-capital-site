import { describe, expect, it } from "vitest";

import { textoLlms } from "@/lib/llms";
import { LISTA_DE_PAGINAS, PAGINAS } from "@/lib/paginas";
import { PERGUNTAS } from "@/lib/quem-somos";
import { faqJsonLd } from "@/lib/duvidas";
import { INVESTIMENTO_IMOBILIARIO } from "@/lib/solucoes/investimento-imobiliario";
import {
  absoluteUrl,
  DESCRICAO_INSTITUCIONAL,
  headDaPagina,
  IDS,
  jsonLdScript,
  servicoJsonLd,
} from "@/lib/seo";

describe("jsonLdScript", () => {
  it("não deixa o conteúdo fechar a tag script", () => {
    const { children } = jsonLdScript({ nome: "</script><script>alert(1)</script>" });
    expect(children).not.toContain("<");
    expect(JSON.parse(children)).toEqual({ nome: "</script><script>alert(1)</script>" });
  });
});

describe("registro de páginas", () => {
  it("tem títulos, descrições e caminhos únicos", () => {
    for (const campo of ["caminho", "titulo", "descricao"] as const) {
      const valores = LISTA_DE_PAGINAS.map((p) => p[campo]);
      expect(new Set(valores).size).toBe(valores.length);
    }
  });

  it("usa datas reais no formato AAAA-MM-DD", () => {
    for (const pagina of LISTA_DE_PAGINAS) {
      expect(pagina.atualizadoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("headDaPagina", () => {
  const head = headDaPagina(PAGINAS.quemSomos);
  const valor = (chave: string) =>
    head.meta.find((m) => m.name === chave || m.property === chave)?.content;

  it("traz título, descrição e cartão grande de compartilhamento", () => {
    expect(head.meta[0]).toEqual({ title: PAGINAS.quemSomos.titulo });
    expect(valor("description")).toBe(PAGINAS.quemSomos.descricao);
    expect(valor("twitter:card")).toBe("summary_large_image");
    expect(valor("og:image:width")).toBe("1200");
    expect(valor("og:image:height")).toBe("630");
    expect(valor("robots")).toContain("max-image-preview:large");
  });

  it("publica a página e a trilha num só grafo", () => {
    const grafo = JSON.parse(head.scripts[0].children) as { "@graph": { "@type": string }[] };
    expect(grafo["@graph"].map((e) => e["@type"])).toEqual(["AboutPage", "BreadcrumbList"]);
  });

  it("a home não tem trilha", () => {
    const grafo = JSON.parse(headDaPagina(PAGINAS.home).scripts[0].children) as {
      "@graph": { "@type": string }[];
    };
    expect(grafo["@graph"].map((e) => e["@type"])).toEqual(["WebPage"]);
  });
});

describe("textoLlms", () => {
  it("lista todas as páginas do registro com endereço absoluto", () => {
    const texto = textoLlms("https://exemplo.com.br");
    expect(texto.startsWith("# Adamas Capital\n")).toBe(true);
    for (const pagina of LISTA_DE_PAGINAS) {
      expect(texto).toContain(`(https://exemplo.com.br${pagina.caminho})`);
    }
  });
});

describe("compartilhamento da home", () => {
  it("usa título e descrição sociais próprios, diferentes dos da busca", () => {
    const { meta } = headDaPagina(PAGINAS.home);
    const og = meta.find((m) => m.property === "og:title")?.content;
    expect(og).toBe(PAGINAS.home.social.titulo);
    expect(og).not.toBe(PAGINAS.home.titulo);
  });
});

describe("perguntas da Quem Somos", () => {
  it("começa pela descrição institucional e não tem campos vazios", () => {
    expect(PERGUNTAS[0].resposta).toBe(DESCRICAO_INSTITUCIONAL.join(" "));
    for (const item of PERGUNTAS) {
      expect(item.pergunta.endsWith("?")).toBe(true);
      expect(item.resposta).not.toMatch(/undefined|null/);
    }
  });
});

describe("página de perguntas frequentes", () => {
  it("está no registro e no sitemap", () => {
    expect(LISTA_DE_PAGINAS.map((p) => p.caminho)).toContain("/perguntas-frequentes");
  });

  it("marca no FAQPage só as perguntas próprias, com endereço de cada uma", () => {
    const faq = faqJsonLd() as {
      "@type": string;
      mainEntity: { name: string; url: string; acceptedAnswer: { text: string } }[];
    };
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toHaveLength(31);
    const daQuemSomos = new Set(PERGUNTAS.map((p) => p.pergunta));
    for (const q of faq.mainEntity) expect(daQuemSomos.has(q.name)).toBe(false);
    expect(faq.mainEntity.map((q) => q.url)).toContain(
      absoluteUrl("/perguntas-frequentes#lance-embutido"),
    );
  });

  it("entra no llms.txt com cada pergunta, antes da seção Optional", () => {
    const texto = textoLlms("https://x");
    expect(texto).toContain("## Perguntas frequentes");
    expect(texto).toContain("(https://x/perguntas-frequentes#lance-embutido)");
    expect(texto).not.toContain("(https://x/perguntas-frequentes#o-que-e-a-adamas)");
    expect(texto.indexOf("## Perguntas frequentes")).toBeLessThan(texto.indexOf("## Optional"));
  });
});

describe("página de investimento imobiliário", () => {
  const pagina = PAGINAS.investimentoImobiliario;
  const head = headDaPagina(pagina, {
    entidades: [servicoJsonLd(pagina, INVESTIMENTO_IMOBILIARIO.servico)],
  });
  const grafo = JSON.parse(head.scripts[0].children) as {
    "@graph": { "@type": string; provider?: { "@id": string } }[];
  };

  it("está no registro, no sitemap e no llms.txt", () => {
    expect(LISTA_DE_PAGINAS.map((p) => p.caminho)).toContain("/investimento-imobiliario");
    expect(textoLlms("https://exemplo.com.br")).toContain(
      "(https://exemplo.com.br/investimento-imobiliario)",
    );
  });

  it("publica a página, a trilha e o serviço prestado pela Adamas", () => {
    expect(grafo["@graph"].map((e) => e["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
      "Service",
    ]);
    expect(grafo["@graph"][2].provider?.["@id"]).toBe(IDS.organizacao);
    // A Adamas presta a assessoria, não o investimento.
    expect((grafo["@graph"][2] as { name?: string }).name).toMatch(/^Assessoria/);
  });

  it("não marca perguntas, crédito nem preço", () => {
    expect(head.scripts[0].children).not.toMatch(/FAQPage|LoanOrCredit|"Offer"/);
  });
});
