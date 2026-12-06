import { mkdtempSync, mkdirSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const ROOT = process.cwd();
let tmp: string;
let originalCwd: string;

async function load() {
  vi.resetModules();
  const cache = await import("next/cache");
  vi.mocked(cache.revalidatePath).mockClear();
  const actions = await import("../actions");
  const queries = await import("../queries");
  const schema = await import("@/db/schema");
  const { db } = await import("@/db");
  return { actions, queries, schema, db };
}

beforeEach(() => {
  originalCwd = process.cwd();
  tmp = mkdtempSync(join(tmpdir(), "lifeos-planning-"));
  mkdirSync(join(tmp, "data"), { recursive: true });
  mkdirSync(join(tmp, "db"), { recursive: true });
  cpSync(join(ROOT, "db", "migrations"), join(tmp, "db", "migrations"), { recursive: true });
  process.chdir(tmp);
});

afterEach(() => {
  process.chdir(originalCwd);
});

describe("planning server actions (scratch DB)", () => {
  it("salva e edita planejamento semanal preservando campos não enviados", async () => {
    const { actions, queries } = await load();

    const fd = new FormData();
    fd.set("weekStart", "2026-11-30");
    fd.set("mainObjective", "Entregar módulo");
    fd.set("desiredResult", "Merge na main");
    fd.set("goalsText", "Meta X");
    fd.set("goalIds", JSON.stringify(["g1"]));
    fd.set("projectIds", JSON.stringify(["p1", "p2"]));
    fd.set("priorities", JSON.stringify([{ id: "a", text: "Revisar PR", done: false, taskId: "t1", goalId: null, projectId: null }]));
    fd.set("wins", "");
    fd.set("pending", "");
    fd.set("lessons", "");
    let r = await actions.saveWeeklyPlanAction(fd);
    expect(r).toEqual({ ok: true });

    let view = queries.toWeeklyPlanView(await queries.getWeeklyPlan("2026-11-30"), "2026-11-30");
    expect(view.mainObjective).toBe("Entregar módulo");
    expect(view.desiredResult).toBe("Merge na main");
    expect(view.goalIds).toEqual(["g1"]);
    expect(view.projectIds).toEqual(["p1", "p2"]);
    expect(view.priorities).toHaveLength(1);
    expect(view.priorities[0].taskId).toBe("t1");
    expect(view.id).not.toBeNull();

    // edição parcial: só atualiza o que é enviado, não apaga o resto
    const fd2 = new FormData();
    fd2.set("weekStart", "2026-11-30");
    fd2.set("wins", "Feito!");
    r = await actions.saveWeeklyPlanAction(fd2);
    expect(r).toEqual({ ok: true });

    view = queries.toWeeklyPlanView(await queries.getWeeklyPlan("2026-11-30"), "2026-11-30");
    expect(view.wins).toBe("Feito!");
    expect(view.mainObjective).toBe("Entregar módulo"); // preservado
    expect(view.goalIds).toEqual(["g1"]); // preservado
    expect(view.priorities[0].text).toBe("Revisar PR"); // preservado
    // registro único por semana (não duplica)
    expect((await queries.getWeeklyPlans()).length).toBe(1);
  });

  it("converte prioridade legada em texto para lista estruturada sem perder conteúdo", async () => {
    const { actions, queries, db, schema } = await load();
    // insere registro legado direto
    db.insert(schema.weeklyPlans).values({ id: "legacy", weekStart: "2026-11-23", priorities: "Comprar pão\nPagar conta", createdAt: "x", updatedAt: "x" }).run();
    let view = queries.toWeeklyPlanView(await queries.getWeeklyPlan("2026-11-23"), "2026-11-23");
    expect(view.priorities.map((p) => p.text)).toEqual(["Comprar pão", "Pagar conta"]);

    // usuário salva pela UI nova
    const fd = new FormData();
    fd.set("weekStart", "2026-11-23");
    fd.set("priorities", JSON.stringify(view.priorities));
    await actions.saveWeeklyPlanAction(fd);
    view = queries.toWeeklyPlanView(await queries.getWeeklyPlan("2026-11-23"), "2026-11-23");
    expect(view.priorities.map((p) => p.text)).toEqual(["Comprar pão", "Pagar conta"]);
  });

  it("salva e edita planejamento mensal", async () => {
    const { actions, queries } = await load();
    const fd = new FormData();
    fd.set("month", "2026-12");
    fd.set("objectives", "Fechar ano bem");
    fd.set("goalIds", JSON.stringify(["g1"]));
    fd.set("priorities", JSON.stringify([{ id: "a", text: "Revisão", done: true, taskId: null, goalId: null, projectId: null }]));
    fd.set("wins", "");
    fd.set("review", "");
    fd.set("whatWorked", "Rotina");
    fd.set("whatToImprove", "Sono");
    expect(await actions.saveMonthlyPlanAction(fd)).toEqual({ ok: true });

    const view = queries.toMonthlyPlanView(await queries.getMonthlyPlan("2026-12"), "2026-12");
    expect(view.objectives).toBe("Fechar ano bem");
    expect(view.goalIds).toEqual(["g1"]);
    expect(view.priorities[0].done).toBe(true);
    expect(view.whatWorked).toBe("Rotina");
    expect(view.whatToImprove).toBe("Sono");

    // edição
    const fd2 = new FormData();
    fd2.set("month", "2026-12");
    fd2.set("review", "Desempenho bom");
    await actions.saveMonthlyPlanAction(fd2);
    const v2 = queries.toMonthlyPlanView(await queries.getMonthlyPlan("2026-12"), "2026-12");
    expect(v2.review).toBe("Desempenho bom");
    expect(v2.objectives).toBe("Fechar ano bem");
    expect((await queries.getMonthlyPlans()).length).toBe(1);
  });

  it("salva e edita planejamento anual com grandes objetivos e marcos", async () => {
    const { actions, queries } = await load();
    const fd = new FormData();
    fd.set("year", "2026");
    fd.set("vision", "Ano de foco");
    fd.set("whatToBuild", "Negócio próprio");
    fd.set("keyResult", "Faturamento X");
    fd.set("objectives", JSON.stringify([
      { id: "o1", text: "Correr maratona", done: false, category: "personal", goalId: null, note: null },
      { id: "o2", text: "Aumentar renda", done: false, category: "financial", goalId: "g1", note: null },
    ]));
    fd.set("milestones", JSON.stringify([{ id: "m1", title: "Lançar v1", date: "2026-06-01", done: true, note: null }]));
    fd.set("wins", "");
    fd.set("difficulties", "");
    fd.set("lessons", "");
    fd.set("review", "");
    expect(await actions.saveYearlyPlanAction(fd)).toEqual({ ok: true });

    let view = queries.toAnnualPlanView(await queries.getYearlyPlan(2026), 2026);
    expect(view.vision).toBe("Ano de foco");
    expect(view.objectives).toHaveLength(2);
    expect(view.objectives[1].category).toBe("financial");
    expect(view.objectives[1].goalId).toBe("g1");
    expect(view.milestones[0].title).toBe("Lançar v1");
    expect(view.milestones[0].done).toBe(true);

    // edição parcial
    const fd2 = new FormData();
    fd2.set("year", "2026");
    fd2.set("wins", "Conquistas reais");
    await actions.saveYearlyPlanAction(fd2);
    view = queries.toAnnualPlanView(await queries.getYearlyPlan(2026), 2026);
    expect(view.wins).toBe("Conquistas reais");
    expect(view.objectives).toHaveLength(2); // preservado
    expect(view.vision).toBe("Ano de foco"); // preservado
    expect((await queries.getYearlyPlans()).length).toBe(1);
  });

  it("preserva dado legado anual `priorities` e registros antigos", async () => {
    const { actions, queries, db, schema } = await load();
    db.insert(schema.yearlyPlans).values({ id: "old", year: 2024, vision: "Visão 2024", priorities: "Prioridade A\nPrioridade B", wins: "Vitória", createdAt: "x", updatedAt: "x" }).run();

    // antes de qualquer edição: objetivos derivados do legado, prioridades preservadas
    let view = queries.toAnnualPlanView(await queries.getYearlyPlan(2024), 2024);
    expect(view.objectives.map((o) => o.text)).toEqual(["Prioridade A", "Prioridade B"]);
    expect(view.legacyPriorities).toBe("Prioridade A\nPrioridade B");
    expect(view.wins).toBe("Vitória");

    // edição pela UI nova grava `objectives`, não apaga `priorities` legado nem `wins`
    const fd = new FormData();
    fd.set("year", "2024");
    fd.set("objectives", JSON.stringify(view.objectives));
    await actions.saveYearlyPlanAction(fd);

    view = queries.toAnnualPlanView(await queries.getYearlyPlan(2024), 2024);
    expect(view.objectives.map((o) => o.text)).toEqual(["Prioridade A", "Prioridade B"]);
    expect(view.legacyPriorities).toBe("Prioridade A\nPrioridade B"); // legado intacto
    expect(view.wins).toBe("Vitória"); // preservado
    expect((await queries.getYearlyPlans()).length).toBe(1);
  });

  it("rejeita dados inválidos", async () => {
    const { actions } = await load();
    const fd = new FormData();
    fd.set("weekStart", ""); // sem chave
    const r = await actions.saveWeeklyPlanAction(fd);
    expect(r.ok).toBe(false);
  });
});
