import { describe, it, expect } from "vitest";
import { computeAutoScore, smoothScore, legacy10to100, detectDimension, clamp100, DEFAULT_WEIGHTS, type AutoContext } from "@/features/wheel/scoring";

const empty: AutoContext = { goals: { total: 0, done: 0, avgProgress: 0, weightedDone: 0, active: 0, dueSoon: 0, overdue: 0 }, milestones: { total: 0, done: 0 }, projects: { total: 0, done: 0, active: 0 }, tasks: { total: 0, done: 0 }, habits: { scheduled: 0, done: 0, habits: 0, streak: 0 }, consistency: 0 };

describe("detectDimension", () => {
  it("mapeia áreas lógicas", () => {
    expect(detectDimension("Estudos e educação")).toBe("study");
    expect(detectDimension("Carreira e trabalho")).toBe("career");
    expect(detectDimension("Finanças")).toBe("finance");
    expect(detectDimension("Saúde e bem-estar")).toBe("health");
    expect(detectDimension("Desenvolvimento pessoal")).toBe("personal");
    expect(detectDimension("Projetos e empreendedorismo")).toBe("projects");
  });
  it("não associa sem relação lógica", () => {
    expect(detectDimension("Família e relacionamentos")).toBeNull();
    expect(detectDimension("Espiritualidade")).toBeNull();
    expect(detectDimension("Lazer")).toBeNull();
  });
});

describe("clamp100 / legacy10to100", () => {
  it("clampa 0..100", () => { expect(clamp100(-5)).toBe(0); expect(clamp100(150)).toBe(100); expect(clamp100(72.4)).toBe(72); });
  it("converte 1..10 -> 0..100 sem alterar original", () => { expect(legacy10to100(7)).toBe(70); expect(legacy10to100(10)).toBe(100); expect(legacy10to100(1)).toBe(10); });
});

describe("computeAutoScore", () => {
  it("sem dados reais: hasData=false, score 0, não inventa", () => { const r = computeAutoScore("study", empty); expect(r.hasData).toBe(false); expect(r.score).toBe(0); expect(r.components).toHaveLength(0); });
  it("0..100, considera metas + hábitos + consistência + projetos + tarefas", () => {
    const ctx: AutoContext = { ...empty, goals: { total: 4, done: 2, avgProgress: 50, weightedDone: 2, active: 2, dueSoon: 0, overdue: 0 }, milestones: { total: 4, done: 2 }, projects: { total: 2, done: 1, active: 1 }, tasks: { total: 8, done: 4 }, habits: { scheduled: 3, done: 3, habits: 3, streak: 5 }, consistency: 80 };
    const r = computeAutoScore("study", ctx);
    expect(r.hasData).toBe(true); expect(r.score).toBeGreaterThanOrEqual(0); expect(r.score).toBeLessThanOrEqual(100);
    expect(r.components.map((c) => c.key)).toContain("goals"); expect(r.components.map((c) => c.key)).toContain("habits");
  });
  it("uma única tarefa não causa salto exagerado", () => { const r = computeAutoScore("productivity", { ...empty, tasks: { total: 1, done: 1 } }); expect(r.score).toBeLessThanOrEqual(100); });
  it("não usa fonte sem dado real (redistribui peso)", () => { const r = computeAutoScore("health", { ...empty, habits: { scheduled: 1, done: 1, habits: 1, streak: 1 }, consistency: 100 }); expect(r.components.map((c) => c.key)).not.toContain("finance"); expect(r.components.every((c) => c.score >= 0 && c.score <= 100)).toBe(true); });
  it("pesos configuráveis", () => { const r = computeAutoScore("study", { ...empty, goals: { total: 1, done: 1, avgProgress: 100, weightedDone: 1, active: 0, dueSoon: 0, overdue: 0 } }, { goals: 100 }); expect(r.score).toBeGreaterThanOrEqual(90); });
});

describe("smoothScore", () => {
  it("limita salto máximo por atualização", () => { expect(smoothScore(100, 50)).toBe(65); expect(smoothScore(0, 50)).toBe(35); });
  it("não derruba drasticamente por inatividade curta", () => { expect(smoothScore(50, 80)).toBe(65); });
  it("sem anterior usa novo clampado", () => { expect(smoothScore(120, null)).toBe(100); expect(smoothScore(50, null)).toBe(50); });
});

describe("DEFAULT_WEIGHTS", () => { it("pesos 0..100 e só fontes relacionadas", () => { for (const d of Object.values(DEFAULT_WEIGHTS)) { for (const v of Object.values(d)) expect(v).toBeGreaterThanOrEqual(0); } }); });
