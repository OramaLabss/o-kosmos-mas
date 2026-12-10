-- Family World: Kid Room State Persistence Schema & RLS Policies
-- Hardened per Supabase Security & Postgres Best Practices

create table public.rooms (
  user_id uuid primary key references auth.users(id) on delete cascade,
  kid_name text not null default 'Explorer',
  room_state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Explicit Data API table grants for authenticated users (RLS still enforces row ownership)
grant select, insert, update on table public.rooms to authenticated;

-- Keep updated_at current on every room save (pinned search_path per Supabase security advisor)
create or replace function public.handle_rooms_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create trigger set_rooms_updated_at
  before update on public.rooms
  for each row
  execute function public.handle_rooms_updated_at();

-- Strict Row-Level Security using cached `(select auth.uid())` InitPlan evaluation
alter table public.rooms enable row level security;

create policy "Users can read own room"
  on public.rooms
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own room"
  on public.rooms
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own room"
  on public.rooms
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
