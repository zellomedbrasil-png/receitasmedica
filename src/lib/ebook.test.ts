import { afterEach, describe, expect, it } from "vitest";
import { CHECKOUT, comprarEbook, emLancamento, entregaEbook, precoEbook } from "@/lib/ebook";

const em = (data: string) => emLancamento(new Date(data).getTime());

describe("oferta de lançamento do e-book", () => {
  it("custa R$ 19 até 31/12/2026 às 23h59 de Brasília", () => {
    expect(em("2026-12-31T23:59:59-03:00")).toBe(true);
    expect(precoEbook(true)).toBe(19);
  });
  it("custa R$ 97 a partir de 01/01/2027", () => {
    expect(em("2027-01-01T00:00:00-03:00")).toBe(false);
    expect(precoEbook(false)).toBe(97);
    expect(decodeURIComponent(comprarEbook(false))).toContain("R$ 97");
  });
});

describe("compra do e-book", () => {
  afterEach(() => Object.assign(CHECKOUT, { lancamento: "", depois: "" }));

  it("usa o WhatsApp enquanto não há link de pagamento", () => {
    expect(comprarEbook(true)).toContain("wa.me");
    expect(entregaEbook(true).curta).toContain("WhatsApp");
  });
  it("usa o link do preço vigente e não mistura os dois", () => {
    CHECKOUT.lancamento = "https://pagamento.test/19";
    expect(comprarEbook(true)).toBe("https://pagamento.test/19");
    expect(entregaEbook(true).curta).not.toContain("WhatsApp");
    expect(comprarEbook(false)).toContain("wa.me");
  });
});
