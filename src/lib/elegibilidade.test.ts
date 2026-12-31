import { describe, expect, it } from "vitest";
import { avaliar } from "./elegibilidade";

describe("avaliar", () => {
  it("espera todas as respostas quando nada encerra o teste", () => {
    expect(avaliar({})).toBeNull();
    expect(avaliar({ uso: "ja_uso" })).toBeNull();
    expect(avaliar({ uso: "ja_uso", tipo: "pressao" })).toBeNull();
  });

  it("encerra cedo quem quer começar um remédio novo", () => {
    expect(avaliar({ uso: "primeira_vez" })).toEqual({ tipo: "nao_elegivel", motivo: "inicio" });
  });

  it("receita azul, amarela ou branca especial segue, depois da pergunta de sintomas", () => {
    expect(avaliar({ uso: "ja_uso", tipo: "controlado" })).toBeNull();
    expect(avaliar({ uso: "ja_uso", tipo: "controlado", sintomas: "nao" })).toEqual({
      tipo: "provavel",
      ressalva: false,
      controlado: true,
    });
    expect(avaliar({ uso: "primeira_vez", tipo: "controlado" })).toEqual({ tipo: "nao_elegivel", motivo: "inicio" });
  });

  it("não renova antibiótico", () => {
    expect(avaliar({ uso: "ja_uso", tipo: "antibiotico" })).toEqual({
      tipo: "nao_elegivel",
      motivo: "antibiotico",
    });
  });

  it("sintoma novo tem prioridade sobre tudo", () => {
    expect(avaliar({ uso: "ja_uso", tipo: "controlado", sintomas: "sim" })).toEqual({ tipo: "urgencia" });
  });

  it("classifica os casos prováveis e a dúvida", () => {
    expect(avaliar({ uso: "ja_uso", tipo: "pressao", sintomas: "nao" })).toEqual({
      tipo: "provavel",
      ressalva: false,
    });
    expect(avaliar({ uso: "ja_uso", tipo: "outro_continuo", sintomas: "nao" })).toEqual({
      tipo: "provavel",
      ressalva: true,
    });
    expect(avaliar({ uso: "ja_uso", tipo: "nao_sei", sintomas: "nao" })).toEqual({ tipo: "duvida" });
  });
});
