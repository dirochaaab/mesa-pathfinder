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
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    if (!idToken) throw new Error("O Google não devolveu o token de login.");
    await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    return;
  }
  await signInWithPopup(auth, new GoogleAuthProvider());
}

/** Entrar com e-mail e senha já cadastrados. */
export async function signInWithEmail(email: string, password: string): Promise<void> {
  const auth = await getAuthInstance();
  const { signInWithEmailAndPassword } = await import("firebase/auth");
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

/** Criar uma nova conta com nome, e-mail e senha. */
export async function signUpWithEmail(name: string, email: string, password: string): Promise<void> {
  const auth = await getAuthInstance();
  const { createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const nomeLimpo = name.trim();
  if (nomeLimpo) {
    await updateProfile(cred.user, { displayName: nomeLimpo });
  }
}

/** Enviar e-mail para redefinir a senha. */
export async function resetPassword(email: string): Promise<void> {
  const auth = await getAuthInstance();
  const { sendPasswordResetEmail } = await import("firebase/auth");
  await sendPasswordResetEmail(auth, email.trim());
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

/** Texto amigável para um erro de login/cadastro; null quando a própria pessoa cancelou. */
export function mensagemDeErro(e: unknown): string | null {
  const err = e as { code?: unknown; message?: unknown } | null;
  const code = typeof err?.code === "string" ? err.code : "";
  const msg = typeof err?.message === "string" ? err.message : "";
  if (msg === "FIREBASE_NAO_CONFIGURADO") return "Falta colar a configuração do Firebase em src/lib/firebase-config.ts.";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || /cancel/i.test(msg)) return null;
  if (code === "auth/popup-blocked") return "O navegador bloqueou a janela de login. Libere pop-ups para este site e tente de novo.";
  if (code === "auth/unauthorized-domain") return "Este endereço ainda não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).";
  if (code === "auth/network-request-failed") return "Sem conexão. Confira a internet e tente de novo.";
  if (code === "auth/invalid-email") return "Digite um endereço de e-mail válido.";
  if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
    return "E-mail ou senha incorretos.";
  }
  if (code === "auth/email-already-in-use") return "Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.";
  if (code === "auth/weak-password") return "A senha precisa ter pelo menos 6 caracteres.";
  if (code === "auth/too-many-requests") return "Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";
  return "Não foi possível concluir o acesso. Tente novamente.";
}
