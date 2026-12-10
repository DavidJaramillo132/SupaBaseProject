# SupaQuest Supabase Game Backend

Objective: implement the Supabase backend in `supaquest` while preserving the local mock fallback.
Branch: current branch. Delivery: one integrated change. Test runner: `pnpm test`, `pnpm lint`, `pnpm build`.

## Specs

### S1 — User request
Original: "COnecta el projecto con supabase,"
Clarification: "conectar supbase con el desarrollo de la app"
Scope confirmation: "si, haz"

Implement the existing hand-off specification in `docs/SUPABASE.md` for the SupaQuest Next.js application. The existing UI must continue using the `GameRepository` contract, with Supabase selected only when public URL and anon key are configured, and local mock otherwise. Acceptance: the client repository implements the listed methods and maps rows into domain types; SQL migration implements rooms, players, levels, answers, RPCs, RLS, and Realtime; `.env.example` contains variable names only; existing game tests remain green. Verify applicable test, lint, and production build commands.

## Tasks

- T1 — S1 — inline — Supabase client, repository adapter, backend selection, tests and environment docs — in progress.
- T2 — S1 — inline — database migration, RLS, RPCs, Realtime publication and local SQL verification — pending.
- T3 — S1 — inline — full test/lint/build verification and review of docs against implementation — pending.

## Log

### L1 — Original request
"COnecta el projecto con supabase,"

### L2 — Clarification
"conectar supbase con el desarrollo de la app"

### L3 — Authorization
"si, haz"

### L4 — Evidence and route
The app is `supaquest/`, a Next.js game that currently has a local adapter only. `supaquest/docs/SUPABASE.md` specifies the intended backend contract in detail. The existing user clarification approved implementing that specification; implementation stays in the current worktree and avoids publishing or remote database operations.

### L5 — Next step
Implement from `docs/SUPABASE.md`, test behavior before production changes where a deterministic runner exists, then run the full repository checks.

### L6 — T1 started
Baseline `pnpm test` passes (11 tests). The app had no Supabase CLI or migration setup; package dependencies were added with pinned versions `@supabase/ssr@0.12.7` and `@supabase/supabase-js@2.120.0`. Initial registry access failed due sandbox DNS and succeeded after approved escalation. No credentials or remote resources were accessed.

## Relevant Files

- `docs/SUPABASE.md` — authoritative Supabase backend hand-off specification.
- `src/ports/game-repository.ts` — UI-facing backend contract.
- `src/lib/repository.ts` — current backend selection point.
- `src/adapters/local/local-game-repository.ts` — local fallback adapter.
- `src/domain/game.ts`, `src/domain/types.ts`, `src/domain/levels.ts` — game behavior, values, and types.
