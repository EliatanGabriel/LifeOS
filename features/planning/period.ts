// Matemática de períodos (puro, testável). Datas em YYYY-MM-DD.
// Semana começa na segunda-feira (convenção já usada no schema `weekly_plans.week_start`).

import { formatDateBR } from "@/lib/utils";
import type { PlanningPeriod } from "./types";

export type { PlanningPeriod } from "./types";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function isValidDateISO(s: string): boolean {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function toDate(dateISO: string): Date {
  const m = DATE_RE.exec(dateISO);
  if (!m) throw new Error(`Data inválida: ${dateISO}`);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Ajusta para o início (segunda-feira) da semana. */
export function startOfWeekMonday(dateISO: string): string {
  const d = toDate(dateISO);
  const dow = (d.getDay() + 6) % 7; // segunda=0
  d.setDate(d.getDate() - dow);
  return toISO(d);
}

export function addDaysISO(dateISO: string, days: number): string {
  const d = toDate(dateISO);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Semana em `weekStart`, soma/subtrai n semanas. */
export function addWeeksKey(weekStart: string, n: number): string {
  return addDaysISO(weekStart, n * 7);
}

export function weekEnd(weekStart: string): string {
  return addDaysISO(weekStart, 6);
}

export function monthKeyOf(dateISO: string): string {
  return dateISO.slice(0, 7);
}

export function isValidMonthKey(s: string): boolean {
  const m = MONTH_RE.exec(s);
  if (!m) return false;
  const mo = Number(m[2]);
  return mo >= 1 && mo <= 12;
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

export function monthEnd(month: string): string {
  const [y, mo] = month.split("-").map(Number);
  const lastDay = new Date(y, mo, 0).getDate(); // dia 0 do mês seguinte = último dia do mês
  return `${month}-${pad2(lastDay)}`;
}

export function addMonthsKey(month: string, n: number): string {
  const [y, mo] = month.split("-").map(Number);
  const total = y * 12 + (mo - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12 + 12) % 12;
  return `${ny}-${pad2(nm + 1)}`;
}

export function yearOf(dateISO: string): number {
  return Number(dateISO.slice(0, 4));
}

export function isValidYearKey(s: string): boolean {
  return /^\d{4}$/.test(s) && Number(s) >= 1900 && Number(s) <= 2999;
}

/** Chave atual do período a partir de hoje. */
export function currentKey(period: PlanningPeriod, todayISO: string): string {
  if (period === "weekly") return startOfWeekMonday(todayISO);
  if (period === "monthly") return monthKeyOf(todayISO);
  return String(yearOf(todayISO));
}

/** Normaliza/valida chave vinda da URL; cai para o período atual se inválida. */
export function normalizeKey(period: PlanningPeriod, raw: string | null | undefined, todayISO: string): string {
  if (raw) {
    if (period === "weekly" && isValidDateISO(raw)) return startOfWeekMonday(raw);
    if (period === "monthly" && isValidMonthKey(raw)) return raw;
    if (period === "annual" && isValidYearKey(raw)) return String(Number(raw));
  }
  return currentKey(period, todayISO);
}

/** Avança/volta n períodos. */
export function shiftKey(period: PlanningPeriod, key: string, delta: number): string {
  if (period === "weekly") return addWeeksKey(key, delta);
  if (period === "monthly") return addMonthsKey(key, delta);
  return String(Number(key) + delta);
}

/** Intervalo de datas [start, end] coberto pelo período. */
export function periodRange(period: PlanningPeriod, key: string): { start: string; end: string } {
  if (period === "weekly") return { start: key, end: weekEnd(key) };
  if (period === "monthly") return { start: monthStart(key), end: monthEnd(key) };
  return { start: `${key}-01-01`, end: `${key}-12-31` };
}

const MONTH_NAMES_PT = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** Rótulo curto do período (título). */
export function periodLabel(period: PlanningPeriod, key: string): string {
  if (period === "weekly") return `Semana de ${formatDateBR(key)}`;
  if (period === "monthly") {
    const [y, mo] = key.split("-").map(Number);
    return `${MONTH_NAMES_PT[mo - 1]} ${y}`;
  }
  return key;
}

/** Rótulo do intervalo de datas. */
export function periodRangeLabel(period: PlanningPeriod, key: string): string {
  const { start, end } = periodRange(period, key);
  if (period === "weekly") return `${formatDateBR(start)} – ${formatDateBR(end)}`;
  if (period === "monthly") return `${formatDateBR(start)} – ${formatDateBR(end)}`;
  return `01/01/${key} – 31/12/${key}`;
}

/** Nome curto do período para listas de histórico. */
export function periodShortLabel(period: PlanningPeriod, key: string): string {
  if (period === "weekly") return `Semana ${formatDateBR(key)}`;
  if (period === "monthly") {
    const [y, mo] = key.split("-").map(Number);
    return `${MONTH_NAMES_PT[mo - 1].slice(0, 3)}/${y}`;
  }
  return key;
}

/** Rótulo da semana ISO dentro do ano (1..53), aproximação simples. */
export function weekNumber(weekStart: string): number {
  const d = toDate(weekStart);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((d.getTime() - jan1.getTime()) / 86400000) + 1;
  return Math.ceil(dayOfYear / 7);
}
