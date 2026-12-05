"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCaptureAction } from "../actions";

const TYPES = [
  { value: "idea", label: "Ideia" },
  { value: "thought", label: "Pensamento" },
  { value: "link", label: "Link interessante" },
  { value: "info", label: "Informação" },
  { value: "learning", label: "Aprendizado" },
  { value: "reference", label: "Referência" },
  { value: "note", label: "Anotação rápida" },
];

export function KnowledgeCaptureForm() {
  const [type, setType] = useState("idea");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={(fd) => { setError(null); fd.set("type", type); startTransition(async () => { const r = await createCaptureAction(fd); if (!r.ok) setError(r.error); else (document.getElementById("kcapture") as HTMLFormElement | null)?.reset(); }); }}
      id="kcapture" className="space-y-2"
    >
      <textarea name="content" required maxLength={4000} placeholder="Capture uma ideia, pensamento, link, aprendizado ou referência..." className="min-h-[80px] w-full rounded-md border bg-background px-3 py-2 text-sm" />
      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={(v) => v && setType(v)}>
          <SelectTrigger className="h-8 w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>{TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
        </Select>
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Salvando..." : "Capturar"}</Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </form>
  );
}
