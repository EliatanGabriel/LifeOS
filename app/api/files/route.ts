import { NextResponse } from "next/server";
import { db } from "@/db";
import { storedFiles } from "@/db/schema";
import { uid } from "@/lib/utils";
import { isSafeUploadExtension, safeFileName } from "@/lib/security";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_MIME = new Set([
  // images
  "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "image/bmp",
  // documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "text/plain", "text/markdown", "text/csv", "application/json", "application/rtf",
  // archives
  "application/zip", "application/x-zip-compressed", "application/gzip",
]);

function safeExt(name: string): string {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  return ext.length <= 10 ? ext : "";
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") return NextResponse.json({ ok: false, error: "Nenhum arquivo enviado." }, { status: 400 });

    const blob = file as File;
    const originalName = safeFileName(blob.name || "arquivo");
    if (!isSafeUploadExtension(originalName)) return NextResponse.json({ ok: false, error: "Extensão de arquivo não permitida por segurança." }, { status: 415 });
    const mimeType = blob.type || "application/octet-stream";

    if (blob.size > MAX_BYTES) return NextResponse.json({ ok: false, error: "Arquivo excede o limite de 25 MB." }, { status: 413 });
    if (blob.size === 0) return NextResponse.json({ ok: false, error: "Arquivo vazio." }, { status: 400 });

    const ext = safeExt(originalName);
    const allowed = ALLOWED_MIME.has(mimeType) || mimeType.startsWith("image/") || mimeType.startsWith("text/");
    if (!allowed) return NextResponse.json({ ok: false, error: `Tipo de arquivo não permitido: ${mimeType || ext || "desconhecido"}.` }, { status: 415 });

    const dataDir = path.join(process.cwd(), "data");
    const uploadsDir = path.join(dataDir, "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });

    const fileName = `${uid()}${ext}`;
    const storagePath = path.join(uploadsDir, fileName);
    const buffer = Buffer.from(await blob.arrayBuffer());
    fs.writeFileSync(storagePath, buffer);

    const id = uid();
    db.insert(storedFiles).values({
      id,
      originalName: originalName.slice(0, 255),
      fileName,
      mimeType,
      sizeBytes: buffer.length,
      storagePath,
      createdAt: new Date().toISOString(),
    }).run();

    return NextResponse.json({ ok: true, id, url: `/api/files/${encodeURIComponent(fileName)}`, name: originalName, size: buffer.length, type: mimeType });
  } catch (err) {
    console.error("upload error", err);
    return NextResponse.json({ ok: false, error: "Falha ao enviar arquivo." }, { status: 500 });
  }
}
