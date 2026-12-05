/* ------------------------------------------------------------------ *
 * Helpers de data/hora timezone-aware (fuso configurável do app).
 * Padrão: America/Sao_Paulo. Datas locais no formato YYYY-MM-DD.
 * ------------------------------------------------------------------ */

export const DEFAULT_TIMEZONE = "America/Sao_Paulo";

export function appTodayISO(tz: string = DEFAULT_TIMEZONE): string {
  return todayISOTz(tz);
}

export function nowISO(): string {
  return new Date().toISOString();
}

/** YYYY-MM-DD no fuso informado (ou no fuso do app). */
export function todayISOTz(tz: string = DEFAULT_TIMEZONE): string {
  return isoDateInTz(new Date(), tz);
}

export function isoDateInTz(d: Date, tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const y = parts.find((p) => p.type === "year")?.value ?? "1970";
    const m = parts.find((p) => p.type === "month")?.value ?? "01";
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${y}-${m}-${day}`;
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function addDaysISO(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function startOfWeekISO(dateStr: string, weekStart: 0 | 1 = 1): string {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDay();
  const diff = (day - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function endOfWeekISO(dateStr: string, weekStart: 0 | 1 = 1): string {
  return addDaysISO(startOfWeekISO(dateStr, weekStart), 6);
}

export function monthKeyISO(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function startOfMonthISO(monthKeyStr: string): string {
  return `${monthKeyStr}-01`;
}

export function endOfMonthISO(monthKeyStr: string): string {
  const [y, m] = monthKeyStr.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${monthKeyStr}-${pad(last)}`;
}

export function prevMonthKey(monthKeyStr: string): string {
  const [y, m] = monthKeyStr.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysBetween(a: string, b: string): number {
  const da = new Date(a + "T00:00:00").getTime();
  const db = new Date(b + "T00:00:00").getTime();
  return Math.round((db - da) / 86400000);
}

/* ---------- formatação ---------- */

export type DateFormatPref = "dd/MM/yyyy" | "yyyy-MM-dd" | "MM/dd/yyyy" | "dd MMM yyyy";
const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function formatDatePref(dateStr: string | null | undefined, fmt: DateFormatPref = "dd/MM/yyyy"): string {
  if (!dateStr) return "";
  const datePart = dateStr.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return dateStr;
  switch (fmt) {
    case "yyyy-MM-dd":
      return `${y}-${m}-${d}`;
    case "MM/dd/yyyy":
      return `${m}/${d}/${y}`;
    case "dd MMM yyyy":
      return `${d} ${MONTHS_PT[Number(m) - 1] ?? m} ${y}`;
    default:
      return `${d}/${m}/${y}`;
  }
}

export function formatDateTimePref(iso: string | null | undefined, fmt: DateFormatPref = "dd/MM/yyyy", timeFmt: "24h" | "12h" = "24h", tz: string = DEFAULT_TIMEZONE): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const datePart = isoDateInTz(d, tz);
    const timeParts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: timeFmt === "12h" }).format(d);
    return `${formatDatePref(datePart, fmt)} ${timeParts}`;
  } catch {
    return iso;
  }
}

export function formatCurrency(amountCents: number, currency = "BRL", locale = "pt-BR"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amountCents / 100);
  } catch {
    return `R$ ${(amountCents / 100).toFixed(2)}`;
  }
}
