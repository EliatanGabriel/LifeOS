import { NextResponse } from "next/server";
import { restoreBackup, validateBackup } from "@/features/backup/service";
import { requireAdmin } from "@/lib/auth";
import { safeErrorMessage } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => ({})) as { path?: string; confirmed?: boolean };
    if (!body.path) return NextResponse.json({ ok: false, error: "Caminho do backup é obrigatório." }, { status: 400 });
    // sempre valida antes
    const validation = validateBackup(body.path);
    if (!validation.ok) return NextResponse.json({ ok: false, error: `Backup inválido: ${validation.errors.join("; ")}`, validation }, { status: 400 });
    const res = await restoreBackup(body.path, { confirmed: body.confirmed === true });
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
    return NextResponse.json({ ok: true, safetyBackup: res.safetyBackup });
  } catch (e) {
    return NextResponse.json({ ok: false, error: safeErrorMessage(e, "Falha na restauração.") }, { status: 500 });
  }
}
