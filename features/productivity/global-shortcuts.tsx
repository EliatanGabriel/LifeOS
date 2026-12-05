"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { usePreferences } from "@/features/settings/preferences-provider";

/* mapa de navegação com sequência "g <tecla>" */
const NAV_MAP: Record<string, string> = {
  d: "/dashboard", t: "/tasks", p: "/projects", g: "/goals", h: "/habits",
  f: "/finance", n: "/notes", k: "/knowledge", c: "/calendar", i: "/inbox",
  r: "/reports", a: "/automations", s: "/settings", w: "/wheel", v: "/reviews",
};

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

/**
 * Atalhos de teclado globais (sem lib externa).
 * - Ctrl/⌘+K busca global (tratado pelo CommandPalette)
 * - Ctrl/⌘+N nova tarefa · Ctrl/⌘+Shift+N nova nota · Ctrl/⌘+Shift+C calendário · Ctrl/⌘+Shift+I inbox
 * - Ctrl/⌘+Shift+K captura rápida · "/" busca · "c" captura rápida · "g"+letra navega
 */
export function GlobalShortcuts() {
  const router = useRouter();
  const prefs = usePreferences();
  const enabled = prefs.productivity.enableKeyboardShortcuts;
  const gPressed = React.useRef(false);

  React.useEffect(() => {
    if (!enabled) return;
    let gTimer: ReturnType<typeof setTimeout> | null = null;

    const openSearch = () => window.dispatchEvent(new CustomEvent("lifeos:open-search"));
    const openQuickCapture = () => window.dispatchEvent(new CustomEvent("lifeos:quick-capture"));

    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "k" && e.shiftKey) { e.preventDefault(); openQuickCapture(); return; }
      if (mod && key === "n" && !e.shiftKey) { e.preventDefault(); window.dispatchEvent(new CustomEvent("lifeos:quick-capture", { detail: { type: "task" } })); return; }
      if (mod && key === "n" && e.shiftKey) { e.preventDefault(); window.dispatchEvent(new CustomEvent("lifeos:quick-capture", { detail: { type: "note" } })); return; }
      if (mod && key === "c" && e.shiftKey) { e.preventDefault(); router.push("/calendar"); return; }
      if (mod && key === "i" && e.shiftKey) { e.preventDefault(); router.push("/inbox"); return; }

      if (isTyping(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") { e.preventDefault(); openSearch(); return; }
      if (key === "c") { e.preventDefault(); openQuickCapture(); return; }
      if (key === "?") { window.dispatchEvent(new CustomEvent("lifeos:shortcuts-help")); return; }

      if (key === "g") { gPressed.current = true; if (gTimer) clearTimeout(gTimer); gTimer = setTimeout(() => { gPressed.current = false; }, 800); return; }
      if (gPressed.current && NAV_MAP[key]) { e.preventDefault(); gPressed.current = false; if (gTimer) clearTimeout(gTimer); router.push(NAV_MAP[key]); return; }
    };

    window.addEventListener("keydown", handler);
    return () => { window.removeEventListener("keydown", handler); if (gTimer) clearTimeout(gTimer); };
  }, [enabled, router]);

  return null;
}

export const SHORTCUTS = [
  { keys: "Ctrl/⌘ + K", label: "Busca global" },
  { keys: "Ctrl/⌘ + N", label: "Criar tarefa" },
  { keys: "Ctrl/⌘ + Shift + N", label: "Criar nota" },
  { keys: "Ctrl/⌘ + Shift + C", label: "Abrir calendário" },
  { keys: "Ctrl/⌘ + Shift + I", label: "Abrir Inbox" },
  { keys: "Ctrl/⌘ + Shift + K", label: "Captura rápida" },
  { keys: "C", label: "Captura rápida" },
  { keys: "/", label: "Busca global" },
  { keys: "G + T", label: "Ir para Tarefas" },
  { keys: "G + P", label: "Ir para Projetos" },
  { keys: "G + G", label: "Ir para Metas" },
  { keys: "G + H", label: "Ir para Hábitos" },
  { keys: "G + F", label: "Ir para Finanças" },
  { keys: "G + N", label: "Ir para Notas" },
  { keys: "G + K", label: "Ir para Conhecimento" },
  { keys: "G + C", label: "Ir para Calendário" },
  { keys: "G + D", label: "Ir para Dashboard" },
];
