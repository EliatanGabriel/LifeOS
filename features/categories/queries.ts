import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { taskCategories } from "@/db/schema";

export async function getCategories() {
  return db.select().from(taskCategories).orderBy(asc(taskCategories.name)).all();
}

export async function getCategoryById(id: string) {
  return db.select().from(taskCategories).where(eq(taskCategories.id, id)).get();
}
