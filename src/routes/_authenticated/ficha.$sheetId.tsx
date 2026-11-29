import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/AppHeader";
import { SheetFrame } from "@/components/SheetFrame";
import { getSheet } from "@/lib/mesa-db";

export const Route = createFileRoute("/_authenticated/ficha/$sheetId")({
  component: Ficha,
});

function Ficha() {
  const { sheetId } = Route.useParams();
  const sheet = useQuery({
    queryKey: ["ficha", sheetId],
    queryFn: () => getSheet(sheetId),
    staleTime: Infinity,
  });
  if (sheet.isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando ficha…</p>;
  if (!sheet.data)
    return (
      <div className="p-6 text-sm">
        Ficha não encontrada ou sem acesso. <Link to="/mesas" className="text-primary underline">Voltar</Link>
      </div>
    );
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        title={`${sheet.data.characterName || "Personagem"} · ${sheet.data.playerName}`}
        back={<Link to="/mesa/$id" params={{ id: sheet.data.campaignId }}>← Voltar à mesa</Link>}
      />
      <SheetFrame sheetId={sheet.data.id} initial={sheet.data.data} />
    </div>
  );
}
