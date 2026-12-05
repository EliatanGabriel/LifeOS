import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { achievements, automationRuns, automations, notifications, reminders, statSnapshots, tasks, weeklyReviews } from "@/db/schema";
import { uid } from "@/lib/utils";
import { recordActivity } from "@/lib/activity";
import { insertNotification } from "@/features/notifications/notify";
import { startOfWeekISO, addDaysISO } from "@/lib/time";
import type { AutomationConditions, EventPayload } from "./events";

export type Automation = typeof automations.$inferSelect;

/* ------------------------------------------------------------------ */

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

function conditionsMatch(conds: AutomationConditions, payload: EventPayload): boolean {
  if (conds.priority && payload.priority && conds.priority !== payload.priority) return false;
  if (conds.priority && !payload.priority) return false;
  if (conds.categoryId && payload.categoryId !== conds.categoryId) return false;
  if (typeof conds.daysBefore === "number" && typeof payload.daysUntil === "number") {
    if (payload.daysUntil > conds.daysBefore) return false;
  }
  if (typeof conds.thresholdPercent === "number" && typeof payload.percent === "number") {
    if (payload.percent < conds.thresholdPercent) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ *
 * Execução de ações
 * ------------------------------------------------------------------ */

function renderTemplate(tpl: string | undefined, payload: EventPayload, fallback: string): string {
  if (!tpl) return fallback;
  return tpl.replace(/\{(\w+)\}/g, (_m, key: string) => {
    const v = payload[key];
    return v == null ? "" : String(v);
  });
}

function runAction(automation: Automation, event: string, payload: EventPayload): string {
  const cfg = parseJson<Record<string, unknown>>(automation.actionConfig, {});
  const title = renderTemplate(cfg.title as string | undefined, payload, payload.title ?? automation.name);
  const body = renderTemplate(cfg.body as string | undefined, payload, payload.body ? String(payload.body) : automation.description ?? "");
  const href = (cfg.href as string | undefined) ?? payload.href ?? null;
  const sourceType = payload.sourceType ?? null;
  const sourceId = payload.sourceId ?? null;

  switch (automation.actionType) {
    case "notify": {
      insertNotification({
        category: (cfg.category as string) ?? "automation",
        title, body, href, sourceType, sourceId,
        dedupKey: `auto:${automation.id}:${event}:${sourceType ?? ""}:${sourceId ?? ""}:${payload.date ?? ""}`,
      });
      return `Notificação criada: ${title}`;
    }
    case "highlight": {
      insertNotification({
        category: "automation",
        title, body, href, sourceType: "highlight", sourceId,
        dedupKey: `highlight:${automation.id}:${event}:${sourceId ?? ""}:${payload.date ?? ""}`,
      });
      return `Destaque criado no dashboard: ${title}`;
    }
    case "create_reminder": {
      const minutes = Number(cfg.minutesBefore ?? 0);
      const base = payload.date ? new Date(payload.date + "T09:00:00") : new Date();
      const remindAt = new Date(base.getTime() - minutes * 60000).toISOString();
      db.insert(reminders).values({
        id: uid(), title: title.slice(0, 300), note: body || null, remindAt,
        status: "pending", href, sourceType, sourceId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      }).run();
      return `Lembrete criado: ${title}`;
    }
    case "record_achievement": {
      const res = db.insert(achievements).values({
        id: uid(), title: title.slice(0, 300), description: body || null,
        icon: (cfg.icon as string) ?? "Trophy", sourceType: sourceType ?? event, sourceId: sourceId ?? `${event}:${payload.date ?? ""}`,
        achievedAt: new Date().toISOString(), createdAt: new Date().toISOString(),
      }).onConflictDoNothing().run();
      if (res.changes > 0) {
        insertNotification({ category: event === "goal.completed" ? "goal_achieved" : "achievement", title, body, href, sourceType, sourceId, dedupKey: `ach:${sourceType}:${sourceId}` });
      }
      return `Conquista registrada: ${title}`;
    }
    case "update_stats": {
      // estatísticas são calculadas ao vivo; persistimos um snapshot para histórico
      const key = `${event}:${sourceType ?? ""}:${sourceId ?? "global"}`;
      const value = JSON.stringify({ event, at: new Date().toISOString(), payload });
      db.insert(statSnapshots).values({ key, value, updatedAt: new Date().toISOString() })
        .onConflictDoUpdate({ target: statSnapshots.key, set: { value, updatedAt: new Date().toISOString() } }).run();
      return `Estatísticas atualizadas (${key}).`;
    }
    case "create_task": {
      const dueOffset = Number(cfg.dueInDays ?? 0);
      const today = new Date().toISOString().slice(0, 10);
      db.insert(tasks).values({
        id: uid(), title: title.slice(0, 300), description: body || null, status: "todo",
        priority: (cfg.priority as "low" | "medium" | "high" | "urgent") ?? "medium",
        dueDate: dueOffset ? addDaysISO(today, dueOffset) : today,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      }).run();
      return `Tarefa criada: ${title}`;
    }
    case "create_review": {
      const weekStart = startOfWeekISO(new Date().toISOString().slice(0, 10), 1);
      db.insert(weeklyReviews).values({ id: uid(), weekStart, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
        .onConflictDoNothing({ target: weeklyReviews.weekStart }).run();
      insertNotification({ category: "automation", title, body, href: "/reviews", sourceType, sourceId, dedupKey: `review:${weekStart}` });
      return `Revisão semanal disponível (${weekStart}).`;
    }
    default:
      return `Ação desconhecida: ${automation.actionType}`;
  }
}

/* ------------------------------------------------------------------ *
 * Disparo de eventos
 * ------------------------------------------------------------------ */

export function emitEvent(event: string, payload: EventPayload = {}): void {
  try { recordActivity({ type: event, title: payload.title ?? event, description: payload.body ? String(payload.body) : null, entityType: payload.sourceType ?? null, entityId: payload.sourceId ?? null, href: payload.href ?? null }); } catch { /* noop */ }
  try { dispatchEvent(event, payload); } catch { /* automações nunca quebram a operação */ }
}

export function dispatchEvent(event: string, payload: EventPayload = {}): { ran: number; failed: number } {
  const rules = db.select().from(automations)
    .where(eq(automations.enabled, true)).all()
    .filter((a) => a.event === event);

  let ran = 0; const failed = 0;
  for (const rule of rules) {
    const conds = parseJson<AutomationConditions>(rule.conditions, {});
    if (!conditionsMatch(conds, payload)) continue;

    const sourceKey = `${payload.sourceType ?? ""}:${payload.sourceId ?? ""}`;
    const dateKey = payload.date ?? "";
    const dedupKey = payload.dedupKey
      ? String(payload.dedupKey)
      : `${event}:${sourceKey}:${dateKey}:${Math.floor(Date.now() / 1000)}`.slice(0, 300);

    // evita execuções duplicadas para gatilhos determinísticos
    const deterministic = event.startsWith("task.") || event.startsWith("goal.") || event.startsWith("habit.") || event.startsWith("project.") || event.startsWith("budget.") || event.startsWith("payable.") || event.startsWith("card.") || event === "week.end" || event.startsWith("schedule.");
    const finalDedup = payload.dedupKey ? String(payload.dedupKey) : deterministic ? `${event}:${sourceKey}:${dateKey}`.slice(0, 300) : dedupKey;

    runAutomation(rule, event, payload, finalDedup);
    ran++;
  }
  return { ran, failed };
}

export function runAutomation(rule: Automation, event: string, payload: EventPayload, dedupKey: string): void {
  const startedAt = new Date().toISOString();

  // dedup check (UNIQUE(automation_id, dedup_key))
  const existing = db.select({ id: automationRuns.id }).from(automationRuns)
    .where(sql`${automationRuns.automationId} = ${rule.id} and ${automationRuns.dedupKey} = ${dedupKey}`).get();
  if (existing) {
    recordRun(rule.id, "skipped", event, dedupKey, "Execução duplicada ignorada.", null, payload, startedAt);
    return;
  }

  try {
    const message = runAction(rule, event, payload);
    recordRun(rule.id, "success", event, dedupKey, message, null, payload, startedAt);
    db.update(automations).set({ lastRunAt: startedAt, runCount: sql`${automations.runCount} + 1`, updatedAt: startedAt }).where(eq(automations.id, rule.id)).run();
    recordActivity({ type: "automation.run", title: `Automação executada: ${rule.name}`, description: message, entityType: "automation", entityId: rule.id, href: "/automations" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro desconhecido";
    recordRun(rule.id, "failed", event, dedupKey, null, msg, payload, startedAt);
  }
}

function recordRun(
  automationId: string,
  status: "success" | "failed" | "skipped",
  event: string,
  dedupKey: string,
  message: string | null,
  error: string | null,
  payload: EventPayload,
  startedAt: string,
): void {
  try {
    db.insert(automationRuns).values({
      id: uid(), automationId, status, event, dedupKey: dedupKey.slice(0, 300),
      message, error, payload: JSON.stringify(payload).slice(0, 4000),
      startedAt, finishedAt: new Date().toISOString(),
    }).onConflictDoNothing({ target: [automationRuns.automationId, automationRuns.dedupKey] }).run();
  } catch { /* noop */ }
}

/* revalidate-free re-export for notifications count */
export function unreadNotificationCount(): number {
  const row = db.select({ c: sql<number>`count(*)` }).from(notifications).where(sql`${notifications.readAt} is null`).get();
  return Number(row?.c ?? 0);
}
