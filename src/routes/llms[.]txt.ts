import { createFileRoute } from "@tanstack/react-router";

import { textoLlms } from "@/lib/llms";
import { origemDoSite } from "@/lib/seo";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async ({ request }) =>
        new Response(textoLlms(origemDoSite(request)), {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
