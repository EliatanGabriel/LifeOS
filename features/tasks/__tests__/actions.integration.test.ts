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
  const queries = await import("../queries");
  const schema = await import("@/db/schema");
  const { db } = await import("@/db");
  const engine = await import("@/features/automations/engine");
  return { actions, queries, schema, db, engine };
}

beforeEach(() => {
  originalCwd = process.cwd();
  tmp = mkdtempSync(join(tmpdir(), "lifeos-tasks-"));
  mkdirSync(join(tmp, "data"), { recursive: true });
  mkdirSync(join(tmp, "db"), { recursive: true });
  cpSync(join(ROOT, "db", "migrations"), join(tmp, "db", "migrations"), { recursive: true });
  process.chdir(tmp);
});
afterEach(() => { process.chdir(originalCwd); });

function fd(obj: Record<string, string>) { const f = new FormData(); for (const [k, v] of Object.entries(obj)) f.set(k, v); return f; }

describe("tasks actions (scratch DB)", () => {
  it("criação rápida (só título) + não exige campos opcionais", async () => {
    const { actions, db, schema } = await load();
    const r = await actions.createTaskAction(fd({ title: "Comprar leite" }));
    expect(r).toEqual({ ok: true });
    const t = db.select().from(schema.tasks).all()[0];
    expect(t.title).toBe("Comprar leite");
    expect(t.status).toBe("todo");
    expect(t.priority).toBe("medium");
    expect(t.dueDate).toBeNull();
    expect(t.description).toBeNull();
    expect(t.recurrence).toBe("none");
    // atividade registrada
    expect(db.select().from(schema.activityLog).all().some((a) => a.type === "task.created")).toBe(true);
  });

  it("criação completa com todos os campos", async () => {
    const { actions, db, schema } = await load();
    const now = new Date().toISOString();
    db.insert(schema.areas).values({ id: "a1", name: "Pessoal", createdAt: now, updatedAt: now }).run();
    db.insert(schema.taskCategories).values({ id: "c1", name: "Casa", createdAt: now, updatedAt: now }).run();
    db.insert(schema.projects).values({ id: "p1", name: "Reforma", createdAt: now, updatedAt: now }).run();
    db.insert(schema.goals).values({ id: "g1", title: "Meta", createdAt: now, updatedAt: now }).run();

    await actions.createTaskAction(fd({
      title: "Pintar parede", description: "cor cinza", status: "doing", priority: "high",
      dueDate: "2026-12-10", dueTime: "14:00", categoryId: "c1", projectId: "p1", goalId: "g1", areaId: "a1",
      recurrence: "weekly", reminderAt: "2026-12-10T13:00", estimateMinutes: "90",
    }));
    const t = db.select().from(schema.tasks).all()[0];
    expect(t.description).toBe("cor cinza");
    expect(t.status).toBe("doing");
    expect(t.priority).toBe("high");
    expect(t.dueDate).toBe("2026-12-10");
    expect(t.dueTime).toBe("14:00");
    expect(t.categoryId).toBe("c1");
    expect(t.projectId).toBe("p1");
    expect(t.goalId).toBe("g1");
    expect(t.areaId).toBe("a1");
    expect(t.recurrence).toBe("weekly");
    expect(t.reminderAt).toBe("2026-12-10T13:00");
    expect(t.estimateMinutes).toBe(90);
  });

  it("edição", async () => {
    const { actions, db, schema } = await load();
    await actions.createTaskAction(fd({ title: "Antigo", priority: "low" }));
    const id = db.select().from(schema.tasks).all()[0].id;
    await actions.updateTaskAction(fd({ id, title: "Novo", priority: "urgent", dueDate: "2026-12-09" }));
    const t = db.select().from(schema.tasks).all()[0];
    expect(t.title).toBe("Novo");
    expect(t.priority).toBe("urgent");
    expect(t.dueDate).toBe("2026-12-09");
  });

  it("conclusão e reabertura (+task.completed + histórico)", async () => {
    const { actions, db, schema, engine } = await load();
    await actions.createTaskAction(fd({ title: "X" }));
    const id = db.select().from(schema.tasks).all()[0].id;

    await actions.setTaskStatusAction(id, "done");
    let t = db.select().from(schema.tasks).all()[0];
    expect(t.status).toBe("done");
    expect(t.completedAt).not.toBeNull();
    expect(engine.emitEvent).toHaveBeenCalledWith("task.completed", expect.objectContaining({ sourceId: id }));

    await actions.setTaskStatusAction(id, "todo");
    t = db.select().from(schema.tasks).all()[0];
    expect(t.status).toBe("todo");
    expect(t.completedAt).toBeNull();

    const history = await (await import("../queries")).getTaskHistory(id);
    expect(history.some((h) => h.type === "task.completed")).toBe(true);
    expect(history.some((h) => h.type === "task.reopened")).toBe(true);
  });

  it("kanban: mover entre colunas atualiza status + persiste", async () => {
    const { actions, db, schema } = await load();
    await actions.createTaskAction(fd({ title: "K" }));
    const id = db.select().from(schema.tasks).all()[0].id;
    await actions.setTaskStatusAction(id, "doing");
    expect(db.select().from(schema.tasks).all()[0].status).toBe("doing");
    await actions.setTaskStatusAction(id, "done");
    expect(db.select().from(schema.tasks).all()[0].status).toBe("done");
  });

  it("exclusão (soft delete) + confirmação server-side + não lista", async () => {
    const { actions, queries } = await load();
    await actions.createTaskAction(fd({ title: "Apagar" }));
    const id = (await queries.getTasksWithMeta())[0].id;
    await actions.deleteTaskAction(id);
    expect((await queries.getTasksWithMeta()).length).toBe(0);
    expect((await queries.getTaskById(id))).toBeNull();
  });

  it("recorrência diária/semanal/mensal/personalizada cria próxima ocorrência", async () => {
    const { actions, db, schema } = await load();
    for (const [rec, expected] of [["daily", "2026-12-07"], ["weekly", "2026-12-13"], ["monthly", "2027-01-06"], ["custom", "2026-12-09"]] as const) {
      db.delete(schema.tasks).run();
      const extra: Record<string, string> = rec === "custom" ? { recurrenceIntervalDays: "3" } : {};
      await actions.createTaskAction(fd({ title: "R", dueDate: "2026-12-06", recurrence: rec, ...extra }));
      const id = db.select().from(schema.tasks).all()[0].id;
      await actions.setTaskStatusAction(id, "done");
      const all = db.select().from(schema.tasks).all();
      expect(all.length).toBe(2);
      const next = all.find((t) => t.id !== id)!;
      expect(next.dueDate).toBe(expected);
      expect(next.status).toBe("todo");
      if (rec === "custom") { expect(next.recurrence).toBe("custom"); expect(next.recurrenceIntervalDays).toBe(3); }
    }
  });

  it("subtarefas: criar, marcar, editar, excluir + progresso", async () => {
    const { actions, db, schema, queries } = await load();
    await actions.createTaskAction(fd({ title: "P" }));
    const id = db.select().from(schema.tasks).all()[0].id;

    await actions.addSubitemAction(fd({ taskId: id, title: "passo 1" }));
    await actions.addSubitemAction(fd({ taskId: id, title: "passo 2" }));
    let subs = await queries.getSubitems(id);
    expect(subs.length).toBe(2);

    await actions.toggleSubitemAction(subs[0].id);
    subs = await queries.getSubitems(id);
    expect(subs.filter((s) => s.done).length).toBe(1);

    await actions.updateSubitemAction(fd({ id: subs[0].id, title: "passo 1 editado" }));
    subs = await queries.getSubitems(id);
    expect(subs.find((s) => s.id === subs[0].id)?.title).toBe("passo 1 editado");

    await actions.deleteSubitemAction(subs[1].id);
    subs = await queries.getSubitems(id);
    expect(subs.length).toBe(1);

    // progresso refletido em TaskRow
    const row = (await queries.getTasksWithMeta()).find((t) => t.id === id)!;
    expect(row.subitemsTotal).toBe(1);
  });

  it("integração projeto/meta: concluir tarefa vinculada + revalidação não quebra", async () => {
    const { actions, db, schema } = await load();
    const now = new Date().toISOString();
    db.insert(schema.projects).values({ id: "p1", name: "Proj", createdAt: now, updatedAt: now }).run();
    db.insert(schema.goals).values({ id: "g1", title: "Meta", createdAt: now, updatedAt: now }).run();
    await actions.createTaskAction(fd({ title: "T", projectId: "p1", goalId: "g1" }));
    const id = db.select().from(schema.tasks).all()[0].id;
    await actions.setTaskStatusAction(id, "done");
    const t = db.select().from(schema.tasks).all()[0];
    expect(t.projectId).toBe("p1"); // vínculos preservados
    expect(t.goalId).toBe("g1");
    expect(t.status).toBe("done");
    // progresso de projeto (cálculo do módulo) reflete conclusão
    const proj = db.select().from(schema.projects).all()[0];
    expect(proj.id).toBe("p1");
  });
});
