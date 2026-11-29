import { useEffect, useRef, useState } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

/** Embeds the original sheet (public/ficha.html) and syncs it with the sheets table. */
export function SheetFrame({ sheetId, initial }: { sheetId: string; initial: Json }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const initialRef = useRef(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.origin !== window.location.origin || ev.source !== ref.current?.contentWindow) return;
      const msg = ev.data as { type?: string; state?: Record<string, unknown> };
      if (msg.type === "sheet-ready") {
        ref.current?.contentWindow?.postMessage({ type: "sheet-load", state: initialRef.current }, window.location.origin);
      } else if (msg.type === "sheet-save" && msg.state) {
        const fields = (msg.state["fields"] ?? {}) as Record<string, unknown>;
        setStatus("saving");
        supabase
          .from("sheets")
          .update({
            data: msg.state as Json,
            character_name: typeof fields["nome_personagem"] === "string" ? (fields["nome_personagem"] as string) : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", sheetId)
          .then(({ error }) => setStatus(error ? "error" : "saved"));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sheetId]);

  return (
    <div className="relative flex-1">
      <span className="pointer-events-none absolute right-3 top-2 z-10 rounded bg-card/90 px-2 py-1 text-[11px] text-muted-foreground">
        {status === "saving" ? "Salvando…" : status === "saved" ? "Salvo na nuvem" : status === "error" ? "Erro ao salvar" : ""}
      </span>
      <iframe ref={ref} title="Ficha de personagem" src="/ficha.html?embed=1" className="h-[calc(100vh-64px)] w-full border-0" />
    </div>
  );
}
