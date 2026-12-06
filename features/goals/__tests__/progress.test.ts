import { describe, expect, it } from "vitest";
import { calcProgress, clampPercent, computeGoalProgress, goalTypeOf, initialProgressValues, storedMetricType, GOAL_TYPE_META } from "../progress";

describe("goalTypeOf (compatibilidade)", () => {
  it("mapeia tipos armazenados", () => {
    expect(goalTypeOf("numeric")).toBe("numeric");
    expect(goalTypeOf("completion")).toBe("completion");
    expect(goalTypeOf("boolean")).toBe("progress"); // legado manual % → progresso
    expect(goalTypeOf("progress")).toBe("progress");
    expect(goalTypeOf(undefined)).toBe("progress");
    expect(goalTypeOf(null)).toBe("progress");
    expect(goalTypeOf("")).toBe("progress");
  });
  it("storedMetricType", () => {
    expect(storedMetricType("completion")).toBe("completion");
    expect(storedMetricType("numeric")).toBe("numeric");
    expect(storedMetricType("progress")).toBe("boolean");
  });
});

describe("TIPO 1 — Conclusão (sim/não)", () => {
  const base = { metricType: "completion", startValue: 0, targetValue: 100, currentValue: 0 };
  it("começa 0%", () => expect(computeGoalProgress({ ...base, status: "active" })).toBe(0));
  it("concluída → 100%", () => expect(computeGoalProgress({ ...base, status: "done" })).toBe(100));
  it("não exige valores; progresso inicial automático", () => {
    const v = initialProgressValues("completion", {});
    expect(v).toMatchObject({ startValue: 0, targetValue: 100, currentValue: 0, progressPercent: 0 });
  });
});

describe("TIPO 2 — Mensurável (valor)", () => {
  it("(atual / desejado) × 100", () => {
    expect(computeGoalProgress({ metricType: "numeric", startValue: 0, targetValue: 100, currentValue: 30, status: "active" })).toBe(30);
  });
  it("considera valor inicial quando aplicável", () => {
    // de 100→1000, atual 550 → 50%
    expect(computeGoalProgress({ metricType: "numeric", startValue: 100, targetValue: 1000, currentValue: 550, status: "active" })).toBe(50);
  });
  it("não ultrapassa 100%", () => {
    expect(computeGoalProgress({ metricType: "numeric", startValue: 0, targetValue: 10, currentValue: 999, status: "active" })).toBe(100);
  });
  it("não negativo", () => {
    expect(computeGoalProgress({ metricType: "numeric", startValue: 0, targetValue: 10, currentValue: -5, status: "active" })).toBe(0);
  });
  it("range zero", () => {
    expect(computeGoalProgress({ metricType: "numeric", startValue: 5, targetValue: 5, currentValue: 5, status: "active" })).toBe(100);
    expect(computeGoalProgress({ metricType: "numeric", startValue: 5, targetValue: 5, currentValue: 3, status: "active" })).toBe(0);
  });
  it("unidade livre (não restrita a monetário)", () => {
    expect(GOAL_TYPE_META.numeric.examples.some((e) => /livro|hora|cliente/i.test(e))).toBe(true);
  });
  it("progresso inicial automático com valor atual", () => {
    const v = initialProgressValues("numeric", { startValue: 0, targetValue: 200, currentValue: 50 });
    expect(v.progressPercent).toBe(25);
  });
});

describe("TIPO 3 — Progresso (%)", () => {
  it("começa 0%", () => {
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 0, status: "active" })).toBe(0);
    expect(initialProgressValues("progress", {}).progressPercent).toBe(0);
  });
  it("manual 0..100 clampado", () => {
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 45, status: "active" })).toBe(45);
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 150, status: "active" })).toBe(100);
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: -10, status: "active" })).toBe(0);
  });
  it("100% permite marcar concluída; status done força 100", () => {
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 100, status: "active" })).toBe(100);
    expect(computeGoalProgress({ metricType: "boolean", startValue: 0, targetValue: 100, currentValue: 0, status: "done" })).toBe(100);
  });
});

describe("status done sempre 100", () => {
  it("qualquer tipo concluído = 100", () => {
    expect(computeGoalProgress({ metricType: "numeric", startValue: 0, targetValue: 100, currentValue: 0, status: "done" })).toBe(100);
    expect(computeGoalProgress({ metricType: "completion", startValue: 0, targetValue: 100, currentValue: 0, status: "done" })).toBe(100);
  });
});

describe("compat retro", () => {
  it("calcProgress alias", () => {
    expect(calcProgress("numeric", 0, 100, 50, "active")).toBe(50);
    expect(calcProgress("boolean", 0, 100, 50, "active")).toBe(50);
    expect(calcProgress("completion", 0, 100, 0, "done")).toBe(100);
  });
  it("clampPercent", () => { expect(clampPercent(150)).toBe(100); expect(clampPercent(-3)).toBe(0); expect(clampPercent(NaN)).toBe(0); });
});
