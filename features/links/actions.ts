"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { savedLinks } from "@/db/schema";
import { uid } from "@/lib/utils";
import { z } from "zod";

export type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

function rev() { revalidatePath("/links"); revalidatePath("/dashboard"); revalidatePath("/search"); revalidatePath("/knowledge"); }

const linkSchema = z.object({
  url: z.string().trim().min(1, "URL é obrigatória.").max(2000),
  title: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().max(2000).optional().or(z.literal("")),
  category: z.string().trim().max(120).optional().or(z.literal("")),
  notes: z.string().max(4000).optional().or(z.literal("")),
});

function normalizeUrl(raw: string): string {
  const u = raw.trim();
  if (/^https?:\/\//i.test(u)) return u;
  return `https://${u}`;
}

export async function createLinkAction(formData: FormData): Promise<ActionResult> {
  const parsed = linkSchema.safeParse({
    url: String(formData.get("url") ?? ""),
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const id = uid(); const now = new Date().toISOString();
  db.insert(savedLinks).values({
    id,
    url: normalizeUrl(parsed.data.url),
    title: parsed.data.title || null,
    description: parsed.data.description || null,
    category: parsed.data.category || null,
    notes: parsed.data.notes || null,
    createdAt: now, updatedAt: now,
  }).run();
  rev(); return { ok: true, id };
}

export async function updateLinkAction(id: string, data: { url?: string; title?: string | null; description?: string | null; category?: string | null; notes?: string | null; isFavorite?: boolean; isArchived?: boolean }): Promise<ActionResult> {
  const l = db.select().from(savedLinks).where(eq(savedLinks.id, id)).get(); if (!l) return { ok: false, error: "Link não encontrado." };
  db.update(savedLinks).set({
    ...(data.url !== undefined ? { url: normalizeUrl(data.url) } : {}),
    ...(data.title !== undefined ? { title: data.title || null } : {}),
    ...(data.description !== undefined ? { description: data.description || null } : {}),
    ...(data.category !== undefined ? { category: data.category || null } : {}),
    ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
    ...(data.isFavorite !== undefined ? { isFavorite: data.isFavorite } : {}),
    ...(data.isArchived !== undefined ? { isArchived: data.isArchived } : {}),
    updatedAt: new Date().toISOString(),
  }).where(eq(savedLinks.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleLinkFavoriteAction(id: string): Promise<ActionResult> {
  const l = db.select().from(savedLinks).where(eq(savedLinks.id, id)).get(); if (!l) return { ok: false, error: "Link não encontrado." };
  db.update(savedLinks).set({ isFavorite: !l.isFavorite, updatedAt: new Date().toISOString() }).where(eq(savedLinks.id, id)).run();
  rev(); return { ok: true };
}

export async function toggleLinkArchivedAction(id: string): Promise<ActionResult> {
  const l = db.select().from(savedLinks).where(eq(savedLinks.id, id)).get(); if (!l) return { ok: false, error: "Link não encontrado." };
  db.update(savedLinks).set({ isArchived: !l.isArchived, updatedAt: new Date().toISOString() }).where(eq(savedLinks.id, id)).run();
  rev(); return { ok: true };
}

export async function deleteLinkAction(id: string): Promise<ActionResult> {
  db.delete(savedLinks).where(eq(savedLinks.id, id)).run(); rev(); return { ok: true };
}

/* fetch title + description automatically, with failure handling */
export async function fetchLinkMetadataAction(rawUrl: string): Promise<{ ok: true; title?: string; description?: string } | { ok: false; error: string }> {
  try {
    const url = normalizeUrl(rawUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LifeOS/1.0; +link-preview)", Accept: "text/html,*/*" },
    });
    clearTimeout(timeout);
    if (!res.ok) return { ok: false, error: `Não foi possível acessar (HTTP ${res.status}).` };
    const ctype = res.headers.get("content-type") ?? "";
    if (!ctype.includes("text/html")) return { ok: true }; // non-HTML: no metadata
    const html = (await res.text()).slice(0, 500_000);

    const pickMeta = (names: string[]): string | undefined => {
      for (const name of names) {
        const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i");
        const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${name}["']`, "i");
        const m = html.match(re) || html.match(re2);
        if (m && m[1].trim()) return decodeEntities(m[1].trim());
      }
      return undefined;
    };

    const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
    const title = pickMeta(["og:title", "twitter:title"]) || (titleTag ? decodeEntities(titleTag.trim()) : undefined);
    const description = pickMeta(["og:description", "twitter:description", "description"]);
    return { ok: true, title, description };
  } catch (err) {
    return { ok: false, error: err instanceof Error && err.name === "AbortError" ? "Tempo esgotado ao acessar a URL." : "Falha ao obter metadados." };
  }
}

function decodeEntities(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ");
}
