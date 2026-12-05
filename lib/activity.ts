import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { uid } from "@/lib/utils";

export type ActivityInput = {
  type: string;
  title: string;
  description?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  href?: string | null;
};

export function recordActivity(input: ActivityInput): void {
  try {
    db.insert(activityLog).values({
      id: uid(),
      type: input.type.slice(0, 60),
      title: input.title.slice(0, 300),
      description: input.description ? input.description.slice(0, 500) : null,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      href: input.href ?? null,
      createdAt: new Date().toISOString(),
    }).run();
  } catch {
    /* nunca deixa a atividade quebrar a operação principal */
  }
}
