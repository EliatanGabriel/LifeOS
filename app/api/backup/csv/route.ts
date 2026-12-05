import { NextResponse } from "next/server";
import { tableToCsv, listTableNames, exportTransactionsCsv } from "@/features/backup/service";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const table = searchParams.get("table");
  if (!table) {
    return NextResponse.json({ ok: true, tables: listTableNames() });
  }
  let csv = "";
  if (table === "finance_transactions") csv = exportTransactionsCsv();
  else csv = tableToCsv(table);
  const safe = table.replace(/[^a-zA-Z0-9_]/g, "");
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${safe}.csv"` },
  });
}
