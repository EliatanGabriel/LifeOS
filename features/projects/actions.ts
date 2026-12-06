"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { uid } from "@/lib/utils";
import { recordWheelScoreChanges } from "@/features/wheel/actions";
import { emitEvent } from "@/features/automations/engine";
import { projectSchema } from "./schemas";

export type ActionResult = { ok: true } | { ok: false; error: string };
function revalidate(){ revalidatePath("/projects"); revalidatePath("/tasks"); revalidatePath("/dashboard"); revalidatePath("/calendar"); revalidatePath("/wheel"); void recordWheelScoreChanges(); }

function parse(fd: FormData){
  return projectSchema.safeParse({
    name: String(fd.get("name") ?? ""),
    description: String(fd.get("description") ?? ""),
    status: String(fd.get("status") ?? "active"),
    priority: String(fd.get("priority") ?? "medium"),
    startDate: String(fd.get("startDate") ?? ""),
    dueDate: String(fd.get("dueDate") ?? ""),
    categoryId: String(fd.get("categoryId") ?? ""),
    areaId: String(fd.get("areaId") ?? ""),
    goalId: String(fd.get("goalId") ?? ""),
    notes: String(fd.get("notes") ?? ""),
  });
}
type ProjectData = { name:string; description?:string; status:"active"|"paused"|"done"|"archived"; priority:"low"|"medium"|"high"|"urgent"; startDate?:string; dueDate?:string; categoryId?:string; areaId?:string; goalId?:string; notes?:string };
const toValues = (d: ProjectData, now: string) => ({ name:d.name, description:d.description||null, status:d.status, priority:d.priority, startDate:d.startDate||null, dueDate:d.dueDate||null, categoryId:d.categoryId||null, areaId:d.areaId||null, goalId:d.goalId||null, notes:d.notes||null, updatedAt: now });

export async function createProjectAction(formData: FormData): Promise<ActionResult> {
  const parsed = parse(formData);
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const now = new Date().toISOString();
  db.insert(projects).values({ id: uid(), ...toValues(parsed.data, now), createdAt: now }).run();
  revalidate(); return { ok:true };
}
export async function updateProjectAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!id) return { ok:false, error:"Projeto inválido." };
  if (!parsed.success) return { ok:false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const existing = db.select().from(projects).where(eq(projects.id, id)).get();
  db.update(projects).set(toValues(parsed.data, new Date().toISOString())).where(eq(projects.id, id)).run();
  if (parsed.data.status==="done" && existing && existing.status!=="done") emitEvent("project.completed", { sourceType:"project", sourceId:id, title:parsed.data.name, href:`/projects/${id}`, status:"done" });
  revalidate(); return { ok:true };
}
export async function deleteProjectAction(id: string): Promise<ActionResult> {
  db.delete(projects).where(eq(projects.id, id)).run();
  // detach tasks
  const { tasks } = await import("@/db/schema");
  db.update(tasks).set({ projectId: null }).where(eq(tasks.projectId, id)).run();
  revalidate(); return { ok:true };
}
