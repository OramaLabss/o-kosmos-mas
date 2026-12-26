-- Mythiko Chorio EU: Platform Admin Activity, Play Frequency & Retention Analytics
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Exposes a single admin-only SECURITY DEFINER RPC (`admin_get_activity_retention`)
-- computing active players (today / 7d / 30d), play frequency distribution,
-- mini-game popularity, and non-returning / dropped-off player cohorts.

create index if not exists idx_game_scores_child_completed
  on public.game_scores (child_id, completed_at desc);

create index if not exists idx_game_scores_completed_at
  on public.game_scores (completed_at desc);

create index if not exists idx_child_learning_events_created_at
  on public.child_learning_events (created_at desc);

create or replace function public.admin_get_activity_retention(
  p_window_days integer default 30
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window integer := greatest(7, least(coalesce(p_window_days, 30), 365));
  v_now timestamptz := now();
  v_since timestamptz := v_now - make_interval(days => v_window);
  v_summary jsonb;
  v_game_breakdown jsonb;
  v_frequency_buckets jsonb;
  v_non_returning jsonb;
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;

  with
    activity_points as (
      select
        gs.child_id,
        coalesce(gs.completed_at, gs.created_at) as ts,
        'mini_game'::text as source_type,
        gs.game_type as target_label
      from public.game_scores gs
      union all
      select
        cle.child_id,
        cle.created_at as ts,
        cle.event_type as source_type,
        cle.target_id as target_label
      from public.child_learning_events cle
      union all
      select
        clp.child_id,
        coalesce(clp.updated_at, clp.completed_at) as ts,
        'island_level'::text as source_type,
        clp.level_id as target_label
      from public.child_level_progress clp
      where coalesce(clp.updated_at, clp.completed_at) is not null
      union all
      select
        ss.child_id,
        ss.updated_at as ts,
        'story'::text as source_type,
        ss.story_id as target_label
      from public.story_sessions ss
      where ss.child_id is not null and ss.updated_at is not null
    ),
    last_activity as (
      select distinct on (ap.child_id)
        ap.child_id,
        ap.ts as last_event_at,
        ap.source_type as last_activity_type,
        ap.target_label as last_activity_target
      from activity_points ap
      order by ap.child_id, ap.ts desc
    ),
    child_agg as (
      select
        cp.id as child_id,
        cp.display_name as child_name,
        cp.created_at as signed_up_at,
        coalesce(la.last_event_at, cp.last_active) as last_active_at,
        la.last_activity_type,
        la.last_activity_target,
        f.parent_name,
        lower(trim(u.email)) as parent_email,
        coalesce(s.name, c.school_name) as school_name,
        count(distinct (ap.ts at time zone 'UTC')::date) as active_days_all,
        count(distinct (ap.ts at time zone 'UTC')::date) filter (where ap.ts >= v_since) as active_days_window,
        count(*) filter (where ap.source_type = 'mini_game') as games_played_all,
        count(*) filter (where ap.source_type = 'mini_game' and ap.ts >= v_since) as games_played_window,
        count(*) filter (where ap.ts >= v_since) as events_window
      from public.child_profiles cp
      join public.families f on f.id = cp.family_id
      left join auth.users u on u.id = f.owner_user_id
      left join public.classrooms c on c.id = cp.classroom_id
      left join public.schools s on s.id = c.school_id
      left join activity_points ap on ap.child_id = cp.id
      left join last_activity la on la.child_id = cp.id
      where coalesce(cp.is_guest, false) = false
      group by
        cp.id,
        cp.display_name,
        cp.created_at,
        cp.last_active,
        la.last_event_at,
        la.last_activity_type,
        la.last_activity_target,
        f.parent_name,
        u.email,
        s.name,
        c.school_name
    )
  select
    jsonb_build_object(
      'windowDays', v_window,
      'totalPlayers', count(*),
      'activeToday', count(*) filter (where last_active_at >= v_now - interval '1 day'),
      'active7d', count(*) filter (where last_active_at >= v_now - interval '7 days'),
      'active30d', count(*) filter (where last_active_at >= v_now - interval '30 days'),
      'returningPlayers', count(*) filter (where active_days_all >= 2),
      'triedOncePlayers', count(*) filter (where active_days_all = 1),
      'neverPlayedPlayers', count(*) filter (where active_days_all = 0),
      'nonReturning7d', count(*) filter (
        where (active_days_all = 0 and coalesce(last_active_at, signed_up_at) <= v_now - interval '3 days')
           or (active_days_all >= 1 and last_active_at <= v_now - interval '7 days')
      ),
      'totalGamesPlayed', coalesce(sum(games_played_window), 0),
      'totalEvents', coalesce(sum(events_window), 0)
    ),
    jsonb_build_array(
      jsonb_build_object(
        'key', 'never',
        'label', '0 days (Never played)',
        'count', count(*) filter (where active_days_all = 0)
      ),
      jsonb_build_object(
        'key', 'once',
        'label', '1 day (Tried once)',
        'count', count(*) filter (where active_days_all = 1)
      ),
      jsonb_build_object(
        'key', 'occasional',
        'label', '2–4 days (Occasional)',
        'count', count(*) filter (where active_days_all between 2 and 4)
      ),
      jsonb_build_object(
        'key', 'regular',
        'label', '5+ days (Regular)',
        'count', count(*) filter (where active_days_all >= 5)
      )
    ),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'childId', d.child_id,
            'childName', d.child_name,
            'parentName', d.parent_name,
            'parentEmail', d.parent_email,
            'schoolName', d.school_name,
            'signedUpAt', d.signed_up_at,
            'lastActiveAt', d.last_active_at,
            'daysSinceLastActive', greatest(
              0,
              floor(extract(epoch from (v_now - coalesce(d.last_active_at, d.signed_up_at))) / 86400)::integer
            ),
            'activeDays', d.active_days_all,
            'gamesPlayed', d.games_played_all,
            'lastActivityType', d.last_activity_type,
            'lastActivityTarget', d.last_activity_target,
            'dropOffReason', case
              when d.active_days_all = 0 then 'never_played'
              when d.active_days_all = 1 then 'tried_once'
              else 'lapsed'
            end
          )
          order by coalesce(d.last_active_at, d.signed_up_at) desc
        )
        from (
          select *
          from child_agg ca
          where (ca.active_days_all = 0 and coalesce(ca.last_active_at, ca.signed_up_at) <= v_now - interval '3 days')
             or (ca.active_days_all >= 1 and ca.last_active_at <= v_now - interval '7 days')
          order by coalesce(ca.last_active_at, ca.signed_up_at) desc
          limit 50
        ) d
      ),
      '[]'::jsonb
    )
  into v_summary, v_frequency_buckets, v_non_returning
  from child_agg;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'gameType', gb.game_type,
        'plays', gb.plays,
        'uniquePlayers', gb.unique_players,
        'avgScore', gb.avg_score,
        'avgAccuracyPct', gb.avg_accuracy_pct
      )
      order by gb.plays desc
    ),
    '[]'::jsonb
  )
  into v_game_breakdown
  from (
    select
      gs.game_type,
      count(*) as plays,
      count(distinct gs.child_id) as unique_players,
      round(avg(gs.score))::integer as avg_score,
      round(avg(gs.accuracy) * 100)::integer as avg_accuracy_pct
    from public.game_scores gs
    join public.child_profiles cp on cp.id = gs.child_id
    where coalesce(cp.is_guest, false) = false
      and coalesce(gs.completed_at, gs.created_at) >= v_since
    group by gs.game_type
  ) gb;

  return jsonb_build_object(
    'ok', true,
    'summary', v_summary,
    'frequencyBuckets', v_frequency_buckets,
    'gameBreakdown', v_game_breakdown,
    'nonReturningUsers', v_non_returning
  );
end;
$$;

revoke all on function public.admin_get_activity_retention(integer) from public, anon;
grant execute on function public.admin_get_activity_retention(integer) to authenticated;
