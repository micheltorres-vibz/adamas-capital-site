import { createFileRoute } from "@tanstack/react-router";

import { origemDoSite } from "@/lib/seo";

/** Páginas estáticas. Acrescente aqui cada rota nova; o blog entrará via CMS. */
const PAGINAS = [
  { path: "/", priority: "1.0", changefreq: "monthly" },
  { path: "/simulador-de-lance", priority: "0.8", changefreq: "monthly" },
  { path: "/radar-de-grupos", priority: "0.8", changefreq: "monthly" },
  { path: "/quem-somos", priority: "0.7", changefreq: "monthly" },
  { path: "/politica-de-privacidade", priority: "0.3", changefreq: "yearly" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origem = origemDoSite(request);
        const urls = PAGINAS.map((pagina) =>
          [
            "  <url>",
            `    <loc>${origem}${pagina.path}</loc>`,
            `    <changefreq>${pagina.changefreq}</changefreq>`,
            `    <priority>${pagina.priority}</priority>`,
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
