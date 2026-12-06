import { db } from "@/db";
import { schema } from "@/db";
import { isNull } from "drizzle-orm";

const { calendarEvents, tasks, goals, goalMilestones, goalUpdates, activityLog, timeEntries } = schema;

export type TimelineItem = {
  id: string; date: string; time: string | null; kind: "evento" | "tarefa" | "meta" | "marco" | "atividade" | "foco";
  title: string; description?: string | null; href?: string | null; color?: string | null;
};

/** linha do tempo cronológica unificada (dados reais; sem inventar) */
export async function getTimeline(start?: string, end?: string, limit = 200): Promise<TimelineItem[]> {
  const from = start ?? "0000-00-00"; const to = end ?? "9999-99-99";
  const items: TimelineItem[] = [];
  const inR = (d: string | null | undefined) => !!d && d.slice(0, 10) >= from && d.slice(0, 10) <= to;

  // compromissos
  for (const e of db.select().from(calendarEvents).all()) if (inR(e.date)) items.push({ id: `ev-${e.id}`, date: e.date, time: e.startTime, kind: "evento", title: e.title, description: e.description, href: "/calendar" });
  // tarefas concluídas + (não concluídas com prazo)
  for (const t of db.select().from(tasks).where(isNull(tasks.deletedAt)).all()) {
    if (t.status === "done" && inR(t.completedAt)) items.push({ id: `tk-done-${t.id}`, date: t.completedAt!.slice(0, 10), time: t.completedAt!.slice(11, 16) || null, kind: "tarefa", title: `Concluída: ${t.title}`, href: `/tasks/${t.id}` });
    else if (t.status !== "done" && inR(t.dueDate)) items.push({ id: `tk-due-${t.id}`, date: t.dueDate!, time: t.dueTime, kind: "tarefa", title: t.title, href: `/tasks/${t.id}` });
  }
  // metas alcançadas
  for (const g of db.select().from(goals).all()) {
    if (g.status === "done" && inR(g.updatedAt)) items.push({ id: `goal-${g.id}`, date: g.updatedAt.slice(0, 10), time: null, kind: "meta", title: `Meta alcançada: ${g.title}`, href: `/goals/${g.id}` });
    if (inR(g.targetDate)) items.push({ id: `goal-due-${g.id}`, date: g.targetDate!, time: null, kind: "meta", title: `Prazo da meta: ${g.title}`, href: `/goals/${g.id}` });
  }
  // marcos importantes
  for (const m of db.select().from(goalMilestones).all()) {
    if (m.doneAt && inR(m.doneAt)) items.push({ id: `ms-done-${m.id}`, date: m.doneAt.slice(0, 10), time: null, kind: "marco", title: `Marco concluído: ${m.title}`, href: `/goals/${m.goalId}` });
    else if (!m.doneAt && inR(m.dueDate)) items.push({ id: `ms-due-${m.id}`, date: m.dueDate!, time: null, kind: "marco", title: `Marco: ${m.title}`, href: `/goals/${m.goalId}` });
  }
  // progresso de metas
  for (const u of db.select().from(goalUpdates).all()) if (inR(u.createdAt)) items.push({ id: `gu-${u.id}`, date: u.createdAt.slice(0, 10), time: null, kind: "meta", title: `Progresso: ${u.progressPercent}%`, description: u.note, href: `/goals/${u.goalId}` });
  // eventos registrados (atividade)
  for (const a of db.select().from(activityLog).all()) if (inR(a.createdAt)) items.push({ id: `act-${a.id}`, date: a.createdAt.slice(0, 10), time: a.createdAt.slice(11, 16) || null, kind: "atividade", title: a.title, description: a.description, href: a.href ?? null });
  // sessões de foco / tempo
  for (const f of db.select().from(timeEntries).all()) if (inR(f.date)) items.push({ id: `te-${f.id}`, date: f.date, time: f.startedAt?.slice(11, 16) ?? null, kind: "foco", title: f.title, description: f.notes, href: f.taskId ? `/tasks/${f.taskId}` : null });

  items.sort((a, b) => (b.date + (b.time ?? "")).localeCompare(a.date + (a.time ?? "")));
  return items.slice(0, limit);
}
