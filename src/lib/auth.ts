import type { User } from "firebase/auth";
import { getAuthInstance } from "./firebase";
import { firebaseConfigurado } from "./firebase-config";

export type { User };

type CapacitorGlobal = { Capacitor?: { isNativePlatform?: () => boolean } };

/** True quando a página está rodando dentro do app Android (Capacitor). */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  return (window as unknown as CapacitorGlobal).Capacitor?.isNativePlatform?.() === true;
}

/** Espera o Firebase restaurar a sessão salva e devolve o usuário (ou null). */
export async function waitForUser(): Promise<User | null> {
  if (!firebaseConfigurado) return null;
  const auth = await getAuthInstance();
  await auth.authStateReady();
  return auth.currentUser;
}

/** Avisa sempre que o usuário entrar/sair. Devolve a função para cancelar a assinatura. */
export function subscribeUser(callback: (user: User | null) => void): () => void {
  let cancelled = false;
  let unsubscribe: (() => void) | undefined;
  void (async () => {
    if (!firebaseConfigurado) return;
    const auth = await getAuthInstance();
    const { onAuthStateChanged } = await import("firebase/auth");
    if (cancelled) return;
    unsubscribe = onAuthStateChanged(auth, callback);
  })();
  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

/** Login com Google: nativo no app Android, janela (popup) no navegador. */
export async function signInWithGoogle(): Promise<void> {
  const auth = await getAuthInstance();
  const { GoogleAuthProvider, signInWithCredential, signInWithPopup } = await import("firebase/auth");
  if (isNativeApp()) {
    const { FirebaseAuthentication } = await import("@capacitor-firebase/authentication");
    // capacitor.config.json usa skipNativeAuth: o plugin só devolve o token do Google
    // e quem cria a sessão é o SDK web do Firebase (a mesma usada pelo Firestore).
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    if (!idToken) throw new Error("O Google não devolveu o token de login.");
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    return;
  }
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOutUser(): Promise<void> {
  const auth = await getAuthInstance();
  const { signOut } = await import("firebase/auth");
  await signOut(auth);
  if (isNativeApp()) {
    try {
      const { FirebaseAuthentication } = await import("@capacitor-firebase/authentication");
      await FirebaseAuthentication.signOut();
    } catch {
      // sem sessão nativa para encerrar: tudo bem
    }
  }
}

/** Texto amigável para um erro de login; null quando a própria pessoa cancelou. */
export function mensagemDeErro(e: unknown): string | null {
  const err = e as { code?: unknown; message?: unknown } | null;
  const code = typeof err?.code === "string" ? err.code : "";
  const msg = typeof err?.message === "string" ? err.message : "";
  if (msg === "FIREBASE_NAO_CONFIGURADO") return "Falta colar a configuração do Firebase em src/lib/firebase-config.ts.";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || /cancel/i.test(msg)) return null;
  if (code === "auth/popup-blocked") return "O navegador bloqueou a janela de login. Libere pop-ups para este site e tente de novo.";
  if (code === "auth/unauthorized-domain") return "Este endereço ainda não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).";
  if (code === "auth/network-request-failed") return "Sem conexão. Confira a internet e tente de novo.";
  return "Não foi possível entrar com o Google. Tente novamente.";
}
