import { describe, expect, test } from "vitest";

import { mascararWhatsapp, nomeValido, whatsappE164, whatsappValido } from "./whatsapp";

describe("WhatsApp", () => {
  test("máscara progressiva, como na LP integrada", () => {
    expect(mascararWhatsapp("11")).toBe("11");
    expect(mascararWhatsapp("1190")).toBe("(11) 90");
    expect(mascararWhatsapp("1133334444")).toBe("(11) 3333-4444");
    expect(mascararWhatsapp("11900000001")).toBe("(11) 90000-0001");
    expect(mascararWhatsapp("119000000019999")).toBe("(11) 90000-0001");
    expect(mascararWhatsapp("+351 912 345 678a")).toBe("+351 912 345 678");
  });

  test("validação e E.164", () => {
    expect(whatsappValido("(11) 9000-000")).toBe(false);
    expect(whatsappValido("(11) 90000-0001")).toBe(true);
    expect(whatsappE164("(11) 90000-0001")).toBe("+5511900000001");
    expect(whatsappE164("+351 912 345 678")).toBe("+351912345678");
  });

  test("nome e sobrenome", () => {
    expect(nomeValido("Ana")).toBe(false);
    expect(nomeValido("  Ana   Lima ")).toBe(true);
  });
});
