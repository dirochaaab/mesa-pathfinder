export function displayName(user: { displayName?: string | null; email?: string | null } | null | undefined): string {
  return user?.displayName || user?.email || "Jogador";
}
