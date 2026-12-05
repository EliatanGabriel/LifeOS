import { NextResponse } from "next/server";
import { scanScheduledEvents } from "@/features/automations/scheduler";
import { ensureDefaultAutomations } from "@/features/automations/seed";

export const runtime = "nodejs";

export async function POST() {
  try {
    ensureDefaultAutomations();
    const { events } = scanScheduledEvents();
    return NextResponse.json({ ok: true, events });
  } catch {
    return NextResponse.json({ ok: false, error: "Falha ao executar automações." }, { status: 500 });
  }
}

export async function GET() {
  try {
    ensureDefaultAutomations();
    const { events } = scanScheduledEvents();
    return NextResponse.json({ ok: true, events });
  } catch {
    return NextResponse.json({ ok: false, error: "Falha ao executar automações." }, { status: 500 });
  }
}
