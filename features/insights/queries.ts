import { db } from "@/db";
import { insightStates } from "@/db/schema";
import { localInsightProvider } from "./local-provider";
import type { Insight } from "./types";

/** registro de provedores — adicione um provedor de IA aqui no futuro */
const providers = [localInsightProvider];

export async function getInsights(opts?: { includeDismissed?: boolean }): Promise<Array<Insight & { status: "active" | "dismissed" | "resolved" }>> {
  const all: Insight[] = [];
  for (const p of providers) {
    try { all.push(...(await p.generate())); } catch { /* provedor falhou, ignora */ }
  }
  const states = new Map(db.select().from(insightStates).all().map((s) => [s.id, s.status]));
  return all
    .map((i) => ({ ...i, status: (states.get(i.id) as "dismissed" | "resolved" | undefined) ?? ("active" as const) }))
    .filter((i) => opts?.includeDismissed || i.status === "active");
}
