import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHECKOUT, DURACAO_OFERTA, comprarEbook, entregaEbook, fimDaOferta, precoEbook } from "@/lib/ebook";

const T0 = 1_800_000_000_000;

beforeEach(() => localStorage.clear());
const LINKS = { ...CHECKOUT };
afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(CHECKOUT, LINKS);
});

describe("oferta de 24 horas do e-book", () => {
  it("custa R$ 49 na oferta e R$ 97 depois", () => {
    expect(precoEbook(true)).toBe(49);
    expect(precoEbook(false)).toBe(97);
    expect(decodeURIComponent(comprarEbook(false))).toContain("R$ 97");
  });
  it("conta da primeira visita e não recomeça", () => {
    const fim = fimDaOferta(T0);
    expect(fim).toBe(T0 + DURACAO_OFERTA);
    expect(fimDaOferta(T0 + 3_600_000)).toBe(fim);
    expect(fimDaOferta(T0 + 10 * DURACAO_OFERTA)).toBe(fim);
  });
  it("não oferece prazo sem onde guardar o início ou com data inválida", () => {
    localStorage.setItem("receitas-ebook-primeira-visita", "abc");
    expect(fimDaOferta(T0)).toBe(0);
    localStorage.setItem("receitas-ebook-primeira-visita", String(T0 + 1));
    expect(fimDaOferta(T0)).toBe(0);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(fimDaOferta(T0)).toBe(0);
  });
});

describe("compra do e-book", () => {
  it("leva a oferta de R$ 49 para a Cakto", () => {
    expect(comprarEbook(true)).toBe("https://pay.cakto.com.br/daitrcn_1575236");
  });
  it("usa o WhatsApp enquanto não há link de pagamento", () => {
    Object.assign(CHECKOUT, { oferta: "", depois: "" });
    expect(comprarEbook(true)).toContain("wa.me");
    expect(entregaEbook(true).curta).toContain("WhatsApp");
  });
  it("usa o link do preço vigente e não mistura os dois", () => {
    Object.assign(CHECKOUT, { oferta: "https://pagamento.test/49", depois: "" });
    expect(comprarEbook(true)).toBe("https://pagamento.test/49");
    expect(entregaEbook(true).curta).not.toContain("WhatsApp");
    expect(comprarEbook(false)).toContain("wa.me");
  });
});
