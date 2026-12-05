"use client";
import { useState } from "react";
import { X, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { addTagAction, removeTaggingAction } from "../actions";
import type { TagView } from "../queries";

export function TagInput({ entityType, entityId, tags }: { entityType: string; entityId: string; tags: TagView[] }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    await addTagAction(entityType, entityId, v);
    setValue("");
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.length === 0 && <span className="text-xs text-muted-foreground">Sem tags.</span>}
        {tags.map((t) => (
          <Badge key={t.taggingId} variant="secondary" className="gap-1 text-[11px]">
            {t.name}
            <button type="button" aria-label={`Remover tag ${t.name}`} onClick={() => void removeTaggingAction(t.taggingId)} className="hover:text-destructive">
              <X className="size-3" />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          value={value}
          placeholder="Adicionar tag..."
          className="h-8 max-w-[200px] text-sm"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void add(); } }}
          maxLength={40}
        />
        <button type="button" disabled={busy || !value.trim()} onClick={() => void add()} className="inline-flex size-8 items-center justify-center rounded-md border text-muted-foreground hover:bg-accent disabled:opacity-50" aria-label="Adicionar tag">
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}
