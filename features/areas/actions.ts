"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { areas } from "@/db/schema";
import { uid } from "@/lib/utils";
import { areaSchema } from "./schemas";

export type ActionResult = { ok:true }|{ok:false;error:string};
function revalidate(){ revalidatePath("/areas"); revalidatePath("/dashboard"); revalidatePath("/goals"); revalidatePath("/habits"); revalidatePath("/wheel"); revalidatePath("/tasks"); revalidatePath("/projects"); }

const DEFAULT_AREAS = [
  { name:"Carreira e trabalho", color:"#3b82f6", icon:"Briefcase" },
  { name:"Estudos e educação", color:"#8b5cf6", icon:"GraduationCap" },
  { name:"Finanças", color:"#10b981", icon:"Wallet" },
  { name:"Saúde e bem-estar", color:"#f43f5e", icon:"HeartPulse" },
  { name:"Desenvolvimento pessoal", color:"#f59e0b", icon:"Sparkles" },
  { name:"Família e relacionamentos", color:"#ec4899", icon:"Users" },
  { name:"Espiritualidade", color:"#14b8a6", icon:"Sun" },
  { name:"Projetos e empreendedorismo", color:"#6366f1", icon:"Rocket" },
  { name:"Organização pessoal", color:"#64748b", icon:"Layers" },
];

export async function ensureDefaultAreasAction() {
  const existing = db.select().from(areas).all();
  if (existing.length > 0) return;
  const now = new Date().toISOString();
  DEFAULT_AREAS.forEach((a, i) => {
    db.insert(areas).values({ id: uid(), name:a.name, color:a.color, icon:a.icon, order:i, createdAt: now, updatedAt: now }).run();
  });
}

export async function createAreaAction(formData: FormData): Promise<ActionResult> {
  const parsed = areaSchema.safeParse({ name:String(formData.get("name")??""), description:String(formData.get("description")??""), color:String(formData.get("color")??"#64748b"), icon:String(formData.get("icon")??"Circle") });
  if(!parsed.success) return {ok:false,error:parsed.error.issues[0]?.message ?? "Dados inválidos."};
  const now = new Date().toISOString();
  const count = db.select().from(areas).all().length;
  db.insert(areas).values({ id:uid(), name:parsed.data.name, description:parsed.data.description||null, color:parsed.data.color, icon:parsed.data.icon, order:count, createdAt:now, updatedAt:now }).run();
  revalidate(); return {ok:true};
}
export async function updateAreaAction(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id")??""); if(!id) return {ok:false,error:"Área inválida."};
  const parsed = areaSchema.safeParse({ name:String(formData.get("name")??""), description:String(formData.get("description")??""), color:String(formData.get("color")??"#64748b"), icon:String(formData.get("icon")??"Circle") });
  if(!parsed.success) return {ok:false,error:parsed.error.issues[0]?.message ?? "Dados inválidos."};
  db.update(areas).set({ name:parsed.data.name, description:parsed.data.description||null, color:parsed.data.color, icon:parsed.data.icon, updatedAt:new Date().toISOString() }).where(eq(areas.id,id)).run();
  revalidate(); return {ok:true};
}
export async function deleteAreaAction(id:string): Promise<ActionResult> {
  db.delete(areas).where(eq(areas.id,id)).run();
  revalidate(); return {ok:true};
}
