-- PrepArena production schema for Supabase / Postgres.
--
-- This migration is the hosted counterpart to the local SQLite demo schema in
-- `lib/db/schema.ts`. It contains the full relational model, database-level
-- capacity and ownership guards, Row Level Security policies, and the RPCs the
-- app uses for atomic writes.
--
-- Apply with the Supabase CLI:
--   supabase db push
-- or paste into the Supabase SQL editor.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  avatar_url text,
  preferred_exam text not null default 'Other'
    check (preferred_exam in ('JEE', 'NEET', 'UPSC', 'Other')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 60),
  description text not null check (char_length(description) between 10 and 600),
  exam text not null check (exam in ('JEE', 'NEET', 'UPSC', 'Other')),
  subject text not null check (char_length(subject) between 2 and 40),
  preparation_level text not null
    check (preparation_level in ('Beginner', 'Intermediate', 'Advanced')),
  created_by uuid not null references public.profiles (id) on delete cascade,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pod_members (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  unique (pod_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text,
  target_date date,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.goal_completions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (goal_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Indexes and single-owner invariant
-- ---------------------------------------------------------------------------

create unique index if not exists pod_members_one_owner
  on public.pod_members (pod_id) where role = 'owner';
create index if not exists pod_members_user_id_idx on public.pod_members (user_id);
create index if not exists pod_members_pod_id_idx on public.pod_members (pod_id);
create index if not exists messages_pod_created_idx on public.messages (pod_id, created_at);
create index if not exists goals_pod_id_idx on public.goals (pod_id);
create index if not exists goal_completions_goal_id_idx on public.goal_completions (goal_id);
create index if not exists goal_completions_user_id_idx on public.goal_completions (user_id);
create index if not exists pods_exam_idx on public.pods (exam);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_pod_member(
  p_pod_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pod_members pm
    where pm.pod_id = p_pod_id and pm.user_id = p_user_id
  );
$$;

create or replace function public.is_pod_owner(
  p_pod_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pod_members pm
    where pm.pod_id = p_pod_id and pm.user_id = p_user_id and pm.role = 'owner'
  );
$$;

create or replace function public.is_goal_member(
  p_goal_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.goals g
    join public.pod_members pm on pm.pod_id = g.pod_id
    where g.id = p_goal_id and pm.user_id = p_user_id
  );
$$;

-- ---------------------------------------------------------------------------
-- Database-level business rules
-- ---------------------------------------------------------------------------

-- The seventh-member rule is enforced in the database. An advisory lock keyed
-- by the pod id serialises concurrent joins so two requests cannot both take
-- the last seat.
create or replace function public.enforce_pod_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.pod_id::text, 0));

  select count(*) into v_count
  from public.pod_members
  where pod_id = new.pod_id;

  if v_count >= 7 then
    raise exception 'POD_FULL' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- A membership row may only be inserted as owner by the user recorded as the
-- pod creator. Ownership transfer goes through transfer_pod_ownership().
create or replace function public.enforce_pod_owner_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'owner' and not exists (
    select 1 from public.pods where id = new.pod_id and created_by = new.user_id
  ) then
    raise exception 'INVALID_OWNER' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- Owners cannot remove their own membership while the pod still exists. During
-- a pod delete, the parent row is removed first and the cascaded membership
-- deletes then pass this check, so delete_pod() can still remove the pod.
create or replace function public.enforce_owner_cannot_leave()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'owner' and exists (
    select 1 from public.pods where id = old.pod_id
  ) then
    raise exception 'OWNER_CANNOT_LEAVE' using errcode = 'P0001';
  end if;

  return old;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists pods_touch_updated_at on public.pods;
create trigger pods_touch_updated_at
  before update on public.pods
  for each row execute function public.touch_updated_at();

drop trigger if exists pod_members_capacity_guard on public.pod_members;
create trigger pod_members_capacity_guard
  before insert on public.pod_members
  for each row execute function public.enforce_pod_capacity();

drop trigger if exists pod_members_owner_insert_guard on public.pod_members;
create trigger pod_members_owner_insert_guard
  before insert on public.pod_members
  for each row execute function public.enforce_pod_owner_insert();

drop trigger if exists pod_members_owner_leave_guard on public.pod_members;
create trigger pod_members_owner_leave_guard
  before delete on public.pod_members
  for each row execute function public.enforce_owner_cannot_leave();

-- Keep a profile row in sync with Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam text;
begin
  v_exam := case
    when new.raw_user_meta_data ->> 'preferred_exam' in ('JEE', 'NEET', 'UPSC', 'Other')
      then new.raw_user_meta_data ->> 'preferred_exam'
    else 'Other'
  end;

  insert into public.profiles (id, full_name, avatar_url, preferred_exam, is_demo)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'Student'), '@', 1)
    ),
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    v_exam,
    coalesce((new.raw_user_meta_data ->> 'is_demo')::boolean, false)
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        avatar_url = excluded.avatar_url,
        preferred_exam = excluded.preferred_exam,
        is_demo = excluded.is_demo,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Discovery view
--
-- Pod discovery is intentionally public to signed-in students, but the member
-- list itself is private. This view exposes only aggregate counts and a small
-- avatar preview, never the full membership rows.
-- ---------------------------------------------------------------------------

create or replace view public.pod_summaries
with (security_invoker = false)
as
select
  p.id,
  p.name,
  p.description,
  p.exam,
  p.subject,
  p.preparation_level,
  p.created_by,
  p.created_at,
  p.is_demo,
  (select count(*)::int from public.pod_members pm where pm.pod_id = p.id) as member_count,
  (select count(*)::int from public.goals g where g.pod_id = p.id) as goal_count,
  pr.full_name as owner_name,
  pr.avatar_url as owner_avatar_url,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', x.id,
          'full_name', x.full_name,
          'avatar_url', x.avatar_url
        )
        order by x.sort_order, x.joined_at
      )
      from (
        select
          pr2.id,
          pr2.full_name,
          pr2.avatar_url,
          pm2.joined_at,
          case pm2.role when 'owner' then 0 else 1 end as sort_order
        from public.pod_members pm2
        join public.profiles pr2 on pr2.id = pm2.user_id
        where pm2.pod_id = p.id
        order by sort_order, pm2.joined_at
        limit 4
      ) x
    ),
    '[]'::jsonb
  ) as member_preview
from public.pods p
join public.profiles pr on pr.id = p.created_by;

-- ---------------------------------------------------------------------------
-- Atomic RPCs
-- ---------------------------------------------------------------------------

create or replace function public.create_pod(
  p_name text,
  p_description text,
  p_exam text,
  p_subject text,
  p_preparation_level text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pod uuid;
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if char_length(trim(p_name)) not between 3 and 60
     or char_length(trim(p_description)) not between 10 and 600
     or char_length(trim(p_subject)) not between 2 and 40
     or p_exam not in ('JEE', 'NEET', 'UPSC', 'Other')
     or p_preparation_level not in ('Beginner', 'Intermediate', 'Advanced') then
    raise exception 'VALIDATION' using errcode = 'P0001';
  end if;

  insert into public.pods (
    name, description, exam, subject, preparation_level, created_by
  )
  values (
    trim(p_name), trim(p_description), p_exam, trim(p_subject), p_preparation_level, v_user
  )
  returning id into v_pod;

  insert into public.pod_members (pod_id, user_id, role)
  values (v_pod, v_user, 'owner');

  return v_pod;
end;
$$;

create or replace function public.join_pod(p_pod_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_pod_id::text, 0));

  if not exists (select 1 from public.pods where id = p_pod_id) then
    raise exception 'POD_NOT_FOUND' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.pod_members
    where pod_id = p_pod_id and user_id = v_user
  ) then
    raise exception 'ALREADY_MEMBER' using errcode = 'P0001';
  end if;

  select count(*) into v_count from public.pod_members where pod_id = p_pod_id;

  if v_count >= 7 then
    raise exception 'POD_FULL' using errcode = 'P0001';
  end if;

  insert into public.pod_members (pod_id, user_id, role)
  values (p_pod_id, v_user, 'member');
end;
$$;

create or replace function public.leave_pod(p_pod_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_role text;
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select role into v_role
  from public.pod_members
  where pod_id = p_pod_id and user_id = v_user;

  if v_role is null then
    raise exception 'NOT_MEMBER' using errcode = 'P0001';
  end if;

  if v_role = 'owner' then
    raise exception 'OWNER_CANNOT_LEAVE' using errcode = 'P0001';
  end if;

  delete from public.pod_members
  where pod_id = p_pod_id and user_id = v_user;
end;
$$;

create or replace function public.transfer_pod_ownership(
  p_pod_id uuid,
  p_new_owner_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.pod_members
    where pod_id = p_pod_id and user_id = v_user and role = 'owner'
  ) then
    raise exception 'NOT_OWNER' using errcode = 'P0001';
  end if;

  if p_new_owner_id = v_user then
    raise exception 'INVALID_OWNER' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.pod_members
    where pod_id = p_pod_id and user_id = p_new_owner_id
  ) then
    raise exception 'INVALID_OWNER' using errcode = 'P0001';
  end if;

  update public.pod_members
  set role = 'member'
  where pod_id = p_pod_id and user_id = v_user;

  update public.pod_members
  set role = 'owner'
  where pod_id = p_pod_id and user_id = p_new_owner_id;

  update public.pods
  set created_by = p_new_owner_id, updated_at = now()
  where id = p_pod_id;
end;
$$;

create or replace function public.delete_pod(p_pod_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.pod_members
    where pod_id = p_pod_id and user_id = v_user and role = 'owner'
  ) then
    raise exception 'NOT_OWNER' using errcode = 'P0001';
  end if;

  delete from public.pods where id = p_pod_id;
end;
$$;

create or replace function public.create_goal(
  p_pod_id uuid,
  p_title text,
  p_description text default null,
  p_target_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_goal uuid;
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if not public.is_pod_member(p_pod_id, v_user) then
    raise exception 'NOT_MEMBER' using errcode = 'P0001';
  end if;

  if char_length(trim(p_title)) not between 3 and 120 then
    raise exception 'VALIDATION' using errcode = 'P0001';
  end if;

  insert into public.goals (pod_id, title, description, target_date, created_by)
  values (p_pod_id, trim(p_title), nullif(trim(p_description), ''), p_target_date, v_user)
  returning id into v_goal;

  return v_goal;
end;
$$;

create or replace function public.toggle_goal_completion(
  p_goal_id uuid,
  p_completed boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pod uuid;
begin
  if v_user is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select pod_id into v_pod from public.goals where id = p_goal_id;

  if v_pod is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;

  if not public.is_pod_member(v_pod, v_user) then
    raise exception 'NOT_MEMBER' using errcode = 'P0001';
  end if;

  if p_completed then
    insert into public.goal_completions (goal_id, user_id)
    values (p_goal_id, v_user)
    on conflict (goal_id, user_id) do nothing;
  else
    delete from public.goal_completions
    where goal_id = p_goal_id and user_id = v_user;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.pods enable row level security;
alter table public.pod_members enable row level security;
alter table public.messages enable row level security;
alter table public.goals enable row level security;
alter table public.goal_completions enable row level security;

-- Profiles: names, avatars and exam preferences are visible to signed-in
-- students so discovery cards can render. Email lives in auth.users and is
-- never exposed here.
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Pods: discovery is open to signed-in students. Writes go through RPCs, and
-- only an owner can delete their pod directly.
drop policy if exists "pods_select_authenticated" on public.pods;
create policy "pods_select_authenticated"
  on public.pods for select
  to authenticated
  using (true);

drop policy if exists "pods_delete_owner" on public.pods;
create policy "pods_delete_owner"
  on public.pods for delete
  to authenticated
  using (public.is_pod_owner(id));

-- Memberships: only pod members can read the member list. A student may join
-- directly as a member (capacity trigger still applies) or leave their own
-- non-owner membership. Owner changes go through the transfer RPC.
drop policy if exists "pod_members_select_members" on public.pod_members;
create policy "pod_members_select_members"
  on public.pod_members for select
  to authenticated
  using (public.is_pod_member(pod_id));

drop policy if exists "pod_members_insert_self" on public.pod_members;
create policy "pod_members_insert_self"
  on public.pod_members for insert
  to authenticated
  with check (user_id = auth.uid() and role = 'member');

drop policy if exists "pod_members_delete_self" on public.pod_members;
create policy "pod_members_delete_self"
  on public.pod_members for delete
  to authenticated
  using (user_id = auth.uid() and role = 'member');

-- Chat: members only. Sender identity is always the authenticated user.
drop policy if exists "messages_select_members" on public.messages;
create policy "messages_select_members"
  on public.messages for select
  to authenticated
  using (public.is_pod_member(pod_id));

drop policy if exists "messages_insert_members" on public.messages;
create policy "messages_insert_members"
  on public.messages for insert
  to authenticated
  with check (sender_id = auth.uid() and public.is_pod_member(pod_id));

-- Goals: members only. Any member can create a goal, and the creator or pod
-- owner can remove it.
drop policy if exists "goals_select_members" on public.goals;
create policy "goals_select_members"
  on public.goals for select
  to authenticated
  using (public.is_pod_member(pod_id));

drop policy if exists "goals_insert_members" on public.goals;
create policy "goals_insert_members"
  on public.goals for insert
  to authenticated
  with check (created_by = auth.uid() and public.is_pod_member(pod_id));

drop policy if exists "goals_delete_creator_or_owner" on public.goals;
create policy "goals_delete_creator_or_owner"
  on public.goals for delete
  to authenticated
  using (created_by = auth.uid() or public.is_pod_owner(pod_id));

-- Goal completions: members can read and manage only their own completion.
drop policy if exists "goal_completions_select_members" on public.goal_completions;
create policy "goal_completions_select_members"
  on public.goal_completions for select
  to authenticated
  using (public.is_goal_member(goal_id));

drop policy if exists "goal_completions_insert_self" on public.goal_completions;
create policy "goal_completions_insert_self"
  on public.goal_completions for insert
  to authenticated
  with check (user_id = auth.uid() and public.is_goal_member(goal_id));

drop policy if exists "goal_completions_delete_self" on public.goal_completions;
create policy "goal_completions_delete_self"
  on public.goal_completions for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, delete on public.pods to authenticated;
grant select, insert, delete on public.pod_members to authenticated;
grant select, insert on public.messages to authenticated;
grant select, insert, delete on public.goals to authenticated;
grant select, insert, delete on public.goal_completions to authenticated;
grant select on public.pod_summaries to authenticated;

-- The server-only seed script uses Supabase's service_role key. RLS is bypassed
-- by that role, but explicit table privileges are still required when these
-- tables are created by the migration owner.
grant usage on schema public to service_role;
grant all privileges on public.profiles to service_role;
grant all privileges on public.pods to service_role;
grant all privileges on public.pod_members to service_role;
grant all privileges on public.messages to service_role;
grant all privileges on public.goals to service_role;
grant all privileges on public.goal_completions to service_role;
grant select on public.pod_summaries to service_role;

revoke all on function public.create_pod(text, text, text, text, text) from public, anon;
revoke all on function public.join_pod(uuid) from public, anon;
revoke all on function public.leave_pod(uuid) from public, anon;
revoke all on function public.transfer_pod_ownership(uuid, uuid) from public, anon;
revoke all on function public.delete_pod(uuid) from public, anon;
revoke all on function public.create_goal(uuid, text, text, date) from public, anon;
revoke all on function public.toggle_goal_completion(uuid, boolean) from public, anon;

grant execute on function public.create_pod(text, text, text, text, text) to authenticated;
grant execute on function public.join_pod(uuid) to authenticated;
grant execute on function public.leave_pod(uuid) to authenticated;
grant execute on function public.transfer_pod_ownership(uuid, uuid) to authenticated;
grant execute on function public.delete_pod(uuid) to authenticated;
grant execute on function public.create_goal(uuid, text, text, date) to authenticated;
grant execute on function public.toggle_goal_completion(uuid, boolean) to authenticated;
grant execute on function public.is_pod_member(uuid, uuid) to authenticated;
grant execute on function public.is_pod_owner(uuid, uuid) to authenticated;
grant execute on function public.is_goal_member(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter table public.messages replica identity full;
alter table public.goals replica identity full;
alter table public.goal_completions replica identity full;
alter table public.pod_members replica identity full;
alter table public.pods replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.goals;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.goal_completions;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.pod_members;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.pods;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;
