-- Mythiko Chorio EU: Consent-Gated First-Party Analytics & Educational Child Learning Events
-- Target Region: eu-west-3 (Paris)
-- Enforces UK PECR / EU ePrivacy / UK ICO Children's Code:
--   1. `app_analytics_events`: strictly opt-in adult/guest product analytics (never child screens, no PII).
--   2. `child_learning_events`: strictly educational progress telemetry linked to `child_profiles.id`,
--      automatically isolated by family & current linked classroom, cascading on erasure.

create table if not exists public.app_analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  account_role text not null default 'guest' check (account_role in ('guest', 'parent', 'teacher')),
  event_name text not null,
  route text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_app_analytics_events_user_id on public.app_analytics_events(user_id);
create index if not exists idx_app_analytics_events_created_at on public.app_analytics_events(created_at desc);

alter table public.app_analytics_events enable row level security;

drop policy if exists "analytics_anon_guest_insert" on public.app_analytics_events;
create policy "analytics_anon_guest_insert" on public.app_analytics_events
  for insert to anon
  with check (user_id is null and account_role = 'guest');

drop policy if exists "analytics_auth_self_insert" on public.app_analytics_events;
create policy "analytics_auth_self_insert" on public.app_analytics_events
  for insert to authenticated
  with check (user_id = (select auth.uid()) and account_role in ('parent', 'teacher'));

drop policy if exists "analytics_auth_self_read" on public.app_analytics_events;
create policy "analytics_auth_self_read" on public.app_analytics_events
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Educational learning events for authenticated children (School-Linked & Family Mode)
create table if not exists public.child_learning_events (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  event_type text not null check (
    event_type in (
      'word_tapped',
      'story_hotspot',
      'story_chapter',
      'island_step',
      'mini_game_round',
      'village_interaction'
    )
  ),
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_child_learning_events_child_created
  on public.child_learning_events(child_id, created_at desc);
create index if not exists idx_child_learning_events_classroom_created
  on public.child_learning_events(classroom_id, created_at desc);

alter table public.child_learning_events enable row level security;

drop policy if exists "child_learning_events_family_insert" on public.child_learning_events;
create policy "child_learning_events_family_insert" on public.child_learning_events
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_learning_events.child_id
        and f.owner_user_id = (select auth.uid())
    )
  );

-- Visible to the child's parent AND only to the teacher of the child's CURRENT linked classroom
drop policy if exists "child_learning_events_family_and_teacher_read" on public.child_learning_events;
create policy "child_learning_events_family_and_teacher_read" on public.child_learning_events
  for select to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_learning_events.child_id
        and f.owner_user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.child_profiles cp
      join public.classrooms c on c.id = cp.classroom_id
      where cp.id = child_learning_events.child_id
        and c.teacher_user_id = (select auth.uid())
    )
  );
