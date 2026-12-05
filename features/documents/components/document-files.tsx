"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Download, Trash2, FileText, Loader2, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { attachFileToDocumentAction, removeDocumentFileAction } from "../actions";
import type { AttachedFile } from "../queries";

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentFiles({ documentId, files }: { documentId: string; files: AttachedFile[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch("/api/files", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.ok) { setError(data.error || "Falha no upload."); return; }
    await attachFileToDocumentAction(documentId, data.id);
    router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base inline-flex items-center gap-2"><Paperclip className="size-4" />Arquivos anexados</CardTitle>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => inputRef.current?.click()}><Upload className="size-4" />Anexar</Button>
      </CardHeader>
      <CardContent className="space-y-2">
        <input ref={inputRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) startTransition(async () => { await upload(f); }); e.target.value = ""; }} />
        {pending && <p className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" />Enviando...</p>}
        {error && <p className="text-xs text-destructive">{error}</p>}
        <p className="text-[11px] text-muted-foreground">Máximo 25 MB. Tipos permitidos: imagens, PDF, documentos de texto/planilha/apresentação, texto, CSV, JSON, arquivos compactados.</p>
        {files.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum arquivo anexado.</p> : (
          <ul className="space-y-1.5">
            {files.map((f) => (
              <li key={f.documentFileId} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0"><p className="truncate text-sm">{f.originalName}</p><p className="text-[11px] text-muted-foreground">{fmtSize(f.sizeBytes)} · {f.mimeType}</p></div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <a href={`${f.url}?download=1`} download={f.originalName} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent" aria-label="Baixar" title="Baixar"><Download className="size-4" /></a>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent" aria-label="Visualizar" title="Visualizar"><FileText className="size-4" /></a>
                  <button type="button" aria-label="Remover" onClick={() => startTransition(async () => { await removeDocumentFileAction(f.documentFileId); router.refresh(); })} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
