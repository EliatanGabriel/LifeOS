import { NextResponse } from "next/server";
import { searchAll, type SearchType } from "@/features/search/queries";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const type = (searchParams.get("type") ?? "all") as SearchType | "all";
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 20) || 20));
  const results = await searchAll(q, type, limit);
  return NextResponse.json({ ok: true, results });
}
