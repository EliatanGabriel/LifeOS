/* ---------- Roda da Vida inteligente: motor de pontuação (puro, testável) ---------- */

export type AutoDimension = "study" | "career" | "finance" | "health" | "personal" | "projects" | "productivity";
export const AUTO_DIMENSIONS: AutoDimension[] = ["study", "career", "finance", "health", "personal", "projects", "productivity"];

export type WheelMode = "manual" | "auto";

export type SourceKey = "goals" | "milestones" | "projects" | "tasks" | "habits" | "consistency" | "finance";
export type WheelWeights = Partial<Record<SourceKey, number>>; // peso relativo 0..100; somados -> 100

/** pesos padrão por dimensão (transparentes; sobrescrevíveis em wheel_area_settings.weights). Só incluem fontes logicamente relacionadas. */
export const DEFAULT_WEIGHTS: Record<AutoDimension, Required<WheelWeights>> = {
  study: { goals: 35, milestones: 10, projects: 10, tasks: 15, habits: 15, consistency: 15, finance: 0 },
  career: { goals: 35, milestones: 10, projects: 25, tasks: 15, habits: 5, consistency: 10, finance: 0 },
  finance: { goals: 30, milestones: 10, projects: 5, tasks: 5, habits: 10, consistency: 10, finance: 30 },
  health: { goals: 25, milestones: 5, projects: 0, tasks: 10, habits: 40, consistency: 20, finance: 0 },
  personal: { goals: 35, milestones: 10, projects: 10, tasks: 10, habits: 20, consistency: 15, finance: 0 },
  projects: { goals: 25, milestones: 15, projects: 35, tasks: 15, habits: 0, consistency: 10, finance: 0 },
  productivity: { goals: 20, milestones: 10, projects: 15, tasks: 20, habits: 20, consistency: 15, finance: 0 },
};

/** mapeia nome da área para dimensão automática; null = sem relação lógica (permanece manual). */
export function detectDimension(areaName: string): AutoDimension | null {
  const n = (areaName ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/(estud|educa|aprend|learn|escola|curso|idioma)/.test(n)) return "study";
  if (/(carreira|trabalho|profiss|career|emprego|negocio)/.test(n)) return "career";
  if (/(finan|dinheiro|money|patrim|investiment)/.test(n)) return "finance";
  if (/(saude|bem-estar|bem estar|fitness|saude|exercicio|medico|saude)/.test(n)) return "health";
  if (/(desenvolvimento pessoal|pessoal|personal|crescimento|autoconhec)/.test(n)) return "personal";
  if (/(projet|empreended)/.test(n)) return "projects";
  if (/(organiza|produtiv|rotina|focus|foco)/.test(n)) return "productivity";
  return null;
}

export const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

export type ScoreComponent = { key: SourceKey; label: string; score: number; weight: number; detail: string };
export type AutoScoreResult = { score: number; components: ScoreComponent[]; reasons: string[]; hasData: boolean };

/** dados reais por dimensão (preenchidos pela query; nada inventado). scores já 0..100 por componente. */
export type AutoContext = {
  goals: { total: number; done: number; avgProgress: number; weightedDone: number; active: number; dueSoon: number; overdue: number };
  milestones: { total: number; done: number };
  projects: { total: number; done: number; active: number };
  tasks: { total: number; done: number };
  habits: { scheduled: number; done: number; habits: number; streak: number };
  consistency: number; // 0..100
  finance?: { netWorthDeltaPct: number | null; result: number; budgetOk: boolean; goalCoveragePct: number | null; organized: boolean };
};

function normWeights(w: WheelWeights, allowed: SourceKey[]): Required<WheelWeights> {
  const base: Record<string, number> = {};
  for (const k of allowed) base[k] = Math.max(0, w[k] ?? 0);
  const sum = allowed.reduce((a, k) => a + base[k], 0);
  if (sum <= 0) { const eq = 100 / allowed.length; for (const k of allowed) base[k] = eq; }
  else for (const k of allowed) base[k] = (base[k] / sum) * 100;
  return base as Required<WheelWeights>;
}

const COMPLETION_SCALE = 4; // 25 conclusões relevantes ~ saturação; evita que 1 tarefa suba muito

/** calcula pontuação 0..100 a partir de dados reais + pesos; componentes transparentes. */
export function computeAutoScore(dimension: AutoDimension, ctx: AutoContext, weights?: WheelWeights): AutoScoreResult {
  const def = DEFAULT_WEIGHTS[dimension];
  const allowed = (Object.keys(def) as SourceKey[]).filter((k) => def[k] > 0 || (weights?.[k] ?? 0) > 0);
  const eff = normWeights({ ...def, ...weights }, allowed.length ? allowed : (Object.keys(def) as SourceKey[]));

  const goalScore = ctx.goals.total === 0 ? null : clamp100(0.5 * ctx.goals.avgProgress + 0.5 * (ctx.goals.weightedDone / Math.max(1, ctx.goals.total)) * 100);
  const msScore = ctx.milestones.total === 0 ? null : clamp100((ctx.milestones.done / ctx.milestones.total) * 100);
  const projScore = ctx.projects.total === 0 ? null : clamp100((ctx.projects.done / Math.max(1, ctx.projects.total)) * 100 * 0.7 + (ctx.projects.active > 0 ? 15 : 0) + Math.min(15, ctx.projects.done * 5));
  const taskScore = ctx.tasks.total === 0 ? null : clamp100(Math.min(100, (ctx.tasks.done / Math.max(1, ctx.tasks.total)) * 100 * 0.6 + Math.min(40, (ctx.tasks.done / COMPLETION_SCALE) * 40)));
  const habitScore = ctx.habits.scheduled === 0 ? null : clamp100((ctx.habits.done / Math.max(1, ctx.habits.scheduled)) * 100);
  const consistencyScore = ctx.habits.scheduled === 0 && ctx.consistency === 0 ? null : clamp100(ctx.consistency);

  const f = ctx.finance;
  let financeScore: number | null = null;
  if (f && eff.finance > 0) {
    const parts: number[] = [];
    if (f.result !== undefined) parts.push(f.result >= 0 ? 70 : 35);
    parts.push(f.budgetOk ? 80 : 45);
    if (f.netWorthDeltaPct !== null) parts.push(clamp100(50 + f.netWorthDeltaPct)); // evolução patrimonial
    if (f.goalCoveragePct !== null) parts.push(clamp100(f.goalCoveragePct)); // cumprimento metas financeiras
    parts.push(f.organized ? 70 : 50); // organização receitas/despesas + reserva
    financeScore = clamp100(parts.reduce((a, b) => a + b, 0) / parts.length);
  }

  const map: Record<SourceKey, number | null> = { goals: goalScore, milestones: msScore, projects: projScore, tasks: taskScore, habits: habitScore, consistency: consistencyScore, finance: financeScore };
  const labels: Record<SourceKey, string> = { goals: "Metas", milestones: "Marcos/etapas", projects: "Projetos", tasks: "Tarefas", habits: "Hábitos", consistency: "Consistência", finance: "Finanças" };

  const components: ScoreComponent[] = [];
  let total = 0; let totalWeight = 0;
  for (const k of Object.keys(eff) as SourceKey[]) {
    const w = eff[k]; const sc = map[k];
    if (sc === null || sc === undefined) continue; // sem dado real nessa fonte -> não inventa; redistribui peso
    components.push({ key: k, label: labels[k], score: sc, weight: w, detail: detail(k, ctx) });
    total += sc * w; totalWeight += w;
  }

  const hasData = components.length > 0 && totalWeight > 0;
  const score = hasData ? clamp100(total / totalWeight) : 0;
  const reasons = components.filter((c) => c.score >= 60).sort((a, b) => b.score * b.weight - a.score * a.weight).slice(0, 4).map((c) => `${c.label}: ${c.score}/100 — ${c.detail}`);
  return { score, components, reasons, hasData };
}

function detail(k: SourceKey, ctx: AutoContext): string {
  switch (k) {
    case "goals": return `${ctx.goals.done}/${ctx.goals.total} meta(s) concluída(s), média ${ctx.goals.avgProgress}%`;
    case "milestones": return `${ctx.milestones.done}/${ctx.milestones.total} marco(s)`;
    case "projects": return `${ctx.projects.done}/${ctx.projects.total} projeto(s) concluído(s), ${ctx.projects.active} ativo(s)`;
    case "tasks": return `${ctx.tasks.done}/${ctx.tasks.total} tarefa(s)`;
    case "habits": return `${ctx.habits.done}/${ctx.habits.scheduled} hábito(s) hoje`;
    case "consistency": return `${Math.round(ctx.consistency)}% consistência`;
    case "finance": return "evolução patrimonial + metas + organização";
    default: return "";
  }
}

/** suavização: evita saltos exagerados por 1 atividade e quedas draconianas por inatividade curta. */
export function smoothScore(next: number, prev: number | null, opts?: { maxStep?: number; minDrop?: number }): number {
  if (prev === null || prev === undefined) return clamp100(next);
  const maxStep = opts?.maxStep ?? 15; const minDrop = opts?.minDrop ?? 15;
  let delta = clamp100(next) - clamp100(prev);
  if (delta > maxStep) delta = maxStep;
  if (delta < -minDrop) delta = -minDrop; // queda limitada
  return clamp100(clamp100(prev) + delta);
}

/** converte nota legada 1..10 (wheel_scores) para 0..100 sem alterar o dado original. */
export function legacy10to100(score: number): number { return clamp100((Number(score) || 0) * 10); }
