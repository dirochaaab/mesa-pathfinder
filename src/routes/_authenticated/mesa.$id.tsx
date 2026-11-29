import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { SheetFrame } from "@/components/SheetFrame";
import { displayName } from "@/lib/player";

export const Route = createFileRoute("/_authenticated/mesa/$id")({
  component: Mesa,
});

function Mesa() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const mesa = useQuery({
    queryKey: ["mesa", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("campaigns").select("id,name,code,master_id").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (mesa.isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando…</p>;
  if (!mesa.data)
    return (
      <div className="p-6 text-sm">
        Mesa não encontrada ou sem acesso. <Link to="/mesas" className="text-primary underline">Voltar</Link>
      </div>
    );

  const isMaster = mesa.data.master_id === user.id;
  return isMaster ? <MasterView mesa={mesa.data} /> : <PlayerView mesaId={id} name={mesa.data.name} />;
}

function MasterView({ mesa }: { mesa: { id: string; name: string; code: string } }) {
  const players = useQuery({
    queryKey: ["mesa", mesa.id, "fichas"],
    queryFn: async () => {
      const [m, s] = await Promise.all([
        supabase.from("campaign_members").select("user_id,display_name").eq("campaign_id", mesa.id),
        supabase.from("sheets").select("id,user_id,character_name,player_name,updated_at,portrait:data->>portrait").eq("campaign_id", mesa.id),
      ]);
      if (m.error) throw m.error;
      if (s.error) throw s.error;
      return m.data.map((p) => ({ ...p, sheet: s.data.find((x) => x.user_id === p.user_id) }));
    },
  });
  return (
    <div className="min-h-screen">
      <AppHeader title={mesa.name} back={<Link to="/mesas">← Mesas</Link>} />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Código para os jogadores entrarem</p>
          <p className="mt-1 font-mono text-3xl tracking-[0.3em] text-primary">{mesa.code}</p>
        </div>
        <h2 className="mt-8 font-display text-xl">Fichas dos jogadores</h2>
        {players.isLoading && <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>}
        {players.data?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Nenhum jogador entrou ainda. Passe o código acima.</p>}
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {players.data?.map((p) => {
            const photo = p.sheet?.portrait;
            const card = (
              <>
                <div className="mx-auto flex size-24 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-secondary">
                  {photo ? (
                    <img src={photo} alt={`Retrato de ${p.sheet?.character_name || p.display_name || "personagem"}`} className="size-full object-cover" />
                  ) : (
                    <span className="font-display text-3xl text-primary">{(p.sheet?.character_name || p.display_name || "?").charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="mt-3 block truncate font-display text-foreground">{p.display_name || "Jogador"}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {p.sheet ? p.sheet.character_name || "Personagem sem nome" : "Ainda não abriu a ficha"}
                </span>
              </>
            );
            return (
              <li key={p.user_id}>
                {p.sheet ? (
                  <Link to="/ficha/$sheetId" params={{ sheetId: p.sheet.id }} className="block rounded-lg border border-border bg-card p-4 text-center transition-colors hover:border-primary">
                    {card}
                  </Link>
                ) : (
                  <div className="rounded-lg border border-dashed border-border p-4 text-center opacity-70">{card}</div>
                )}
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}

function PlayerView({ mesaId, name }: { mesaId: string; name: string }) {
  const { user } = Route.useRouteContext();
  const sheet = useQuery({
    queryKey: ["mesa", mesaId, "minha-ficha", user.id],
    queryFn: async () => {
      const found = await supabase.from("sheets").select("id,data").eq("campaign_id", mesaId).eq("user_id", user.id).maybeSingle();
      if (found.error) throw found.error;
      if (found.data) return found.data;
      const created = await supabase
        .from("sheets")
        .insert({ campaign_id: mesaId, user_id: user.id, player_name: displayName(user) })
        .select("id,data")
        .single();
      if (created.error) throw created.error;
      return created.data;
    },
    staleTime: Infinity,
  });
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader title={name} back={<Link to="/mesas">← Mesas</Link>} />
      {sheet.isLoading && <p className="p-6 text-sm text-muted-foreground">Abrindo sua ficha…</p>}
      {sheet.isError && <p className="p-6 text-sm text-destructive">Não foi possível abrir sua ficha.</p>}
      {sheet.data && <SheetFrame sheetId={sheet.data.id} initial={sheet.data.data} canImport />}
    </div>
  );
}
