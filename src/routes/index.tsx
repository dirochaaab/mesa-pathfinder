import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  mensagemDeErro,
  resetPassword,
  signInWithEmail,
  signUpWithEmail,
  subscribeUser,
} from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mesa Pathfinder — Entrar" },
      { name: "description", content: "Entre ou crie sua conta para acessar sua ficha e sua mesa." },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return subscribeUser((user) => {
      if (user) navigate({ to: "/mesas", replace: true });
    });
  }, [navigate]);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !senha) {
      setError("Preencha o e-mail e a senha.");
      return;
    }

    setBusy(true);
    try {
      if (modoCadastro) {
        await signUpWithEmail(nome, email, senha);
      } else {
        await signInWithEmail(email, senha);
      }
      navigate({ to: "/mesas", replace: true });
    } catch (err) {
      console.error(err);
      setError(mensagemDeErro(err));
      setBusy(false);
    }
  }

  async function handleEsqueciSenha() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError("Digite seu e-mail no campo acima primeiro para recuperar a senha.");
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo("Enviamos um link de redefinição de senha para o seu e-mail (confira também o Spam).");
    } catch (err) {
      console.error(err);
      setError(mensagemDeErro(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,oklch(0.28_0.05_40),var(--background)_70%)] px-5 py-8">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card/90 p-7 text-center shadow-2xl">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Pathfinder RPG</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-primary">Mesa da Aventura</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {modoCadastro
            ? "Crie sua conta para salvar e acessar suas fichas."
            : "Entre na sua conta para abrir sua ficha e acompanhar a mesa."}
        </p>

        <form onSubmit={handleEmailSubmit} className="mt-6 space-y-3 text-left">
          {modoCadastro && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Seu nome</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Diogo"
                disabled={busy}
                className="h-11 w-full rounded-md border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              autoComplete="email"
              disabled={busy}
              className="h-11 w-full rounded-md border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-muted-foreground">Senha</label>
              {!modoCadastro && (
                <button
                  type="button"
                  onClick={handleEsqueciSenha}
                  disabled={busy}
                  className="text-xs text-primary hover:underline"
                >
                  Esqueci a senha
                </button>
              )}
            </div>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete={modoCadastro ? "new-password" : "current-password"}
              disabled={busy}
              className="h-11 w-full rounded-md border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "Aguarde…" : modoCadastro ? "Criar minha conta" : "Entrar"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setModoCadastro(!modoCadastro);
            setError(null);
            setInfo(null);
          }}
          disabled={busy}
          className="mt-4 text-xs font-medium text-primary hover:underline"
        >
          {modoCadastro ? "Já tenho conta — Fazer login" : "Não tem conta? Criar conta grátis"}
        </button>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        {info && <p className="mt-4 text-sm text-emerald-400">{info}</p>}
      </div>
    </main>
  );
}
