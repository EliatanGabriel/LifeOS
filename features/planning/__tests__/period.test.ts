import { describe, expect, it } from "vitest";
import {
  addDaysISO, addMonthsKey, addWeeksKey, currentKey, isValidDateISO, isValidMonthKey, isValidYearKey,
  monthEnd, monthStart, normalizeKey, periodLabel, periodRange, periodRangeLabel, periodShortLabel,
  shiftKey, startOfWeekMonday, weekEnd,
} from "../period";

describe("period math", () => {
  it("startOfWeekMonday handles all weekdays", () => {
    // 2026-12-06 is a Sunday
    expect(startOfWeekMonday("2026-12-06")).toBe("2026-11-30");
    // 2026-11-30 is a Monday
    expect(startOfWeekMonday("2026-11-30")).toBe("2026-11-30");
    // 2026-12-05 Saturday
    expect(startOfWeekMonday("2026-12-05")).toBe("2026-11-30");
  });

  it("weekEnd adds 6 days", () => {
    expect(weekEnd("2026-11-30")).toBe("2026-12-06");
  });

  it("addWeeksKey shifts by 7 days", () => {
    expect(addWeeksKey("2026-11-30", 1)).toBe("2026-12-07");
    expect(addWeeksKey("2026-11-30", -1)).toBe("2026-11-23");
  });

  it("addDaysISO crosses month/year boundaries", () => {
    expect(addDaysISO("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysISO("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("month math", () => {
    expect(monthStart("2026-02")).toBe("2026-02-01");
    expect(monthEnd("2026-02")).toBe("2026-02-28");
    expect(monthEnd("2024-02")).toBe("2024-02-29"); // bissexto
    expect(monthEnd("2026-04")).toBe("2026-04-30");
    expect(monthEnd("2026-12")).toBe("2026-12-31");
    expect(addMonthsKey("2026-12", 1)).toBe("2027-01");
    expect(addMonthsKey("2026-01", -1)).toBe("2025-12");
    expect(addMonthsKey("2026-01", 13)).toBe("2027-02");
  });

  it("validation", () => {
    expect(isValidDateISO("2026-12-06")).toBe(true);
    expect(isValidDateISO("2026-13-01")).toBe(false);
    expect(isValidDateISO("2026-02-30")).toBe(false);
    expect(isValidDateISO("2026-12")).toBe(false);
    expect(isValidMonthKey("2026-12")).toBe(true);
    expect(isValidMonthKey("2026-13")).toBe(false);
    expect(isValidYearKey("2026")).toBe(true);
    expect(isValidYearKey("26")).toBe(false);
  });

  it("currentKey", () => {
    expect(currentKey("weekly", "2026-12-06")).toBe("2026-11-30");
    expect(currentKey("monthly", "2026-12-06")).toBe("2026-12");
    expect(currentKey("annual", "2026-12-06")).toBe("2026");
  });

  it("normalizeKey falls back to current when invalid", () => {
    expect(normalizeKey("weekly", "garbage", "2026-12-06")).toBe("2026-11-30");
    expect(normalizeKey("weekly", "2026-12-03", "2026-12-06")).toBe("2026-11-30"); // normaliza para segunda
    expect(normalizeKey("monthly", "2026-13", "2026-12-06")).toBe("2026-12");
    expect(normalizeKey("monthly", "2026-11", "2026-12-06")).toBe("2026-11");
    expect(normalizeKey("annual", "abc", "2026-12-06")).toBe("2026");
    expect(normalizeKey("annual", "2025", "2026-12-06")).toBe("2025");
  });

  it("shiftKey", () => {
    expect(shiftKey("weekly", "2026-11-30", 1)).toBe("2026-12-07");
    expect(shiftKey("monthly", "2026-12", -1)).toBe("2026-11");
    expect(shiftKey("annual", "2026", -1)).toBe("2025");
  });

  it("periodRange", () => {
    expect(periodRange("weekly", "2026-11-30")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(periodRange("monthly", "2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(periodRange("annual", "2026")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
  });

  it("labels in Portuguese", () => {
    expect(periodLabel("weekly", "2026-11-30")).toContain("30/11/2026");
    expect(periodLabel("monthly", "2026-12")).toBe("Dezembro 2026");
    expect(periodLabel("annual", "2026")).toBe("2026");
    expect(periodRangeLabel("weekly", "2026-11-30")).toBe("30/11/2026 – 06/12/2026");
    expect(periodShortLabel("monthly", "2026-12")).toBe("Dez/2026");
  });
});
