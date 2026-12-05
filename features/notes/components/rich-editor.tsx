"use client";
import { useCallback, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, Heading3, List, ListOrdered, ListChecks,
  Quote, Code, SquareCode, Link as LinkIcon, Image as ImageIcon, Table as TableIcon, Minus, Undo2, Redo2,
  Columns3, Rows3, X, Pilcrow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type RichEditorProps = {
  content?: string;
  onChange?: (html: string) => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
  autofocus?: boolean;
};

export function RichEditor({ content = "", onChange, placeholder = "Comece a escrever...", editable = true, className, autofocus }: RichEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    autofocus: autofocus ? "end" : false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Image.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
    editorProps: {
      attributes: { class: "tiptap prose max-w-none focus:outline-none min-h-[200px] px-4 py-3", spellcheck: "true" },
    },
  });

  const uploadImage = useCallback(async (file: File) => {
    setUploading(true); setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/files", { method: "POST", body: fd });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Falha no upload.");
      editor?.chain().focus().setImage({ src: data.url, alt: file.name }).run();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Falha no upload.");
    } finally {
      setUploading(false);
    }
  }, [editor]);

  if (!editor) return <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">Carregando editor...</div>;

  return (
    <div className={cn("rounded-lg border bg-card", className)}>
      {editable && <Toolbar editor={editor} onPickImage={() => fileRef.current?.click()} uploading={uploading} />}
      {uploadError && <p className="px-4 pt-2 text-xs text-destructive">{uploadError}</p>}
      <EditorContent editor={editor} />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ""; }}
      />
    </div>
  );
}

function Toolbar({ editor, onPickImage, uploading }: { editor: Editor; onPickImage: () => void; uploading: boolean }) {
  const inTable = editor.isActive("table");

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL do link:", prev ?? "https://");
    if (url === null) return; // cancelled
    if (url === "") { editor.chain().focus().extendMarkRange("link").unsetLink().run(); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b p-1.5">
      <TB active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} label="Título 1"><Heading1 className="size-4" /></TB>
      <TB active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} label="Título 2"><Heading2 className="size-4" /></TB>
      <TB active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} label="Subtítulo"><Heading3 className="size-4" /></TB>
      <TB active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()} label="Parágrafo"><Pilcrow className="size-4" /></TB>
      <Sep />
      <TB active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} label="Negrito"><Bold className="size-4" /></TB>
      <TB active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} label="Itálico"><Italic className="size-4" /></TB>
      <TB active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} label="Sublinhado"><UnderlineIcon className="size-4" /></TB>
      <TB active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()} label="Código inline"><Code className="size-4" /></TB>
      <Sep />
      <TB active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} label="Lista"><List className="size-4" /></TB>
      <TB active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} label="Lista numerada"><ListOrdered className="size-4" /></TB>
      <TB active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()} label="Checklist"><ListChecks className="size-4" /></TB>
      <Sep />
      <TB active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} label="Citação"><Quote className="size-4" /></TB>
      <TB active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()} label="Bloco de código"><SquareCode className="size-4" /></TB>
      <TB onClick={() => editor.chain().focus().setHorizontalRule().run()} label="Divisor"><Minus className="size-4" /></TB>
      <Sep />
      <TB active={editor.isActive("link")} onClick={setLink} label="Link"><LinkIcon className="size-4" /></TB>
      <TB onClick={onPickImage} label={uploading ? "Enviando imagem..." : "Inserir imagem"} disabled={uploading}><ImageIcon className="size-4" /></TB>
      <TB active={inTable} onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} label="Inserir tabela"><TableIcon className="size-4" /></TB>
      {inTable && (
        <>
          <TB onClick={() => editor.chain().focus().addColumnAfter().run()} label="Adicionar coluna"><Columns3 className="size-4" /></TB>
          <TB onClick={() => editor.chain().focus().addRowAfter().run()} label="Adicionar linha"><Rows3 className="size-4" /></TB>
          <TB onClick={() => editor.chain().focus().deleteTable().run()} label="Remover tabela"><X className="size-4" /></TB>
        </>
      )}
      <Sep />
      <TB onClick={() => editor.chain().focus().undo().run()} label="Desfazer" disabled={!editor.can().undo()}><Undo2 className="size-4" /></TB>
      <TB onClick={() => editor.chain().focus().redo().run()} label="Refazer" disabled={!editor.can().redo()}><Redo2 className="size-4" /></TB>
    </div>
  );
}

function TB({ children, active, onClick, label, disabled }: { children: React.ReactNode; active?: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <Button type="button" variant="ghost" size="icon" className={cn("size-8 text-muted-foreground", active && "bg-accent text-accent-foreground")} onClick={onClick} aria-label={label} title={label} disabled={disabled}>
      {children}
    </Button>
  );
}

function Sep() { return <span className="mx-1 h-5 w-px bg-border" />; }
