import type { FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import { firebaseConfig, firebaseConfigurado } from "./firebase-config";

// Tudo do Firebase é carregado sob demanda (import dinâmico) e só no navegador:
// assim o render no servidor nunca executa código do Firebase.
let appPromise: Promise<FirebaseApp> | undefined;

function getAppInstance(): Promise<FirebaseApp> {
  if (!firebaseConfigurado) return Promise.reject(new Error("FIREBASE_NAO_CONFIGURADO"));
  appPromise ??= import("firebase/app").then(({ getApp, getApps, initializeApp }) =>
    getApps().length ? getApp() : initializeApp(firebaseConfig),
  );
  return appPromise;
}

export async function getAuthInstance(): Promise<Auth> {
  const [app, { getAuth }] = await Promise.all([getAppInstance(), import("firebase/auth")]);
  return getAuth(app);
}

/** Devolve o Firestore já iniciado (`db`) e o módulo com as funções (`fs`). */
export async function getFirestoreTools() {
  const [app, fs] = await Promise.all([getAppInstance(), import("firebase/firestore")]);
  return { db: fs.getFirestore(app), fs };
}
