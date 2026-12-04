-- Vectra Apps core schema. Apply once to the dedicated Vectra Apps project.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text,
 preferred_language text not null default 'en' check (preferred_language in ('en','es')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.workspaces (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 created_by uuid not null references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.workspace_members (
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check (role in ('owner','admin','member')),
 created_at timestamptz not null default now(),
 primary key (workspace_id,user_id)
);
create table public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 preferred_language text not null default 'en' check (preferred_language in ('en','es')),
 primary_goal text not null default '',
 updated_at timestamptz not null default now()
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 capability text not null default 'brain' check (capability in ('opportunities','mail','marketing','data','matching','writing','documents','radar','brain')),
 title text not null,
 brief text not null,
 status text not null default 'draft' check (status in ('draft','queued','in_progress','waiting','completed','failed','cancelled')),
 result_summary text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 completed_at timestamptz
);
create index tasks_workspace_owner_created_idx on public.tasks(workspace_id,owner_id,created_at desc);
create index tasks_owner_id_idx on public.tasks(owner_id);
create table public.audit_events (
 id bigint generated always as identity primary key,
 workspace_id uuid references public.workspaces(id) on delete cascade,
 actor_id uuid not null references auth.users(id) on delete cascade,
 event_type text not null,
 entity_type text,
 entity_id text,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index audit_events_actor_created_idx on public.audit_events(actor_id,created_at desc);
create index audit_events_workspace_id_idx on public.audit_events(workspace_id);
create index workspace_members_user_id_idx on public.workspace_members(user_id);
create index workspaces_created_by_idx on public.workspaces(created_by);

create or replace function private.is_workspace_member(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists(select 1 from public.workspace_members wm
 where wm.workspace_id=p_workspace_id and wm.user_id=(select auth.uid()));
$$;
revoke all on function private.is_workspace_member(uuid) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare new_workspace_id uuid; profile_name text;
begin
 profile_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',split_part(coalesce(new.email,''),'@',1))),'');
 insert into public.profiles(id,display_name) values(new.id,profile_name) on conflict(id) do nothing;
 insert into public.user_preferences(user_id,preferred_language) values(new.id,'en') on conflict(user_id) do nothing;
 insert into public.workspaces(name,created_by) values(coalesce(profile_name,'My') || '''s Workspace',new.id) returning id into new_workspace_id;
 insert into public.workspace_members(workspace_id,user_id,role) values(new_workspace_id,new.id,'owner');
 insert into public.audit_events(workspace_id,actor_id,event_type,entity_type,entity_id)
 values(new_workspace_id,new.id,'workspace.created','workspace',new_workspace_id::text);
 return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created_vectra on auth.users;
create trigger on_auth_user_created_vectra after insert on auth.users
for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.user_preferences enable row level security;
alter table public.tasks enable row level security;
alter table public.audit_events enable row level security;

create policy profiles_select_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy workspaces_select_members on public.workspaces for select to authenticated using(private.is_workspace_member(id));
create policy workspace_members_select_self_or_workspace on public.workspace_members for select to authenticated using(user_id=(select auth.uid()) or private.is_workspace_member(workspace_id));
create policy preferences_select_self on public.user_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy preferences_insert_self on public.user_preferences for insert to authenticated with check(user_id=(select auth.uid()));
create policy preferences_update_self on public.user_preferences for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy tasks_select_owner_member on public.tasks for select to authenticated using(owner_id=(select auth.uid()) and private.is_workspace_member(workspace_id));
create policy tasks_insert_owner_member on public.tasks for insert to authenticated with check(owner_id=(select auth.uid()) and private.is_workspace_member(workspace_id));
create policy tasks_update_owner_member on public.tasks for update to authenticated using(owner_id=(select auth.uid()) and private.is_workspace_member(workspace_id)) with check(owner_id=(select auth.uid()) and private.is_workspace_member(workspace_id));
create policy tasks_delete_owner_member on public.tasks for delete to authenticated using(owner_id=(select auth.uid()) and private.is_workspace_member(workspace_id));
create policy audit_select_actor on public.audit_events for select to authenticated using(actor_id=(select auth.uid()));
create policy audit_insert_actor on public.audit_events for insert to authenticated with check(actor_id=(select auth.uid()) and (workspace_id is null or private.is_workspace_member(workspace_id)));

grant select,update on public.profiles to authenticated;
grant select on public.workspaces,public.workspace_members to authenticated;
grant select,insert,update on public.user_preferences to authenticated;
grant select,insert,update,delete on public.tasks to authenticated;
grant select,insert on public.audit_events to authenticated;
