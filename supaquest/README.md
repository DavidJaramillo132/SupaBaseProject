# SupaQuest

Escape room for two players that teaches Supabase (Postgres, Auth, RLS, Realtime, Webhooks).

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm test     # game rules (src/domain)
```

Without Supabase configured the app uses an in-browser mock: open two tabs to play as two players.
The Supabase backend is specified in [docs/SUPABASE.md](docs/SUPABASE.md).

## Structure

- `src/domain` – pure game rules and levels (tested).
- `src/ports/game-repository.ts` – the backend contract the UI depends on.
- `src/adapters/local` – mock backend (localStorage + BroadcastChannel).
- `src/app`, `src/components` – Next.js UI.
