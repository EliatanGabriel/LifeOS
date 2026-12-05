import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  tasks, projects, goals, habits, notes, documents, savedLinks, journalEntries, knowledgePages, financeTransactions, areas,
} from "@/db/schema";

export type { SearchType, SearchResult } from "./types";
export { typeLabel, stripHtml } from "./types";
import type { SearchType, SearchResult } from "./types";
import { stripHtml } from "./types";

function norm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function tokenize(s: string): string[] {
  return norm(s).split(/\s+/).filter(Boolean);
}

// Relevance scoring: token coverage + prefix + substring + phrase, title weighted.
function scoreField(haystackRaw: string, tokens: string[], phrase: string, weight: number): number {
  const hay = norm(haystackRaw);
  if (!hay) return 0;
  let score = 0;
  // full phrase match
  if (phrase && hay.includes(phrase)) score += 8 * weight;
  let covered = 0;
  for (const tok of tokens) {
    if (!tok) continue;
    if (hay.includes(tok)) {
      covered++;
      score += 3 * weight;
      // word-boundary / prefix bonus
      const re = new RegExp(`(^|\\s|[^a-z0-9])${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
      if (re.test(hay)) score += 2 * weight;
      // prefix bonus
      if (hay.startsWith(tok)) score += 2 * weight;
    } else {
      // fuzzy: subsequence match for tolerance
      if (tok.length >= 4 && isSubsequence(tok, hay)) score += 1 * weight;
    }
  }
  if (tokens.length > 0) score += (covered / tokens.length) * 4 * weight;
  return score;
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (haystack[j] === needle[i]) i++;
  }
  return i === needle.length;
}

export async function searchAll(queryRaw: string, typeFilter?: SearchType | "all", limit = 40): Promise<SearchResult[]> {
  const query = queryRaw.trim();
  const phrase = norm(query);
  const tokens = tokenize(query);
  const results: SearchResult[] = [];

  const want = (t: SearchType) => !typeFilter || typeFilter === "all" || typeFilter === t;

  const add = (r: Omit<SearchResult, "score">, titleWeight = 4, bodyWeight = 1, extra = "") => {
    const s = scoreField(r.title, tokens, phrase, titleWeight) +
      scoreField(r.subtitle ?? "", tokens, phrase, bodyWeight) +
      scoreField(extra, tokens, phrase, bodyWeight) +
      scoreField(r.title + " " + (r.subtitle ?? "") + " " + extra, tokens, phrase, 0.5);
    if (s <= 0 && query) return;
    results.push({ ...r, score: s });
  };

  if (query === "") return [];

  if (want("task")) {
    for (const t of db.select().from(tasks).all()) {
      if (t.deletedAt) continue;
      add({ type: "task", id: t.id, title: t.title, subtitle: stripHtml(t.description).slice(0, 120) || undefined, href: `/tasks/${t.id}`, updatedAt: t.updatedAt }, 4, 1, t.description ?? "");
    }
  }
  if (want("project")) {
    for (const p of db.select().from(projects).all()) {
      add({ type: "project", id: p.id, title: p.name, subtitle: p.description ?? undefined, href: `/projects/${p.id}`, updatedAt: p.updatedAt }, 4, 1, p.notes ?? "");
    }
  }
  if (want("goal")) {
    for (const g of db.select().from(goals).all()) {
      add({ type: "goal", id: g.id, title: g.title, subtitle: g.description ?? undefined, href: `/goals/${g.id}`, updatedAt: g.updatedAt }, 4, 1, g.motivation ?? "");
    }
  }
  if (want("habit")) {
    for (const h of db.select().from(habits).all()) {
      add({ type: "habit", id: h.id, title: h.name, subtitle: h.description ?? undefined, href: `/habits`, updatedAt: h.updatedAt }, 4, 1);
    }
  }
  if (want("note")) {
    for (const n of db.select().from(notes).all()) {
      if (n.deletedAt || n.isArchived) continue;
      add({ type: "note", id: n.id, title: n.title, subtitle: stripHtml(n.content).slice(0, 120) || undefined, href: `/notes/${n.id}`, updatedAt: n.updatedAt }, 4, 1, stripHtml(n.content));
    }
  }
  if (want("knowledge")) {
    for (const k of db.select().from(knowledgePages).all()) {
      add({ type: "knowledge", id: k.id, title: k.title, subtitle: k.description ?? k.category ?? undefined, href: `/knowledge/${k.id}`, updatedAt: k.updatedAt }, 4, 1, stripHtml(k.content));
    }
  }
  if (want("document")) {
    for (const d of db.select().from(documents).all()) {
      add({ type: "document", id: d.id, title: d.title, subtitle: d.description ?? d.category ?? undefined, href: `/documents/${d.id}`, updatedAt: d.updatedAt }, 4, 1);
    }
  }
  if (want("link")) {
    for (const l of db.select().from(savedLinks).all()) {
      if (l.isArchived) continue;
      add({ type: "link", id: l.id, title: l.title || l.url, subtitle: l.description ?? l.url, href: `/links/${l.id}`, updatedAt: l.updatedAt }, 4, 1, `${l.url} ${l.notes ?? ""}`);
    }
  }
  if (want("journal")) {
    for (const j of db.select().from(journalEntries).all()) {
      add({ type: "journal", id: j.id, title: j.title || `Diário ${j.date}`, subtitle: stripHtml(j.content).slice(0, 120) || undefined, href: `/journal/${j.id}`, updatedAt: j.updatedAt }, 4, 1, stripHtml(j.content));
    }
  }
  if (want("transaction")) {
    for (const tx of db.select().from(financeTransactions).all()) {
      add({ type: "transaction", id: tx.id, title: tx.description, subtitle: `${tx.type} · ${(tx.amountCents / 100).toFixed(2)}`, href: `/finance/transactions`, updatedAt: tx.updatedAt }, 4, 1, tx.notes ?? "");
    }
  }

  results.sort((a, b) => b.score - a.score || (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  return results.slice(0, limit);
}

// Resolve a single entity to a title + href for relations / connections.
export async function resolveEntity(type: string, id: string): Promise<{ title: string; href: string; subtitle?: string } | null> {
  switch (type) {
    case "note": {
      const n = db.select().from(notes).where(eq(notes.id, id)).get();
      return n ? { title: n.title || "Nota sem título", href: `/notes/${n.id}` } : null;
    }
    case "knowledge": {
      const k = db.select().from(knowledgePages).where(eq(knowledgePages.id, id)).get();
      return k ? { title: k.title, href: `/knowledge/${k.id}`, subtitle: k.category ?? undefined } : null;
    }
    case "document": {
      const d = db.select().from(documents).where(eq(documents.id, id)).get();
      return d ? { title: d.title, href: `/documents/${d.id}` } : null;
    }
    case "link": {
      const l = db.select().from(savedLinks).where(eq(savedLinks.id, id)).get();
      return l ? { title: l.title || l.url, href: `/links/${l.id}` } : null;
    }
    case "journal": {
      const j = db.select().from(journalEntries).where(eq(journalEntries.id, id)).get();
      return j ? { title: j.title || `Diário ${j.date}`, href: `/journal/${j.id}` } : null;
    }
    case "task": {
      const t = db.select().from(tasks).where(eq(tasks.id, id)).get();
      return t ? { title: t.title, href: `/tasks/${t.id}` } : null;
    }
    case "project": {
      const p = db.select().from(projects).where(eq(projects.id, id)).get();
      return p ? { title: p.name, href: `/projects/${p.id}` } : null;
    }
    case "goal": {
      const g = db.select().from(goals).where(eq(goals.id, id)).get();
      return g ? { title: g.title, href: `/goals/${g.id}` } : null;
    }
    case "area": {
      const a = db.select().from(areas).where(eq(areas.id, id)).get();
      return a ? { title: a.name, href: `/areas/${a.id}` } : null;
    }
    case "transaction": {
      const tx = db.select().from(financeTransactions).where(eq(financeTransactions.id, id)).get();
      return tx ? { title: tx.description, href: `/finance/transactions` } : null;
    }
    default:
      return null;
  }
}
