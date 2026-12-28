import { describe, expect, it } from "vitest";
import { ehApp } from "@/lib/consentimento";

describe("ehApp", () => {
  it.each([
    ["receitas.site", "/app"],
    ["receitas.site", "/app/"],
    ["receitas.site", "/app/equipe/pacientes"],
    ["receitas.site", "/App/receitas"],
    ["app.receitas.site", "/"],
    ["app.receitas.site", "/receitas"],
  ])("%s%s é o app", (hostname, pathname) => {
    expect(ehApp({ hostname, pathname })).toBe(true);
  });

  it.each([
    ["receitas.site", "/"],
    ["www.receitas.site", "/quiz"],
    ["receitas.site", "/aplicativo"],
    ["receitas.site", "/privacidade"],
  ])("%s%s é o site", (hostname, pathname) => {
    expect(ehApp({ hostname, pathname })).toBe(false);
  });
});
