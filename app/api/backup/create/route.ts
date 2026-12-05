import { NextResponse } from "next/server";
import { createBackup } from "@/features/backup/service";
import { requireAdmin } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => ({})) as { location?: string; includeFiles?: boolean };
    const res = await createBackup({ kind: "manual", location: body.location, includeFiles: body.includeFiles });
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
    return NextResponse.json({ ok: true, path: res.path, id: res.id, manifest: res.manifest });
  } catch (e) {
    return NextResponse.json({ ok: false, error: safeErrorMessage(e, "Falha no backup.") }, { status: 500 });
  }
}
