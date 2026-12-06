import { describe, expect, it } from "vitest";
import { buildHistory } from "../history";

describe("buildHistory", () => {
  const today = "2026-12-06"; // domingo; semana atual 2026-11-30

  it("includes saved periods, marks gaps, sorts desc, marks current", () => {
    const entries = buildHistory("weekly", "2026-11-30", [
      { key: "2026-11-30", updatedAt: "2026-11-30T10:00:00.000Z", preview: "focus" },
      { key: "2026-11-09", updatedAt: "2026-11-09T10:00:00.000Z", preview: null },
      { key: "2025-01-06", updatedAt: "2025-01-06T10:00:00.000Z", preview: "old" }, // fora da janela, preservado
    ], today);

    // período atual primeiro
    expect(entries[0].key).toBe("2026-11-30");
    expect(entries[0].isCurrent).toBe(true);
    expect(entries[0].hasPlan).toBe(true);
    expect(entries[0].preview).toBe("focus");

    // semana salva antiga preservada
    expect(entries.some((e) => e.key === "2025-01-06" && e.hasPlan)).toBe(true);

    // lacunas sem planejamento identificadas
    const gap = entries.find((e) => e.key === "2026-11-23");
    expect(gap).toBeDefined();
    expect(gap!.hasPlan).toBe(false);

    // ordenação desc
    const keys = entries.map((e) => e.key);
    expect([...keys].sort().reverse()).toEqual(keys);
  });

  it("monthly window + saved months", () => {
    const entries = buildHistory("monthly", "2026-12", [{ key: "2026-12", updatedAt: null, preview: null }], today);
    expect(entries[0].key).toBe("2026-12");
    expect(entries.some((e) => e.key === "2026-11")).toBe(true);
    expect(entries.find((e) => e.key === "2026-12")?.hasPlan).toBe(true);
    expect(entries.find((e) => e.key === "2026-11")?.hasPlan).toBe(false);
  });

  it("annual preserves old years", () => {
    const entries = buildHistory("annual", "2026", [{ key: "1999", updatedAt: null, preview: "old" }], today);
    expect(entries.some((e) => e.key === "1999" && e.hasPlan)).toBe(true);
    expect(entries[0].key).toBe("2026");
  });
});
