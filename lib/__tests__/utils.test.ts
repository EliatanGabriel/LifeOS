import { describe, it, expect } from "vitest";
import { cn, formatCurrencyBRL, formatDateBR, addDays, addMonths, nextRecurrenceDate, todayISO } from "@/lib/utils";

describe("cn", () => {
  it("mescla classes e resolve conflitos tailwind", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("a", false, undefined, "b")).toBe("a b");
  });
});

describe("formatCurrencyBRL", () => {
  it("formata centavos em BRL pt-BR", () => {
    const brl = (cents: number) => formatCurrencyBRL(cents).replace(/\u00A0/g, " ");
    expect(brl(123456)).toBe("R$ 1.234,56");
    expect(brl(0)).toBe("R$ 0,00");
    expect(brl(-500)).toBe("-R$ 5,00");
  });
});

describe("formatDateBR", () => {
  it("converte ISO para dd/mm/yyyy", () => {
    expect(formatDateBR("2026-12-06")).toBe("06/12/2026");
  });
  it("devolve entrada inalterada se inválida", () => {
    expect(formatDateBR("2026-12")).toBe("2026-12");
  });
});

describe("datas", () => {
  it("addDays cruza meses/ano e fins de semana", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("addMonths mantém o dia", () => {
    expect(addMonths("2026-01-15", 1)).toBe("2026-02-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });
  it("nextRecurrenceDate", () => {
    expect(nextRecurrenceDate("2026-12-06", "daily")).toBe("2026-12-07");
    expect(nextRecurrenceDate("2026-12-06", "weekly")).toBe("2026-12-13");
    expect(nextRecurrenceDate("2026-12-06", "monthly")).toBe("2027-01-06");
  });
  it("todayISO tem formato yyyy-mm-dd", () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
