import { describe, expect, it } from "vitest";
import { comprarEbook, emLancamento, precoEbook } from "@/lib/ebook";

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
