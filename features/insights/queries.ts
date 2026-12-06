import { localInsightProvider } from "./local-provider";
import type { Insight } from "./types";

/** registro de provedores — adicione um provedor de IA aqui no futuro */
const providers = [localInsightProvider];

export async function getInsights(): Promise<Insight[]> {
  const all: Insight[] = [];
  for (const p of providers) {
    try { all.push(...(await p.generate())); } catch { /* provedor falhou, ignora */ }
  }
  return all;
}
