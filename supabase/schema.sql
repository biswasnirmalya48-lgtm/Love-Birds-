-- LoveBirds database schema for Supabase.
-- The user id comes from the Clerk session token: auth.jwt() ->> 'sub'.

create or replace function public.clerk_user_id() returns text
language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '') $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  uid text primary key,
  display_name text not null default 'LoveBirds Member',
  age int not null default 25,
  city text not null default 'Your City',
  profession text not null default 'LoveBirds Member',
  bio text not null default '',
  voice_prompt_title text not null default '',
  voice_transcript text not null default '',
  interests text[] not null default '{}',
  portrait_key text not null default 'member',
  photo_url text not null default '',
  wingman_code text not null unique,
  is_discoverable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sparks (
  id text primary key,
  owner_id text not null,
  participant_ids text[] not null,
  target_id text not null,
  target_name text not null default '',
  target_city text not null default '',
  target_portrait_key text not null default 'member',
  is_community_profile boolean not null default false,
  status text not null default 'active',
  reveal_progress int not null default 10,
  extended_once boolean not null default false,
  expires_at_ms bigint not null,
  created_at_ms bigint not null
);

create table if not exists public.blind_date_rooms (
  id text primary key,
  owner_id text not null,
  participant_ids text[] not null,
  partner_id text not null,
  partner_name text not null default '',
  partner_portrait_key text not null default 'member',
  is_community_profile boolean not null default false,
  spark_id text not null default '',
  status text not null default 'live',
  reveal_level int not null default 10,
  dilemmas_completed int not null default 0,
  message_count int not null default 0,
  created_at_ms bigint not null
);

create table if not exists public.blind_date_messages (
  id text primary key,
  room_id text not null references public.blind_date_rooms (id) on delete cascade,
  author_uid text not null,
  sender_role text not null default 'user',
  sender_name text not null default 'Member',
  text text not null,
  kind text not null default 'chat',
  created_at_ms bigint not null
);

create table if not exists public.wingman_vouches (
  id text primary key,
  author_id text not null,
  author_name text not null default '',
  target_user_id text not null default '',
  target_wingman_code text not null default '',
  relationship text not null default '',
  endorsement_tag text not null default '',
  note text not null default '',
  is_public boolean not null default true,
  created_at_ms bigint not null
);

create index if not exists blind_date_messages_room_idx on public.blind_date_messages (room_id, created_at_ms);
create index if not exists blind_date_rooms_participants_idx on public.blind_date_rooms using gin (participant_ids);
create index if not exists sparks_participants_idx on public.sparks using gin (participant_ids);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.sparks enable row level security;
alter table public.blind_date_rooms enable row level security;
alter table public.blind_date_messages enable row level security;
alter table public.wingman_vouches enable row level security;
alter table public.blind_date_messages replica identity full;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated with check (uid = public.clerk_user_id());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (uid = public.clerk_user_id())
  with check (uid = public.clerk_user_id());

drop policy if exists sparks_select on public.sparks;
create policy sparks_select on public.sparks
  for select to authenticated
  using (public.clerk_user_id() = any (participant_ids));

drop policy if exists sparks_insert on public.sparks;
create policy sparks_insert on public.sparks
  for insert to authenticated
  with check (owner_id = public.clerk_user_id() and public.clerk_user_id() = any (participant_ids));

drop policy if exists sparks_update on public.sparks;
create policy sparks_update on public.sparks
  for update to authenticated
  using (public.clerk_user_id() = any (participant_ids))
  with check (public.clerk_user_id() = any (participant_ids));

drop policy if exists rooms_select on public.blind_date_rooms;
create policy rooms_select on public.blind_date_rooms
  for select to authenticated
  using (public.clerk_user_id() = any (participant_ids));

drop policy if exists rooms_insert on public.blind_date_rooms;
create policy rooms_insert on public.blind_date_rooms
  for insert to authenticated
  with check (owner_id = public.clerk_user_id() and public.clerk_user_id() = any (participant_ids));

drop policy if exists rooms_update on public.blind_date_rooms;
create policy rooms_update on public.blind_date_rooms
  for update to authenticated
  using (public.clerk_user_id() = any (participant_ids))
  with check (public.clerk_user_id() = any (participant_ids));

drop policy if exists messages_select on public.blind_date_messages;
create policy messages_select on public.blind_date_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.blind_date_rooms r
      where r.id = room_id and public.clerk_user_id() = any (r.participant_ids)
    )
  );

drop policy if exists messages_insert on public.blind_date_messages;
create policy messages_insert on public.blind_date_messages
  for insert to authenticated
  with check (
    author_uid = public.clerk_user_id()
    and exists (
      select 1 from public.blind_date_rooms r
      where r.id = room_id and public.clerk_user_id() = any (r.participant_ids)
    )
  );

drop policy if exists vouches_select on public.wingman_vouches;
create policy vouches_select on public.wingman_vouches
  for select to authenticated using (is_public);

drop policy if exists vouches_insert on public.wingman_vouches;
create policy vouches_insert on public.wingman_vouches
  for insert to authenticated with check (author_id = public.clerk_user_id());

drop policy if exists vouches_delete on public.wingman_vouches;
create policy vouches_delete on public.wingman_vouches
  for delete to authenticated using (author_id = public.clerk_user_id());

-- ---------------------------------------------------------------------------
-- Permissions for the authenticated (Clerk) role
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.sparks to authenticated;
grant select, insert, update on public.blind_date_rooms to authenticated;
grant select, insert on public.blind_date_messages to authenticated;
grant select, insert, delete on public.wingman_vouches to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.sparks;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.blind_date_rooms;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.blind_date_messages;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.wingman_vouches;
exception when others then null;
end $$;
