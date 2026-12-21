import { createFileRoute } from "@tanstack/react-router";

import { LISTA_DE_PAGINAS } from "@/lib/paginas";
import { origemDoSite } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origem = origemDoSite(request);
        // Só páginas do registro (src/lib/paginas.ts): públicas, canônicas e prontas.
        const urls = LISTA_DE_PAGINAS.map((pagina) =>
          [
            "  <url>",
            `    <loc>${origem}${pagina.caminho}</loc>`,
            `    <lastmod>${pagina.atualizadoEm}</lastmod>`,
            `    <changefreq>${pagina.sitemap.frequencia}</changefreq>`,
            `    <priority>${pagina.sitemap.prioridade}</priority>`,
            "  </url>",
          ].join("\n"),
        );

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
        return new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
