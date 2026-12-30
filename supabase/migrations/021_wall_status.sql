-- Mythiko Chorio EU: Aggregate Status RPC for the Orama Wall Dashboard
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Adds `worker_get_wall_status()` (service_role ONLY, zero PII). It returns counts and
-- times only: never error messages, emails, IDs, names or full routes, because a route
-- can hold an invite code. Guests are left out, as in `worker_get_weekly_digest()`.
-- Lists run oldest first and end now: 24 hourly counts, or 7 daily counts.

create or replace function public.worker_get_wall_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with
    hours as (
      select n, now() - make_interval(hours => 24 - n) as since,
        now() - make_interval(hours => 23 - n) as until
      from generate_series(0, 23) as n
    ),
    days as (
      select n, now() - make_interval(hours => 24 * (7 - n)) as since,
        now() - make_interval(hours => 24 * (6 - n)) as until
      from generate_series(0, 6) as n
    ),
    players as (
      select id, created_at
      from public.child_profiles
      where not is_guest
    ),
    games as (
      select gs.child_id, coalesce(gs.completed_at, gs.created_at) as ts
      from public.game_scores gs
      join players p on p.id = gs.child_id
      where coalesce(gs.completed_at, gs.created_at) > now() - interval '7 days'
    ),
    stories as (
      select ss.child_id, ss.completed, ss.updated_at as ts
      from public.story_sessions ss
      join players p on p.id = ss.child_id
      where ss.updated_at > now() - interval '7 days'
    ),
    activity as (
      select child_id, ts from games
      union all
      select child_id, ts from stories
      union all
      select cle.child_id, cle.created_at
      from public.child_learning_events cle
      join players p on p.id = cle.child_id
      where cle.created_at > now() - interval '7 days'
      union all
      select clp.child_id, clp.updated_at
      from public.child_level_progress clp
      join players p on p.id = clp.child_id
      where clp.updated_at > now() - interval '7 days'
    ),
    errors as (
      select action, route, created_at as ts
      from public.app_error_logs
      where created_at > now() - interval '7 days'
    )
  select jsonb_build_object(
    'ok', true,
    'generatedAt', now(),
    'gamesByHour', (
      select jsonb_agg((select count(*) from games g where g.ts > h.since and g.ts <= h.until) order by h.n)
      from hours h
    ),
    'games7d', (select count(*) from games where ts <= now()),
    'playersByHour', (
      select jsonb_agg((
        select count(distinct a.child_id) from activity a where a.ts > h.since and a.ts <= h.until
      ) order by h.n)
      from hours h
    ),
    'players24h', (
      select count(distinct child_id) from activity
      where ts > now() - interval '24 hours' and ts <= now()
    ),
    'players7d', (select count(distinct child_id) from activity where ts <= now()),
    'signUpsByDay', (
      select jsonb_agg((
        select count(*) from players p where p.created_at > d.since and p.created_at <= d.until
      ) order by d.n)
      from days d
    ),
    'storiesByDay', (
      select jsonb_agg((
        select count(*) from stories s where s.completed and s.ts > d.since and s.ts <= d.until
      ) order by d.n)
      from days d
    ),
    'openErrors', (select count(*) from public.app_error_logs where status = 'open'),
    'errorsByDay', (
      select jsonb_agg((select count(*) from errors e where e.ts > d.since and e.ts <= d.until) order by d.n)
      from days d
    ),
    'errorTimes', (
      select coalesce(jsonb_agg(recent.ts order by recent.ts), '[]'::jsonb)
      from (
        select ts from errors where ts > now() - interval '24 hours' order by ts desc limit 200
      ) recent
    ),
    'latestError', (
      select jsonb_build_object(
        -- Anyone can report an error, so pass on only what looks like an action name.
        'action', case when e.action ~ '^[A-Za-z][A-Za-z0-9_.:-]{0,59}$' then e.action else 'unknown' end,
        -- The first part of the path only: `/invite/ABC123` becomes `/invite`.
        'route', coalesce(substring(e.route from '^(/[a-z-]{0,30})(?:/|$)'), '/'),
        'at', e.ts
      )
      from errors e
      order by e.ts desc
      limit 1
    )
  );
$$;

revoke all on function public.worker_get_wall_status() from public, anon, authenticated;
grant execute on function public.worker_get_wall_status() to service_role;
