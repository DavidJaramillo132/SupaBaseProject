create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.levels (
  idx integer primary key check (idx between 0 and 4),
  slug text not null unique,
  correct_option text not null check (correct_option in ('a', 'b', 'c'))
);

create table public.rooms (
  code text primary key check (code ~ '^[A-Z2-9]{4}$'),
  host_id uuid not null references public.players (id),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'won', 'lost')),
  current_level integer not null default 0 check (current_level between 0 and 4),
  lives integer not null default 3 check (lives between 0 and 3),
  solved_by uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.room_players (
  room_code text not null references public.rooms (code) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  score integer not null default 0 check (score >= 0),
  joined_at timestamptz not null default now(),
  primary key (room_code, player_id)
);

create table public.answers (
  id bigint generated always as identity primary key,
  room_code text not null references public.rooms (code) on delete cascade,
  player_id uuid not null references public.players (id),
  level integer not null check (level between 0 and 4),
  option text not null check (option in ('a', 'b', 'c')),
  correct boolean not null,
  created_at timestamptz not null default now()
);

create index room_players_player_id_idx on public.room_players (player_id);
create index answers_room_code_created_at_idx on public.answers (room_code, created_at desc);
create index answers_player_id_idx on public.answers (player_id);

insert into public.levels (idx, slug, correct_option)
values
  (0, 'database', 'a'),
  (1, 'auth', 'b'),
  (2, 'rls', 'a'),
  (3, 'realtime', 'c'),
  (4, 'webhooks', 'a');

create view public.rooms_view with (security_invoker = true) as
select
  r.code,
  r.host_id,
  host.nickname as host_nickname,
  r.status,
  r.current_level,
  r.lives,
  r.solved_by,
  r.created_at,
  coalesce(
    (
      select json_agg(
        json_build_object('id', member.id, 'nickname', member.nickname, 'score', rp.score)
        order by rp.joined_at
      )
      from public.room_players as rp
      join public.players as member on member.id = rp.player_id
      where rp.room_code = r.code
    ),
    '[]'::json
  ) as players
from public.rooms as r
join public.players as host on host.id = r.host_id;

alter table public.players enable row level security;
alter table public.levels enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.answers enable row level security;

create policy players_select_authenticated on public.players
  for select to authenticated using (true);
create policy players_insert_own on public.players
  for insert to authenticated with check ((select auth.uid()) = id);
create policy players_update_own on public.players
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy rooms_select_authenticated on public.rooms
  for select to authenticated using (true);
create policy room_players_select_authenticated on public.room_players
  for select to authenticated using (true);
create policy answers_select_room_members on public.answers
  for select to authenticated
  using (
    exists (
      select 1
      from public.room_players as rp
      where rp.room_code = answers.room_code
        and rp.player_id = (select auth.uid())
    )
  );

revoke all on public.players, public.levels, public.rooms, public.room_players, public.answers from public, anon, authenticated;
grant select, insert, update on public.players to authenticated;
grant select on public.rooms, public.room_players, public.answers, public.rooms_view to authenticated;

create or replace function public.create_room()
returns public.rooms_view
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_room public.rooms_view%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para crear una sala.';
  end if;
  if not exists (select 1 from public.players where id = auth.uid()) then
    raise exception 'No se encontró el perfil del jugador.';
  end if;

  loop
    v_code := '';
    for v_index in 1..4 loop
      v_code := v_code || pg_catalog.substr(
        v_alphabet,
        (pg_catalog.floor(pg_catalog.random() * pg_catalog.length(v_alphabet)) + 1)::integer,
        1
      );
    end loop;

    begin
      insert into public.rooms (code, host_id)
      values (v_code, auth.uid());
      exit;
    exception when unique_violation then
      -- A concurrent room may have selected the same code; generate another.
      continue;
    end;
  end loop;

  insert into public.room_players (room_code, player_id) values (v_code, auth.uid());
  select * into v_room from public.rooms_view where code = v_code;
  return v_room;
end;
$$;

create or replace function public.join_room(p_code text)
returns public.rooms_view
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.rooms%rowtype;
  v_room_view public.rooms_view%rowtype;
  v_player_count integer;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para unirte a una sala.';
  end if;

  select * into v_room
  from public.rooms
  where code = p_code
  for update;
  if not found then
    raise exception 'No se encontró la sala.';
  end if;

  if exists (
    select 1 from public.room_players
    where room_code = p_code and player_id = auth.uid()
  ) then
    select * into v_room_view from public.rooms_view where code = p_code;
    return v_room_view;
  end if;

  select pg_catalog.count(*) into v_player_count
  from public.room_players where room_code = p_code;
  if v_room.status <> 'waiting' or v_player_count >= 2 then
    raise exception 'La sala ya está llena.';
  end if;
  if not exists (select 1 from public.players where id = auth.uid()) then
    raise exception 'No se encontró el perfil del jugador.';
  end if;

  insert into public.room_players (room_code, player_id) values (p_code, auth.uid());
  select pg_catalog.count(*) into v_player_count
  from public.room_players where room_code = p_code;
  if v_player_count = 2 then
    update public.rooms set status = 'playing' where code = p_code;
  end if;

  select * into v_room_view from public.rooms_view where code = p_code;
  return v_room_view;
end;
$$;

create or replace function public.submit_answer(p_code text, p_option text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.rooms%rowtype;
  v_correct_option text;
  v_correct boolean;
  v_lives integer;
  v_solved_by uuid[];
  v_everyone_solved boolean;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para responder.';
  end if;

  select * into v_room
  from public.rooms
  where code = p_code
  for update;
  if not found or v_room.status <> 'playing' then
    raise exception 'La partida no está en curso.';
  end if;
  if not exists (
    select 1 from public.room_players
    where room_code = p_code and player_id = auth.uid()
  ) then
    raise exception 'No estás en esta sala.';
  end if;
  if auth.uid() = any(v_room.solved_by) then
    return pg_catalog.jsonb_build_object('kind', 'correct');
  end if;

  select correct_option into v_correct_option
  from public.levels where idx = v_room.current_level;
  v_correct := p_option = v_correct_option;
  insert into public.answers (room_code, player_id, level, option, correct)
  values (p_code, auth.uid(), v_room.current_level, p_option, v_correct);

  if not v_correct then
    v_lives := v_room.lives - 1;
    update public.rooms
    set lives = v_lives, status = case when v_lives = 0 then 'lost' else status end
    where code = p_code;
    return pg_catalog.jsonb_build_object('kind', 'wrong', 'livesLeft', v_lives);
  end if;

  update public.room_players
  set score = score + 50
  where room_code = p_code and player_id = auth.uid();
  v_solved_by := pg_catalog.array_append(v_room.solved_by, auth.uid());
  select pg_catalog.bool_and(player_id = any(v_solved_by)) into v_everyone_solved
  from public.room_players where room_code = p_code;

  if v_everyone_solved then
    if v_room.current_level = 4 then
      update public.rooms
      set solved_by = '{}', status = 'won'
      where code = p_code;
    else
      update public.rooms
      set solved_by = '{}', current_level = current_level + 1
      where code = p_code;
    end if;
  else
    update public.rooms set solved_by = v_solved_by where code = p_code;
  end if;
  return pg_catalog.jsonb_build_object('kind', 'correct');
end;
$$;

revoke all on function public.create_room() from public, anon;
revoke all on function public.join_room(text) from public, anon;
revoke all on function public.submit_answer(text, text) from public, anon;
grant execute on function public.create_room() to authenticated;
grant execute on function public.join_room(text) to authenticated;
grant execute on function public.submit_answer(text, text) to authenticated;

do $$
begin
  if not exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    raise exception 'Supabase Realtime publication supabase_realtime is required.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;
  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_players'
  ) then
    alter publication supabase_realtime add table public.room_players;
  end if;
end;
$$;
