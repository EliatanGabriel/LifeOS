import { describe, it, expect } from "vitest";
import { stripHtml } from "@/features/notes/utils";

describe("stripHtml", () => {
  it("remove tags, &nbsp; e espaços extras", () => {
    expect(stripHtml("<p>Olá <b>mundo</b></p>")).toBe("Olá mundo");
    expect(stripHtml("a&nbsp;b")).toBe("a b");
    expect(stripHtml("  x   y  ")).toBe("x y");
  });
  it("trata null/undefined/vazio", () => {
    expect(stripHtml(null)).toBe("");
    expect(stripHtml(undefined)).toBe("");
    expect(stripHtml("")).toBe("");
  });
});
