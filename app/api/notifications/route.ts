import { NextResponse } from "next/server";
import { getNotifications, getUnreadCount } from "@/features/notifications/queries";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get("unread") === "1";
  const [items, unread] = await Promise.all([getNotifications({ read: unreadOnly ? "unread" : "all", limit: 50 }), getUnreadCount()]);
  return NextResponse.json({ ok: true, items, unread });
}
