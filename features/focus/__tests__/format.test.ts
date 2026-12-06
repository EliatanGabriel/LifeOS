import { describe, it, expect } from "vitest";
import { formatDuration } from "@/features/focus/format";

describe("formatDuration", () => {
  it("segundos", () => expect(formatDuration(45)).toBe("45s"));
  it("minutos+segundos", () => expect(formatDuration(125)).toBe("2m 5s"));
  it("horas+minutos", () => expect(formatDuration(3661)).toBe("1h 1m"));
  it("zero/negativo", () => { expect(formatDuration(0)).toBe("0s"); expect(formatDuration(-5)).toBe("0s"); });
});
