import { useEffect, useRef, useState } from "react";
import { saveSheet } from "@/lib/mesa-db";

/** Embeds the original sheet (public/ficha.html) and syncs it with Firestore (see src/lib/mesa-db.ts). */
export function SheetFrame({ sheetId, initial, canImport = false }: { sheetId: string; initial: unknown; canImport?: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const initialRef = useRef(initial);
  const latestStateRef = useRef<Record<string, unknown> | null>(null);
  const hasDirtyRef = useRef(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    function persistNow(stateData: Record<string, unknown>) {
      hasDirtyRef.current = false;
      setStatus("saving");
      return saveSheet(sheetId, stateData)
        .then(() => setStatus("saved"))
        .catch((e: unknown) => {
          console.error("Erro ao salvar a ficha", e);
          setStatus("error");
        });
    }

    function onMessage(ev: MessageEvent) {
      if (ev.origin !== window.location.origin) return;
      const msg = ev.data as { type?: string; state?: Record<string, unknown> };
      if (msg.type === "sheet-ready") {
        ref.current?.contentWindow?.postMessage({ type: "sheet-load", state: initialRef.current }, window.location.origin);
      } else if (msg.type === "sheet-save" && msg.state) {
        latestStateRef.current = msg.state;
        hasDirtyRef.current = true;
        void persistNow(msg.state);
      }
    }

    window.addEventListener("message", onMessage);

    return () => {
      window.removeEventListener("message", onMessage);
      // Garante envio final ao Firestore se o usuário clicar em "← Mesas" enquanto ainda havia alteração pendente
      if (hasDirtyRef.current && latestStateRef.current) {
        void saveSheet(sheetId, latestStateRef.current);
      }
    };
  }, [sheetId]);

  async function importFile(file: File) {
    let text = await file.text();
    if (text.trim().startsWith("<")) {
      const doc = new DOMParser().parseFromString(text, "text/html");
      text = doc.getElementById("embeddedStateScript")?.textContent ?? "null";
    }
    try {
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") throw new Error("empty");
      ref.current?.contentWindow?.postMessage({ type: "sheet-import", state: parsed }, window.location.origin);
    } catch {
      setStatus("error");
      alert("Arquivo sem ficha. Use o arquivo .json ou .html baixado da sua ficha antiga.");
    }
  }

  const sheetSrc = `${import.meta.env.BASE_URL}ficha.html?embed=1`;

  return (
    <div className="relative flex-1">
      {canImport && (
        <label className="absolute left-3 top-2 z-10 cursor-pointer rounded border border-border bg-card/90 px-2 py-1 text-[11px] text-primary">
          Importar ficha anterior
          <input
            type="file"
            accept=".json,.html,.htm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = "";
            }}
          />
        </label>
      )}
      <span className="pointer-events-none absolute right-3 top-2 z-10 rounded bg-card/90 px-2 py-1 text-[11px] text-muted-foreground">
        {status === "saving" ? "Salvando…" : status === "saved" ? "Salvo na nuvem" : status === "error" ? "Erro ao salvar" : ""}
      </span>
      <iframe ref={ref} title="Ficha de personagem" src={sheetSrc} className="h-[calc(100vh-64px)] w-full border-0" />
    </div>
  );
}
