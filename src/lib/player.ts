import type { User } from "@supabase/supabase-js";

export function displayName(user: User | null | undefined): string {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const name = (m["full_name"] ?? m["name"]) as string | undefined;
  return name || user?.email || "Jogador";
}
