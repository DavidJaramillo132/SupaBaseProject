# SupaQuest Supabase Game Backend Implementation Plan

> **For agentic workers:** Inline implementation under the current session's ODD routing; use this document and the linked specification as the source of scope.

**Goal:** Connect SupaQuest to Supabase for anonymous two-player games, keeping the local mock as an unconfigured fallback.

**Architecture:** Implement `GameRepository` in a browser-only Supabase adapter and select it from the existing repository factory only when both public environment values exist. Add a single SQL migration for the tables, view, RLS, RPCs, seed data, and Realtime publication described in the hand-off spec.

**Tech Stack:** Next.js 16, TypeScript, `@supabase/ssr`, `@supabase/supabase-js`, Postgres, Vitest.

**Spec:** `docs/SUPABASE.md` and `odd/tasks/supabase-game-backend.md`.

## Global Constraints

- Preserve the existing UI and `GameRepository` interface.
- Use anonymous Auth; no login UI.
- Never expose a service role/secret key in browser code.
- Enable RLS on every table and keep answer keys inaccessible to clients.
- Preserve concurrency safety with row locks in mutating RPCs.
- Keep environment variable values out of committed files.

## Review Focus

- A missing URL or key must continue to select the local adapter.
- Rejoining the same room as an existing player must remain idempotent.
- Two concurrent answers must not double-advance or lose score/life updates.
- Direct client writes and access to level answer keys must be rejected by RLS.
- Failed client operations must surface useful errors instead of silently returning malformed room data.

---

### Task 1: Supabase client and adapter

**Files:**
- Create: `src/adapters/supabase/supabase-client.ts`
- Create: `src/adapters/supabase/supabase-game-repository.ts`
- Modify: `src/lib/repository.ts`
- Modify: `package.json`, `pnpm-lock.yaml`, `.env.example`
- Test: adapter/factory tests under `src/adapters/supabase/` and `src/lib/`

**Interfaces:** Implements every method in `src/ports/game-repository.ts`; translates DB snake_case fields to `Room`, and creates browser client via `createBrowserClient`.

- [ ] Add tests for backend selection and adapter contract/mapping/error behavior.
- [ ] Run focused tests and observe expected failures.
- [ ] Install pinned Supabase packages, implement client and adapter, retain local fallback.
- [ ] Run focused tests, then project test suite.

### Task 2: Database migration

**Files:**
- Create: `supabase/migrations/0001_init.sql`
- Modify: `docs/SUPABASE.md` only if implementation-relevant setup clarification is needed.

**Interfaces:** Implements the tables, `rooms_view`, `create_room`, `join_room`, and `submit_answer` exactly as defined in the spec; seed level options from `src/domain/levels.ts`.

- [ ] Check the available local Supabase/Postgres runner and document its invocation.
- [ ] Implement migration with RLS on all tables, safe policies, row-locking RPCs, and Realtime publication.
- [ ] Run migration and security/behavior checks if the local runner is available.

### Task 3: Integrated verification

**Files:** No additional source files unless a discovered verification failure requires a scoped fix.

- [ ] Run `pnpm test`.
- [ ] Run `pnpm lint`.
- [ ] Run `pnpm build`.
- [ ] Verify unconfigured startup continues to choose the local adapter and report any remote/project credential checks not possible in this environment.
