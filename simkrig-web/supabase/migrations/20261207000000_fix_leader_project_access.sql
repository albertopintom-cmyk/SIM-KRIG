create or replace function public.can_access_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select (select auth.role()) = 'service_role'
    or public.is_active_admin()
    or exists (
      select 1
      from public.projects
      join public.user_profiles
        on user_profiles.id = (select auth.uid())
      where projects.id = p_project_id
        and projects.owner_id = (select auth.uid())
        and user_profiles.role = 'leader'
        and user_profiles.is_active
    )
    or exists (
      select 1
      from public.project_members
      join public.user_profiles
        on user_profiles.id = project_members.user_id
      where project_members.project_id = p_project_id
        and project_members.user_id = (select auth.uid())
        and user_profiles.is_active
    );
$$;

revoke all on function public.can_access_project(uuid) from public, anon;
grant execute on function public.can_access_project(uuid) to authenticated;
