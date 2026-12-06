import { describe, expect, it } from "vitest";
import { filterTasks, groupTasks, sortTasks, type TaskFilterState } from "../filter";
import { nextRecurrenceDate } from "@/lib/utils";

const TODAY = "2026-12-06"; // domingo
const base = { description: null, dueTime: null, createdAt: "2026-01-01", categoryId: null, projectId: null, goalId: null, areaId: null };

const tasks = [
  { ...base, id: "a", title: "Pagar conta", status: "todo", priority: "urgent", dueDate: "2026-12-01", createdAt: "2026-12-01" },
  { ...base, id: "b", title: "Reunião", status: "doing", priority: "high", dueDate: TODAY, createdAt: "2026-12-02" },
  { ...base, id: "c", title: "Comprar pão", status: "todo", priority: "low", dueDate: "2026-12-07", createdAt: "2026-12-03" },
  { ...base, id: "d", title: "Estudar", status: "todo", priority: "medium", dueDate: "2026-12-20", createdAt: "2026-12-04" },
  { ...base, id: "e", title: "Sem data", status: "todo", priority: "medium", dueDate: null, createdAt: "2026-12-05" },
  { ...base, id: "f", title: "Feito", status: "done", priority: "low", dueDate: "2026-12-03", createdAt: "2026-12-01" },
];

const noFilters: TaskFilterState = { q: "", view: "all", priority: "all", category: "all", project: "all", goal: "all", area: "all", status: "all", sort: "due" };

describe("filterTasks", () => {
  it("quick views", () => {
    expect(filterTasks(tasks, { ...noFilters, view: "today" }, TODAY).map((t) => t.id)).toEqual(["b"]);
    expect(filterTasks(tasks, { ...noFilters, view: "overdue" }, TODAY).map((t) => t.id)).toEqual(["a"]);
    expect(filterTasks(tasks, { ...noFilters, view: "upcoming" }, TODAY).map((t) => t.id).sort()).toEqual(["b", "c", "d"].sort());
    expect(filterTasks(tasks, { ...noFilters, view: "done" }, TODAY).map((t) => t.id)).toEqual(["f"]);
    expect(filterTasks(tasks, { ...noFilters, view: "no-date" }, TODAY).map((t) => t.id)).toEqual(["e"]);
  });
  it("search title + description", () => {
    expect(filterTasks(tasks, { ...noFilters, q: "pagar" }, TODAY).map((t) => t.id)).toEqual(["a"]);
    expect(filterTasks(tasks, { ...noFilters, q: "PÃO".toLowerCase() }, TODAY).map((t) => t.id)).toEqual(["c"]);
  });
  it("combinable filters", () => {
    expect(filterTasks(tasks, { ...noFilters, priority: "urgent" }, TODAY).map((t) => t.id)).toEqual(["a"]);
    expect(filterTasks(tasks, { ...noFilters, status: "doing" }, TODAY).map((t) => t.id)).toEqual(["b"]);
    expect(filterTasks(tasks, { ...noFilters, priority: "low", status: "todo" }, TODAY).map((t) => t.id)).toEqual(["c"]);
  });
  it("projectIdFilter", () => {
    const withProj = tasks.map((t) => (t.id === "a" ? { ...t, projectId: "p1" } : t));
    expect(filterTasks(withProj, noFilters, TODAY, "p1").map((t) => t.id)).toEqual(["a"]);
  });
  it("filter by project/goal/area/category", () => {
    const t = [{ ...base, id: "x", title: "x", status: "todo", priority: "medium", dueDate: null, projectId: "p", goalId: "g", areaId: "ar", categoryId: "c" }];
    expect(filterTasks(t, { ...noFilters, project: "p" }, TODAY).length).toBe(1);
    expect(filterTasks(t, { ...noFilters, goal: "g" }, TODAY).length).toBe(1);
    expect(filterTasks(t, { ...noFilters, area: "ar" }, TODAY).length).toBe(1);
    expect(filterTasks(t, { ...noFilters, category: "c" }, TODAY).length).toBe(1);
    expect(filterTasks(t, { ...noFilters, goal: "zz" }, TODAY).length).toBe(0);
  });
});

describe("sortTasks", () => {
  it("por prioridade/data/criação/nome", () => {
    expect(sortTasks(tasks.filter((t) => t.status !== "done"), "priority")[0].id).toBe("a");
    expect(sortTasks(tasks, "name").map((t) => t.title)).toEqual([...tasks].map((t) => t.title).sort((x, y) => x.localeCompare(y)));
    expect(sortTasks(tasks.filter((t) => t.status !== "done"), "created")[0].id).toBe("e");
  });
});

describe("groupTasks", () => {
  it("Atrasadas/Hoje/Amanhã/Próximas/Sem data/Concluídas", () => {
    const groups = groupTasks(tasks, TODAY, "2026-12-07");
    const map = Object.fromEntries(groups.map((g) => [g.key, g.items.map((i) => i.id)]));
    expect(map.overdue).toEqual(["a"]);
    expect(map.today).toEqual(["b"]);
    expect(map.tomorrow).toEqual(["c"]);
    expect(map.upcoming).toEqual(["d"]);
    expect(map["no-date"]).toEqual(["e"]);
    expect(map.done).toEqual(["f"]);
  });
});

describe("nextRecurrenceDate", () => {
  it("diária/semanal/mensal", () => {
    expect(nextRecurrenceDate("2026-12-06", "daily")).toBe("2026-12-07");
    expect(nextRecurrenceDate("2026-12-06", "weekly")).toBe("2026-12-13");
    expect(nextRecurrenceDate("2026-12-06", "monthly")).toBe("2027-01-06");
  });
  it("personalizada: a cada N dias", () => {
    expect(nextRecurrenceDate("2026-12-06", "custom", 3)).toBe("2026-12-09");
    expect(nextRecurrenceDate("2026-12-06", "custom", 1)).toBe("2026-12-07");
    expect(nextRecurrenceDate("2026-12-06", "custom", 0)).toBe("2026-12-07"); // mínimo 1
  });
});
