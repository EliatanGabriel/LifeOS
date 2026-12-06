// Construção de histórico (puro, testável).
// Lista períodos salvos + períodos recentes sem planejamento ("identificar períodos sem planejamento").

import { currentKey, periodRangeLabel, periodShortLabel, shiftKey, type PlanningPeriod } from "./period";
import type { HistoryEntry } from "./types";

const HISTORY_WINDOW: Record<PlanningPeriod, number> = { weekly: 16, monthly: 12, annual: 8 };

export function buildHistory(
  period: PlanningPeriod,
  currentKeyValue: string,
  saved: Array<{ key: string; updatedAt: string | null; preview: string | null }>,
  todayISOValue: string,
): HistoryEntry[] {
  const savedMap = new Map(saved.map((s) => [s.key, s]));

  const keys = new Set<string>(saved.map((s) => s.key));
  keys.add(currentKeyValue);
  keys.add(currentKey(period, todayISOValue));

  const windowSize = HISTORY_WINDOW[period];
  let cursor = currentKey(period, todayISOValue);
  for (let i = 0; i < windowSize; i++) {
    keys.add(cursor);
    cursor = shiftKey(period, cursor, -1);
  }
  // cobertura em torno do período selecionado
  let cursor2 = currentKeyValue;
  for (let i = 0; i < 4; i++) {
    cursor2 = shiftKey(period, cursor2, -1);
    keys.add(cursor2);
  }

  const sorted = [...keys].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0)); // desc
  return sorted.map((key) => {
    const s = savedMap.get(key);
    return {
      key,
      label: periodShortLabel(period, key),
      rangeLabel: periodRangeLabel(period, key),
      hasPlan: Boolean(s),
      isCurrent: key === currentKeyValue,
      preview: s?.preview ?? null,
      updatedAt: s?.updatedAt ?? null,
    };
  });
}
