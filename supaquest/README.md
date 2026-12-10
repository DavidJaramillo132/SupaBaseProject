# SupaQuest

Escape room for two players that teaches Supabase (Postgres, Auth, RLS, Realtime, Webhooks).

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm test     # game rules (src/domain)
```

Without Supabase configured the app uses an in-browser mock: open two tabs to play as two players.
The Supabase backend is implemented according to [docs/SUPABASE.md](docs/SUPABASE.md).

## Configure Supabase

1. Apply `supabase/migrations/0001_init.sql` to your Supabase project.
2. Enable anonymous sign-ins in the project's Auth settings.
3. Copy `.env.example` to `.env.local` and set the project URL and public anon key.

The app uses Supabase only when both environment variables are present. Never put a service-role or secret key in this browser app.

## Structure

- `src/domain` – pure game rules and levels (tested).
- `src/ports/game-repository.ts` – the backend contract the UI depends on.
- `src/adapters/local` – mock backend (localStorage + BroadcastChannel).
- `src/app`, `src/components` – Next.js UI.
