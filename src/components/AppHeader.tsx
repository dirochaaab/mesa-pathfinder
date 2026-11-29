import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function AppHeader({ title, back }: { title: string; back?: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }
  return (
    <header className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
      <div className="min-w-0">
        {back && <div className="text-xs text-muted-foreground hover:[&_a]:text-primary">{back}</div>}
        <h1 className="truncate font-display text-lg font-bold text-primary">{title}</h1>
      </div>
      <button onClick={signOut} className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
        Sair
      </button>
    </header>
  );
}
