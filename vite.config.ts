import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

export default defineConfig({
  resolve: {
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/*.server.ts"],
          specifiers: ["server-only"],
        },
      },
    }),
    // Build para Cloudflare Workers. A config final do wrangler é gerada em
    // .output/server/wrangler.json a partir do wrangler.jsonc da raiz.
    nitro({
      preset: "cloudflare-module",
      cloudflare: {
        deployConfig: true,
        nodeCompat: true,
        exports: "./src/exports.cloudflare.ts",
      },
    }),
    react(),
  ],
});
