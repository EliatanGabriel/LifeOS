"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { RichEditor } from "./rich-editor";
import { autosaveNoteAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle2, AlertCircle, Loader2, RotateCcw } from "lucide-react";

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

export function NoteEditor({ noteId, initialTitle, initialContent, onTitleChange }: {
  noteId: string;
  initialTitle: string;
  initialContent: string;
  onTitleChange?: (t: string) => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [restorable, setRestorable] = useState<string | null>(null);

  const titleRef = useRef(title);
  const contentRef = useRef(initialContent);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backupKey = `lifeos-backup-note-${noteId}`;

  // detect local backup from a previous session that differs
  useEffect(() => {
    try {
      const raw = localStorage.getItem(backupKey);
      if (raw) {
        const b = JSON.parse(raw) as { title: string; content: string; ts: number };
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if ((b.title !== initialTitle || b.content !== initialContent) && b.ts) setRestorable(raw);
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = useCallback(async () => {
    setSaveState("saving");
    try {
      const res = await autosaveNoteAction(noteId, titleRef.current, contentRef.current);
      if (!res.ok) throw new Error(res.error);
      dirtyRef.current = false;
      setSaveState("saved");
      setLastSaved(new Date().toLocaleTimeString("pt-BR"));
      try { localStorage.removeItem(backupKey); } catch { /* ignore */ }
    } catch {
      setSaveState("error"); // keep local backup so nothing is lost
    }
  }, [noteId, backupKey]);

  const scheduleSave = useCallback(() => {
    dirtyRef.current = true;
    setSaveState("dirty");
    // local backup immediately to prevent loss
    try { localStorage.setItem(backupKey, JSON.stringify({ title: titleRef.current, content: contentRef.current, ts: Date.now() })); } catch { /* ignore */ }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { void persist(); }, 800);
  }, [persist, backupKey]);

  // flush pending changes on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (dirtyRef.current) void persist();
    };
  }, [persist]);

  // warn before closing with unsaved changes / error
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current || saveState === "error") { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [saveState]);

  // flush on Ctrl/Cmd+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); if (timerRef.current) clearTimeout(timerRef.current); void persist(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [persist]);

  const [restoredContent, setRestoredContent] = useState<string | null>(null);
  const restore = () => {
    if (!restorable) return;
    try {
      const b = JSON.parse(restorable) as { title: string; content: string };
      setTitle(b.title); titleRef.current = b.title; onTitleChange?.(b.title);
      contentRef.current = b.content;
      setRestoredContent(b.content);
      setRestorable(null);
      setEditorKey((k) => k + 1);
      scheduleSave();
    } catch { setRestorable(null); }
  };
  const [editorKey, setEditorKey] = useState(0);

  return (
    <div className="space-y-3">
      <Input
        value={title}
        placeholder="Título da nota"
        className="border-0 px-0 text-2xl font-semibold shadow-none focus-visible:ring-0"
        onChange={(e) => { const v = e.target.value; setTitle(v); titleRef.current = v; onTitleChange?.(v); scheduleSave(); }}
      />

      {restorable && (
        <div className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <span className="inline-flex items-center gap-1.5"><AlertCircle className="size-3.5" />Há uma versão local não salva desta nota.</span>
          <span className="flex gap-1">
            <Button size="sm" variant="ghost" className="h-7" onClick={restore}>Restaurar</Button>
            <Button size="sm" variant="ghost" className="h-7" onClick={() => { setRestorable(null); try { localStorage.removeItem(backupKey); } catch { /* ignore */ } }}>Ignorar</Button>
          </span>
        </div>
      )}

      <RichEditor
        key={editorKey}
        content={editorKey === 0 ? initialContent : (restoredContent ?? initialContent)}
        placeholder="Escreva sua nota..."
        onChange={(html) => { contentRef.current = html; scheduleSave(); }}
        autofocus
      />

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <SaveIndicator state={saveState} lastSaved={lastSaved} />
        {saveState === "error" && <Button size="sm" variant="ghost" className="h-7" onClick={() => void persist()}><RotateCcw className="mr-1 size-3.5" />Tentar salvar novamente</Button>}
      </div>
    </div>
  );
}

function SaveIndicator({ state, lastSaved }: { state: SaveState; lastSaved: string | null }) {
  if (state === "saving") return <span className="inline-flex items-center gap-1"><Loader2 className="size-3.5 animate-spin" />Salvando...</span>;
  if (state === "saved") return <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="size-3.5" />Salvo{lastSaved ? ` às ${lastSaved}` : ""}</span>;
  if (state === "error") return <span className="inline-flex items-center gap-1 text-destructive"><AlertCircle className="size-3.5" />Erro ao salvar — sua cópia local foi mantida</span>;
  if (state === "dirty") return <span>Alterações não salvas...</span>;
  return <span>Salvamento automático ativo</span>;
}
