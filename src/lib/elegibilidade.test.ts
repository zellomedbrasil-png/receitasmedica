import { describe, expect, it } from "vitest";
import { avaliar, levaAoAgendamento, mostraAvisoEmergencia, proximaPergunta } from "./elegibilidade";

describe("proximaPergunta", () => {
  it("pula a pergunta do tipo de remédio para quem ainda não toma", () => {
    expect(proximaPergunta({})).toBe("uso");
    expect(proximaPergunta({ uso: "primeira_vez" })).toBe("sintomas");
    expect(proximaPergunta({ uso: "ja_uso" })).toBe("tipo");
    expect(proximaPergunta({ uso: "ja_uso", tipo: "pressao" })).toBe("sintomas");
    expect(proximaPergunta({ uso: "ja_uso", tipo: "pressao", sintomas: "nao" })).toBeNull();
  });
});

describe("avaliar", () => {
  it("espera todas as respostas", () => {
    expect(avaliar({ uso: "primeira_vez" })).toBeNull();
    expect(avaliar({ uso: "ja_uso", tipo: "controlado" })).toBeNull();
  });

  it("quem ainda não toma vai para consulta nova, não é dispensado", () => {
    const r = avaliar({ uso: "primeira_vez", sintomas: "nao" });
    expect(r).toEqual({ tipo: "consulta_nova" });
    expect(levaAoAgendamento(r!)).toBe(true);
  });

  it("controle especial e antibiótico seguem para consulta, com aviso", () => {
    const r = avaliar({ uso: "ja_uso", tipo: "controlado", sintomas: "nao" });
    expect(r).toEqual({ tipo: "fora_do_escopo", motivo: "controlado" });
    expect(levaAoAgendamento(r!)).toBe(true);
    expect(avaliar({ uso: "ja_uso", tipo: "antibiotico", sintomas: "nao" })).toEqual({
      tipo: "fora_do_escopo",
      motivo: "antibiotico",
    });
  });

  it("sintoma novo também agenda, com aviso de emergência", () => {
    const r = avaliar({ uso: "primeira_vez", sintomas: "sim" });
    expect(r).toEqual({ tipo: "urgencia" });
    expect(levaAoAgendamento(r!)).toBe(true);
    expect(mostraAvisoEmergencia(r!)).toBe(true);
    expect(avaliar({ uso: "ja_uso", tipo: "pressao", sintomas: "sim" })).toEqual({ tipo: "urgencia" });
  });

  it("classifica renovação e dúvida", () => {
    expect(avaliar({ uso: "ja_uso", tipo: "pressao", sintomas: "nao" })).toEqual({
      tipo: "renovacao",
      ressalva: false,
    });
    expect(avaliar({ uso: "ja_uso", tipo: "outro_continuo", sintomas: "nao" })).toEqual({
      tipo: "renovacao",
      ressalva: true,
    });
    expect(avaliar({ uso: "ja_uso", tipo: "nao_sei", sintomas: "nao" })).toEqual({ tipo: "duvida" });
  });
});
