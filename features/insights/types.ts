export type InsightSeverity = "info" | "positive" | "warning" | "critical";
export type InsightCategory = "productivity" | "habits" | "goals" | "finance" | "projects" | "knowledge";

export type Insight = {
  id: string; // chave estável para persistir estado
  category: InsightCategory;
  severity: InsightSeverity;
  title: string;
  description: string;
  /** de onde veio cada insight (origem dos dados) */
  source: string;
  /** sugestão prática */
  suggestion?: string;
  href?: string;
  /** confiança: quanto dados sustentam o insight */
  confidence: "low" | "medium" | "high";
  /** é uma estimativa/previsão, não uma certeza */
  estimate?: boolean;
  createdAt?: string;
};

/**
 * Provedor de insights. A implementação local usa regras e cálculos.
 * A arquitetura permite futura integração com IA (implementar `InsightProvider`).
 */
export interface InsightProvider {
  id: string;
  name: string;
  /** retorna insights a partir dos dados reais; nunca inventa informações */
  generate(): Promise<Insight[]>;
}
