-- Mythiko Chorio: Multi-Profile Educational Platform Schema & RLS Policies
-- Additive migration preserving existing public.rooms while adding Families,
-- Child Profiles, Teacher Classrooms, Controlled Level Release, Laurel Points,
-- Class Story, Story Time sessions, and per-child Open-World rooms.

-- Shared updated_at trigger function (SECURITY INVOKER + pinned search_path)
create or replace function public.mythiko_touch_updated_at()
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

-- 1. Families (Parent account root)
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid unique not null references auth.users(id) on delete cascade,
  parent_name text not null default 'Parent',
  parent_pin_hash text,
  daily_limit_minutes integer not null default 45 check (daily_limit_minutes between 0 and 240),
  bedtime_story_time text not null default '19:30',
  bedtime_mode_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Classrooms (Teacher-managed classes with parent link code)
create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_user_id uuid not null references auth.users(id) on delete cascade,
  school_name text not null,
  class_name text not null,
  teacher_display_name text not null,
  class_code text unique not null,
  active_term integer not null default 1 check (active_term between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_classrooms_teacher_user_id on public.classrooms(teacher_user_id);

-- 3. Child Profiles (Shared-device family profiles; nullable classroom_id switches between Family & School mode)
create table if not exists public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  display_name text not null,
  age integer not null default 6 check (age between 3 and 14),
  greek_wearable text not null default 'laurel_wreath'
    check (greek_wearable in ('laurel_wreath', 'hermes_cap', 'sun_crown', 'aegean_cap')),
  mythic_companion text not null default 'athena_owl'
    check (mythic_companion in ('athena_owl', 'baby_pegasus', 'aegean_dolphin', 'golden_griffin')),
  star_balance integer not null default 0 check (star_balance >= 0),
  laurel_points integer not null default 0 check (laurel_points >= 0),
  daily_minutes_today integer not null default 0 check (daily_minutes_today >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_child_profiles_family_id on public.child_profiles(family_id);
create index if not exists idx_child_profiles_classroom_id on public.child_profiles(classroom_id);

-- 4. Curriculum Levels Catalog (Odyssey Map islands)
create table if not exists public.curriculum_levels (
  id text primary key,
  level_index integer unique not null check (level_index > 0),
  term_number integer not null check (term_number between 1 and 3),
  title text not null,
  skill_topic text not null,
  island_name text not null,
  reward_gift_label text,
  created_at timestamptz not null default now()
);

insert into public.curriculum_levels (id, level_index, term_number, title, skill_topic, island_name, reward_gift_label)
values
  ('level-1', 1, 1, 'Harbor Counting', 'Number Foundations', 'Aegean Harbor', null),
  ('level-2', 2, 1, 'Olive Grove Letters', 'Phonics & Sounds', 'Olive Grove', null),
  ('level-3', 3, 1, 'Dolphin Sums', 'Addition & Subtraction', 'Dolphin Cove', null),
  ('level-4', 4, 2, 'Crete Maze', 'Shapes & Symmetry', 'Isle of Crete', 'Cycladic Amphora Chest'),
  ('level-5', 5, 2, 'Isle of Patterns', 'Sequences & Logic', 'Pattern Island', 'Athena Owl Perch'),
  ('level-6', 6, 2, 'Isle of Fractions', 'Halves & Quarters', 'Delphi Bay', 'Baby Pegasus Plushie'),
  ('level-7', 7, 3, 'Mount Olympus Measures', 'Length & Time', 'Olympus Foothills', 'Helios Sun Crown'),
  ('level-8', 8, 3, 'Ithaca Odyssey Quest', 'Story Problem Solving', 'Ithaca Harbor', 'Golden Odyssey Ship')
on conflict (id) do nothing;

-- 5. Teacher-Controlled Level Releases per Classroom
create table if not exists public.class_level_releases (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  level_id text not null references public.curriculum_levels(id) on delete cascade,
  status text not null default 'locked' check (status in ('locked', 'scheduled', 'unlocked')),
  release_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (classroom_id, level_id)
);
create index if not exists idx_class_level_releases_classroom_id on public.class_level_releases(classroom_id);
create index if not exists idx_class_level_releases_level_id on public.class_level_releases(level_id);

-- 6. Child Level Progress
create table if not exists public.child_level_progress (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  level_id text not null references public.curriculum_levels(id) on delete cascade,
  completed boolean not null default false,
  stars_earned integer not null default 0 check (stars_earned between 0 and 3),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (child_id, level_id)
);
create index if not exists idx_child_level_progress_child_id on public.child_level_progress(child_id);
create index if not exists idx_child_level_progress_level_id on public.child_level_progress(level_id);

-- 7. Laurel Point Events (ClassDojo-style positive skill reinforcement)
create table if not exists public.laurel_point_events (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  skill_name text not null,
  points integer not null default 1 check (points > 0),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_laurel_point_events_child_id on public.laurel_point_events(child_id);
create index if not exists idx_laurel_point_events_classroom_id on public.laurel_point_events(classroom_id);

-- 8. Class Story Posts (Home-school feed)
create table if not exists public.class_story_posts (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  author_name text not null,
  message text not null,
  child_id uuid references public.child_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_class_story_posts_classroom_id on public.class_story_posts(classroom_id);
create index if not exists idx_class_story_posts_child_id on public.class_story_posts(child_id);

-- 9. Story Time Sessions (Aesop's Fables bedtime listening)
create table if not exists public.story_sessions (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  fable_id text not null,
  last_choice text,
  completed boolean not null default false,
  sleep_timer_minutes integer check (sleep_timer_minutes is null or sleep_timer_minutes between 5 and 60),
  updated_at timestamptz not null default now()
);
create index if not exists idx_story_sessions_child_id on public.story_sessions(child_id);

-- 10. Per-Child Open-World 3D Playroom State
create table if not exists public.child_rooms (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  room_state jsonb not null,
  updated_at timestamptz not null default now()
);

-- Updated-at triggers
drop trigger if exists trg_families_updated_at on public.families;
create trigger trg_families_updated_at before update on public.families
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_classrooms_updated_at on public.classrooms;
create trigger trg_classrooms_updated_at before update on public.classrooms
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_child_profiles_updated_at on public.child_profiles;
create trigger trg_child_profiles_updated_at before update on public.child_profiles
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_class_level_releases_updated_at on public.class_level_releases;
create trigger trg_class_level_releases_updated_at before update on public.class_level_releases
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_child_level_progress_updated_at on public.child_level_progress;
create trigger trg_child_level_progress_updated_at before update on public.child_level_progress
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_story_sessions_updated_at on public.story_sessions;
create trigger trg_story_sessions_updated_at before update on public.story_sessions
  for each row execute function public.mythiko_touch_updated_at();

drop trigger if exists trg_child_rooms_updated_at on public.child_rooms;
create trigger trg_child_rooms_updated_at before update on public.child_rooms
  for each row execute function public.mythiko_touch_updated_at();

-- Explicit Data API table grants
grant select on table public.curriculum_levels to anon, authenticated;
grant select, insert, update, delete on table public.families to authenticated;
grant select, insert, update, delete on table public.classrooms to authenticated;
grant select, insert, update, delete on table public.child_profiles to authenticated;
grant select, insert, update, delete on table public.class_level_releases to authenticated;
grant select, insert, update, delete on table public.child_level_progress to authenticated;
grant select, insert, update, delete on table public.laurel_point_events to authenticated;
grant select, insert, update, delete on table public.class_story_posts to authenticated;
grant select, insert, update, delete on table public.story_sessions to authenticated;
grant select, insert, update, delete on table public.child_rooms to authenticated;

-- Enable RLS on every table
alter table public.families enable row level security;
alter table public.classrooms enable row level security;
alter table public.child_profiles enable row level security;
alter table public.curriculum_levels enable row level security;
alter table public.class_level_releases enable row level security;
alter table public.child_level_progress enable row level security;
alter table public.laurel_point_events enable row level security;
alter table public.class_story_posts enable row level security;
alter table public.story_sessions enable row level security;
alter table public.child_rooms enable row level security;

-- RLS Policies: curriculum_levels (public read-only catalog)
drop policy if exists "Anyone can read curriculum levels" on public.curriculum_levels;
create policy "Anyone can read curriculum levels"
  on public.curriculum_levels for select
  to anon, authenticated
  using (true);

-- RLS Policies: families (owner only)
drop policy if exists "Parents manage own family" on public.families;
create policy "Parents manage own family"
  on public.families for all
  to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

-- RLS Policies: classrooms (teacher manages own; linked families can read)
drop policy if exists "Teachers manage own classrooms" on public.classrooms;
create policy "Teachers manage own classrooms"
  on public.classrooms for all
  to authenticated
  using ((select auth.uid()) = teacher_user_id)
  with check ((select auth.uid()) = teacher_user_id);

drop policy if exists "Families read linked classrooms" on public.classrooms;
create policy "Families read linked classrooms"
  on public.classrooms for select
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = classrooms.id
        and f.owner_user_id = (select auth.uid())
    )
  );

-- RLS Policies: child_profiles (family owns; linked teacher can read)
drop policy if exists "Families manage own child profiles" on public.child_profiles;
create policy "Families manage own child profiles"
  on public.child_profiles for all
  to authenticated
  using (
    exists (
      select 1 from public.families f
      where f.id = child_profiles.family_id
        and f.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.families f
      where f.id = child_profiles.family_id
        and f.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers read classroom students" on public.child_profiles;
create policy "Teachers read classroom students"
  on public.child_profiles for select
  to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = child_profiles.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

-- RLS Policies: class_level_releases (teacher manages; linked families read)
drop policy if exists "Teachers manage classroom level releases" on public.class_level_releases;
create policy "Teachers manage classroom level releases"
  on public.class_level_releases for all
  to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = class_level_releases.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.classrooms c
      where c.id = class_level_releases.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

drop policy if exists "Families read linked classroom releases" on public.class_level_releases;
create policy "Families read linked classroom releases"
  on public.class_level_releases for select
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = class_level_releases.classroom_id
        and f.owner_user_id = (select auth.uid())
    )
  );

-- RLS Policies: child_level_progress (family manages; linked teacher reads)
drop policy if exists "Families manage child level progress" on public.child_level_progress;
create policy "Families manage child level progress"
  on public.child_level_progress for all
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_level_progress.child_id
        and f.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_level_progress.child_id
        and f.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists "Teachers read student progress" on public.child_level_progress;
create policy "Teachers read student progress"
  on public.child_level_progress for select
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.classrooms c on c.id = cp.classroom_id
      where cp.id = child_level_progress.child_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

-- RLS Policies: laurel_point_events (teacher creates/reads for class; family reads for own children)
drop policy if exists "Teachers manage classroom laurel events" on public.laurel_point_events;
create policy "Teachers manage classroom laurel events"
  on public.laurel_point_events for all
  to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = laurel_point_events.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.classrooms c
      where c.id = laurel_point_events.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

drop policy if exists "Families read own child laurel events" on public.laurel_point_events;
create policy "Families read own child laurel events"
  on public.laurel_point_events for select
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = laurel_point_events.child_id
        and f.owner_user_id = (select auth.uid())
    )
  );

-- RLS Policies: class_story_posts (teacher manages for class; linked families read)
drop policy if exists "Teachers manage class story posts" on public.class_story_posts;
create policy "Teachers manage class story posts"
  on public.class_story_posts for all
  to authenticated
  using (
    exists (
      select 1 from public.classrooms c
      where c.id = class_story_posts.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.classrooms c
      where c.id = class_story_posts.classroom_id
        and c.teacher_user_id = (select auth.uid())
    )
  );

drop policy if exists "Families read linked class story posts" on public.class_story_posts;
create policy "Families read linked class story posts"
  on public.class_story_posts for select
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = class_story_posts.classroom_id
        and f.owner_user_id = (select auth.uid())
    )
  );

-- RLS Policies: story_sessions & child_rooms (family owns)
drop policy if exists "Families manage story sessions" on public.story_sessions;
create policy "Families manage story sessions"
  on public.story_sessions for all
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = story_sessions.child_id
        and f.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = story_sessions.child_id
        and f.owner_user_id = (select auth.uid())
    )
  );

drop policy if exists "Families manage child rooms" on public.child_rooms;
create policy "Families manage child rooms"
  on public.child_rooms for all
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_rooms.child_id
        and f.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.id = child_rooms.child_id
        and f.owner_user_id = (select auth.uid())
    )
  );
