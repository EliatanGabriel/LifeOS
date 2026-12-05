export type SearchType =
  | "task" | "project" | "goal" | "habit" | "note" | "document" | "link" | "journal" | "knowledge" | "transaction";

export type SearchResult = {
  type: SearchType;
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  updatedAt?: string;
  score: number;
};

export const TYPE_LABELS: Record<SearchType, string> = {
  task: "Tarefa", project: "Projeto", goal: "Meta", habit: "Hábito", note: "Nota",
  document: "Documento", link: "Link", journal: "Diário", knowledge: "Base de Conhecimento", transaction: "Movimentação financeira",
};

export function typeLabel(t: SearchType) { return TYPE_LABELS[t]; }

export function stripHtml(s: string | null | undefined): string {
  if (!s) return "";
  return s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}
