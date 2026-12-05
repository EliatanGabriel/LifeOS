export function toCents(value: number | string) {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : value;
  return Math.round((n + Number.EPSILON) * 100);
}
export function fromCents(cents: number) { return cents / 100; }
export function monthKey(date: string) { return date.slice(0,7); }
export function clampDay(year:number, month1:number, day:number) { const max = new Date(year, month1, 0).getDate(); return Math.min(Math.max(1,day), max); }
export function ymd(year:number, month1:number, day:number) { return `${year}-${String(month1).padStart(2,"0")}-${String(clampDay(year,month1,day)).padStart(2,"0")}`; }
export function addMonthsKey(month: string, n: number) { const [y,m]=month.split("-").map(Number); const d=new Date(y, m-1+n, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
export function invoiceMonthForPurchase(purchaseDate: string, closingDay: number) {
  const [y,m,d] = purchaseDate.split("-").map(Number);
  // if purchase is after closing day, it goes to next month's invoice
  const base = d > closingDay ? new Date(y, m-1+1, 1) : new Date(y, m-1, 1);
  return `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,"0")}`;
}
export function dueDateForInvoiceMonth(invoiceMonth: string, dueDay: number) {
  const [y,m] = invoiceMonth.split("-").map(Number); return ymd(y,m,dueDay);
}
