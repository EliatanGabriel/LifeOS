import { describe, it, expect } from "vitest";
import { pctDelta, previousPeriod, type Period } from "@/features/reports/period";

describe("pctDelta", () => {
  it("não inventa base quando previous é 0", () => {
    expect(pctDelta(5, 0)).toBeNull();
    expect(pctDelta(0, 0)).toBe(0);
  });
  it("calcula variação percentual arredondada", () => {
    expect(pctDelta(150, 100)).toBe(50);
    expect(pctDelta(50, 100)).toBe(-50);
    expect(pctDelta(1, 3)).toBe(-67);
  });
});

describe("previousPeriod", () => {
  it("período anterior com mesma duração", () => {
    const p: Period = { start: "2026-12-01", end: "2026-12-31", label: "Mês atual", preset: "month" };
    const prev = previousPeriod(p);
    // mesma duração (31 dias), imediatamente antes do início
    expect(prev.start).toBe("2026-10-31");
    expect(prev.end).toBe("2026-11-30");
    expect(prev.preset).toBe("custom");
  });
});
