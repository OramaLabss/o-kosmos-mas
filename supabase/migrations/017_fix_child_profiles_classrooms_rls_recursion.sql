-- Fix mutual RLS infinite recursion (42P17) between public.child_profiles and public.classrooms
-- child_profiles SELECT policy queried classrooms, and classrooms SELECT policy queried child_profiles.
-- Narrow SECURITY DEFINER helpers (checking auth.uid() internally) break the cycle cleanly.

create or replace function public.is_classroom_teacher(p_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_classroom_id is not null and exists (
    select 1
    from public.classrooms c
    where c.id = p_classroom_id
      and c.teacher_user_id = (select auth.uid())
  );
$$;

create or replace function public.is_family_linked_to_classroom(p_classroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_classroom_id is not null and exists (
    select 1
    from public.child_profiles cp
    join public.families f on f.id = cp.family_id
    where cp.classroom_id = p_classroom_id
      and f.owner_user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_classroom_teacher(uuid) from public, anon;
revoke all on function public.is_family_linked_to_classroom(uuid) from public, anon;
grant execute on function public.is_classroom_teacher(uuid) to authenticated;
grant execute on function public.is_family_linked_to_classroom(uuid) to authenticated;

drop policy if exists "Families and linked teachers read child profiles" on public.child_profiles;
create policy "Families and linked teachers read child profiles" on public.child_profiles
  for select to authenticated
  using (
    exists (
      select 1
      from public.families f
      where f.id = child_profiles.family_id
        and f.owner_user_id = (select auth.uid())
    )
    or public.is_classroom_teacher(child_profiles.classroom_id)
  );

drop policy if exists "Teachers and linked families read classrooms" on public.classrooms;
create policy "Teachers and linked families read classrooms" on public.classrooms
  for select to authenticated
  using (
    (select auth.uid()) = teacher_user_id
    or public.is_family_linked_to_classroom(id)
  );
