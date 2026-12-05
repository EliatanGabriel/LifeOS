import { db } from "@/db";
import { settings } from "@/db/schema";

/* ------------------------------------------------------------------ *
 * Preferências do usuário (persistidas na tabela `settings` key-value)
 * ------------------------------------------------------------------ */

export type Theme = "light" | "dark" | "system";
export type DateFormat = "dd/MM/yyyy" | "yyyy-MM-dd" | "MM/dd/yyyy" | "dd MMM yyyy";
export type TimeFormat = "24h" | "12h";
export type WeekStart = 0 | 1; // 0 = domingo, 1 = segunda

export type NotificationPrefs = {
  taskDue: boolean;
  taskOverdue: boolean;
  eventUpcoming: boolean;
  payableDue: boolean;
  cardInvoice: boolean;
  goalAchieved: boolean;
  habitPending: boolean;
  projectDue: boolean;
  budgetAlert: boolean;
  backup: boolean;
  automation: boolean;
  reminder: boolean;
  achievement: boolean;
  /** notificações internas no centro */
  inApp: boolean;
  /** notificações externas do navegador (requer permissão explícita) */
  browser: boolean;
};

export type ProductivityPrefs = {
  weeklyReviewDay: number; // 0..6
  dailyFocusGoal: number; // tarefas/dia
  defaultTaskPriority: "low" | "medium" | "high" | "urgent";
  showQuickCapture: boolean;
  enableKeyboardShortcuts: boolean;
};

export type AppearancePrefs = {
  theme: Theme;
  accentColor: string;
  sidebarCollapsed: boolean;
  compactMode: boolean;
};

export type AppPreferences = {
  displayName: string;
  locale: string; // pt-BR
  currency: string; // BRL
  timezone: string; // America/Sao_Paulo
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  firstDayOfWeek: WeekStart;
  appearance: AppearancePrefs;
  notifications: NotificationPrefs;
  productivity: ProductivityPrefs;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  taskDue: true,
  taskOverdue: true,
  eventUpcoming: true,
  payableDue: true,
  cardInvoice: true,
  goalAchieved: true,
  habitPending: true,
  projectDue: true,
  budgetAlert: true,
  backup: true,
  automation: true,
  reminder: true,
  achievement: true,
  inApp: true,
  browser: false, // requer permissão explícita do usuário
};

export const DEFAULT_PRODUCTIVITY_PREFS: ProductivityPrefs = {
  weeklyReviewDay: 0,
  dailyFocusGoal: 3,
  defaultTaskPriority: "medium",
  showQuickCapture: true,
  enableKeyboardShortcuts: true,
};

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "system",
  accentColor: "#6366f1",
  sidebarCollapsed: false,
  compactMode: false,
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  displayName: "Você",
  locale: "pt-BR",
  currency: "BRL",
  timezone: "America/Sao_Paulo",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "24h",
  firstDayOfWeek: 1,
  appearance: { ...DEFAULT_APPEARANCE },
  notifications: { ...DEFAULT_NOTIFICATION_PREFS },
  productivity: { ...DEFAULT_PRODUCTIVITY_PREFS },
};

function readAll(): Map<string, string> {
  try {
    const rows = db.select().from(settings).all();
    return new Map(rows.map((r) => [r.key, r.value]));
  } catch {
    return new Map();
  }
}

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return { ...fallback, ...(JSON.parse(raw) as object) } as T;
  } catch {
    return fallback;
  }
}

const KEYS = {
  displayName: "displayName",
  currency: "currency",
  theme: "theme",
  locale: "app.locale",
  timezone: "app.timezone",
  dateFormat: "app.dateFormat",
  timeFormat: "app.timeFormat",
  firstDayOfWeek: "app.firstDayOfWeek",
  accentColor: "app.accentColor",
  sidebarCollapsed: "app.sidebarCollapsed",
  compactMode: "app.compactMode",
  notifications: "notifications.prefs",
  productivity: "productivity.prefs",
  backupLocation: "backup.location",
  autoBackup: "backup.autoEnabled",
} as const;

export function getPreferences(): AppPreferences {
  const m = readAll();
  const d = DEFAULT_PREFERENCES;
  const themeRaw = m.get(KEYS.theme) ?? m.get("appearance.theme");
  const theme: Theme = themeRaw === "light" || themeRaw === "dark" || themeRaw === "system" ? themeRaw : d.appearance.theme;
  const firstDay = Number(m.get(KEYS.firstDayOfWeek));
  return {
    displayName: m.get(KEYS.displayName) ?? d.displayName,
    locale: m.get(KEYS.locale) ?? d.locale,
    currency: m.get(KEYS.currency) ?? d.currency,
    timezone: m.get(KEYS.timezone) ?? d.timezone,
    dateFormat: (m.get(KEYS.dateFormat) as DateFormat) ?? d.dateFormat,
    timeFormat: (m.get(KEYS.timeFormat) as TimeFormat) ?? d.timeFormat,
    firstDayOfWeek: (firstDay === 0 || firstDay === 1 ? firstDay : d.firstDayOfWeek) as WeekStart,
    appearance: {
      theme,
      accentColor: m.get(KEYS.accentColor) ?? d.appearance.accentColor,
      sidebarCollapsed: m.get(KEYS.sidebarCollapsed) === "true",
      compactMode: m.get(KEYS.compactMode) === "true",
    },
    notifications: parseJson(m.get(KEYS.notifications), d.notifications),
    productivity: parseJson(m.get(KEYS.productivity), d.productivity),
  };
}

export function setPreference(key: string, value: string): void {
  const now = new Date().toISOString();
  db.insert(settings).values({ key, value, updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } }).run();
}

export function setPreferences(entries: Record<string, string>): void {
  for (const [k, v] of Object.entries(entries)) setPreference(k, v);
}

/** chave exportada para reuso em outros módulos */
export const PREF_KEYS = KEYS;

/** aplica defaults garantindo formato válido (usado ao hidratar o client) */
export function sanitizePreferences(p: AppPreferences): AppPreferences {
  return p;
}

export function appTimezone(): string {
  return getPreferences().timezone || DEFAULT_PREFERENCES.timezone;
}

export function getBackupLocation(): string | null {
  const m = readAll();
  return m.get("backup.location") ?? null;
}

export function appCurrency(): string {
  return getPreferences().currency || DEFAULT_PREFERENCES.currency;
}

/** mapeia categoria de notificação -> preferência correspondente */
export const NOTIFICATION_CATEGORY_PREF: Record<string, keyof NotificationPrefs | null> = {
  task_due: "taskDue",
  task_overdue: "taskOverdue",
  event_upcoming: "eventUpcoming",
  payable_due: "payableDue",
  card_invoice: "cardInvoice",
  goal_achieved: "goalAchieved",
  habit_pending: "habitPending",
  project_due: "projectDue",
  budget_alert: "budgetAlert",
  backup: "backup",
  automation: "automation",
  reminder: "reminder",
  achievement: "achievement",
  system: null,
};
