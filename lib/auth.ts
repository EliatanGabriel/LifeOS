/* ------------------------------------------------------------------ *
 * Autenticação / autorização
 * O LifeOS é inicialmente um sistema pessoal e local. Mantemos a
 * arquitetura simples, mas preparada para uma futura implementação de
 * autenticação. Pontos de extensão claros abaixo.
 * ------------------------------------------------------------------ */

export type CurrentUser = { id: string; name: string; role: "owner" | "admin" | "user" };

/** Usuário local atual. Substitua por leitura de sessão quando houver auth. */
export async function getCurrentUser(): Promise<CurrentUser> {
  return { id: "local", name: "Você", role: "owner" };
}

/** Garante que há um usuário autenticado. No modo local, sempre verdade. */
export async function requireAuth(): Promise<CurrentUser> {
  return getCurrentUser();
}

/** Proteção de rotas administrativas (preparado para auth futura). */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user.role !== "owner" && user.role !== "admin") throw new Error("Acesso negado.");
  return user;
}
