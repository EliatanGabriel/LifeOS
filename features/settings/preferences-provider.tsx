"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import type { AppPreferences } from "./prefs";

const PreferencesContext = React.createContext<AppPreferences | null>(null);

export function usePreferences(): AppPreferences {
  const ctx = React.useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences deve ser usado dentro de <PreferencesProvider>");
  return ctx;
}

export function PreferencesProvider({ preferences, children }: { preferences: AppPreferences; children: React.ReactNode }) {
  const { setTheme } = useTheme();

  React.useEffect(() => {
    setTheme(preferences.appearance.theme);
  }, [preferences.appearance.theme, setTheme]);

  React.useEffect(() => {
    const el = document.documentElement;
    const accent = preferences.appearance.accentColor || "#6366f1";
    el.style.setProperty("--primary", accent);
    el.style.setProperty("--ring", accent);
    el.style.setProperty("--sidebar-primary", accent);
    el.dataset.compact = preferences.appearance.compactMode ? "true" : "false";
    el.lang = preferences.locale || "pt-BR";
  }, [preferences]);

  return <PreferencesContext.Provider value={preferences}>{children}</PreferencesContext.Provider>;
}

/* helpers de formatação usando preferências */
export function useMoney() {
  const prefs = usePreferences();
  return React.useCallback((cents: number) => {
    try { return new Intl.NumberFormat(prefs.locale || "pt-BR", { style: "currency", currency: prefs.currency || "BRL" }).format(cents / 100); }
    catch { return `R$ ${(cents / 100).toFixed(2)}`; }
  }, [prefs.locale, prefs.currency]);
}
