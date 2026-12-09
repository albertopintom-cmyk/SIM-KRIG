grant usage on schema catalog to authenticated;
grant select on table catalog.asset_types to authenticated;

alter table catalog.asset_types enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'catalog'
      and tablename = 'asset_types'
      and policyname = 'asset_types_select_active_authenticated'
  ) then
    create policy asset_types_select_active_authenticated
      on catalog.asset_types
      for select
      to authenticated
      using (is_active);
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'projects_insert_active_leader_owned'
  ) then
    create policy projects_insert_active_leader_owned
      on public.projects
      for insert
      to authenticated
      with check (
        owner_id = (select auth.uid())
        and status = 'active'
        and project_type = 'teacher'
        and archived_at is null
        and archived_by is null
        and exists (
          select 1
          from public.user_profiles
          where id = (select auth.uid())
            and role = 'leader'
            and is_active
        )
        and exists (
          select 1
          from catalog.asset_types
          where id = asset_type_id
            and is_active
        )
      );
  end if;
end
$$;
