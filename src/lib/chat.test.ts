import { afterEach, describe, expect, it, vi } from "vitest";

async function carregar(url: string) {
  vi.resetModules();
  vi.stubEnv("VITE_DMCHAMP_WIDGET_URL", url);
  return (await import("./chat")).CHAT_URL;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("chat do DM Champ", () => {
  it("aceita o endereço oficial, com ou sem agente", async () => {
    const url = "https://api.dmchamp.com/v1/chat-widget/abc123";
    expect(await carregar(url)).toBe(url);
    expect(await carregar(`${url}?agent=XYZ9`)).toBe(`${url}?agent=XYZ9`);
  });

  it("fica desligado sem endereço ou com outro domínio", async () => {
    expect(await carregar("")).toBe("");
    expect(await carregar("https://exemplo.com/v1/chat-widget/abc123")).toBe("");
    expect(await carregar("https://api.dmchamp.com.exemplo.com/v1/chat-widget/abc")).toBe("");
  });
});
