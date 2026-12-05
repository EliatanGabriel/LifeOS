import { db } from "@/db";
import { settings } from "@/db/schema";

export type AppSettings = {
  displayName: string;
  currency: string;
  theme: "light" | "dark" | "system";
};

const defaults: AppSettings = {
  displayName: "Você",
  currency: "BRL",
  theme: "system",
};

export async function getSettings(): Promise<AppSettings> {
  const rows = db.select().from(settings).all();
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const theme = map.get("theme");
  return {
    displayName: map.get("displayName") ?? defaults.displayName,
    currency: map.get("currency") ?? defaults.currency,
    theme: theme === "light" || theme === "dark" || theme === "system" ? theme : defaults.theme,
  };
}
