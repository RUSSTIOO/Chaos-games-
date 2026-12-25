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


-- Quick Match: automatically pair two signed-in players searching the same game.
-- Run this updated setup script in Supabase SQL Editor after the original room setup.
alter table public.chaos_rooms drop constraint if exists chaos_rooms_game_check;
alter table public.chaos_rooms add constraint chaos_rooms_game_check
  check (game in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo','snowball'));

create table if not exists public.chaos_matchmaking_queue (
  ticket_id uuid primary key default gen_random_uuid(),
  game text not null check (game in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo','snowball')),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid references public.chaos_rooms(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting','matched','cancelled')),
  created_at timestamptz not null default now(),
  unique (game, user_id)
);
alter table public.chaos_matchmaking_queue enable row level security;

create or replace function public.find_chaos_match(p_game text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid(); v_ticket public.chaos_matchmaking_queue; v_other public.chaos_matchmaking_queue;
  v_room public.chaos_rooms; v_code text;
begin
  if v_me is null then raise exception 'Sign in first'; end if;
  if p_game not in ('bowling','claw','golf','hoops','kick','prize','snooker','sumo','xo','snowball') then raise exception 'Unsupported game'; end if;
  delete from public.chaos_matchmaking_queue where created_at < now() - interval '10 minutes' and status = 'waiting';
  select * into v_ticket from public.chaos_matchmaking_queue where game=p_game and user_id=v_me for update;
  if found and v_ticket.status='matched' and v_ticket.room_id is not null then
    select * into v_room from public.chaos_rooms where id=v_ticket.room_id;
    return jsonb_build_object('status','matched','ticket_id',v_ticket.ticket_id,'room',to_jsonb(v_room));
  end if;
  if not found then
    insert into public.chaos_matchmaking_queue(game,user_id) values(p_game,v_me)
      on conflict (game,user_id) do update set status='waiting',room_id=null,created_at=now()
      returning * into v_ticket;
  end if;
  select * into v_other from public.chaos_matchmaking_queue
    where game=p_game and status='waiting' and user_id<>v_me
    order by created_at limit 1 for update skip locked;
  if not found then return jsonb_build_object('status','waiting','ticket_id',v_ticket.ticket_id); end if;
  loop
    v_code := lpad(floor(random()*1000000)::int::text,6,'0');
    begin
      insert into public.chaos_rooms(code,game,host_id,guest_id,status)
      values(v_code,p_game,v_other.user_id,v_me,'playing') returning * into v_room;
      exit;
    exception when unique_violation then continue;
    end;
  end loop;
  update public.chaos_matchmaking_queue set status='matched',room_id=v_room.id
    where ticket_id in (v_ticket.ticket_id,v_other.ticket_id);
  return jsonb_build_object('status','matched','ticket_id',v_ticket.ticket_id,'room',to_jsonb(v_room));
end; $$;

create or replace function public.get_chaos_match_status(p_ticket uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ticket public.chaos_matchmaking_queue; v_room public.chaos_rooms;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into v_ticket from public.chaos_matchmaking_queue where ticket_id=p_ticket and user_id=auth.uid();
  if not found then raise exception 'Match search not found'; end if;
  if v_ticket.status='matched' and v_ticket.room_id is not null then
    select * into v_room from public.chaos_rooms where id=v_ticket.room_id;
    return jsonb_build_object('status','matched','ticket_id',v_ticket.ticket_id,'room',to_jsonb(v_room));
  end if;
  return jsonb_build_object('status',v_ticket.status,'ticket_id',v_ticket.ticket_id);
end; $$;

create or replace function public.cancel_chaos_match(p_ticket uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.chaos_matchmaking_queue where ticket_id=p_ticket and user_id=auth.uid() and status='waiting';
  return true;
end; $$;

revoke all on function public.find_chaos_match(text) from public;
revoke all on function public.get_chaos_match_status(uuid) from public;
revoke all on function public.cancel_chaos_match(uuid) from public;
grant execute on function public.find_chaos_match(text) to authenticated;
grant execute on function public.get_chaos_match_status(uuid) to authenticated;
grant execute on function public.cancel_chaos_match(uuid) to authenticated;
