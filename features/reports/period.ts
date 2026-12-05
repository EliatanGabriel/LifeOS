/* ---------------- Períodos e comparação temporal ---------------- */

export type PeriodPreset = "week" | "month" | "quarter" | "year" | "custom";
export type Period = { start: string; end: string; label: string; preset: PeriodPreset };

function pad(n: number): string { return String(n).padStart(2, "0"); }
function iso(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

function todayLocal(): Date { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }

export function resolvePeriod(preset: PeriodPreset, customStart?: string, customEnd?: string): Period {
  const today = todayLocal();
  const y = today.getFullYear();
  switch (preset) {
    case "week": {
      const day = today.getDay();
      const monday = new Date(today); monday.setDate(today.getDate() - ((day + 6) % 7));
      const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
      return { start: iso(monday), end: iso(sunday), label: "Semana atual", preset };
    }
    case "quarter": {
      const q = Math.floor(today.getMonth() / 3);
      const start = new Date(y, q * 3, 1);
      const end = new Date(y, q * 3 + 3, 0);
      return { start: iso(start), end: iso(end), label: `Trimestre ${q + 1}/${y}`, preset };
    }
    case "year":
      return { start: `${y}-01-01`, end: `${y}-12-31`, label: `Ano ${y}`, preset };
    case "custom": {
      const start = customStart || iso(today);
      const end = customEnd || iso(today);
      return { start, end, label: `${start} → ${end}`, preset };
    }
    case "month":
    default: {
      const start = new Date(y, today.getMonth(), 1);
      const end = new Date(y, today.getMonth() + 1, 0);
      return { start: iso(start), end: iso(end), label: "Mês atual", preset: "month" };
    }
  }
}

/** período anterior equivalente (mesma duração, imediatamente antes) */
export function previousPeriod(p: Period): Period {
  const start = new Date(p.start + "T00:00:00");
  const end = new Date(p.end + "T00:00:00");
  const lenDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const prevEnd = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - (lenDays - 1));
  return { start: iso(prevStart), end: iso(prevEnd), label: `Anterior (${iso(prevStart)} → ${iso(prevEnd)})`, preset: "custom" };
}

export function pctDelta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null; // sem base → não inventa
  return Math.round(((current - previous) / previous) * 100);
}
