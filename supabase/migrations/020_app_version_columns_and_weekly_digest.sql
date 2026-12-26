-- Mythiko Chorio EU: First-Class `app_version` Columns & Weekly Slack Digest RPC
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- 1. Adds dedicated `app_version` columns + indexes to `app_error_logs`,
--    `app_analytics_events`, and `child_learning_events` so every persisted UI
--    error and telemetry record is directly filterable by deployed build.
-- 2. Updates `report_app_error` (backward-compatible default parameter) and
--    `admin_list_errors` to store and expose `app_version`.
-- 3. Adds `worker_get_weekly_digest()` (service_role ONLY, zero PII) for the
--    Cloudflare Worker Sunday cron digest.

-- 1. Dedicated app_version columns
alter table public.app_error_logs
  add column if not exists app_version text;

create index if not exists idx_app_error_logs_app_version
  on public.app_error_logs (app_version, created_at desc);

update public.app_error_logs
set app_version = nullif(left(trim(context ->> 'appVersion'), 60), '')
where app_version is null
  and context ? 'appVersion';

alter table public.app_analytics_events
  add column if not exists app_version text;

create index if not exists idx_app_analytics_events_app_version
  on public.app_analytics_events (app_version, created_at desc);

alter table public.child_learning_events
  add column if not exists app_version text;

create index if not exists idx_child_learning_events_app_version
  on public.child_learning_events (app_version, created_at desc);

-- 2. Replace 8-arg report_app_error with 9-arg signature (default null for p_app_version)
--    so older cached clients remain compatible without PostgREST overload ambiguity.
drop function if exists public.report_app_error(text, text, text, text, text, text, jsonb, text);

create or replace function public.report_app_error(
  p_action text,
  p_error_message text,
  p_error_code text default null,
  p_severity text default 'error',
  p_route text default null,
  p_user_role text default null,
  p_context jsonb default '{}'::jsonb,
  p_user_agent text default null,
  p_app_version text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text := null;
  v_sev text := case when p_severity in ('warning', 'error', 'critical') then p_severity else 'error' end;
  v_ctx jsonb := coalesce(p_context, '{}'::jsonb);
  v_version text := nullif(
    left(trim(coalesce(p_app_version, v_ctx ->> 'appVersion', '')), 60),
    ''
  );
  v_id uuid;
begin
  if length(trim(coalesce(p_action, ''))) = 0 or length(trim(coalesce(p_error_message, ''))) = 0 then
    return jsonb_build_object('ok', false, 'error', 'Action and error message required.');
  end if;

  if v_uid is not null then
    select lower(trim(u.email)) into v_email
    from auth.users u
    where u.id = v_uid;
  end if;

  insert into public.app_error_logs (
    severity,
    action,
    route,
    user_id,
    user_email,
    user_role,
    error_code,
    error_message,
    app_version,
    context,
    user_agent
  )
  values (
    v_sev,
    left(trim(p_action), 120),
    nullif(left(trim(coalesce(p_route, '')), 200), ''),
    v_uid,
    v_email,
    nullif(left(trim(coalesce(p_user_role, '')), 40), ''),
    nullif(left(trim(coalesce(p_error_code, '')), 80), ''),
    left(trim(p_error_message), 2000),
    v_version,
    v_ctx,
    nullif(left(trim(coalesce(p_user_agent, '')), 300), '')
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

revoke all on function public.report_app_error(text, text, text, text, text, text, jsonb, text, text) from public;
grant execute on function public.report_app_error(text, text, text, text, text, text, jsonb, text, text) to anon, authenticated;

-- 3. Expose first-class appVersion in admin_list_errors
create or replace function public.admin_list_errors(
  p_status text default 'all',
  p_limit integer default 100
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 100), 250));
  v_open_count integer;
  v_errors jsonb;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;

  select count(*)::int into v_open_count
  from public.app_error_logs
  where status = 'open';

  select coalesce(jsonb_agg(row_to_json(e)), '[]'::jsonb)
  into v_errors
  from (
    select
      id as "id",
      severity as "severity",
      action as "action",
      route as "route",
      user_id as "userId",
      user_email as "userEmail",
      user_role as "userRole",
      error_code as "errorCode",
      error_message as "errorMessage",
      app_version as "appVersion",
      context as "context",
      user_agent as "userAgent",
      status as "status",
      resolved_at as "resolvedAt",
      created_at as "createdAt"
    from public.app_error_logs
    where p_status = 'all' or status = p_status
    order by created_at desc
    limit v_limit
  ) e;

  return jsonb_build_object(
    'ok', true,
    'openCount', v_open_count,
    'errors', v_errors
  );
end;
$$;

revoke all on function public.admin_list_errors(text, integer) from public, anon;
grant execute on function public.admin_list_errors(text, integer) to authenticated;

-- 4. Service-role-only aggregate weekly digest RPC (zero PII) for Cloudflare Cron
create or replace function public.worker_get_weekly_digest()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_since timestamptz := v_now - interval '7 days';
  v_total_players integer := 0;
  v_active_players_7d integer := 0;
  v_new_signups_7d integer := 0;
  v_non_returning_7d integer := 0;
  v_games_played_7d integer := 0;
  v_top_game text := null;
  v_top_game_plays integer := 0;
  v_open_errors integer := 0;
  v_new_errors_7d integer := 0;
begin
  with
    activity_points as (
      select gs.child_id, coalesce(gs.completed_at, gs.created_at) as ts
      from public.game_scores gs
      union all
      select cle.child_id, cle.created_at as ts
      from public.child_learning_events cle
      union all
      select clp.child_id, coalesce(clp.updated_at, clp.completed_at) as ts
      from public.child_level_progress clp
      where coalesce(clp.updated_at, clp.completed_at) is not null
      union all
      select ss.child_id, ss.updated_at as ts
      from public.story_sessions ss
      where ss.child_id is not null and ss.updated_at is not null
    ),
    child_stats as (
      select
        cp.id,
        cp.created_at,
        coalesce(max(ap.ts), cp.last_active) as last_active_at,
        count(distinct (ap.ts at time zone 'UTC')::date) as active_days_all
      from public.child_profiles cp
      left join activity_points ap on ap.child_id = cp.id
      where coalesce(cp.is_guest, false) = false
      group by cp.id, cp.created_at, cp.last_active
    )
  select
    count(*)::int,
    count(*) filter (where last_active_at >= v_since)::int,
    count(*) filter (where created_at >= v_since)::int,
    count(*) filter (
      where (active_days_all = 0 and coalesce(last_active_at, created_at) <= v_now - interval '3 days')
         or (active_days_all >= 1 and last_active_at <= v_since)
    )::int
  into
    v_total_players,
    v_active_players_7d,
    v_new_signups_7d,
    v_non_returning_7d
  from child_stats;

  select count(*)::int
  into v_games_played_7d
  from public.game_scores gs
  join public.child_profiles cp on cp.id = gs.child_id
  where coalesce(cp.is_guest, false) = false
    and coalesce(gs.completed_at, gs.created_at) >= v_since;

  select gs.game_type, count(*)::int
  into v_top_game, v_top_game_plays
  from public.game_scores gs
  join public.child_profiles cp on cp.id = gs.child_id
  where coalesce(cp.is_guest, false) = false
    and coalesce(gs.completed_at, gs.created_at) >= v_since
  group by gs.game_type
  order by count(*) desc
  limit 1;

  select
    count(*) filter (where status = 'open')::int,
    count(*) filter (where created_at >= v_since)::int
  into v_open_errors, v_new_errors_7d
  from public.app_error_logs;

  return jsonb_build_object(
    'ok', true,
    'generatedAt', v_now,
    'windowDays', 7,
    'totalPlayers', v_total_players,
    'activePlayers7d', v_active_players_7d,
    'newSignups7d', v_new_signups_7d,
    'nonReturning7d', v_non_returning_7d,
    'gamesPlayed7d', v_games_played_7d,
    'topGame7d', v_top_game,
    'topGamePlays7d', coalesce(v_top_game_plays, 0),
    'openErrors', v_open_errors,
    'newErrors7d', v_new_errors_7d
  );
end;
$$;

revoke all on function public.worker_get_weekly_digest() from public, anon, authenticated;
grant execute on function public.worker_get_weekly_digest() to service_role;
