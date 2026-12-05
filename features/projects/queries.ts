import { asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { projects, taskCategories, tasks } from "@/db/schema";

export async function getProjects() {
  const rows = db.select({ project: projects, categoryName: taskCategories.name, categoryColor: taskCategories.color })
    .from(projects).leftJoin(taskCategories, eq(projects.categoryId, taskCategories.id))
    .orderBy(asc(projects.status), asc(projects.name)).all();
  const allTasks = db.select().from(tasks).where(isNull(tasks.deletedAt)).all();
  return rows.map((r) => {
    const pt = allTasks.filter((t) => t.projectId === r.project.id);
    const done = pt.filter((t) => t.status === "done").length;
    return { ...r.project, categoryName: r.categoryName ?? null, categoryColor: r.categoryColor ?? null, taskCount: pt.length, doneCount: done, progress: pt.length ? Math.round((done/pt.length)*100) : 0 };
  });
}

export async function getProjectById(id: string) {
  return db.select().from(projects).where(eq(projects.id, id)).get();
}
