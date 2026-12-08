alter table public.project_members
  drop constraint if exists project_members_pkey;

alter table public.project_members
  drop constraint if exists project_members_project_id_key;

alter table public.project_members
  add constraint project_members_pkey primary key (user_id, project_id);
