# SupaQuest – Supabase backend spec

> Implementation contract for the SupaQuest Supabase backend.
> The frontend (Next.js, `src/`) uses the `GameRepository` contract and retains an in-browser mock when Supabase is not configured.
> The database migration and `SupabaseGameRepository` implement this contract without UI changes.

## 1. What the game is

- Educational escape room about Supabase for **exactly 2 players**.
- **No login screen.** A visitor opens the site and is a player immediately (anonymous auth, random nickname such as `Pato Azul`).
- Lobby: create a room (4-char code) or join one from a live list of open rooms.
- 5 levels (`src/domain/levels.ts`): Database Dungeon, Auth Gate, RLS Vault, Realtime Bridge, Webhook Boss. Each level = 1 question, 3 options.
- Shared lives (3). A wrong answer costs 1 life. The level advances only when **both** players have answered it correctly. 0 lives → `lost`. Level 5 solved by both → `won`.

The authoritative rules are the pure functions in `src/domain/game.ts` and their tests in `src/domain/game.test.ts`. **The SQL must behave exactly like them.** Read both files first.

## 2. Contract to implement

`src/ports/game-repository.ts` – implement it as `src/adapters/supabase/supabase-game-repository.ts`:

| Method | Supabase implementation |
|---|---|
| `getCurrentPlayer()` | If no session: `supabase.auth.signInAnonymously()`. Then read (or upsert) `players` row with a random nickname (reuse `randomNickname()` from `src/domain/game.ts`). |
| `listRooms()` | `select` from `rooms_view` where `status in ('waiting','playing')` order by `created_at desc`. |
| `subscribeRooms(cb)` | Realtime `postgres_changes` on `rooms` and `room_players`; on any event re-run `listRooms()` and call `cb`. Return a function that removes the channel. |
| `createRoom()` | `rpc('create_room')` → returns room. |
| `joinRoom(code)` | `rpc('join_room', { p_code })`. Idempotent if already a member. |
| `getRoom(code)` | `select` one row from `rooms_view` by code, or `null`. |
| `subscribeRoom(code, cb)` | Channel `room:{code}`: `postgres_changes` on `rooms` (filter `code=eq.{code}`) and `room_players` (filter `room_code=eq.{code}`); on event re-fetch `getRoom` and call `cb`. |
| `submitAnswer(code, optionId)` | `rpc('submit_answer', { p_code, p_option })` → `{ kind: 'correct' }` or `{ kind: 'wrong', livesLeft }`. |

Map DB rows to the `Room` type in `src/domain/types.ts` (camelCase). `players` in `Room` is the list of members with `id`, `nickname`, `score`, ordered by `joined_at`.

Then switch the backend in `src/lib/repository.ts`: use `SupabaseGameRepository` when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set, else keep `LocalGameRepository`. Use `@supabase/ssr` `createBrowserClient` (client components only; no server code needed).

## 3. Database (migration `supabase/migrations/0001_init.sql`)

```sql
create table public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.levels (           -- answer key lives server side
  idx int primary key,                 -- 0..4, same order as src/domain/levels.ts
  slug text not null unique,           -- database | auth | rls | realtime | webhooks
  correct_option text not null         -- a | b | c (see levels.ts)
);

create table public.rooms (
  code text primary key check (code ~ '^[A-Z2-9]{4}$'),
  host_id uuid not null references public.players(id),
  status text not null default 'waiting' check (status in ('waiting','playing','won','lost')),
  current_level int not null default 0,
  lives int not null default 3,
  solved_by uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.room_players (
  room_code text references public.rooms(code) on delete cascade,
  player_id uuid references public.players(id) on delete cascade,
  score int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (room_code, player_id)
);

create table public.answers (           -- audit log, also used by level 5 (webhook demo)
  id bigint generated always as identity primary key,
  room_code text references public.rooms(code) on delete cascade,
  player_id uuid references public.players(id),
  level int not null,
  option text not null,
  correct boolean not null,
  created_at timestamptz not null default now()
);
```

Seed `levels` with: `(0,'database','a'), (1,'auth','b'), (2,'rls','a'), (3,'realtime','c'), (4,'webhooks','a')`.
Keep it in sync with `correctOptionId` in `src/domain/levels.ts`.

`rooms_view`: joins `rooms` + host nickname + `json_agg(players with nickname, score order by joined_at)` so one query returns a full `Room`. Create it with `security_invoker = true`.

## 4. RPC functions (all `security definer`, `set search_path = public`)

Every function uses `auth.uid()` as the caller; raise an exception with the Spanish message shown so the UI can display it.

- `create_room() returns rooms_view row` – generate a free 4-char code from alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, insert room (`host_id = auth.uid()`), insert host in `room_players`.
- `join_room(p_code text)` – lock the room row (`for update`). If caller already a member → return it. If status ≠ `waiting` or 2 players → `raise 'La sala ya está llena.'`. Insert member; if now 2 members → `status = 'playing'`.
- `submit_answer(p_code text, p_option text) returns jsonb` – lock room row. Checks: status `playing` (`'La partida no está en curso.'`), caller is member (`'No estás en esta sala.'`). If caller already in `solved_by` → return `{"kind":"correct"}`. Compare with `levels.correct_option`, insert into `answers`.
  - wrong: `lives = lives - 1`; if 0 → `status = 'lost'`; return `{"kind":"wrong","livesLeft":lives}`.
  - correct: append caller to `solved_by`, `score += 50`; if every member solved → clear `solved_by` and either `current_level + 1` or, on the last level, `status = 'won'`. Return `{"kind":"correct"}`.

The `for update` lock matters: both players can answer at the same time.

## 5. Row Level Security (enable on every table)

| Table | select | insert / update / delete |
|---|---|---|
| `players` | any authenticated user (nicknames are shown in the lobby) | insert/update only own row: `auth.uid() = id` |
| `levels` | **no access** (answer key; only the RPCs read it) | none |
| `rooms` | any authenticated user | none – only through RPCs |
| `room_players` | any authenticated user | none – only through RPCs |
| `answers` | members of that room only | none – only through RPCs |

Anonymous users have role `authenticated` (with `is_anonymous` claim), so `to authenticated` policies cover them.

## 6. Realtime

- `alter publication supabase_realtime add table rooms, room_players;`
- Lobby uses one channel `lobby`; each game screen uses `room:{code}`.
- Remove channels on unsubscribe (`supabase.removeChannel`).

## 7. Project settings

- Auth → enable **Anonymous sign-ins**. Turn on CAPTCHA or rate limits later if abused.
- `.env.local` (do not commit): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Add the names (no values) to `.env.example`.
- Optional cleanup: a `pg_cron` job deleting rooms older than 24 h.

## 8. Done when

1. `pnpm test` still green (domain rules unchanged).
2. Two different browsers (not two tabs: they share the session) can: create room → see it in the other browser's lobby live → join → play all 5 levels → both see lives, "Ya acertó" and level changes instantly.
3. From the browser console, `supabase.from('levels').select()` returns nothing and `supabase.from('rooms').update(...)` is rejected.
4. Lobby shows `Jugando en <level name>` for rooms in progress.

## Out of scope

UI changes, new levels, ranking, Storage, Edge Functions. Level 5 only *teaches* webhooks; no webhook has to be configured.
