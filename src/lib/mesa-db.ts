import { getFirestoreTools } from "./firebase";

/*
 * Estrutura no Firestore (regras em firestore.rules):
 *   campaigns/{mesa}                 → { name, code, masterId, createdAt }
 *   campaigns/{mesa}/members/{uid}   → { userId, displayName, code, joinedAt }
 *   campaigns/{mesa}/sheets/{uid}    → resumo da ficha: { userId, playerName, characterName, portrait, updatedAt }
 *   campaigns/{mesa}/sheetData/{uid} → ficha completa: { userId, json, updatedAt }  (json = texto)
 *   codes/{CODIGO}                   → { campaignId, name }  (para achar a mesa pelo código)
 *   users/{uid}/mesas/{mesa}         → { name, joinedAt }    (mesas em que o jogador entrou)
 * O id da ficha usado nas rotas é "<mesa>_<uid>".
 */

export type MesaResumo = { id: string; name: string; code: string };
export type MesaCompleta = MesaResumo & { masterId: string };
export type FichaResumo = { id: string; characterName: string; playerName: string; portrait: string };
export type JogadorNaMesa = { userId: string; displayName: string | null; sheet: FichaResumo | null };
export type FichaCompleta = { id: string; campaignId: string; characterName: string; playerName: string; data: Record<string, unknown> };

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// Retratos da ficha têm no máximo 320 px (uns 30 KB); acima disso não vai para o resumo.
const MAX_PORTRAIT_CHARS = 300_000;

function randomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_ALPHABET.charAt(b % CODE_ALPHABET.length)).join("");
}

function isPermissionDenied(e: unknown): boolean {
  return (e as { code?: unknown } | null)?.code === "permission-denied";
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function millis(v: unknown): number {
  const t = v as { toMillis?: () => number } | null;
  return typeof t?.toMillis === "function" ? t.toMillis() : Date.now();
}

export function sheetIdOf(campaignId: string, userId: string): string {
  return `${campaignId}_${userId}`;
}

function parseSheetId(sheetId: string): { campaignId: string; userId: string } {
  const i = sheetId.indexOf("_");
  if (i <= 0 || i === sheetId.length - 1) throw new Error("Id de ficha inválido");
  return { campaignId: sheetId.slice(0, i), userId: sheetId.slice(i + 1) };
}

function parseJson(text: unknown): Record<string, unknown> {
  if (typeof text !== "string" || !text) return {};
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Mestre cria a mesa (e o código de entrada) numa única gravação. */
export async function createCampaign(name: string, masterId: string): Promise<void> {
  const { db, fs } = await getFirestoreTools();
  const tentativas = 5;
  for (let i = 1; i <= tentativas; i++) {
    const code = randomCode();
    const campaignRef = fs.doc(fs.collection(db, "campaigns"));
    const batch = fs.writeBatch(db);
    batch.set(campaignRef, { name, code, masterId, createdAt: fs.serverTimestamp() });
    batch.set(fs.doc(db, "codes", code), { campaignId: campaignRef.id, name });
    try {
      await batch.commit();
      return;
    } catch (e) {
      // código repetido é recusado pelas regras; sorteia outro
      if (i === tentativas || !isPermissionDenied(e)) throw e;
    }
  }
}

export async function listMasterCampaigns(userId: string): Promise<MesaResumo[]> {
  const { db, fs } = await getFirestoreTools();
  const snap = await fs.getDocs(fs.query(fs.collection(db, "campaigns"), fs.where("masterId", "==", userId)));
  return snap.docs
    .map((d) => ({ id: d.id, name: str(d.get("name")), code: str(d.get("code")), createdAt: millis(d.get("createdAt")) }))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(({ id, name, code }) => ({ id, name, code }));
}

export async function listJoinedCampaigns(userId: string): Promise<MesaResumo[]> {
  const { db, fs } = await getFirestoreTools();
  const snap = await fs.getDocs(fs.collection(db, "users", userId, "mesas"));
  return snap.docs
    .map((d) => ({ id: d.id, name: str(d.get("name")), code: "", joinedAt: millis(d.get("joinedAt")) }))
    .sort((a, b) => b.joinedAt - a.joinedAt)
    .map(({ id, name, code }) => ({ id, name, code }));
}

/** Jogador entra na mesa pelo código. Devolve o id da mesa. */
export async function joinCampaign(code: string, user: { uid: string; displayName?: string | null; email?: string | null }): Promise<string> {
  const { db, fs } = await getFirestoreTools();
  const clean = code.trim().toUpperCase();
  if (!clean || clean.includes("/")) throw new Error("MESA_NAO_ENCONTRADA");
  let codeSnap;
  try {
    codeSnap = await fs.getDoc(fs.doc(db, "codes", clean));
  } catch (e) {
    if (isPermissionDenied(e)) throw new Error("MESA_NAO_ENCONTRADA");
    throw e;
  }
  if (!codeSnap.exists()) throw new Error("MESA_NAO_ENCONTRADA");
  const campaignId = str(codeSnap.get("campaignId"));
  const name = str(codeSnap.get("name"));
  if (!campaignId) throw new Error("MESA_NAO_ENCONTRADA");

  const memberRef = fs.doc(db, "campaigns", campaignId, "members", user.uid);
  const jaEntrou = (await fs.getDoc(memberRef)).exists();
  const batch = fs.writeBatch(db);
  if (!jaEntrou) {
    batch.set(memberRef, {
      userId: user.uid,
      displayName: user.displayName || user.email || "Jogador",
      code: clean,
      joinedAt: fs.serverTimestamp(),
    });
  }
  batch.set(fs.doc(db, "users", user.uid, "mesas", campaignId), { name, joinedAt: fs.serverTimestamp() });
  await batch.commit();
  return campaignId;
}

/** Mesa pelo id; null se não existir ou se a pessoa não tiver acesso. */
export async function getCampaign(id: string): Promise<MesaCompleta | null> {
  const { db, fs } = await getFirestoreTools();
  try {
    const snap = await fs.getDoc(fs.doc(db, "campaigns", id));
    if (!snap.exists()) return null;
    return { id: snap.id, name: str(snap.get("name")), code: str(snap.get("code")), masterId: str(snap.get("masterId")) };
  } catch (e) {
    if (isPermissionDenied(e)) return null;
    throw e;
  }
}

/** Para o mestre: jogadores da mesa e o resumo da ficha de cada um. */
export async function listPlayersWithSheets(campaignId: string): Promise<JogadorNaMesa[]> {
  const { db, fs } = await getFirestoreTools();
  const [members, sheets] = await Promise.all([
    fs.getDocs(fs.collection(db, "campaigns", campaignId, "members")),
    fs.getDocs(fs.collection(db, "campaigns", campaignId, "sheets")),
  ]);
  const byUser = new Map<string, (typeof sheets.docs)[number]>();
  for (const d of sheets.docs) byUser.set(d.id, d);
  return members.docs.map((m) => {
    const s = byUser.get(m.id);
    return {
      userId: m.id,
      displayName: str(m.get("displayName")) || null,
      sheet: s
        ? {
            id: sheetIdOf(campaignId, m.id),
            characterName: str(s.get("characterName")),
            playerName: str(s.get("playerName")),
            portrait: str(s.get("portrait")),
          }
        : null,
    };
  });
}

/** Ficha do próprio jogador; cria vazia na primeira vez. */
export async function ensureOwnSheet(
  campaignId: string,
  user: { uid: string; displayName?: string | null; email?: string | null },
): Promise<{ id: string; data: Record<string, unknown> }> {
  const { db, fs } = await getFirestoreTools();
  const summaryRef = fs.doc(db, "campaigns", campaignId, "sheets", user.uid);
  const dataRef = fs.doc(db, "campaigns", campaignId, "sheetData", user.uid);
  const [summary, full] = await Promise.all([fs.getDoc(summaryRef), fs.getDoc(dataRef)]);
  if (!summary.exists() || !full.exists()) {
    const batch = fs.writeBatch(db);
    if (!summary.exists()) {
      batch.set(summaryRef, {
        userId: user.uid,
        playerName: user.displayName || user.email || "Jogador",
        characterName: "",
        portrait: "",
        updatedAt: fs.serverTimestamp(),
      });
    }
    if (!full.exists()) batch.set(dataRef, { userId: user.uid, json: "{}", updatedAt: fs.serverTimestamp() });
    await batch.commit();
  }
  return { id: sheetIdOf(campaignId, user.uid), data: full.exists() ? parseJson(full.get("json")) : {} };
}

/** Ficha pelo id "<mesa>_<uid>"; null se não existir ou sem acesso. */
export async function getSheet(sheetId: string): Promise<FichaCompleta | null> {
  const { campaignId, userId } = parseSheetId(sheetId);
  const { db, fs } = await getFirestoreTools();
  try {
    const [summary, full] = await Promise.all([
      fs.getDoc(fs.doc(db, "campaigns", campaignId, "sheets", userId)),
      fs.getDoc(fs.doc(db, "campaigns", campaignId, "sheetData", userId)),
    ]);
    if (!summary.exists()) return null;
    return {
      id: sheetId,
      campaignId,
      characterName: str(summary.get("characterName")),
      playerName: str(summary.get("playerName")),
      data: full.exists() ? parseJson(full.get("json")) : {},
    };
  } catch (e) {
    if (isPermissionDenied(e)) return null;
    throw e;
  }
}

/** Grava a ficha (e o resumo usado na lista do mestre). */
export async function saveSheet(sheetId: string, state: Record<string, unknown>): Promise<void> {
  const { campaignId, userId } = parseSheetId(sheetId);
  const { db, fs } = await getFirestoreTools();
  const fields = state["fields"];
  const name = fields && typeof fields === "object" ? (fields as Record<string, unknown>)["nome_personagem"] : "";
  const portrait = state["portrait"];
  const batch = fs.writeBatch(db);
  batch.set(
    fs.doc(db, "campaigns", campaignId, "sheets", userId),
    {
      characterName: str(name),
      portrait: typeof portrait === "string" && portrait.length <= MAX_PORTRAIT_CHARS ? portrait : "",
      updatedAt: fs.serverTimestamp(),
    },
    { merge: true },
  );
  batch.set(
    fs.doc(db, "campaigns", campaignId, "sheetData", userId),
    { json: JSON.stringify(state), updatedAt: fs.serverTimestamp() },
    { merge: true },
  );
  await batch.commit();
}
