import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/* ------------------------------------------------------------------ *
 * Fase 6 — Inteligência, Automação e Refinamento
 * ------------------------------------------------------------------ */

/* ---------- Notificações ---------- */
export const notifications = sqliteTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    category: text("category").notNull(), // task_due | task_overdue | event_upcoming | payable_due | card_invoice | goal_achieved | habit_pending | project_due | budget_alert | backup | automation | system | reminder | achievement
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    sourceType: text("source_type"),
    sourceId: text("source_id"),
    dedupKey: text("dedup_key"),
    readAt: text("read_at"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex("notifications_dedup_idx").on(t.dedupKey),
    index("notifications_created_idx").on(t.createdAt),
    index("notifications_category_idx").on(t.category),
    index("notifications_read_idx").on(t.readAt),
  ],
);

/* ---------- Lembretes ---------- */
export const reminders = sqliteTable(
  "reminders",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    note: text("note"),
    remindAt: text("remind_at").notNull(), // ISO datetime
    status: text("status", { enum: ["pending", "fired", "done", "cancelled"] }).notNull().default("pending"),
    href: text("href"),
    sourceType: text("source_type"),
    sourceId: text("source_id"),
    notifiedAt: text("notified_at"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index("reminders_status_idx").on(t.status), index("reminders_remind_at_idx").on(t.remindAt)],
);

/* ---------- Automações ---------- */
export const automations = sqliteTable(
  "automations",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
    triggerType: text("trigger_type", { enum: ["event", "schedule"] }).notNull().default("event"),
    event: text("event").notNull(), // ver lib/automations/events
    conditions: text("conditions"), // JSON
    actionType: text("action_type").notNull(), // notify | create_reminder | record_achievement | highlight | update_stats | create_task | create_review
    actionConfig: text("action_config"), // JSON
    lastRunAt: text("last_run_at"),
    runCount: integer("run_count").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index("automations_event_idx").on(t.event), index("automations_enabled_idx").on(t.enabled)],
);

export const automationRuns = sqliteTable(
  "automation_runs",
  {
    id: text("id").primaryKey(),
    automationId: text("automation_id").notNull().references(() => automations.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["success", "failed", "skipped"] }).notNull(),
    event: text("event").notNull(),
    dedupKey: text("dedup_key").notNull(),
    message: text("message"),
    error: text("error"),
    payload: text("payload"), // JSON snapshot
    startedAt: text("started_at").notNull(),
    finishedAt: text("finished_at"),
  },
  (t) => [
    uniqueIndex("automation_runs_dedup_idx").on(t.automationId, t.dedupKey),
    index("automation_runs_automation_idx").on(t.automationId),
    index("automation_runs_status_idx").on(t.status),
    index("automation_runs_started_idx").on(t.startedAt),
  ],
);

/* ---------- Conquistas ---------- */
export const achievements = sqliteTable(
  "achievements",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    icon: text("icon").notNull().default("Trophy"),
    sourceType: text("source_type"),
    sourceId: text("source_id"),
    achievedAt: text("achieved_at").notNull().default(sql`(datetime('now'))`),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex("achievements_source_idx").on(t.sourceType, t.sourceId), index("achievements_achieved_idx").on(t.achievedAt)],
);

/* ---------- Atividade recente ---------- */
export const activityLog = sqliteTable(
  "activity_log",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    href: text("href"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index("activity_log_created_idx").on(t.createdAt), index("activity_log_type_idx").on(t.type)],
);

/* ---------- Estados de insights ---------- */
export const insightStates = sqliteTable("insight_states", {
  id: text("id").primaryKey(), // chave do insight
  status: text("status", { enum: ["dismissed", "resolved"] }).notNull(),
  note: text("note"),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

/* ---------- Layout do dashboard ---------- */
export const dashboardLayouts = sqliteTable("dashboard_layouts", {
  id: text("id").primaryKey(), // 'default'
  layout: text("layout").notNull(), // JSON
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

/* ---------- Backups ---------- */
export const backups = sqliteTable(
  "backups",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: ["manual", "scheduled", "pre_restore", "auto"] }).notNull().default("manual"),
    format: text("format", { enum: ["directory", "json", "sqlite"] }).notNull().default("directory"),
    path: text("path").notNull(),
    sizeBytes: integer("size_bytes").notNull().default(0),
    checksum: text("checksum"),
    tablesCount: integer("tables_count").notNull().default(0),
    rowsCount: integer("rows_count").notNull().default(0),
    filesCount: integer("files_count").notNull().default(0),
    status: text("status", { enum: ["ok", "failed"] }).notNull(),
    error: text("error"),
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [index("backups_created_idx").on(t.createdAt), index("backups_status_idx").on(t.status)],
);

/* ---------- Revisão semanal ---------- */
export const weeklyReviews = sqliteTable(
  "weekly_reviews",
  {
    id: text("id").primaryKey(),
    weekStart: text("week_start").notNull(), // YYYY-MM-DD (monday)
    wins: text("wins"),
    pending: text("pending"),
    lessons: text("lessons"),
    nextWeek: text("next_week"),
    rating: integer("rating"), // 1..5
    createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  },
  (t) => [uniqueIndex("weekly_reviews_week_idx").on(t.weekStart)],
);

/* ---------- Snapshots de estatísticas ---------- */
export const statSnapshots = sqliteTable(
  "stat_snapshots",
  {
    key: text("key").primaryKey(),
    value: text("value").notNull(),
    updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
  },
);
