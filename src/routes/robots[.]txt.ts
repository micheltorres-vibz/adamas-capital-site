import { createFileRoute } from "@tanstack/react-router";

import { origemDoSite } from "@/lib/seo";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const corpo = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${origemDoSite(request)}/sitemap.xml
`;
        return new Response(corpo, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
