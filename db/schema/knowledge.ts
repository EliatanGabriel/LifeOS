import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#64748b"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [uniqueIndex("tags_name_idx").on(sql`lower(${t.name})`)]);

export const taggings = sqliteTable("taggings", {
  id: text("id").primaryKey(),
  tagId: text("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [uniqueIndex("taggings_unique_idx").on(t.tagId, t.entityType, t.entityId)]);

export const knowledgePages = sqliteTable("knowledge_pages", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"),
  category: text("category"),
  isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const documentFolders = sqliteTable("document_folders", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  folderId: text("folder_id").references(() => documentFolders.id, { onDelete: "set null" }),
  isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const storedFiles = sqliteTable("stored_files", {
  id: text("id").primaryKey(),
  originalName: text("original_name").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  storagePath: text("storage_path").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const documentFiles = sqliteTable("document_files", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  fileId: text("file_id").notNull().references(() => storedFiles.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const savedLinks = sqliteTable("saved_links", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  title: text("title"),
  description: text("description"),
  category: text("category"),
  notes: text("notes"),
  isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
  isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const journalEntries = sqliteTable("journal_entries", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  title: text("title"),
  content: text("content"),
  mood: text("mood"),
  isFavorite: integer("is_favorite", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const knowledgeCaptures = sqliteTable("knowledge_captures", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  type: text("type", { enum: ["idea", "thought", "link", "info", "learning", "reference", "note"] }).notNull().default("idea"),
  url: text("url"),
  status: text("status", { enum: ["inbox", "organized", "archived"] }).notNull().default("inbox"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

export const relations = sqliteTable("relations", {
  id: text("id").primaryKey(),
  sourceType: text("source_type").notNull(),
  sourceId: text("source_id").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  relationType: text("relation_type").notNull().default("related"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
