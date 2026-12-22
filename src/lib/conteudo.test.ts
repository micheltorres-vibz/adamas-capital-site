import { describe, expect, it } from "vitest";

import { mesAno } from "@/lib/conteudo";

describe("mesAno", () => {
  it("escreve a data-base como mês abreviado e ano", () => {
    expect(mesAno("2026-09-01")).toBe("set/2026");
    expect(mesAno("2026-12-01")).toBe("dez/2026");
  });
});
