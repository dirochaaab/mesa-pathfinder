import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  mensagemDeErro,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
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

  async function handleGoogleSignIn() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await signInWithGoogle();
    } catch (e) {
      console.error(e);
      setError(mensagemDeErro(e));
      setBusy(false);
      return;
    }
    navigate({ to: "/mesas", replace: true });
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

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">ou</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={busy}
          className="inline-flex h-11 w-full items-center justify-center gap-[10px] rounded-md border border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] disabled:opacity-60"
        >
          <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          {busy ? "Entrando…" : "Continuar com o Google"}
        </button>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        {info && <p className="mt-4 text-sm text-emerald-400">{info}</p>}
      </div>
    </main>
  );
}
