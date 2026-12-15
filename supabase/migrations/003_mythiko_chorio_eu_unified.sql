-- Mythiko Chorio: Unified EU Multi-App Content + Family/School GDPR-K Schema
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Architecture:
--   1. Shared Multi-App Content Catalog (public read where is_published = true)
--      -> stories, story_nodes, vocabulary_words, curriculum_levels
--   2. Multi-App Accounts, EU GDPR-K Families, Classrooms & Analytics (strict RLS)
--      -> app_memberships, families, parent_consents, child_profiles, classrooms,
--         class_level_releases, child_level_progress, game_scores, child_souvenirs,
--         laurel_point_events, class_story_posts, story_sessions, child_rooms,
--         external_system_links

-- Cleanly replace empty legacy prototype tables (verified 0 rows prior to migration)
drop table if exists public.souvenirs cascade;
drop table if exists public.island_progress cascade;
drop table if exists public.game_scores cascade;
drop table if exists public.student_profiles cascade;
drop table if exists public.external_system_links cascade;
drop table if exists public.app_users cascade;

-- Shared updated_at trigger helper (SECURITY INVOKER + pinned search_path)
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

-- ============================================================================
-- DOMAIN A: SHARED MULTI-APP CONTENT CATALOG (Public & Authenticated Read)
-- ============================================================================

create table public.stories (
  id text primary key,
  slug text unique not null,
  series text not null default 'aesop'
    check (series in ('aesop', 'mythology', 'folktales', 'history')),
  audience_tier text not null default 'ages_4_7'
    check (audience_tier in ('ages_4_7', 'ages_8_12', 'teen_adult')),
  title_el text not null,
  title_en text not null,
  cover_image_url text not null,
  duration_seconds integer not null default 270 check (duration_seconds > 0),
  moral_el text not null,
  moral_en text not null,
  moral_audio_url text,
  featured_word_ids text[] not null default '{}',
  is_published boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_stories_audience_published on public.stories(audience_tier, is_published);

create table public.story_nodes (
  id text primary key,
  story_id text not null references public.stories(id) on delete cascade,
  node_key text not null,
  node_type text not null check (node_type in ('intro', 'choice_outcome', 'moral')),
  sort_order integer not null default 1,
  text_el text not null,
  text_en text not null,
  prompt_el text,
  prompt_en text,
  audio_url_el text,
  audio_url_en text,
  choices jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (story_id, node_key)
);
create index idx_story_nodes_story_id on public.story_nodes(story_id);

create table public.vocabulary_words (
  id text primary key,
  word_el text not null,
  word_en text not null,
  phonetic text,
  category text not null default 'word'
    check (category in ('ui', 'word', 'nature', 'mythology', 'home', 'animals')),
  audience_tier text not null default 'ages_4_7'
    check (audience_tier in ('ages_4_7', 'ages_8_12', 'teen_adult')),
  audio_url_el text not null,
  image_url text,
  sfx text default 'pop',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index idx_vocabulary_words_category on public.vocabulary_words(category, audience_tier);

create table public.curriculum_levels (
  id text primary key,
  level_index integer unique not null check (level_index > 0),
  term_number integer not null check (term_number between 1 and 3),
  island_id text not null,
  title_el text not null,
  title_en text not null,
  skill_topic_el text not null,
  skill_topic_en text not null,
  island_name_el text not null,
  island_name_en text not null,
  reward_souvenir_type text,
  reward_gift_label_el text,
  reward_gift_label_en text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- DOMAIN B: MULTI-APP ACCOUNTS, EU GDPR-K FAMILIES, CLASSROOMS & TELEMETRY
-- ============================================================================

create table public.app_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  app_id text not null default 'mythiko_chorio'
    check (app_id in ('mythiko_chorio', 'stories_reader', 'teacher_portal')),
  role text not null check (role in ('parent', 'teacher', 'reader', 'admin')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, app_id, role)
);
create index idx_app_memberships_user_id on public.app_memberships(user_id);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid unique not null references auth.users(id) on delete cascade,
  parent_name text not null default 'Parent',
  parent_pin_hash text,
  daily_limit_minutes integer not null default 45 check (daily_limit_minutes between 0 and 240),
  daily_limit_enabled boolean not null default true,
  bedtime_story_time text not null default '19:30',
  bedtime_mode_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.classrooms (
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
create index idx_classrooms_teacher_user_id on public.classrooms(teacher_user_id);

-- Pseudonymous child profiles (GDPR-K: no child auth accounts, nickname + age band only)
-- Preserves legacy tracking fields: current_island, streak_days, last_active, is_guest, avatar_id
create table public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  display_name text not null,
  age integer not null default 6 check (age between 3 and 14),
  avatar_id text,
  is_guest boolean not null default false,
  greek_wearable text not null default 'laurel_wreath'
    check (greek_wearable in ('laurel_wreath', 'hermes_cap', 'sun_crown', 'aegean_cap')),
  mythic_companion text not null default 'athena_owl'
    check (mythic_companion in ('athena_owl', 'baby_pegasus', 'aegean_dolphin', 'golden_griffin')),
  current_island text not null default 'aegean_harbor',
  star_balance integer not null default 0 check (star_balance >= 0),
  laurel_points integer not null default 0 check (laurel_points >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  daily_minutes_today integer not null default 0 check (daily_minutes_today >= 0),
  last_active timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_child_profiles_family_id on public.child_profiles(family_id);
create index idx_child_profiles_classroom_id on public.child_profiles(classroom_id);

-- EU GDPR Article 8 Verifiable Parental Consent Audit Log
create table public.parent_consents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  child_id uuid references public.child_profiles(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  consent_type text not null
    check (consent_type in ('family_account', 'school_class_link', 'ephemeral_voice')),
  policy_version text not null default 'v1.0',
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index idx_parent_consents_family_id on public.parent_consents(family_id);
create index idx_parent_consents_child_id on public.parent_consents(child_id);
create index idx_parent_consents_classroom_id on public.parent_consents(classroom_id);

-- External School/MIS System Links (preserved from legacy architecture)
create table public.external_system_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete cascade,
  child_id uuid references public.child_profiles(id) on delete cascade,
  system_name text not null,
  external_id text not null,
  linked_by uuid references auth.users(id) on delete set null,
  linked_at timestamptz not null default now(),
  notes text
);
create index idx_external_system_links_user_id on public.external_system_links(user_id);
create index idx_external_system_links_classroom_id on public.external_system_links(classroom_id);
create index idx_external_system_links_child_id on public.external_system_links(child_id);
create index idx_external_system_links_linked_by on public.external_system_links(linked_by);

-- Teacher-Controlled Level Release Gates per Classroom
create table public.class_level_releases (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  level_id text not null references public.curriculum_levels(id) on delete cascade,
  status text not null default 'locked' check (status in ('locked', 'scheduled', 'unlocked')),
  release_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (classroom_id, level_id)
);
create index idx_class_level_releases_classroom_id on public.class_level_releases(classroom_id);
create index idx_class_level_releases_level_id on public.class_level_releases(level_id);

-- Per-Child Island & Level Progress (preserves best_score, times_played, stars_earned)
create table public.child_level_progress (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  island_id text not null,
  level_id text not null references public.curriculum_levels(id) on delete cascade,
  completed boolean not null default false,
  stars_earned integer not null default 0 check (stars_earned between 0 and 3),
  best_score integer check (best_score is null or best_score between 0 and 100),
  times_played integer not null default 1 check (times_played >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (child_id, level_id)
);
create index idx_child_level_progress_child_id on public.child_level_progress(child_id);
create index idx_child_level_progress_level_id on public.child_level_progress(level_id);

-- Granular Game Score Analytics (preserved from legacy game_scores!)
create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  game_type text not null,
  island_id text not null,
  level_id text not null,
  score integer not null check (score between 0 and 100),
  accuracy numeric check (accuracy is null or (accuracy >= 0 and accuracy <= 1)),
  time_spent_secs integer check (time_spent_secs is null or time_spent_secs >= 0),
  hints_used integer not null default 0 check (hints_used >= 0),
  attempts integer not null default 1 check (attempts >= 1),
  device_type text check (device_type is null or device_type in ('phone', 'tablet', 'desktop')),
  details jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_game_scores_child_id on public.game_scores(child_id);
create index idx_game_scores_level_id on public.game_scores(level_id);

-- Island Souvenirs & Open-World Village Gifts (preserved from legacy souvenirs!)
create table public.child_souvenirs (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  island_id text not null,
  souvenir_type text not null,
  label_el text,
  label_en text,
  earned_at timestamptz not null default now(),
  unique (child_id, island_id, souvenir_type)
);
create index idx_child_souvenirs_child_id on public.child_souvenirs(child_id);

-- ClassDojo-Style Positive Laurel Point Events
create table public.laurel_point_events (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete set null,
  skill_name text not null,
  points integer not null default 1 check (points > 0),
  note text,
  created_at timestamptz not null default now()
);
create index idx_laurel_point_events_child_id on public.laurel_point_events(child_id);
create index idx_laurel_point_events_classroom_id on public.laurel_point_events(classroom_id);

-- Home-School Class Story Feed
create table public.class_story_posts (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  author_name text not null,
  message text not null,
  child_id uuid references public.child_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_class_story_posts_classroom_id on public.class_story_posts(classroom_id);
create index idx_class_story_posts_child_id on public.class_story_posts(child_id);

-- Multi-App Story Listening Sessions (supports either child_id in Mythiko Chorio OR user_id in adult reader app!)
create table public.story_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  child_id uuid references public.child_profiles(id) on delete cascade,
  story_id text not null references public.stories(id) on delete cascade,
  last_node_key text,
  last_choice text,
  completed boolean not null default false,
  sleep_timer_minutes integer check (sleep_timer_minutes is null or sleep_timer_minutes between 5 and 60),
  updated_at timestamptz not null default now(),
  check (user_id is not null or child_id is not null)
);
create index idx_story_sessions_user_id on public.story_sessions(user_id);
create index idx_story_sessions_child_id on public.story_sessions(child_id);
create index idx_story_sessions_story_id on public.story_sessions(story_id);

-- Per-Child Open-World 3D Village State
create table public.child_rooms (
  child_id uuid primary key references public.child_profiles(id) on delete cascade,
  room_state jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
create trigger trg_stories_updated_at before update on public.stories
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_app_memberships_updated_at before update on public.app_memberships
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_families_updated_at before update on public.families
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_classrooms_updated_at before update on public.classrooms
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_child_profiles_updated_at before update on public.child_profiles
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_class_level_releases_updated_at before update on public.class_level_releases
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_child_level_progress_updated_at before update on public.child_level_progress
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_story_sessions_updated_at before update on public.story_sessions
  for each row execute function public.mythiko_touch_updated_at();
create trigger trg_child_rooms_updated_at before update on public.child_rooms
  for each row execute function public.mythiko_touch_updated_at();

-- ============================================================================
-- EXPLICIT DATA API GRANTS & ROW-LEVEL SECURITY
-- ============================================================================
grant select on table public.stories to anon, authenticated;
grant select on table public.story_nodes to anon, authenticated;
grant select on table public.vocabulary_words to anon, authenticated;
grant select on table public.curriculum_levels to anon, authenticated;

grant select, insert, update, delete on table public.app_memberships to authenticated;
grant select, insert, update, delete on table public.families to authenticated;
grant select, insert, update, delete on table public.classrooms to authenticated;
grant select, insert, update, delete on table public.child_profiles to authenticated;
grant select, insert, update, delete on table public.parent_consents to authenticated;
grant select, insert, update, delete on table public.external_system_links to authenticated;
grant select, insert, update, delete on table public.class_level_releases to authenticated;
grant select, insert, update, delete on table public.child_level_progress to authenticated;
grant select, insert, update, delete on table public.game_scores to authenticated;
grant select, insert, update, delete on table public.child_souvenirs to authenticated;
grant select, insert, update, delete on table public.laurel_point_events to authenticated;
grant select, insert, update, delete on table public.class_story_posts to authenticated;
grant select, insert, update, delete on table public.story_sessions to authenticated;
grant select, insert, update, delete on table public.child_rooms to authenticated;

alter table public.stories enable row level security;
alter table public.story_nodes enable row level security;
alter table public.vocabulary_words enable row level security;
alter table public.curriculum_levels enable row level security;
alter table public.app_memberships enable row level security;
alter table public.families enable row level security;
alter table public.classrooms enable row level security;
alter table public.child_profiles enable row level security;
alter table public.parent_consents enable row level security;
alter table public.external_system_links enable row level security;
alter table public.class_level_releases enable row level security;
alter table public.child_level_progress enable row level security;
alter table public.game_scores enable row level security;
alter table public.child_souvenirs enable row level security;
alter table public.laurel_point_events enable row level security;
alter table public.class_story_posts enable row level security;
alter table public.story_sessions enable row level security;
alter table public.child_rooms enable row level security;

-- Public Content Catalog Policies (Multi-App Public Read)
create policy "Public read published stories"
  on public.stories for select to anon, authenticated
  using (is_published = true);

create policy "Public read published story nodes"
  on public.story_nodes for select to anon, authenticated
  using (exists (select 1 from public.stories s where s.id = story_nodes.story_id and s.is_published = true));

create policy "Public read published vocabulary"
  on public.vocabulary_words for select to anon, authenticated
  using (is_published = true);

create policy "Public read published curriculum levels"
  on public.curriculum_levels for select to anon, authenticated
  using (is_published = true);

-- App Memberships & Families
create policy "Users manage own app memberships"
  on public.app_memberships for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Parents manage own family"
  on public.families for all to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

create policy "Parents manage own consents"
  on public.parent_consents for all to authenticated
  using (exists (select 1 from public.families f where f.id = parent_consents.family_id and f.owner_user_id = (select auth.uid())))
  with check (exists (select 1 from public.families f where f.id = parent_consents.family_id and f.owner_user_id = (select auth.uid())));

create policy "Users manage own external links"
  on public.external_system_links for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Classrooms: combined SELECT policy (avoids multiple permissive policies warning!) + teacher write policies
create policy "Teachers and linked families read classrooms"
  on public.classrooms for select to authenticated
  using (
    (select auth.uid()) = teacher_user_id
    or exists (
      select 1 from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = classrooms.id and f.owner_user_id = (select auth.uid())
    )
  );

create policy "Teachers insert own classrooms"
  on public.classrooms for insert to authenticated
  with check ((select auth.uid()) = teacher_user_id);

create policy "Teachers update own classrooms"
  on public.classrooms for update to authenticated
  using ((select auth.uid()) = teacher_user_id)
  with check ((select auth.uid()) = teacher_user_id);

create policy "Teachers delete own classrooms"
  on public.classrooms for delete to authenticated
  using ((select auth.uid()) = teacher_user_id);

-- Child Profiles: combined SELECT + family write policies
create policy "Families and linked teachers read child profiles"
  on public.child_profiles for select to authenticated
  using (
    exists (select 1 from public.families f where f.id = child_profiles.family_id and f.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.classrooms c where c.id = child_profiles.classroom_id and c.teacher_user_id = (select auth.uid()))
  );

create policy "Families insert own child profiles"
  on public.child_profiles for insert to authenticated
  with check (exists (select 1 from public.families f where f.id = child_profiles.family_id and f.owner_user_id = (select auth.uid())));

create policy "Families update own child profiles"
  on public.child_profiles for update to authenticated
  using (exists (select 1 from public.families f where f.id = child_profiles.family_id and f.owner_user_id = (select auth.uid())))
  with check (exists (select 1 from public.families f where f.id = child_profiles.family_id and f.owner_user_id = (select auth.uid())));

create policy "Families delete own child profiles"
  on public.child_profiles for delete to authenticated
  using (exists (select 1 from public.families f where f.id = child_profiles.family_id and f.owner_user_id = (select auth.uid())));

-- Class Level Releases: combined SELECT + teacher writes
create policy "Teachers and linked families read level releases"
  on public.class_level_releases for select to authenticated
  using (
    exists (select 1 from public.classrooms c where c.id = class_level_releases.classroom_id and c.teacher_user_id = (select auth.uid()))
    or exists (
      select 1 from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      where cp.classroom_id = class_level_releases.classroom_id and f.owner_user_id = (select auth.uid())
    )
  );

create policy "Teachers insert level releases"
  on public.class_level_releases for insert to authenticated
  with check (exists (select 1 from public.classrooms c where c.id = class_level_releases.classroom_id and c.teacher_user_id = (select auth.uid())));

create policy "Teachers update level releases"
  on public.class_level_releases for update to authenticated
  using (exists (select 1 from public.classrooms c where c.id = class_level_releases.classroom_id and c.teacher_user_id = (select auth.uid())))
  with check (exists (select 1 from public.classrooms c where c.id = class_level_releases.classroom_id and c.teacher_user_id = (select auth.uid())));

create policy "Teachers delete level releases"
  on public.class_level_releases for delete to authenticated
  using (exists (select 1 from public.classrooms c where c.id = class_level_releases.classroom_id and c.teacher_user_id = (select auth.uid())));

-- Child Level Progress, Game Scores, Child Souvenirs: combined SELECT + family writes
create policy "Families and teachers read level progress"
  on public.child_level_progress for select to authenticated
  using (
    exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_level_progress.child_id and f.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where cp.id = child_level_progress.child_id and c.teacher_user_id = (select auth.uid()))
  );

create policy "Families insert level progress"
  on public.child_level_progress for insert to authenticated
  with check (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_level_progress.child_id and f.owner_user_id = (select auth.uid())));

create policy "Families update level progress"
  on public.child_level_progress for update to authenticated
  using (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_level_progress.child_id and f.owner_user_id = (select auth.uid())))
  with check (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_level_progress.child_id and f.owner_user_id = (select auth.uid())));

create policy "Families and teachers read game scores"
  on public.game_scores for select to authenticated
  using (
    exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = game_scores.child_id and f.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where cp.id = game_scores.child_id and c.teacher_user_id = (select auth.uid()))
  );

create policy "Families insert game scores"
  on public.game_scores for insert to authenticated
  with check (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = game_scores.child_id and f.owner_user_id = (select auth.uid())));

create policy "Families and teachers read souvenirs"
  on public.child_souvenirs for select to authenticated
  using (
    exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_souvenirs.child_id and f.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.child_profiles cp join public.classrooms c on c.id = cp.classroom_id where cp.id = child_souvenirs.child_id and c.teacher_user_id = (select auth.uid()))
  );

create policy "Families insert souvenirs"
  on public.child_souvenirs for insert to authenticated
  with check (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_souvenirs.child_id and f.owner_user_id = (select auth.uid())));

-- Laurel Points & Class Story: combined SELECT + teacher writes
create policy "Teachers and families read laurel events"
  on public.laurel_point_events for select to authenticated
  using (
    exists (select 1 from public.classrooms c where c.id = laurel_point_events.classroom_id and c.teacher_user_id = (select auth.uid()))
    or exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = laurel_point_events.child_id and f.owner_user_id = (select auth.uid()))
  );

create policy "Teachers insert laurel events"
  on public.laurel_point_events for insert to authenticated
  with check (exists (select 1 from public.classrooms c where c.id = laurel_point_events.classroom_id and c.teacher_user_id = (select auth.uid())));

create policy "Teachers and linked families read class story"
  on public.class_story_posts for select to authenticated
  using (
    exists (select 1 from public.classrooms c where c.id = class_story_posts.classroom_id and c.teacher_user_id = (select auth.uid()))
    or exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.classroom_id = class_story_posts.classroom_id and f.owner_user_id = (select auth.uid()))
  );

create policy "Teachers insert class story"
  on public.class_story_posts for insert to authenticated
  with check (exists (select 1 from public.classrooms c where c.id = class_story_posts.classroom_id and c.teacher_user_id = (select auth.uid())));

create policy "Teachers delete class story"
  on public.class_story_posts for delete to authenticated
  using (exists (select 1 from public.classrooms c where c.id = class_story_posts.classroom_id and c.teacher_user_id = (select auth.uid())));

-- Story Sessions (supports both adult reader user_id and family child_id) & Child Rooms
create policy "Users and families manage story sessions"
  on public.story_sessions for all to authenticated
  using (
    (user_id is not null and (select auth.uid()) = user_id)
    or (child_id is not null and exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = story_sessions.child_id and f.owner_user_id = (select auth.uid())))
  )
  with check (
    (user_id is not null and (select auth.uid()) = user_id)
    or (child_id is not null and exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = story_sessions.child_id and f.owner_user_id = (select auth.uid())))
  );

create policy "Families manage child rooms"
  on public.child_rooms for all to authenticated
  using (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_rooms.child_id and f.owner_user_id = (select auth.uid())))
  with check (exists (select 1 from public.child_profiles cp join public.families f on f.id = cp.family_id where cp.id = child_rooms.child_id and f.owner_user_id = (select auth.uid())));

-- ============================================================================
-- SECURE GDPR & CLASS-LINKING RPCs
-- ============================================================================

-- Parent-initiated school class linking (verifies family ownership + logs GDPR consent)
create or replace function public.link_child_by_class_code(
  p_child_id uuid,
  p_class_code text,
  p_policy_version text default 'v1.0'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_family_id uuid;
  v_class record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select cp.family_id into v_family_id
  from public.child_profiles cp
  join public.families f on f.id = cp.family_id
  where cp.id = p_child_id and f.owner_user_id = v_uid;

  if v_family_id is null then
    raise exception 'Child profile not found or not owned by caller';
  end if;

  select id, school_name, class_name, teacher_display_name, class_code, active_term
  into v_class
  from public.classrooms
  where upper(class_code) = upper(trim(p_class_code))
  limit 1;

  if v_class.id is null then
    return jsonb_build_object('ok', false, 'error', 'Class code not found');
  end if;

  update public.child_profiles
  set classroom_id = v_class.id
  where id = p_child_id;

  insert into public.parent_consents (family_id, child_id, classroom_id, consent_type, policy_version)
  values (v_family_id, p_child_id, v_class.id, 'school_class_link', coalesce(p_policy_version, 'v1.0'));

  return jsonb_build_object(
    'ok', true,
    'classroom', jsonb_build_object(
      'id', v_class.id,
      'schoolName', v_class.school_name,
      'className', v_class.class_name,
      'teacherDisplayName', v_class.teacher_display_name,
      'classCode', v_class.class_code,
      'activeTerm', v_class.active_term
    )
  );
end;
$$;
revoke all on function public.link_child_by_class_code(uuid, text, text) from public, anon;
grant execute on function public.link_child_by_class_code(uuid, text, text) to authenticated;

-- GDPR Right of Access: Export all family & child data as JSON
create or replace function public.export_family_data()
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_family_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_family_id from public.families where owner_user_id = v_uid;
  if v_family_id is null then
    return jsonb_build_object('exported_at', pg_catalog.now(), 'family', null, 'children', '[]'::jsonb);
  end if;

  return jsonb_build_object(
    'exported_at', pg_catalog.now(),
    'family', (select to_jsonb(f) - 'parent_pin_hash' from public.families f where f.id = v_family_id),
    'consents', coalesce((select jsonb_agg(to_jsonb(pc)) from public.parent_consents pc where pc.family_id = v_family_id), '[]'::jsonb),
    'children', coalesce((select jsonb_agg(to_jsonb(cp)) from public.child_profiles cp where cp.family_id = v_family_id), '[]'::jsonb),
    'level_progress', coalesce((select jsonb_agg(to_jsonb(clp)) from public.child_level_progress clp join public.child_profiles cp on cp.id = clp.child_id where cp.family_id = v_family_id), '[]'::jsonb),
    'game_scores', coalesce((select jsonb_agg(to_jsonb(gs)) from public.game_scores gs join public.child_profiles cp on cp.id = gs.child_id where cp.family_id = v_family_id), '[]'::jsonb),
    'souvenirs', coalesce((select jsonb_agg(to_jsonb(cs)) from public.child_souvenirs cs join public.child_profiles cp on cp.id = cs.child_id where cp.family_id = v_family_id), '[]'::jsonb),
    'story_sessions', coalesce((select jsonb_agg(to_jsonb(ss)) from public.story_sessions ss join public.child_profiles cp on cp.id = ss.child_id where cp.family_id = v_family_id), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.export_family_data() from public, anon;
grant execute on function public.export_family_data() to authenticated;

-- GDPR Right to Erasure: Hard-delete caller's family and cascade all child data
create or replace function public.delete_family_data()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.families where owner_user_id = v_uid;
  return true;
end;
$$;
revoke all on function public.delete_family_data() from public, anon;
grant execute on function public.delete_family_data() to authenticated;

-- ============================================================================
-- SEED SHARED MULTI-APP CONTENT CATALOG (Curriculum, Aesop's Fables, Greek Words)
-- ============================================================================

insert into public.curriculum_levels (
  id, level_index, term_number, island_id, title_el, title_en,
  skill_topic_el, skill_topic_en, island_name_el, island_name_en,
  reward_souvenir_type, reward_gift_label_el, reward_gift_label_en
) values
  ('level-1', 1, 1, 'aegean_harbor', 'Μέτρημα στο Λιμάνι', 'Harbor Counting', 'Αριθμοί 1–10', 'Number Foundations', 'Λιμάνι του Αιγαίου', 'Aegean Harbor', null, null, null),
  ('level-2', 2, 1, 'olive_grove', 'Γράμματα στην Ελιά', 'Olive Grove Letters', 'Ελληνικά Γράμματα', 'Greek Phonics & Sounds', 'Ελαιώνας', 'Olive Grove', null, null, null),
  ('level-3', 3, 1, 'dolphin_cove', 'Αθροίσματα Δελφινιών', 'Dolphin Sums', 'Πρόσθεση & Αφαίρεση', 'Addition & Subtraction', 'Όρμος Δελφινιών', 'Dolphin Cove', null, null, null),
  ('level-4', 4, 2, 'isle_of_crete', 'Λαβύρινθος της Κρήτης', 'Crete Maze', 'Σχήματα & Συμμετρία', 'Shapes & Symmetry', 'Νησί της Κρήτης', 'Isle of Crete', 'amphora_chest', 'Αμφορέας Κρήτης', 'Cycladic Amphora Chest'),
  ('level-5', 5, 2, 'pattern_island', 'Νησί των Μοτίβων', 'Isle of Patterns', 'Μοτίβα & Λέξεις', 'Sequences & Greek Words', 'Νησί των Μοτίβων', 'Pattern Island', 'athena_owl_perch', 'Κουκουβάγια της Αθηνάς', 'Athena Owl Perch'),
  ('level-6', 6, 2, 'delphi_bay', 'Νησί των Κλασμάτων', 'Isle of Fractions', 'Μισά & Τέταρτα', 'Halves & Quarters', 'Κόλπος των Δελφών', 'Delphi Bay', 'baby_pegasus_plush', 'Μικρός Πήγασος', 'Baby Pegasus Plushie'),
  ('level-7', 7, 3, 'olympus_foothills', 'Μετρήσεις στον Όλυμπο', 'Mount Olympus Measures', 'Μήκος & Ώρα', 'Length & Time', 'Πρόποδες Ολύμπου', 'Olympus Foothills', 'helios_sun_crown', 'Στέμμα του Ήλιου', 'Helios Sun Crown'),
  ('level-8', 8, 3, 'ithaca_harbor', 'Ταξίδι στην Ιθάκη', 'Ithaca Odyssey Quest', 'Ιστορίες & Λογική', 'Story Problem Solving', 'Λιμάνι Ιθάκης', 'Ithaca Harbor', 'golden_odyssey_ship', 'Χρυσό Καράβι Οδύσσειας', 'Golden Odyssey Ship')
on conflict (id) do nothing;

insert into public.stories (
  id, slug, series, audience_tier, title_el, title_en, cover_image_url,
  duration_seconds, moral_el, moral_en, moral_audio_url, featured_word_ids, is_published
) values
  ('tortoise-and-hare', 'tortoise-and-hare', 'aesop', 'ages_4_7', 'Η Χελώνα και ο Λαγός', 'The Tortoise & the Hare', '/images/mythiko/fable_tortoise_hare.jpg', 270, 'Η υπομονή και η επιμονή μάς πηγαίνουν πιο μακριά από τη βιασύνη.', 'Steady patience and perseverance carry us farther than rushing.', '/audio/el/stories/tortoise_moral.mp3', array['word_chelona','word_lagos','word_elia','word_feggari'], true),
  ('lion-and-mouse', 'lion-and-mouse', 'aesop', 'ages_4_7', 'Το Λιοντάρι και το Ποντίκι', 'The Lion & the Mouse', '/images/mythiko/fable_lion_mouse.jpg', 300, 'Καμία καλή πράξη, όσο μικρή κι αν είναι, δεν πάει ποτέ χαμένη.', 'No act of kindness, no matter how small, is ever wasted.', '/audio/el/stories/lion_moral.mp3', array['word_liontari','word_pontiki','word_asteri'], true),
  ('fox-and-grapes', 'fox-and-grapes', 'aesop', 'ages_4_7', 'Η Αλεπού και τα Σταφύλια', 'The Fox & the Grapes', '/images/mythiko/fable_fox_grapes.jpg', 240, 'Όταν κάτι είναι δύσκολο, η υπομονή και η περιέργεια κερδίζουν πάντα.', 'When something feels tricky, patience and curiosity always win.', '/audio/el/stories/fox_moral.mp3', array['word_alepou','word_stafylia','word_koukouvagia'], true),
  ('ant-and-grasshopper', 'ant-and-grasshopper', 'aesop', 'ages_4_7', 'Ο Τζίτζικας και το Μυρμήγκι', 'The Ant & the Grasshopper', '/images/mythiko/fable_ant_grasshopper.jpg', 360, 'Υπάρχει καλή ώρα για βοήθεια και όμορφη ώρα για τραγούδι.', 'There is a good time for helpful work and a joyful time for song.', '/audio/el/stories/ant_moral.mp3', array['word_myrmigki','word_tzitzikas','word_elia','word_feggari'], true)
on conflict (id) do nothing;

insert into public.story_nodes (
  id, story_id, node_key, node_type, sort_order, text_el, text_en, prompt_el, prompt_en, audio_url_el, choices
) values
  ('tortoise-intro', 'tortoise-and-hare', 'intro', 'intro', 1, 'Αργά και σταθερά, η μικρή χελώνα έφτασε στο ήσυχο μονοπάτι με τις ελιές...', 'Slow and steady, little Tortoise reached the quiet olive path under the moon...', 'Τι να κάνει η χελώνα στο μονοπάτι;', 'What should Tortoise do at the olive fork?', '/audio/el/stories/tortoise_intro.mp3', '[{"id":"walk-slowly","labelEl":"Συνέχισε αργά","label":"Keep Walking Slowly","tone":"gold","outcomeTextEl":"Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια, πέρασε τον λαγό που κοιμόταν, και έφτασε στο λιμάνι με ένα ζεστό χαμόγελο.","outcomeText":"Step by calm step, Tortoise followed the golden lanterns past the sleeping Hare and reached the harbor smiling.","audioId":"story_tortoise_choice_a"},{"id":"rest-olive","labelEl":"Ξεκουράσου στην ελιά","label":"Rest by the Olive Tree","tone":"cobalt","outcomeTextEl":"Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά, άκουσε τα τριζόνια της νύχτας, και συνέχισε ήρεμα μέχρι τον τερματισμό.","outcomeText":"Tortoise took a deep breath beneath the silver olive tree, listened to night crickets, and walked calmly to the finish.","audioId":"story_tortoise_choice_b"}]'::jsonb),
  ('lion-intro', 'lion-and-mouse', 'intro', 'intro', 1, 'Ένα μικρό ποντίκι άκουσε έναν απαλό στεναγμό στο ήσυχο λιβάδι του Αιγαίου...', 'Little Mouse heard a soft sigh echoing across the quiet Aegean meadow...', 'Πώς να βοηθήσει το ποντίκι το λιοντάρι;', 'How should little Mouse help the Lion?', '/audio/el/stories/lion_intro.mp3', '[{"id":"nibble-rope","labelEl":"Κόψε τους κόμπους","label":"Nibble the Tangled Net","tone":"gold","outcomeTextEl":"Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους, μέχρι που το ευγνώμον λιοντάρι στάθηκε ελεύθερο κάτω από τα αστέρια.","outcomeText":"With patient tiny nibbles, Mouse freed one knot after another until Lion stood free beneath the stars.","audioId":"story_lion_choice_a"},{"id":"sing-calm","labelEl":"Ψιθύρισε γλυκά","label":"Whisper a Calm Plan","tone":"cobalt","outcomeTextEl":"Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι μαζί κατάφεραν να λύσουν το σχοινί με αγάπη.","outcomeText":"Mouse whispered calmly so Lion stayed still, and together they untied the rope with kindness.","audioId":"story_lion_choice_b"}]'::jsonb),
  ('fox-intro', 'fox-and-grapes', 'intro', 'intro', 1, 'Γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια κυκλαδίτικη κληματαριά...', 'Sweet purple grapes shimmered high on a Cycladic garden trellis...', 'Τι να δοκιμάσει η αλεπού;', 'What should curious Fox try next?', '/audio/el/stories/fox_intro.mp3', '[{"id":"ask-friend","labelEl":"Ρώτα την κουκουβάγια","label":"Ask Owl for Advice","tone":"gold","outcomeTextEl":"Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά, κι έτσι η αλεπού χαμογέλασε και βρήκε γλυκά σύκα.","outcomeText":"Athena’s wise Owl reminded Fox the lower vine would ripen tomorrow, so Fox smiled and found sweet figs nearby.","audioId":"story_fox_choice_a"},{"id":"look-closer","labelEl":"Εξερεύνησε τον κήπο","label":"Explore the Garden","tone":"cobalt","outcomeTextEl":"Αντί να γκρινιάξει, η αλεπού εξερεύνησε τον κήπο και ανακάλυψε ώριμα σταφύλια πάνω στο απαλό τριφύλλι.","outcomeText":"Instead of grumbling, Fox explored the garden wall and discovered sweet grapes resting in soft clover.","audioId":"story_fox_choice_b"}]'::jsonb),
  ('ant-intro', 'ant-and-grasshopper', 'intro', 'intro', 1, 'Κάτω από το μισοφέγγαρο, ο τζίτζικας κούρδισε τη μικρή του λύρα δίπλα στο μυρμήγκι...', 'Under a crescent moon, Grasshopper tuned his little wooden lyre beside helpful Ant...', 'Πώς να περάσουν το βράδυ τους;', 'How should Ant and Grasshopper spend the evening?', '/audio/el/stories/ant_intro.mp3', '[{"id":"share-harvest","labelEl":"Βοήθησε και τραγούδησε","label":"Gather Together, Then Sing","tone":"gold","outcomeTextEl":"Ο τζίτζικας βοήθησε να μεταφέρουν δύο καρπούς ελιάς, και μετά το μυρμήγκι χειροκρότησε το γλυκό του νανούρισμα.","outcomeText":"Grasshopper helped carry two olives to the cozy pantry, and Ant clapped along to his gentle lullaby.","audioId":"story_ant_choice_a"},{"id":"play-lullaby","labelEl":"Παίξε νανούρισμα","label":"Play a Soft Lullaby","tone":"cobalt","outcomeTextEl":"Ο τζίτζικας υποσχέθηκε να βοηθήσει το πρωί και έπαιξε μια απαλή μελωδία που κοίμισε όλο το λιβάδι.","outcomeText":"Grasshopper promised to help at sunrise and played a soothing Aegean melody that helped the meadow rest.","audioId":"story_ant_choice_b"}]'::jsonb)
on conflict (id) do nothing;

insert into public.vocabulary_words (id, word_el, word_en, phonetic, category, audience_tier, audio_url_el, sfx) values
  ('word_delfini', 'Δελφίνι', 'Dolphin', 'thel-FEE-nee', 'animals', 'ages_4_7', '/audio/el/words/delfini.mp3', 'splash'),
  ('word_koukouvagia', 'Κουκουβάγια', 'Owl', 'koo-koo-VAH-ya', 'mythology', 'ages_4_7', '/audio/el/words/koukouvagia.mp3', 'owl'),
  ('word_pigasos', 'Πήγασος', 'Pegasus', 'PEE-ga-sos', 'mythology', 'ages_4_7', '/audio/el/words/pigasos.mp3', 'sparkle'),
  ('word_elia', 'Ελιά', 'Olive Tree', 'eh-LYAH', 'nature', 'ages_4_7', '/audio/el/words/elia.mp3', 'pop'),
  ('word_ilios', 'Ήλιος', 'Sun', 'EE-lyos', 'nature', 'ages_4_7', '/audio/el/words/ilios.mp3', 'sparkle'),
  ('word_thalassa', 'Θάλασσα', 'Sea', 'THAH-la-sa', 'nature', 'ages_4_7', '/audio/el/words/thalassa.mp3', 'splash'),
  ('word_karavi', 'Καράβι', 'Ship', 'ka-RAH-vee', 'nature', 'ages_4_7', '/audio/el/words/karavi.mp3', 'splash'),
  ('word_spiti', 'Σπίτι', 'House', 'SPEE-tee', 'home', 'ages_4_7', '/audio/el/words/spiti.mp3', 'pop'),
  ('word_feggari', 'Φεγγάρι', 'Moon', 'feng-GAH-ree', 'nature', 'ages_4_7', '/audio/el/words/feggari.mp3', 'sparkle'),
  ('word_asteri', 'Αστέρι', 'Star', 'a-STEH-ree', 'nature', 'ages_4_7', '/audio/el/words/asteri.mp3', 'sparkle'),
  ('word_stefani', 'Δάφνινο στεφάνι', 'Laurel Wreath', 'THAF-nee-no ste-FAH-nee', 'mythology', 'ages_4_7', '/audio/el/words/stefani.mp3', 'sparkle'),
  ('word_amforeas', 'Αμφορέας', 'Amphora', 'am-fo-REH-as', 'home', 'ages_4_7', '/audio/el/words/amforeas.mp3', 'pop'),
  ('word_kanapes', 'Καναπές', 'Sofa', 'ka-na-PES', 'home', 'ages_4_7', '/audio/el/words/kanapes.mp3', 'pop'),
  ('word_chali', 'Χαλί', 'Rug', 'ha-LEE', 'home', 'ages_4_7', '/audio/el/words/chali.mp3', 'pop'),
  ('word_parathyro', 'Παράθυρο', 'Window', 'pa-RAH-thee-ro', 'home', 'ages_4_7', '/audio/el/words/parathyro.mp3', 'pop'),
  ('word_kouzina', 'Κουζίνα', 'Kitchen', 'koo-ZEE-na', 'home', 'ages_4_7', '/audio/el/words/kouzina.mp3', 'pop'),
  ('word_chelona', 'Χελώνα', 'Tortoise', 'he-LO-na', 'animals', 'ages_4_7', '/audio/el/words/chelona.mp3', 'pop'),
  ('word_lagos', 'Λαγός', 'Hare', 'la-GOS', 'animals', 'ages_4_7', '/audio/el/words/lagos.mp3', 'pop'),
  ('word_liontari', 'Λιοντάρι', 'Lion', 'lyon-DAH-ree', 'animals', 'ages_4_7', '/audio/el/words/liontari.mp3', 'pop'),
  ('word_pontiki', 'Ποντίκι', 'Mouse', 'pon-DEE-kee', 'animals', 'ages_4_7', '/audio/el/words/pontiki.mp3', 'pop'),
  ('word_alepou', 'Αλεπού', 'Fox', 'a-le-POO', 'animals', 'ages_4_7', '/audio/el/words/alepou.mp3', 'pop'),
  ('word_stafylia', 'Σταφύλια', 'Grapes', 'sta-FEE-lya', 'nature', 'ages_4_7', '/audio/el/words/stafylia.mp3', 'pop'),
  ('word_myrmigki', 'Μυρμήγκι', 'Ant', 'meer-MEEN-gee', 'animals', 'ages_4_7', '/audio/el/words/myrmigki.mp3', 'pop'),
  ('word_tzitzikas', 'Τζίτζικας', 'Grasshopper', 'DZEE-dzee-kas', 'animals', 'ages_4_7', '/audio/el/words/tzitzikas.mp3', 'pop')
on conflict (id) do nothing;
