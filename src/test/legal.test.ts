import { describe, expect, it } from "vitest";
import privacidade from "@/content/privacidade.md?raw";
import reembolso from "@/content/reembolso.md?raw";
import termos from "@/content/termos.md?raw";

describe("textos legais publicados", () => {
  it.each(Object.entries({ privacidade, reembolso, termos }))("%s não tem trecho pendente", (_, texto) => {
    expect(texto.trim().length).toBeGreaterThan(0);
    expect(texto).not.toMatch(/\[|\]|PENDENTE/);
  });
});
