-- Harden multi-school RPC grants & eliminate duplicate SELECT RLS policy on public.schools
-- 1. Explicitly revoke EXECUTE from anon on authenticated-only SECURITY DEFINER RPCs
revoke execute on function public.is_active_school_member(uuid) from anon;
revoke execute on function public.create_school_and_membership(text, text) from anon;
revoke execute on function public.join_school_by_code(text) from anon;
revoke execute on function public.link_child_by_class_code(uuid, text, text) from anon;

-- 2. Split schools_creator_write (FOR ALL) into write-only policies so SELECT has a single permissive policy
drop policy if exists "schools_creator_write" on public.schools;

drop policy if exists "schools_creator_insert" on public.schools;
create policy "schools_creator_insert" on public.schools
  for insert to authenticated
  with check (created_by_user_id = (select auth.uid()));

drop policy if exists "schools_creator_update" on public.schools;
create policy "schools_creator_update" on public.schools
  for update to authenticated
  using (created_by_user_id = (select auth.uid()))
  with check (created_by_user_id = (select auth.uid()));

drop policy if exists "schools_creator_delete" on public.schools;
create policy "schools_creator_delete" on public.schools
  for delete to authenticated
  using (created_by_user_id = (select auth.uid()));
