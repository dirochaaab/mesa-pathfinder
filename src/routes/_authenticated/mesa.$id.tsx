import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ensureOwnSheet, getCampaign, listPlayersWithSheets } from "@/lib/mesa-db";
import { AppHeader } from "@/components/AppHeader";
import { SheetFrame } from "@/components/SheetFrame";

export const Route = createFileRoute("/_authenticated/mesa/$id")({
  component: Mesa,
});

function Mesa() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const mesa = useQuery({
    queryKey: ["mesa", id],
    queryFn: () => getCampaign(id),
  });

  if (mesa.isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando…</p>;
  if (!mesa.data)
    return (
      <div className="p-6 text-sm">
        Mesa não encontrada ou sem acesso. <Link to="/mesas" className="text-primary underline">Voltar</Link>
      </div>
    );

  const isMaster = mesa.data.masterId === user.uid;
  return isMaster ? <MasterView mesa={mesa.data} /> : <PlayerView mesaId={id} name={mesa.data.name} />;
}

function MasterView({ mesa }: { mesa: { id: string; name: string; code: string } }) {
  const players = useQuery({
    queryKey: ["mesa", mesa.id, "fichas"],
    queryFn: () => listPlayersWithSheets(mesa.id),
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
                    <img src={photo} alt={`Retrato de ${p.sheet?.characterName || p.displayName || "personagem"}`} className="size-full object-cover" />
                  ) : (
                    <span className="font-display text-3xl text-primary">{(p.sheet?.characterName || p.displayName || "?").charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="mt-3 block truncate font-display text-foreground">{p.displayName || "Jogador"}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {p.sheet ? p.sheet.characterName || "Personagem sem nome" : "Ainda não abriu a ficha"}
                </span>
              </>
            );
            return (
              <li key={p.userId}>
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
    queryKey: ["mesa", mesaId, "minha-ficha", user.uid],
    queryFn: () => ensureOwnSheet(mesaId, user),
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
