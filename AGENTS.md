<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The character sheet is the user's original single-file app in `public/ficha.html`, embedded via iframe with `?embed=1`; it syncs with the app through postMessage (`sheet-ready`, `sheet-load`, `sheet-save`). Why: keeps the user's sheet intact instead of rewriting it in React.
- Access is enforced by RLS: players see only their own sheet; the campaign's master (campaigns.master_id) sees and edits all sheets of that campaign. Joining is only through the `join_campaign(code)` RPC. Why: master access must not depend on client code.
- "Master" is per campaign (whoever created it), not a global role. Why: the same person can be master in one table and player in another.
- Backend is Firebase (Google sign-in + Firestore), not Supabase. All data access goes through `src/lib/mesa-db.ts`, login through `src/lib/auth.ts`; Firebase is loaded lazily and only in the browser. Do not bring Supabase calls back into routes/components. Access rules live in `firestore.rules` (master of a campaign sees every sheet of it). Why: the user wants a native Android app with Firebase login (`mobile/`, built by GitHub Actions).
- `src/lib/firebase-config.ts` holds the user's own Firebase web config; never overwrite it with placeholders.
