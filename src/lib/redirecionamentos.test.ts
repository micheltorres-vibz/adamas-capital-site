import { describe, expect, it } from "vitest";

import { destinoPermanente } from "@/lib/redirecionamentos";

describe("destinoPermanente", () => {
  it("leva o endereço antigo das perguntas frequentes para o novo, com a consulta", () => {
    expect(destinoPermanente(new URL("https://x/duvidas"))).toBe("/perguntas-frequentes");
    expect(destinoPermanente(new URL("https://x/duvidas?utm_source=a"))).toBe(
      "/perguntas-frequentes?utm_source=a",
    );
  });

  it("deixa os outros endereços passarem", () => {
    expect(destinoPermanente(new URL("https://x/perguntas-frequentes"))).toBeNull();
    expect(destinoPermanente(new URL("https://x/duvidas-extra"))).toBeNull();
    expect(destinoPermanente(new URL("https://x/"))).toBeNull();
  });
});
