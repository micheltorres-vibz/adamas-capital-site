import { createFileRoute } from "@tanstack/react-router";

import { servirVideo } from "@/lib/depoimentos/video.server";

/** Vídeos dos depoimentos da home, com Range (ver video.server.ts). */
export const Route = createFileRoute("/depoimentos/$arquivo")({
  server: {
    handlers: {
      GET: ({ request, params }) => servirVideo(request, params.arquivo),
      HEAD: ({ request, params }) => servirVideo(request, params.arquivo),
    },
  },
});
