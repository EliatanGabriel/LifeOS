export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  if (h) return `${h}h ${m}m`; if (m) return `${m}m ${r}s`; return `${r}s`;
}
