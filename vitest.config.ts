import { defineConfig } from "vitest/config";
import tsConfigPaths from "vite-tsconfig-paths";

// Config própria: os testes são de funções puras e não precisam dos plugins do app.
export default defineConfig({
  plugins: [tsConfigPaths({ projects: ["./tsconfig.json"] })],
  test: { include: ["src/**/*.test.ts"] },
});
