import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { isGoalOverdue, isGoalDueSoon, isGoalStalled } from "./utils";
import { goals, goalMilestones, goalUpdates, areas, projects, tasks } from "@/db/schema";

export async function getGoals() {
  return db.select({ goal: goals, areaName: areas.name, areaColor: areas.color })
    .from(goals).leftJoin(areas, eq(goals.areaId, areas.id))
    .orderBy(desc(goals.createdAt)).all();
}
export async function getGoalById(id: string) {
  return db.select({ goal: goals, areaName: areas.name, areaColor: areas.color })
    .from(goals).leftJoin(areas, eq(goals.areaId, areas.id)).where(eq(goals.id, id)).get();
}
export async function getGoalMilestones(goalId: string) {
  return db.select().from(goalMilestones).where(eq(goalMilestones.goalId, goalId)).orderBy(asc(goalMilestones.order), asc(goalMilestones.createdAt)).all();
}
export async function getGoalUpdates(goalId: string) {
  return db.select().from(goalUpdates).where(eq(goalUpdates.goalId, goalId)).orderBy(desc(goalUpdates.createdAt)).all();
}
export async function getAreasLite() {
  return db.select({ id: areas.id, name: areas.name, color: areas.color, icon: areas.icon }).from(areas).orderBy(asc(areas.name)).all();
}
export async function getProjectsForGoal(goalId: string) {
  return db.select().from(projects).where(eq(projects.goalId, goalId)).orderBy(desc(projects.createdAt)).all();
}
export async function getTasksForGoal(goalId: string) {
  return db.select().from(tasks).where(and(eq(tasks.goalId, goalId), isNull(tasks.deletedAt))).orderBy(desc(tasks.createdAt)).all();
}

export type GoalListItem = Awaited<ReturnType<typeof getGoals>>[number] & {
  milestonesTotal: number;
  milestonesDone: number;
  lastUpdateAt: string | null;
  projectsCount: number;
  tasksCount: number;
  tasksDoneCount: number;
};

/** dashboard de metas + metadados reais (marcos, atualizações, vínculos) */
export async function getGoalsOverview(): Promise<{ items: GoalListItem[]; stats: GoalStats }> {
  const base = await getGoals();
  const ids = base.map((b) => b.goal.id);

  const milestones = ids.length ? db.select().from(goalMilestones).all() : [];
  const updates = ids.length ? db.select().from(goalUpdates).all() : [];
  const projRows = ids.length ? db.select({ goalId: projects.goalId }).from(projects).all() : [];
  const taskRows = ids.length ? db.select({ goalId: tasks.goalId, status: tasks.status }).from(tasks).where(isNull(tasks.deletedAt)).all() : [];

  const items: GoalListItem[] = base.map((b) => {
    const gid = b.goal.id;
    const ms = milestones.filter((m) => m.goalId === gid);
    const ups = updates.filter((u) => u.goalId === gid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const projs = projRows.filter((p) => p.goalId === gid);
    const tks = taskRows.filter((t) => t.goalId === gid);
    return {
      ...b,
      milestonesTotal: ms.length,
      milestonesDone: ms.filter((m) => m.doneAt).length,
      lastUpdateAt: ups[0]?.createdAt ?? null,
      projectsCount: projs.length,
      tasksCount: tks.length,
      tasksDoneCount: tks.filter((t) => t.status === "done").length,
    };
  });

  return { items, stats: computeGoalStats(items) };
}

export type GoalStats = {
  total: number; active: number; done: number; paused: number; archived: number;
  avgProgress: number; overdue: number; dueSoon: number; stalled: number;
};

function computeGoalStats(items: GoalListItem[]): GoalStats {
  const active = items.filter((i) => i.goal.status === "active");
  const avgProgress = active.length ? Math.round(active.reduce((a, i) => a + i.goal.progressPercent, 0) / active.length) : 0;
  return {
    total: items.length,
    active: active.length,
    done: items.filter((i) => i.goal.status === "done").length,
    paused: items.filter((i) => i.goal.status === "paused").length,
    archived: items.filter((i) => i.goal.status === "archived").length,
    avgProgress,
    overdue: active.filter((i) => isGoalOverdue(i.goal)).length,
    dueSoon: active.filter((i) => isGoalDueSoon(i.goal, 7)).length,
    stalled: active.filter((i) => isGoalStalled(i.goal, i.lastUpdateAt)).length,
  };
}

/** tarefas não vinculadas (ou vinculadas a outra meta) para vincular */
export async function getLinkableTasks(goalId: string) {
  const rows = await getAllTasksInternal();
  return rows.filter((t) => t.goalId !== goalId);
}
async function getAllTasksInternal() {
  return db.select({ id: tasks.id, title: tasks.title, status: tasks.status, goalId: tasks.goalId }).from(tasks).where(isNull(tasks.deletedAt)).orderBy(desc(tasks.createdAt)).all();
}
export { getAllTasksInternal as getAllTasksForLink };

/** projetos não vinculados (ou vinculados a outra meta) para vincular */
export async function getLinkableProjects(goalId: string) {
  const rows = db.select({ id: projects.id, name: projects.name, status: projects.status, goalId: projects.goalId }).from(projects).orderBy(asc(projects.name)).all();
  return rows.filter((p) => p.goalId !== goalId);
}
