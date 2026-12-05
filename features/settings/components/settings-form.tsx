"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Settings, Palette, Globe, Bell, Zap, Database, ShieldCheck, HardDrive, LayoutDashboard, Check, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import type { AppPreferences, Theme, DateFormat, TimeFormat } from "../prefs";
import { updateProfileAction, updateAppearanceAction, updateGeneralPrefsAction, updateProductivityPrefsAction } from "../actions";
import { SHORTCUTS } from "@/features/productivity/global-shortcuts";

const CURRENCIES = ["BRL", "USD", "EUR", "GBP", "JPY", "ARS", "CLP", "MXN"];
const TIMEZONES = ["America/Sao_Paulo", "America/New_York", "America/Los_Angeles", "America/Chicago", "America/Mexico_City", "America/Argentina/Buenos_Aires", "Europe/London", "Europe/Lisbon", "Europe/Berlin", "UTC", "Asia/Tokyo"];
const DATE_FORMATS: DateFormat[] = ["dd/MM/yyyy", "yyyy-MM-dd", "MM/dd/yyyy", "dd MMM yyyy"];
const ACCENTS = ["#6366f1", "#3b82f6", "#0ea5e9", "#10b981", "#14b8a6", "#f59e0b", "#f97316", "#f43f5e", "#ec4899", "#8b5cf6", "#64748b", "#0f172a"];

export function SettingsForm({ preferences }: { preferences: AppPreferences }) {
  const { toast } = useToast();
  const { setTheme } = useTheme();
  const [name, setName] = React.useState(preferences.displayName);
  const [accent, setAccent] = React.useState(preferences.appearance.accentColor);
  const [busy, setBusy] = React.useState(false);

  async function saveProfile() { setBusy(true); await updateProfileAction({ displayName: name }); setBusy(false); toast({ type: "success", title: "Perfil salvo" }); }
  async function setThemePref(t: Theme) { setTheme(t); await updateAppearanceAction({ theme: t }); toast({ type: "success", title: "Tema salvo" }); }
  async function setAccentPref(c: string) { setAccent(c); await updateAppearanceAction({ accentColor: c }); }
  async function saveGeneral(data: Parameters<typeof updateGeneralPrefsAction>[0]) { await updateGeneralPrefsAction(data); toast({ type: "success", title: "Preferências salvas" }); }

  const p = preferences.productivity;

  return (
    <div className="space-y-6">
      {/* Perfil */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Settings className="size-4" />Perfil local</CardTitle><CardDescription>Informações básicas usadas na experiência. Padrão: português brasileiro (pt-BR).</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm">Nome<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm" /></label>
          <Button onClick={saveProfile} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Salvar</Button>
        </CardContent></Card>

      {/* Aparência */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Palette className="size-4" />Aparência</CardTitle><CardDescription>Tema, cor de destaque, barra lateral e preferências visuais.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div><p className="mb-2 text-sm font-medium">Tema</p><div className="flex flex-wrap gap-2">{(["light", "dark", "system"] as Theme[]).map((t) => <button key={t} onClick={() => setThemePref(t)} className={`rounded-lg border px-3 py-1.5 text-sm ${preferences.appearance.theme === t ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"}`}>{t === "light" ? "Claro" : t === "dark" ? "Escuro" : "Automático"}</button>)}</div></div>
          <div><p className="mb-2 text-sm font-medium">Cor de destaque</p><div className="flex flex-wrap items-center gap-2">{ACCENTS.map((c) => <button key={c} onClick={() => setAccentPref(c)} title={c} className={`size-7 rounded-lg border-2 ${accent === c ? "border-foreground" : "border-transparent"}`} style={{ backgroundColor: c }} aria-label={`Cor ${c}`} />)}<input type="color" value={accent} onChange={(e) => setAccentPref(e.target.value)} className="size-7 cursor-pointer rounded border bg-transparent" aria-label="Cor personalizada" /></div></div>
          <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"><span><span className="font-medium">Modo compacto</span><span className="block text-xs text-muted-foreground">Reduz espaçamentos.</span></span><input type="checkbox" defaultChecked={preferences.appearance.compactMode} onChange={(e) => updateAppearanceAction({ compactMode: e.target.checked })} className="size-4" /></label>
        </CardContent></Card>

      {/* Geral */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Globe className="size-4" />Preferências gerais</CardTitle><CardDescription>Formato de data, horário, moeda, primeiro dia da semana e fuso horário. Padrão: R$ (BRL), America/Sao_Paulo.</CardDescription></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Select label="Moeda" defaultValue={preferences.currency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} onChange={(v) => saveGeneral({ currency: v })} />
          <Select label="Fuso horário" defaultValue={preferences.timezone} options={TIMEZONES.map((c) => ({ value: c, label: c }))} onChange={(v) => saveGeneral({ timezone: v })} />
          <Select label="Formato de data" defaultValue={preferences.dateFormat} options={DATE_FORMATS.map((c) => ({ value: c, label: c }))} onChange={(v) => saveGeneral({ dateFormat: v })} />
          <Select label="Formato de horário" defaultValue={preferences.timeFormat} options={[{ value: "24h", label: "24 horas" }, { value: "12h", label: "12 horas (AM/PM)" }]} onChange={(v) => saveGeneral({ timeFormat: v as TimeFormat })} />
          <Select label="Primeiro dia da semana" defaultValue={String(preferences.firstDayOfWeek)} options={[{ value: "1", label: "Segunda-feira" }, { value: "0", label: "Domingo" }]} onChange={(v) => saveGeneral({ firstDayOfWeek: Number(v) })} />
          <Select label="Idioma" defaultValue={preferences.locale} options={[{ value: "pt-BR", label: "Português (Brasil)" }]} onChange={(v) => saveGeneral({ locale: v })} />
        </CardContent></Card>

      {/* Notificações */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Bell className="size-4" />Notificações</CardTitle><CardDescription>Configure preferências e quais notificações deseja receber.</CardDescription></CardHeader>
        <CardContent><div className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>Central de notificações e preferências detalhadas</span><Link href="/notifications" className="inline-flex items-center gap-1 text-primary hover:underline">Abrir <ArrowRight className="size-3.5" /></Link></div></CardContent></Card>

      {/* Produtividade */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Zap className="size-4" />Produtividade</CardTitle><CardDescription>Atalhos, captura rápida e revisão.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"><span><span className="font-medium">Atalhos de teclado</span></span><input type="checkbox" defaultChecked={p.enableKeyboardShortcuts} onChange={(e) => updateProductivityPrefsAction({ enableKeyboardShortcuts: e.target.checked })} className="size-4" /></label>
          <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"><span><span className="font-medium">Botão de captura rápida</span></span><input type="checkbox" defaultChecked={p.showQuickCapture} onChange={(e) => updateProductivityPrefsAction({ showQuickCapture: e.target.checked })} className="size-4" /></label>
          <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"><span><span className="font-medium">Meta diária de tarefas</span></span><input type="number" min={1} defaultValue={p.dailyFocusGoal} onChange={(e) => updateProductivityPrefsAction({ dailyFocusGoal: Number(e.target.value) })} className="w-20 rounded-lg border bg-background px-2 py-1.5 text-sm" /></label>
          <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">Atalhos de teclado</summary><ul className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">{SHORTCUTS.map((s) => <li key={s.keys} className="flex justify-between gap-2"><kbd className="rounded bg-muted px-1.5 py-0.5">{s.keys}</kbd><span>{s.label}</span></li>)}</ul></details>
        </CardContent></Card>

      {/* Dashboard */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><LayoutDashboard className="size-4" />Personalização do dashboard</CardTitle><CardDescription>Adicione, remova, reordene, redimensione e oculte widgets.</CardDescription></CardHeader>
        <CardContent><Link href="/dashboard" className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-accent">Personalizar no dashboard <ArrowRight className="size-3.5" /></Link></CardContent></Card>

      {/* Backup */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><HardDrive className="size-4" />Backup e restauração</CardTitle><CardDescription>Backup manual, exportação, restauração e histórico.</CardDescription></CardHeader>
        <CardContent><Link href="/settings/backup" className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-accent">Abrir backup e restauração <ArrowRight className="size-3.5" /></Link></CardContent></Card>

      {/* Dados */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><Database className="size-4" />Dados</CardTitle><CardDescription>Persistência local com SQLite.</CardDescription></CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground"><p>Seus dados ficam em <code className="rounded bg-muted px-1 py-0.5 text-xs">data/lifeos.db</code>. Backups em <code className="rounded bg-muted px-1 py-0.5 text-xs">backups/</code>.</p></CardContent></Card>

      {/* Segurança */}
      <Card><CardHeader><CardTitle className="text-base inline-flex items-center gap-2"><ShieldCheck className="size-4" />Segurança e privacidade</CardTitle><CardDescription>Validação de entradas, erros seguros, controle de arquivos, dados pessoais protegidos.</CardDescription></CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground"><p>Sistema local e pessoal. Sem dados sensíveis em logs. Preparado para autenticação futura.</p><p className="rounded-lg border border-dashed p-2 text-xs">Nenhum dado sai da sua máquina. Sem integrações externas pagas.</p></CardContent></Card>
    </div>
  );
}

function Select({ label, defaultValue, options, onChange }: { label: string; defaultValue: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return <label className="text-sm">{label}<select defaultValue={defaultValue} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-2 py-2 text-sm">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
}
