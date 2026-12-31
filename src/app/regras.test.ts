import { describe, expect, it } from "vitest";
import { categoria, ehAntibiotico, ehAntidepressivo, exigeNotificacao, textoMencionaAntibiotico, textoMencionaNotificacao } from "./regras";
import { responder } from "./assistente";
import { AGENDA, gradeAgenda, partesFortaleza } from "./dados";

describe("remédios fora do app", () => {
  it("reconhece remédio de receita azul (B) e amarela (A) para avisar o médico", () => {
    expect(exigeNotificacao("Clonazepam 2 mg")).toBe("receita_b");
    expect(exigeNotificacao("Zolpidem 10mg")).toBe("receita_b");
    expect(exigeNotificacao("Metilfenidato 10 mg")).toBe("receita_a");
    expect(exigeNotificacao("Sertralina 50 mg")).toBeNull();
    expect(exigeNotificacao("Escitalopram 10 mg")).toBeNull();
    expect(exigeNotificacao("Amoxicilina 500 mg")).toBeNull();
  });

  it("reconhece antidepressivo e antibiótico para a triagem certa", () => {
    expect(ehAntidepressivo("Sertralina 50 mg")).toBe(true);
    expect(categoria("Escitalopram 10 mg")).toBe("antidepressivo");
    expect(ehAntibiotico("Amoxicilina 500 mg")).toBe(true);
    expect(ehAntidepressivo("Losartana 50 mg")).toBe(false);
  });

  it("deixa passar remédio contínuo comum", () => {
    for (const nome of ["Losartana 50 mg", "Metformina 850 mg", "Sinvastatina 20 mg", "Levotiroxina 75 mcg", "Anlodipino 5 mg", "Citrato de cálcio"]) {
      expect(exigeNotificacao(nome)).toBeNull();
    }
  });

  it("reconhece pedido no chat", () => {
    expect(textoMencionaNotificacao("preciso renovar meu rivotril")).toBe(true);
    expect(textoMencionaNotificacao("quero receita de antidepressivo")).toBe(false);
    expect(textoMencionaAntibiotico("preciso de um antibiótico")).toBe(true);
    expect(textoMencionaNotificacao("quero renovar a losartana")).toBe(false);
  });
});

describe("assistente", () => {
  it("risco de se machucar vai para CVV 188 e alerta a equipe", () => {
    const r = responder("às vezes penso em me matar");
    expect(r.alerta).toBe(true);
    expect(r.texto).toContain("188");
  });
  it("antibiótico leva à consulta nova", () => {
    expect(responder("preciso de antibiótico pra garganta").acoes).toContain("quadro");
  });
});

describe("agenda", () => {
  it("só tem segunda a sexta, das 10h às 19h30 no horário de Fortaleza", () => {
    const grade = gradeAgenda();
    expect(grade.length).toBeGreaterThan(0);
    for (const { dia, horarios } of grade) {
      expect(AGENDA.diasDaSemana).toContain(partesFortaleza(dia).semana);
      expect(partesFortaleza(horarios[0]).hora).toBe(10);
      const ultimo = partesFortaleza(horarios[horarios.length - 1]);
      expect([ultimo.hora, ultimo.minuto]).toEqual([19, 30]);
      // 10h de Fortaleza = 13h UTC
      expect(horarios[0].getUTCHours()).toBe(13);
    }
  });
});

describe("reserva", () => {
  it("vale 2 horas e depois libera", async () => {
    const { reservaValida, minutosParaPagar } = await import("./dados");
    const base = { id: "x", pacienteId: "p", criadoEm: "", tipo: "renovacao" as const, medicamentoIds: [], triagem: null, pagamento: "avulsa" as const, consultaId: "c" };
    const daqui = (min: number) => new Date(Date.now() + min * 60000).toISOString();
    expect(reservaValida({ ...base, status: "aguardando_pagamento", reservadoAte: daqui(119) })).toBe(true);
    expect(minutosParaPagar({ ...base, status: "aguardando_pagamento", reservadoAte: daqui(119) })).toBe(119);
    expect(reservaValida({ ...base, status: "aguardando_pagamento", reservadoAte: daqui(-1) })).toBe(false);
    expect(reservaValida({ ...base, status: "agendado", reservadoAte: daqui(60) })).toBe(false);
  });
});

describe("plantão: horário de atendimento", () => {
  // Horários em UTC; Fortaleza é UTC-3.
  it("online de segunda a sexta, das 10h às 20h", async () => {
    const { emAtendimento } = await import("./dados");
    expect(emAtendimento(Date.parse("2026-12-30T13:00:00Z"))).toBe(true); // qua 10h
    expect(emAtendimento(Date.parse("2026-12-30T22:59:00Z"))).toBe(true); // qua 19h59
    expect(emAtendimento(Date.parse("2026-12-30T23:00:00Z"))).toBe(false); // qua 20h
    expect(emAtendimento(Date.parse("2027-01-02T15:00:00Z"))).toBe(false); // sábado
    expect(emAtendimento(Date.parse("2027-01-01T15:00:00Z"))).toBe(false); // feriado
  });
  it("diz quando volta o atendimento", async () => {
    const { proximoAtendimento } = await import("./dados");
    expect(proximoAtendimento(Date.parse("2026-12-30T10:00:00Z"))).toBe("hoje"); // qua 7h
    expect(proximoAtendimento(Date.parse("2026-12-29T23:30:00Z"))).toBe("amanhã"); // ter 20h30
    expect(proximoAtendimento(Date.parse("2026-12-31T23:30:00Z"))).toBe("segunda"); // qui 20h30, sexta é feriado
  });
});
