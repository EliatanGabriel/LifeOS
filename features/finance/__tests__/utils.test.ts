import { describe, it, expect } from "vitest";
import { toCents, fromCents, monthKey, addMonthsKey, clampDay, ymd } from "@/features/finance/utils";
import { pctDelta } from "@/features/reports/period";

describe("centavos", () => {
  it("toCents/fromCents", () => {
    expect(toCents("12.34")).toBe(1234);
    expect(toCents("12,34")).toBe(1234);
    expect(toCents(0.1)).toBe(10);
    expect(fromCents(1234)).toBe(12.34);
  });
});

describe("meses", () => {
  it("monthKey", () => expect(monthKey("2026-12-06")).toBe("2026-12"));
  it("addMonthsKey cruza ano", () => {
    expect(addMonthsKey("2026-12", 1)).toBe("2027-01");
    expect(addMonthsKey("2026-01", -1)).toBe("2025-12");
    expect(addMonthsKey("2026-12", -12)).toBe("2025-12");
  });
  it("clampDay/ymd", () => {
    expect(clampDay(2026, 2, 31)).toBe(28); // fev 2026
    expect(ymd(2026, 2, 31)).toBe("2026-02-28");
  });
});

describe("pctDelta (comparação)", () => {
  it("não inventa base", () => {
    expect(pctDelta(5, 0)).toBeNull();
    expect(pctDelta(0, 0)).toBe(0);
    expect(pctDelta(150, 100)).toBe(50);
    expect(pctDelta(50, 100)).toBe(-50);
  });
});
