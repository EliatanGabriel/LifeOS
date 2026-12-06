import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrencyBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function uid() {
  return crypto.randomUUID();
}

export function formatDateBR(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonths(dateStr: string, months: number) {
  const d = new Date(dateStr + "T00:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function nextRecurrenceDate(dateStr: string, recurrence: "daily" | "weekly" | "monthly" | "custom", intervalDays = 7) {
  if (recurrence === "daily") return addDays(dateStr, 1);
  if (recurrence === "weekly") return addDays(dateStr, 7);
  if (recurrence === "custom") return addDays(dateStr, Math.max(1, Math.round(intervalDays) || 1));
  return addMonths(dateStr, 1);
}
