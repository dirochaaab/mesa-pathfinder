import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { displayName } from "@/lib/player";

type Papel = "mestre" | "jogador";

export const Route = createFileRoute("/_authenticated/mesas")({
  validateSearch: (s: Record<string, unknown>): { papel?: Papel } => {
    const p = s["papel"];
    return p === "mestre" || p === "jogador" ? { papel: p } : {};
  },
  component: Mesas,
});

function Mesas() {
  const { papel } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const navigate = Route.useNavigate();

  return (
    <div className="min-h-screen">
      <AppHeader title="Suas mesas" />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-sm text-muted-foreground">Olá, {displayName(user)}.</p>
        <h2 className="mt-1 font-display text-2xl text-foreground">Você é o mestre da mesa?</h2>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {(["mestre", "jogador"] as const).map((p) => (
            <button
              key={p}
              onClick={() => navigate({ to: ".", search: { papel: p } })}
              className={`rounded-lg border p-4 text-left transition-colors ${papel === p ? "border-primary bg-secondary" : "border-border bg-card hover:border-primary/60"}`}
            >
              <span className="block font-display text-lg text-primary">{p === "mestre" ? "Sim, sou mestre" : "Não, sou jogador"}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {p === "mestre" ? "Crie a aventura e veja as fichas de todos." : "Entre numa mesa com o código do mestre."}
              </span>
            </button>
          ))}
        </div>
        {papel === "mestre" && <MestrePanel />}
        {papel === "jogador" && <JogadorPanel />}
      </main>
    </div>
  );
}

function MestrePanel() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const list = useQuery({
    queryKey: ["mesas", "mestre", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("campaigns").select("id,name,code").eq("master_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const create = useMutation({
    mutationFn: async (n: string) => {
      const { error } = await supabase.from("campaigns").insert({ name: n, master_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      setName("");
      qc.invalidateQueries({ queryKey: ["mesas"] });
    },
  });
  return (
    <section className="mt-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) create.mutate(name.trim());
        }}
        className="flex gap-2"
      >
        <input
          aria-label="Nome da aventura"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome da aventura"
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm"
        />
        <button disabled={create.isPending} className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          Criar mesa
        </button>
      </form>
      {create.isError && <p className="mt-2 text-sm text-destructive">Não foi possível criar a mesa.</p>}
      <MesaList items={list.data} loading={list.isLoading} empty="Você ainda não criou nenhuma mesa." showCode />
    </section>
  );
}

function JogadorPanel() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const list = useQuery({
    queryKey: ["mesas", "jogador", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("campaign_members").select("campaigns(id,name,code)").eq("user_id", user.id);
      if (error) throw error;
      return data.map((r) => r.campaigns).filter((c): c is NonNullable<typeof c> => !!c);
    },
  });
  const join = useMutation({
    mutationFn: async (c: string) => {
      const { data, error } = await supabase.rpc("join_campaign", { _code: c, _display_name: displayName(user) });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["mesas"] });
      navigate({ to: "/mesa/$id", params: { id } });
    },
  });
  return (
    <section className="mt-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) join.mutate(code.trim());
        }}
        className="flex gap-2"
      >
        <input
          aria-label="Código da mesa"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Código da mesa (ex: A1B2C3)"
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm uppercase tracking-widest"
        />
        <button disabled={join.isPending} className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          Entrar na mesa
        </button>
      </form>
      {join.isError && <p className="mt-2 text-sm text-destructive">Mesa não encontrada. Confira o código com o mestre.</p>}
      <MesaList items={list.data} loading={list.isLoading} empty="Você ainda não entrou em nenhuma mesa." />
    </section>
  );
}

function MesaList({ items, loading, empty, showCode }: { items: { id: string; name: string; code: string }[] | undefined; loading: boolean; empty: string; showCode?: boolean }) {
  if (loading) return <p className="mt-6 text-sm text-muted-foreground">Carregando…</p>;
  if (!items?.length) return <p className="mt-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="mt-6 space-y-2">
      {items.map((m) => (
        <li key={m.id}>
          <Link to="/mesa/$id" params={{ id: m.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 hover:border-primary">
            <span className="truncate font-display text-foreground">{m.name}</span>
            {showCode && <span className="shrink-0 rounded bg-secondary px-2 py-1 font-mono text-xs tracking-widest text-primary">{m.code}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
