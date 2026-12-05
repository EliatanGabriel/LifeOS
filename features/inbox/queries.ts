import { desc } from "drizzle-orm";
import { db } from "@/db";
import { inboxItems } from "@/db/schema";
export async function getInboxItems() {
  return db.select().from(inboxItems).orderBy(desc(inboxItems.createdAt)).all();
}
