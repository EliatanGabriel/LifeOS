import { describe, it, expect } from "vitest";
import { goalRemaining, isGoalOverdue, isGoalDueSoon, isGoalStalled, daysUntilDue, goalPriorityRank } from "@/features/goals/utils";

const base = { status: "active", priority: "medium", progressPercent: 50, metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 50, targetDate: null, unit: null };
const TODAY = "2026-12-06";

describe("goalPriorityRank", () => {
  it("ordena urgente>alta>média>baixa", () => {
    expect(goalPriorityRank("urgent")).toBeLessThan(goalPriorityRank("high"));
    expect(goalPriorityRank("high")).toBeLessThan(goalPriorityRank("medium"));
    expect(goalPriorityRank("medium")).toBeLessThan(goalPriorityRank("low"));
  });
});

describe("isGoalOverdue", () => {
  it("ativa + prazo passado + não concluída", () => {
    expect(isGoalOverdue({ ...base, targetDate: "2026-12-01" }, TODAY)).toBe(true);
    expect(isGoalOverdue({ ...base, targetDate: "2026-12-01", progressPercent: 100 }, TODAY)).toBe(false);
    expect(isGoalOverdue({ ...base, targetDate: "2026-12-01", status: "done" }, TODAY)).toBe(false);
    expect(isGoalOverdue({ ...base, targetDate: "2026-12-10" }, TODAY)).toBe(false);
    expect(isGoalOverdue({ ...base, targetDate: null }, TODAY)).toBe(false);
  });
});

describe("daysUntilDue / isGoalDueSoon", () => {
  it("calcula dias restantes", () => {
    expect(daysUntilDue({ ...base, targetDate: "2026-12-10" }, TODAY)).toBe(4);
    expect(daysUntilDue({ ...base, targetDate: "2026-12-01" }, TODAY)).toBe(-5);
    expect(daysUntilDue({ ...base, targetDate: null }, TODAY)).toBeNull();
  });
  it("próximas do prazo dentro da janela e não atrasadas", () => {
    expect(isGoalDueSoon({ ...base, targetDate: "2026-12-08" }, 7, TODAY)).toBe(true);
    expect(isGoalDueSoon({ ...base, targetDate: "2026-12-01" }, 7, TODAY)).toBe(false); // atrasada não conta
    expect(isGoalDueSoon({ ...base, targetDate: "2026-12-08", progressPercent: 100 }, 7, TODAY)).toBe(false);
  });
});

describe("goalRemaining", () => {
  it("concluída", () => {
    expect(goalRemaining({ ...base, progressPercent: 100 }).label).toBe("Concluída");
    expect(goalRemaining({ ...base, status: "done" }).label).toBe("Concluída");
  });
  it("numérica: faltam valor + unidade", () => {
    const r = goalRemaining({ ...base, metricType: "numeric", startValue: 0, targetValue: 100, currentValue: 30, progressPercent: 30, unit: "kg" });
    expect(r.numeric).toBe(70);
    expect(r.label).toBe("Faltam 70 kg");
  });
  it("booleana: faltam %", () => {
    expect(goalRemaining({ ...base, progressPercent: 25 }).label).toBe("Faltam 75%");
    expect(goalRemaining({ ...base, progressPercent: 25 }).percent).toBe(75);
  });
});

describe("isGoalStalled", () => {
  it("ativa sem update recente / nunca atualizada", () => {
    expect(isGoalStalled(base, null, 14, TODAY)).toBe(true);
    expect(isGoalStalled(base, "2026-11-01T10:00:00", 14, TODAY)).toBe(true);
    expect(isGoalStalled(base, "2026-12-05T10:00:00", 14, TODAY)).toBe(false);
    expect(isGoalStalled({ ...base, progressPercent: 100 }, null, 14, TODAY)).toBe(false);
    expect(isGoalStalled({ ...base, status: "paused" }, null, 14, TODAY)).toBe(false);
  });
});
