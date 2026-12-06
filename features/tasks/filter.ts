// Filtragem/ordenação/agrupamento de tarefas (puro, testável). Reutilizado pelo TasksClient.

export type FilterableTask = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  dueTime: string | null;
  createdAt: string;
  categoryId: string | null;
  projectId: string | null;
  goalId: string | null;
  areaId: string | null;
};

export type TaskFilterState = {
  q: string;
  view: string; // all|today|upcoming|overdue|done|no-date
  priority: string;
  category: string;
  project: string;
  goal: string;
  area: string;
  status: string;
  sort: string; // due|priority|created|name
};

export const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export function filterTasks<T extends FilterableTask>(tasks: T[], f: TaskFilterState, today: string, projectIdFilter?: string): T[] {
  let list = [...tasks];
  if (projectIdFilter) list = list.filter((t) => t.projectId === projectIdFilter);
  if (f.view === "today") list = list.filter((t) => t.dueDate === today && t.status !== "done");
  else if (f.view === "upcoming") list = list.filter((t) => t.dueDate && t.dueDate >= today && t.status !== "done");
  else if (f.view === "overdue") list = list.filter((t) => t.dueDate && t.dueDate < today && t.status !== "done");
  else if (f.view === "done") list = list.filter((t) => t.status === "done");
  else if (f.view === "no-date") list = list.filter((t) => !t.dueDate);
  if (f.q.trim()) { const s = f.q.toLowerCase(); list = list.filter((t) => t.title.toLowerCase().includes(s) || (t.description ?? "").toLowerCase().includes(s)); }
  if (f.priority !== "all") list = list.filter((t) => t.priority === f.priority);
  if (f.category !== "all") list = list.filter((t) => t.categoryId === f.category);
  if (f.project !== "all") list = list.filter((t) => t.projectId === f.project);
  if (f.goal !== "all") list = list.filter((t) => t.goalId === f.goal);
  if (f.area !== "all") list = list.filter((t) => t.areaId === f.area);
  if (f.status !== "all") list = list.filter((t) => t.status === f.status);
  return sortTasks(list, f.sort);
}

export function sortTasks<T extends FilterableTask>(list: T[], sort: string): T[] {
  const out = [...list];
  out.sort((a, b) => {
    if (sort === "priority") return ((PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2)) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
    if (sort === "created") return b.createdAt.localeCompare(a.createdAt);
    if (sort === "name") return a.title.localeCompare(b.title);
    if (a.status === "done" && b.status !== "done") return 1;
    if (b.status === "done" && a.status !== "done") return -1;
    return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") || (a.dueTime ?? "").localeCompare(b.dueTime ?? "");
  });
  return out;
}

export type TaskGroup<T> = { key: string; label: string; items: T[] };

/** Lista agrupada: Atrasadas / Hoje / Amanhã / Próximas / Sem data / Concluídas. */
export function groupTasks<T extends FilterableTask>(filtered: T[], today: string, tomorrow: string): TaskGroup<T>[] {
  const active = filtered.filter((t) => t.status !== "done");
  const done = filtered.filter((t) => t.status === "done");
  return [
    { key: "overdue", label: "Atrasadas", items: active.filter((t) => t.dueDate && t.dueDate < today) },
    { key: "today", label: "Hoje", items: active.filter((t) => t.dueDate === today) },
    { key: "tomorrow", label: "Amanhã", items: active.filter((t) => t.dueDate === tomorrow) },
    { key: "upcoming", label: "Próximas", items: active.filter((t) => t.dueDate && t.dueDate > tomorrow) },
    { key: "no-date", label: "Sem data definida", items: active.filter((t) => !t.dueDate) },
    { key: "done", label: "Concluídas", items: done },
  ].filter((g) => g.items.length > 0);
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00"); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10);
}
