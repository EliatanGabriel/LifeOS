import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const safe = path.basename(name); // prevent path traversal
  const uploadsDir = path.join(process.cwd(), "data", "uploads");
  const filePath = path.join(uploadsDir, safe);

  if (!filePath.startsWith(uploadsDir + path.sep) || !fs.existsSync(filePath)) {
    return NextResponse.json({ ok: false, error: "Arquivo não encontrado." }, { status: 404 });
  }

  const data = fs.readFileSync(filePath);
  const ext = path.extname(safe).toLowerCase();
  const mime = mimeFromExt(ext);
  const isSvg = ext === ".svg";
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "Content-Length": String(data.length),
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    // sandbox + CSP impedem execução de scripts em SVG/HTML servidos
    "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
  };
  // SVG pode conter scripts → servir como download para não executar inline
  if (isSvg) headers["Content-Disposition"] = `attachment; filename="${safe}"`;
  if (new URL(_req.url).searchParams.get("download") === "1") headers["Content-Disposition"] = `attachment; filename="${safe}"`;
  return new NextResponse(new Uint8Array(data), { headers });
}

function mimeFromExt(ext: string): string {
  const map: Record<string, string> = {
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml", ".bmp": "image/bmp",
    ".pdf": "application/pdf", ".txt": "text/plain", ".md": "text/markdown", ".csv": "text/csv", ".json": "application/json",
    ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".ppt": "application/vnd.ms-powerpoint", ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".zip": "application/zip", ".gz": "application/gzip",
  };
  return map[ext] ?? "application/octet-stream";
}
