import { afterEach, describe, expect, test, vi } from "vitest";

import { consultarPanorama } from "@/lib/mercado/consulta.server";
import { FILTRO_DO_PANORAMA } from "@/lib/mercado/radar";
import { carregarGrupos } from "@/lib/mercado/supabase.server";

vi.mock("@/lib/mercado/supabase.server", () => ({ carregarGrupos: vi.fn() }));

describe("consultarPanorama", () => {
  afterEach(() => vi.restoreAllMocks());

  test("falha de leitura vira null, sem lançar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(carregarGrupos).mockRejectedValueOnce(new Error("fora do ar"));
    await expect(consultarPanorama(FILTRO_DO_PANORAMA)).resolves.toBeNull();
  });

  test("dados que não chegam a tempo viram null, sem travar a página", async () => {
    vi.mocked(carregarGrupos).mockReturnValueOnce(new Promise(() => {}));
    await expect(consultarPanorama(FILTRO_DO_PANORAMA, 20)).resolves.toBeNull();
  });

  test("sem grupos na faixa, não há panorama", async () => {
    vi.mocked(carregarGrupos).mockResolvedValueOnce([]);
    await expect(consultarPanorama(FILTRO_DO_PANORAMA)).resolves.toBeNull();
  });
});
