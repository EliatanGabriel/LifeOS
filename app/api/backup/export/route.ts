import { NextResponse } from "next/server";
import { exportAllJson } from "@/features/backup/service";

export const runtime = "nodejs";

export async function GET() {
  const json = exportAllJson();
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(json, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="lifeos-export-${stamp}.json"`,
    },
  });
}
