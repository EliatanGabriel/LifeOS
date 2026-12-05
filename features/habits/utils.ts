import { todayISO } from "@/lib/utils";
import type { habits, habitLogs } from "@/db/schema";

type Habit = typeof habits.$inferSelect;
type Log = typeof habitLogs.$inferSelect;

export function parseDays(csv: string | null | undefined): number[] {
  if (!csv) return [];
  return csv.split(",").map((x)=>Number(x)).filter((n)=>!Number.isNaN(n) && n>=0 && n<=6);
}
export function isScheduled(habit: Habit, dateStr: string) {
  if (habit.startDate && dateStr < habit.startDate) return false;
  const d = new Date(dateStr + "T00:00:00");
  const dow = d.getDay(); // 0 sun
  if (habit.frequencyType === "daily") return true;
  if (habit.frequencyType === "specific_days") {
    const days = parseDays(habit.daysOfWeek);
    return days.length ? days.includes(dow) : false;
  }
  // times_per_week/month are "available" any day (count-based)
  return true;
}
export function periodKey(habit: Habit, dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  if (habit.frequencyType === "times_per_month") return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  // week key: monday start
  const day = (d.getDay()+6)%7;
  const monday = new Date(d); monday.setDate(d.getDate()-day);
  return monday.toISOString().slice(0,10);
}
export function countInPeriod(habit: Habit, logs: Log[], dateStr: string) {
  const key = periodKey(habit, dateStr);
  return logs.filter((l)=>l.done && (habit.frequencyType === "times_per_month" ? l.date.slice(0,7) === key : periodKey(habit,l.date) === key)).length;
}
export function isDoneOnDate(habit: Habit, logs: Log[], dateStr: string) {
  if (habit.frequencyType === "times_per_week" || habit.frequencyType === "times_per_month") {
    return countInPeriod(habit, logs, dateStr) >= habit.timesPerPeriod;
  }
  return logs.some((l)=>l.date===dateStr && l.done);
}
export function doneOnDate(habit: Habit, logs: Log[], dateStr: string) {
  return logs.some((l)=>l.date===dateStr && l.done);
}

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00"); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10);
}

export function calcStreaks(habit: Habit, logs: Log[]) {
  const today = todayISO();
  const doneDates = new Set(logs.filter((l)=>l.done).map((l)=>l.date));
  let current = 0;
  let best = 0;

  if (habit.frequencyType === "daily" || habit.frequencyType === "specific_days") {
    // walk backwards by day but only count scheduled days
    // allow starting from yesterday if today not scheduled or not done yet? better: if today scheduled and not done, current 0 unless yesterday chain
    // find start cursor
    let started = false;
    for (let i=0;i<730;i++) {
      const d = addDays(today, -i);
      if (habit.startDate && d < habit.startDate) break;
      if (!isScheduled(habit,d)) continue;
      if (!started) {
        // if today scheduled but not done, keep looking from previous scheduled day for current streak
        if (d === today && !doneDates.has(d)) { started = true; continue; }
        started = true;
      }
      if (doneDates.has(d)) current++; else break;
    }
    // best
    let run = 0;
    // iterate from startDate or 365 days ago
    const start = habit.startDate ?? addDays(today, -365);
    for (let d = start; d <= today; d = addDays(d,1)) {
      if (!isScheduled(habit,d)) continue;
      if (doneDates.has(d)) { run++; if (run>best) best=run; } else { run=0; }
    }
    return { current, best };
  }

  // period-based
  if (habit.frequencyType === "times_per_week") {
    // check last 52 weeks
    const cursor = periodKey(habit, today); // monday
    // current: consecutive weeks including current week if met, else from previous
    const met = (weekStart: string) => {
      const start = weekStart; const end = addDays(weekStart,6);
      const n = logs.filter((l)=>l.done && l.date>=start && l.date<=end).length;
      return n >= habit.timesPerPeriod;
    };
    let started = false;
    for (let i=0;i<104;i++) {
      const wk = addDays(cursor, -7*i);
      if (habit.startDate && addDays(wk,6) < habit.startDate) break;
      if (!started) { if (!met(wk)) { started=true; continue; } started=true; }
      if (met(wk)) current++; else break;
    }
    let run = 0;
    for (let i=104;i>=0;i--) {
      const wk = addDays(cursor, -7*i);
      if (habit.startDate && addDays(wk,6) < habit.startDate) continue;
      if (met(wk)) { run++; if(run>best) best=run; } else run=0;
    }
    return { current, best };
  }

  // times_per_month
  const metMonth = (ym: string) => logs.filter((l)=>l.done && l.date.slice(0,7)===ym).length >= habit.timesPerPeriod;
  const curYM = today.slice(0,7);
  // current
  let y = Number(curYM.slice(0,4)); let m = Number(curYM.slice(5,7));
  for (let i=0;i<36;i++) {
    const ym = `${y}-${String(m).padStart(2,"0")}`;
    if (habit.startDate && ym < habit.startDate.slice(0,7)) break;
    if (i===0 && !metMonth(ym)) { /* skip current if not met */ }
    else if (metMonth(ym)) current++; else if (i===0) { /* continue */ } else break;
    m--; if (m===0){ m=12; y--; }
  }
  // recompute current more accurately
  current = 0; y = Number(curYM.slice(0,4)); m = Number(curYM.slice(5,7));
  let started=false;
  for(let i=0;i<36;i++){ const ym=`${y}-${String(m).padStart(2,"0")}`; if(habit.startDate && ym < habit.startDate.slice(0,7)) break; const met=metMonth(ym); if(!started){ if(!met){started=true; m--; if(m===0){m=12;y--;} continue;} started=true;} if(metMonth(ym)) current++; else break; m--; if(m===0){m=12;y--;}}
  // best
  let run=0; // last 36 months ascending
  const months: string[]=[]; let yy=Number(curYM.slice(0,4)); let mm=Number(curYM.slice(5,7));
  for(let i=0;i<36;i++){ months.unshift(`${yy}-${String(mm).padStart(2,"0")}`); mm--; if(mm===0){mm=12;yy--;}}
  for(const ym of months){ if(habit.startDate && ym < habit.startDate.slice(0,7)) continue; if(metMonth(ym)){run++; if(run>best) best=run;} else run=0; }
  return { current, best };
}

export function consistencyLastNDays(habit: Habit, logs: Log[], days: number) {
  const today = todayISO();
  let scheduled = 0; let done = 0;
  for (let i=0;i<days;i++) {
    const d = addDays(today, -i);
    if (habit.startDate && d < habit.startDate) continue;
    if (habit.frequencyType === "times_per_week" || habit.frequencyType === "times_per_month") {
      // count day-level completions as marks; scheduled is days (for simple rate use logs count / expected)
      // easier: use period completion ratio approximated by done days / days
      scheduled++;
      if (logs.some((l)=>l.date===d && l.done)) done++;
    } else {
      if (!isScheduled(habit,d)) continue;
      scheduled++;
      if (logs.some((l)=>l.date===d && l.done)) done++;
    }
  }
  if (habit.frequencyType === "times_per_week") {
    // expected = timesPerPeriod/7 * days
    const expected = (habit.timesPerPeriod/7)*Math.min(days, habit.startDate ? days : days);
    const did = logs.filter((l)=>l.done && l.date >= addDays(today,-days+1) && l.date <= today).length;
    return expected<=0?0:Math.min(100, Math.round((did/expected)*100));
  }
  if (habit.frequencyType === "times_per_month") {
    const expected = (habit.timesPerPeriod/30)*days;
    const did = logs.filter((l)=>l.done && l.date >= addDays(today,-days+1) && l.date <= today).length;
    return expected<=0?0:Math.min(100, Math.round((did/expected)*100));
  }
  return scheduled===0?0:Math.round((done/scheduled)*100);
}
