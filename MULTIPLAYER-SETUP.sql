-- Chaos Arcade: shared online-room lobby for all nine games.
-- Run this once in Supabase SQL Editor.
-- This creates rooms and enables Realtime presence/broadcast transport.
-- Game-specific state and move validation must still be implemented per game.

create table if not exists public.chaos_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  game text not null check (game in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo')),
  host_id uuid not null references auth.users(id) on delete cascade,
  guest_id uuid references auth.users(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.chaos_rooms enable row level security;

grant select on public.chaos_rooms to authenticated;

drop policy if exists "Room members can view chaos rooms" on public.chaos_rooms;
create policy "Room members can view chaos rooms"
on public.chaos_rooms for select to authenticated
using (auth.uid() = host_id or auth.uid() = guest_id);

create or replace function public.create_chaos_room(p_game text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_room public.chaos_rooms;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_game not in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo') then
    raise exception 'Unsupported game';
  end if;
  loop
    v_code := lpad(floor(random() * 1000000)::int::text, 6, '0');
    begin
      insert into public.chaos_rooms(code, game, host_id)
      values (v_code, p_game, auth.uid())
      returning * into v_room;
      exit;
    exception when unique_violation then
      continue;
    end;
  end loop;
  return to_jsonb(v_room);
end;
$$;

create or replace function public.join_chaos_room(p_game text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room public.chaos_rooms;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into v_room
  from public.chaos_rooms
  where code = trim(p_code) and game = p_game
  for update;
  if not found then raise exception 'Room not found for this game'; end if;
  if v_room.host_id = auth.uid() or v_room.guest_id = auth.uid() then
    return to_jsonb(v_room);
  end if;
  if v_room.status <> 'waiting' or v_room.guest_id is not null then
    raise exception 'Room is not available';
  end if;
  update public.chaos_rooms
  set guest_id = auth.uid(), status = 'playing', updated_at = now()
  where id = v_room.id
  returning * into v_room;
  return to_jsonb(v_room);
end;
$$;

revoke all on function public.create_chaos_room(text) from public;
revoke all on function public.join_chaos_room(text, text) from public;
grant execute on function public.create_chaos_room(text) to authenticated;
grant execute on function public.join_chaos_room(text, text) to authenticated;

-- Add room rows to Realtime so room membership changes can be observed.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chaos_rooms'
  ) then
    alter publication supabase_realtime add table public.chaos_rooms;
  end if;
end
$$;

-- Keep Snowball valid as a private-room game.
alter table public.chaos_rooms drop constraint if exists chaos_rooms_game_check;
alter table public.chaos_rooms add constraint chaos_rooms_game_check
  check (game in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo','snowball'));

-- Remove the retired Quick Match backend objects if they were installed earlier.
drop function if exists public.find_chaos_match(text);
drop function if exists public.get_chaos_match_status(uuid);
drop function if exists public.cancel_chaos_match(uuid);
drop table if exists public.chaos_matchmaking_queue;
