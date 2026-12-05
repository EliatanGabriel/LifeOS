"use client";

import * as React from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { NOTIFICATION_CATEGORY_LABEL } from "../types";
import type { NotificationPrefs } from "@/features/settings/prefs";
import { updateNotificationPrefsAction } from "@/features/settings/actions";
import { requestBrowserPermission, disableBrowserNotifications } from "./browser-notifications";

const PREF_TOGGLES: Array<{ key: keyof NotificationPrefs; label: string }> = [
  { key: "taskDue", label: NOTIFICATION_CATEGORY_LABEL.task_due },
  { key: "taskOverdue", label: NOTIFICATION_CATEGORY_LABEL.task_overdue },
  { key: "eventUpcoming", label: NOTIFICATION_CATEGORY_LABEL.event_upcoming },
  { key: "payableDue", label: NOTIFICATION_CATEGORY_LABEL.payable_due },
  { key: "cardInvoice", label: NOTIFICATION_CATEGORY_LABEL.card_invoice },
  { key: "goalAchieved", label: NOTIFICATION_CATEGORY_LABEL.goal_achieved },
  { key: "habitPending", label: NOTIFICATION_CATEGORY_LABEL.habit_pending },
  { key: "projectDue", label: NOTIFICATION_CATEGORY_LABEL.project_due },
  { key: "budgetAlert", label: NOTIFICATION_CATEGORY_LABEL.budget_alert },
  { key: "backup", label: "Backup realizado ou com falha" },
  { key: "automation", label: "Automações" },
  { key: "reminder", label: "Lembretes" },
  { key: "achievement", label: "Conquistas" },
];

export function NotificationPreferences({ prefs }: { prefs: NotificationPrefs }) {
  const { toast } = useToast();
  const [state, setState] = React.useState<NotificationPrefs>(prefs);
  const [pending, setPending] = React.useState(false);
  const [permission, setPermission] = React.useState<string>(() => (typeof Notification !== "undefined" ? Notification.permission : "default"));

  async function toggle(key: keyof NotificationPrefs, value: boolean) {
    const next = { ...state, [key]: value };
    setState(next);
    await updateNotificationPrefsAction({ [key]: value });
  }

  async function enableBrowser() {
    setPending(true);
    const res = await requestBrowserPermission();
    setPending(false);
    if (res === "granted") { setPermission("granted"); toast({ type: "success", title: "Notificações do navegador ativadas" }); }
    else { toast({ type: "warning", title: "Permissão não concedida", description: res === "denied" ? "Bloqueada no navegador." : "Não foi possível ativar." }); await updateNotificationPrefsAction({ browser: false }); setState((s) => ({ ...s, browser: false })); }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Bell className="size-4" />Preferências de notificação</CardTitle><CardDescription>Escolha quais notificações internas você quer receber.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          <span><span className="font-medium">Notificações internas</span><span className="block text-xs text-muted-foreground">Centro de notificações dentro do LifeOS.</span></span>
          <input type="checkbox" checked={state.inApp} onChange={(e) => toggle("inApp", e.target.checked)} className="size-4" />
        </label>

        <div className="grid gap-2 sm:grid-cols-2">
          {PREF_TOGGLES.map((t) => (
            <label key={t.key} className="flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm">
              <span className="truncate">{t.label}</span>
              <input type="checkbox" checked={Boolean(state[t.key])} disabled={!state.inApp} onChange={(e) => toggle(t.key, e.target.checked)} className="size-4" />
            </label>
          ))}
        </div>

        {/* Notificações externas do navegador — permissão explícita */}
        <div className="rounded-lg border p-3">
          <div className="flex items-start justify-between gap-3">
            <span><span className="flex items-center gap-1.5 text-sm font-medium"><BellOff className="size-3.5" />Notificações do navegador</span><span className="block text-xs text-muted-foreground">Notificações externas do sistema operacional. Requer permissão explícita. Permissão atual: <strong>{permission}</strong>.</span></span>
            {state.browser && permission === "granted" ? (
              <Button variant="outline" size="sm" onClick={async () => { await disableBrowserNotifications(); setState((s) => ({ ...s, browser: false })); }}>Desativar</Button>
            ) : (
              <Button variant="outline" size="sm" disabled={pending} onClick={enableBrowser}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Bell className="size-4" />}Ativar</Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
