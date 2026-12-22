import { describe, expect, it } from "vitest";
import { motivoBloqueio, textoMencionaBloqueado } from "./regras";
import { AGENDA, gradeAgenda } from "./dados";

describe("remédios fora do app", () => {
  it("trava receita B, A, antidepressivo e antibiótico", () => {
    expect(motivoBloqueio("Clonazepam 2 mg")).toBe("receita_b");
    expect(motivoBloqueio("Zolpidem 10mg")).toBe("receita_b");
    expect(motivoBloqueio("Metilfenidato 10 mg")).toBe("receita_a");
    expect(motivoBloqueio("Sertralina 50 mg")).toBe("antidepressivo");
    expect(motivoBloqueio("Escitalopram 10 mg")).toBe("antidepressivo");
    expect(motivoBloqueio("Amoxicilina 500 mg")).toBe("antibiotico");
  });

  it("deixa passar remédio contínuo comum", () => {
    for (const nome of ["Losartana 50 mg", "Metformina 850 mg", "Sinvastatina 20 mg", "Levotiroxina 75 mcg", "Anlodipino 5 mg", "Citrato de cálcio"]) {
      expect(motivoBloqueio(nome)).toBeNull();
    }
  });

  it("reconhece pedido no chat", () => {
    expect(textoMencionaBloqueado("preciso renovar meu rivotril")).toBe(true);
    expect(textoMencionaBloqueado("quero receita de antidepressivo")).toBe(true);
    expect(textoMencionaBloqueado("quero renovar a losartana")).toBe(false);
  });
});

describe("agenda", () => {
  it("só tem segunda a sexta, das 10h às 19h30", () => {
    const grade = gradeAgenda();
    expect(grade.length).toBeGreaterThan(0);
    for (const { dia, horarios } of grade) {
      expect(AGENDA.diasDaSemana).toContain(dia.getDay());
      expect(horarios[0].getHours()).toBe(10);
      const ultimo = horarios[horarios.length - 1];
      expect([ultimo.getHours(), ultimo.getMinutes()]).toEqual([19, 30]);
    }
  });
});
