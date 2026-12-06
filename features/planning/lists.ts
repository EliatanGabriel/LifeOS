// Parsing/serialização de listas estruturadas (puro, testável).
// Compatível com dados legados em texto livre e com JSON.

import type { MilestoneItem, ObjectiveCategory, ObjectiveItem, PriorityItem } from "./types";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
}

export function makePriorityItem(text: string, partial: Partial<PriorityItem> = {}): PriorityItem {
  return { id: partial.id ?? newId(), text, done: partial.done ?? false, taskId: partial.taskId ?? null, goalId: partial.goalId ?? null, projectId: partial.projectId ?? null };
}

export function makeObjectiveItem(text: string, partial: Partial<ObjectiveItem> = {}): ObjectiveItem {
  return { id: partial.id ?? newId(), text, done: partial.done ?? false, category: partial.category ?? "other", goalId: partial.goalId ?? null, note: partial.note ?? null };
}

export function makeMilestoneItem(title: string, partial: Partial<MilestoneItem> = {}): MilestoneItem {
  return { id: partial.id ?? newId(), title, date: partial.date ?? null, done: partial.done ?? false, note: partial.note ?? null };
}

export function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === "string" && x.length > 0);
    } catch {
      /* cai para texto livre */
    }
  }
  return [];
}

const BULLET_RE = /^\s*(?:[-*•]|\d+[.)]|\[[ xX]\])\s*/;

function normalizePriority(raw: unknown): PriorityItem | null {
  if (typeof raw === "string") {
    const checkbox = /^\s*\[([ xX])\]\s*/.exec(raw);
    const text = raw.replace(BULLET_RE, "").trim();
    if (!text) return null;
    return makePriorityItem(text.replace(/^\[[ xX]\]\s*/, ""), { done: checkbox ? checkbox[1].toLowerCase() === "x" : false });
  }
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const text = typeof o.text === "string" ? o.text.trim() : typeof o.title === "string" ? o.title.trim() : "";
    if (!text) return null;
    return makePriorityItem(text, {
      id: typeof o.id === "string" ? o.id : undefined,
      done: o.done === true,
      taskId: typeof o.taskId === "string" ? o.taskId : null,
      goalId: typeof o.goalId === "string" ? o.goalId : null,
      projectId: typeof o.projectId === "string" ? o.projectId : null,
    });
  }
  return null;
}

/**
 * Lê uma coluna de prioridades.
 * - JSON PriorityItem[] (formato novo)
 * - texto livre legado: uma prioridade por linha (marcadores `-`, `*`, `1.`, `[x]` suportados)
 */
export function parsePriorityList(raw: string | null | undefined): PriorityItem[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr.map(normalizePriority).filter((x): x is PriorityItem => x !== null);
    } catch {
      /* texto legado que começa com [ ] */
    }
  }
  // legado texto livre
  return trimmed
    .split(/\r?\n/)
    .map((line) => {
      const checkbox = /^\s*\[([ xX])\]\s*/.exec(line);
      const text = line.replace(BULLET_RE, "").trim().replace(/^\[[ xX]\]\s*/, "");
      if (!text) return null;
      return makePriorityItem(text, { done: checkbox ? checkbox[1].toLowerCase() === "x" : false });
    })
    .filter((x): x is PriorityItem => x !== null);
}

export function serializePriorityList(items: PriorityItem[]): string {
  return JSON.stringify(items.map((i) => ({ id: i.id, text: i.text, done: i.done, taskId: i.taskId ?? null, goalId: i.goalId ?? null, projectId: i.projectId ?? null })));
}

const CATEGORIES = new Set<string>(["personal", "professional", "financial", "academic", "other"]);

function normalizeCategory(raw: unknown): ObjectiveCategory {
  return typeof raw === "string" && CATEGORIES.has(raw) ? (raw as ObjectiveCategory) : "other";
}

function normalizeObjective(raw: unknown, legacyCategory: ObjectiveCategory = "other"): ObjectiveItem | null {
  if (typeof raw === "string") {
    const text = raw.replace(BULLET_RE, "").trim();
    if (!text) return null;
    return makeObjectiveItem(text, { category: legacyCategory });
  }
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const text = typeof o.text === "string" ? o.text.trim() : typeof o.title === "string" ? o.title.trim() : "";
    if (!text) return null;
    return makeObjectiveItem(text, {
      id: typeof o.id === "string" ? o.id : undefined,
      done: o.done === true,
      category: normalizeCategory(o.category),
      goalId: typeof o.goalId === "string" ? o.goalId : null,
      note: typeof o.note === "string" ? o.note : null,
    });
  }
  return null;
}

/**
 * Lê coluna de grandes objetivos.
 * @param raw JSON ObjetiveItem[] ou texto legado
 * @param legacyRaw coluna legada `priorities` (texto livre anual), usada só se `raw` vazio
 */
export function parseObjectiveList(raw: string | null | undefined, legacyRaw?: string | null): ObjectiveItem[] {
  const parseOne = (value: string, cat: ObjectiveCategory): ObjectiveItem[] => {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        return arr.map((x) => normalizeObjective(x, cat)).filter((x): x is ObjectiveItem => x !== null);
      } catch {
        /* texto legado */
      }
    }
    return trimmed
      .split(/\r?\n/)
      .map((line) => normalizeObjective(line, cat))
      .filter((x): x is ObjectiveItem => x !== null);
  };
  if (raw && raw.trim()) return parseOne(raw, "other");
  if (legacyRaw && legacyRaw.trim()) return parseOne(legacyRaw, "other");
  return [];
}

export function serializeObjectiveList(items: ObjectiveItem[]): string {
  return JSON.stringify(items.map((i) => ({ id: i.id, text: i.text, done: i.done, category: i.category, goalId: i.goalId ?? null, note: i.note ?? null })));
}

function normalizeMilestone(raw: unknown): MilestoneItem | null {
  if (typeof raw === "string") {
    const title = raw.replace(BULLET_RE, "").trim();
    if (!title) return null;
    return makeMilestoneItem(title);
  }
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const title = typeof o.title === "string" ? o.title.trim() : typeof o.text === "string" ? o.text.trim() : "";
    if (!title) return null;
    return makeMilestoneItem(title, {
      id: typeof o.id === "string" ? o.id : undefined,
      date: typeof o.date === "string" && o.date ? o.date : null,
      done: o.done === true,
      note: typeof o.note === "string" ? o.note : null,
    });
  }
  return null;
}

/** Lê coluna de marcos. JSON MilestoneItem[] ou linhas de texto legado. */
export function parseMilestoneList(raw: string | null | undefined): MilestoneItem[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr.map(normalizeMilestone).filter((x): x is MilestoneItem => x !== null);
    } catch {
      /* texto legado */
    }
  }
  return trimmed
    .split(/\r?\n/)
    .map((line) => normalizeMilestone(line))
    .filter((x): x is MilestoneItem => x !== null);
}

export function serializeMilestoneList(items: MilestoneItem[]): string {
  return JSON.stringify(items.map((i) => ({ id: i.id, title: i.title, date: i.date ?? null, done: i.done, note: i.note ?? null })));
}

/** Garante que lista parseada não tenha ids duplicados. */
export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}
