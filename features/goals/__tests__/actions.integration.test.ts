import { mkdtempSync, mkdirSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/wheel/actions", () => ({ recordWheelScoreChanges: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/features/automations/engine", () => ({ emitEvent: vi.fn(async () => undefined) }));

const ROOT = process.cwd();
let tmp: string;
let originalCwd: string;

async function load() {
  vi.resetModules();
  const actions = await import("../actions");
  const schema = await import("@/db/schema");
  const { db } = await import("@/db");
  const wheel = await import("@/features/wheel/queries");
  const wheelActions = await import("@/features/wheel/actions");
  const engine = await import("@/features/automations/engine");
  return { actions, schema, db, wheel, wheelActions, engine };
}

beforeEach(() => {
  originalCwd = process.cwd();
  tmp = mkdtempSync(join(tmpdir(), "lifeos-goals-"));
  mkdirSync(join(tmp, "data"), { recursive: true });
  mkdirSync(join(tmp, "db"), { recursive: true });
  cpSync(join(ROOT, "db", "migrations"), join(tmp, "db", "migrations"), { recursive: true });
  process.chdir(tmp);
});
afterEach(() => { process.chdir(originalCwd); });

function fd(obj: Record<string, string>) { const f = new FormData(); for (const [k, v] of Object.entries(obj)) f.set(k, v); return f; }

describe("goals actions (scratch DB)", () => {
  it("TIPO 1 — cria conclusão (sem valores), marca concluída e reabre", async () => {
    const { actions, db, schema } = await load();
    const r = await actions.createGoalAction(fd({ title: "Tirar minha CNH", metricType: "completion", priority: "high" }));
    expect(r).toEqual({ ok: true });
    let g = db.select().from(schema.goals).all()[0];
    expect(g.metricType).toBe("completion");
    expect(g.progressPercent).toBe(0);
    expect(g.status).toBe("active");
    expect(g.targetValue).toBe(100); // padrão interno, não exige preenchimento

    await actions.setGoalCompletionAction(fd({ goalId: g.id, completed: "true" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.status).toBe("done");
    expect(g.progressPercent).toBe(100);

    await actions.setGoalCompletionAction(fd({ goalId: g.id, completed: "false" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.status).toBe("active");
    expect(g.progressPercent).toBe(0); // reaberta → não concluída

    // histórico registrado
    const updates = db.select().from(schema.goalUpdates).all();
    expect(updates.length).toBeGreaterThanOrEqual(2);
  });

  it("TIPO 2 — mensurável: cria com valores, calcula e atualiza valor atual", async () => {
    const { actions, db, schema } = await load();
    await actions.createGoalAction(fd({ title: "Economizar", metricType: "numeric", startValue: "0", targetValue: "10000", currentValue: "2000", unit: "R$" }));
    let g = db.select().from(schema.goals).all()[0];
    expect(g.metricType).toBe("numeric");
    expect(g.unit).toBe("R$");
    expect(g.progressPercent).toBe(20); // 2000/10000
    expect(g.currentValue).toBe(2000);

    await actions.updateGoalValueAction(fd({ goalId: g.id, currentValue: "5000" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.currentValue).toBe(5000);
    expect(g.progressPercent).toBe(50); // recalculado automaticamente

    // atinge 100% → concluída; abaixar reabre sem resetar dados
    await actions.updateGoalValueAction(fd({ goalId: g.id, currentValue: "10000" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.progressPercent).toBe(100);
    expect(g.status).toBe("done");

    await actions.updateGoalValueAction(fd({ goalId: g.id, currentValue: "4000" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.progressPercent).toBe(40);
    expect(g.status).toBe("active");
    expect(g.targetValue).toBe(10000); // preservado
  });

  it("TIPO 2 — unidade livre (não monetária)", async () => {
    const { actions, db, schema } = await load();
    await actions.createGoalAction(fd({ title: "Ler", metricType: "numeric", startValue: "0", targetValue: "20", currentValue: "5", unit: "livros" }));
    const g = db.select().from(schema.goals).all()[0];
    expect(g.unit).toBe("livros");
    expect(g.progressPercent).toBe(25);
  });

  it("TIPO 3 — progresso %: cria em 0, atualiza 0..100, marca concluída em 100", async () => {
    const { actions, db, schema } = await load();
    await actions.createGoalAction(fd({ title: "Reformar casa", metricType: "boolean" }));
    let g = db.select().from(schema.goals).all()[0];
    expect(g.metricType).toBe("boolean"); // progresso %
    expect(g.progressPercent).toBe(0);

    await actions.updateGoalProgressAction(fd({ goalId: g.id, progressPercent: "60" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.progressPercent).toBe(60);
    expect(g.status).toBe("active");

    // clamp 0..100
    await actions.updateGoalProgressAction(fd({ goalId: g.id, progressPercent: "150" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.progressPercent).toBe(100);

    await actions.setGoalProgressCompletionAction(fd({ goalId: g.id, completed: "true" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.status).toBe("done");
    expect(g.progressPercent).toBe(100);

    await actions.setGoalProgressCompletionAction(fd({ goalId: g.id, completed: "false" }));
    g = db.select().from(schema.goals).all()[0];
    expect(g.status).toBe("active");
    expect(g.progressPercent).toBeLessThan(100); // reabre
  });

  it("horizonte não é exigido na criação; não reseta progresso de metas antigas", async () => {
    const { actions, db, schema } = await load();
    // registro antigo boolean com progresso + horizonte
    db.insert(schema.goals).values({ id: "old", title: "Antiga", metricType: "boolean", horizon: "long", startValue: 0, targetValue: 100, currentValue: 70, progressPercent: 70, status: "active", priority: "medium", createdAt: "x", updatedAt: "x" }).run();

    // edição parcial sem horizonte/progresso → preserva
    await actions.updateGoalAction(fd({ id: "old", title: "Antiga renomeada" }));
    const g = db.select().from(schema.goals).all()[0];
    expect(g.title).toBe("Antiga renomeada");
    expect(g.progressPercent).toBe(70); // não redefinido
    expect(g.currentValue).toBe(70); // preservado
    expect(g.horizon).toBe("long"); // preservado
    expect(g.metricType).toBe("boolean"); // preservado

    // conclusão de meta antiga não quebra
    await actions.setGoalCompletionAction(fd({ goalId: "old", completed: "true" }));
    expect(db.select().from(schema.goals).all()[0].progressPercent).toBe(100);
  });

  it("emit goal.completed + recalcula Roda da Vida ao concluir", async () => {
    const { actions, wheelActions, engine, db, schema } = await load();
    await actions.createGoalAction(fd({ title: "Meta", metricType: "completion" }));
    const g = db.select().from(schema.goals).all()[0];
    await actions.setGoalCompletionAction(fd({ goalId: g.id, completed: "true" }));
    expect(wheelActions.recordWheelScoreChanges).toHaveBeenCalled();
    expect(engine.emitEvent).toHaveBeenCalledWith("goal.completed", expect.objectContaining({ sourceType: "goal", sourceId: g.id }));
  });

  it("integração real com Roda da Vida (dimensão automática)", async () => {
    const { actions, db, schema, wheel } = await load();
    db.insert(schema.areas).values({ id: "a1", name: "Estudos", createdAt: "x", updatedAt: "x" }).run();
    await actions.createGoalAction(fd({ title: "Estudar", metricType: "completion", areaId: "a1" }));
    const g = db.select().from(schema.goals).all()[0];

    const before = await wheel.getWheelSmartView();
    const areaBefore = before.find((x) => x.areaId === "a1");
    const goalsScoreBefore = areaBefore?.auto?.components.find((c) => c.key === "goals")?.score ?? null;
    expect(areaBefore?.autoCapable).toBe(true);
    expect(goalsScoreBefore).toBe(0);

    await actions.setGoalCompletionAction(fd({ goalId: g.id, completed: "true" }));
    const after = await wheel.getWheelSmartView();
    const areaAfter = after.find((x) => x.areaId === "a1");
    const goalsScoreAfter = areaAfter?.auto?.components.find((c) => c.key === "goals")?.score ?? null;
    expect(goalsScoreAfter).toBe(100); // conclusão reflete na pontuação automática da Roda da Vida
  });

  it("relacionamentos preservados (tarefas/projetos vinculados)", async () => {
    const { actions, db, schema } = await load();
    await actions.createGoalAction(fd({ title: "Meta", metricType: "completion" }));
    const g = db.select().from(schema.goals).all()[0];
    const now = new Date().toISOString();
    db.insert(schema.tasks).values({ id: "t1", title: "task", goalId: g.id, createdAt: now, updatedAt: now }).run();
    db.insert(schema.projects).values({ id: "p1", name: "proj", goalId: g.id, createdAt: now, updatedAt: now }).run();

    await actions.setGoalCompletionAction(fd({ goalId: g.id, completed: "true" }));
    expect(db.select().from(schema.tasks).all()[0].goalId).toBe(g.id); // vínculo intacto
    expect(db.select().from(schema.projects).all()[0].goalId).toBe(g.id);
  });
});
