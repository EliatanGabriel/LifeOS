import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** configuração por área da Roda da Vida (híbrido manual/automático). Preserva wheel_scores. */
export const wheelAreaSettings = sqliteTable("wheel_area_settings", {
  areaId: text("area_id").primaryKey(),
  mode: text("mode", { enum: ["manual", "auto"] }).notNull().default("manual"), // manual = não sobrescrever
  dimension: text("dimension"), // override da dimensão detectada; null = detectar pelo nome da área
  manualScore100: integer("manual_score100"), // nota manual 0..100 (não toca wheel_scores)
  weights: text("weights"), // JSON WheelWeights; null = pesos padrão
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

/** histórico de evolução da pontuação (0..100). Não altera wheel_scores. */
export const wheelScoreHistory = sqliteTable("wheel_score_history", {
  id: text("id").primaryKey(),
  areaId: text("area_id").notNull(),
  areaName: text("area_name").notNull(),
  score: integer("score").notNull(), // 0..100
  previousScore: integer("previous_score"), // 0..100
  delta: integer("delta"), // score - previousScore
  kind: text("kind", { enum: ["auto", "manual", "snapshot"] }).notNull().default("snapshot"),
  mode: text("mode", { enum: ["manual", "auto"] }).notNull().default("manual"),
  reason: text("reason"), // motivo da alteração (texto transparente)
  source: text("source"), // JSON breakdown / fonte
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
