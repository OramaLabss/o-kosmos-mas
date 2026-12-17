-- Mythiko Chorio EU: Production Error Monitoring & Admin Alerting Log
-- Target Region: eu-west-3 (Paris, EU/EEA)
-- Captures client & Supabase operation failures with full diagnostic context
-- (action, route, authenticated user email/role, Postgres/API code, technical message)
-- so Platform Admins see issues immediately in /admin without relying on user reports.

create table if not exists public.app_error_logs (
  id uuid primary key default gen_random_uuid(),
  severity text not null default 'error' check (severity in ('warning', 'error', 'critical')),
  action text not null,
  route text,
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  user_role text,
  error_code text,
  error_message text not null,
  context jsonb not null default '{}'::jsonb,
  user_agent text,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  resolved_at timestamptz,
  resolved_by_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_error_logs_created_at on public.app_error_logs (created_at desc);
create index if not exists idx_app_error_logs_status on public.app_error_logs (status, created_at desc);
create index if not exists idx_app_error_logs_action on public.app_error_logs (action);

alter table public.app_error_logs enable row level security;

drop policy if exists "app_error_logs_admin_read" on public.app_error_logs;
create policy "app_error_logs_admin_read" on public.app_error_logs
  for select to authenticated
  using (public.is_platform_admin());

drop policy if exists "app_error_logs_admin_update" on public.app_error_logs;
create policy "app_error_logs_admin_update" on public.app_error_logs
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Sanctioned RPC: Record an application error (resolves user_id & user_email server-side)
create or replace function public.report_app_error(
  p_action text,
  p_error_message text,
  p_error_code text default null,
  p_severity text default 'error',
  p_route text default null,
  p_user_role text default null,
  p_context jsonb default '{}'::jsonb,
  p_user_agent text default null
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
    coalesce(p_context, '{}'::jsonb),
    nullif(left(trim(coalesce(p_user_agent, '')), 300), '')
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

revoke all on function public.report_app_error(text, text, text, text, text, text, jsonb, text) from public;
grant execute on function public.report_app_error(text, text, text, text, text, text, jsonb, text) to anon, authenticated;

-- Admin RPC: List captured application errors & counts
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

-- Admin RPC: Update error triage status (open / acknowledged / resolved)
create or replace function public.admin_update_error_status(
  p_error_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if not public.is_platform_admin() then
    return jsonb_build_object('ok', false, 'error', 'Platform admin access required.');
  end if;
  if p_status not in ('open', 'acknowledged', 'resolved') then
    return jsonb_build_object('ok', false, 'error', 'Invalid status.');
  end if;

  update public.app_error_logs
  set
    status = p_status,
    resolved_at = case when p_status = 'resolved' then pg_catalog.now() else null end,
    resolved_by_user_id = case when p_status = 'resolved' then v_uid else null end
  where id = p_error_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Error log entry not found.');
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_list_errors(text, integer) from public, anon;
revoke all on function public.admin_update_error_status(uuid, text) from public, anon;
grant execute on function public.admin_list_errors(text, integer) to authenticated;
grant execute on function public.admin_update_error_status(uuid, text) to authenticated;
