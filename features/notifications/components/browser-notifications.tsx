"use client";

import * as React from "react";
import { usePreferences } from "@/features/settings/preferences-provider";
import { updateNotificationPrefsAction } from "@/features/settings/actions";

const SEEN_KEY = "lifeos-browser-notif-seen";

function supported(): boolean { return typeof window !== "undefined" && "Notification" in window; }

/** Solicita permissão do navegador explicitamente (nunca automaticamente). */
export async function requestBrowserPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!supported()) return "unsupported";
  const res = await Notification.requestPermission();
  if (res === "granted") await updateNotificationPrefsAction({ browser: true });
  return res;
}

export async function disableBrowserNotifications(): Promise<void> {
  await updateNotificationPrefsAction({ browser: false });
}

/**
 * Ponte de notificações do navegador. Diferencia notificações internas
 * (centro no app) de notificações externas (Web Notifications API).
 * Só envia notificações do navegador se o usuário ativou E concedeu permissão.
 */
export function BrowserNotificationsBridge() {
  const prefs = usePreferences();
  const enabled = prefs.notifications.browser && supported() && typeof Notification !== "undefined" && Notification.permission === "granted";

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/notifications?unread=1");
        const data = await res.json();
        if (cancelled || !data.ok) return;
        const seen = new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));
        for (const n of data.items as Array<{ id: string; title: string; body: string | null; category: string }>) {
          if (seen.has(n.id)) continue;
          seen.add(n.id);
          try { new Notification(n.title, { body: n.body ?? undefined, tag: n.id, icon: "/favicon.ico" }); } catch { /* noop */ }
        }
        localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-200)));
      } catch { /* noop */ }
    }
    check();
    const t = setInterval(check, 45000);
    return () => { cancelled = true; clearInterval(t); };
  }, [enabled]);

  return null;
}
