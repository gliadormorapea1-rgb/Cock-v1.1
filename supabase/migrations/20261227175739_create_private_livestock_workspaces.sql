create table if not exists public.livestock_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"version":1,"animals":[],"events":[],"ingredients":[],"rationLines":[]}'::jsonb,
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint livestock_workspaces_payload_shape check (
    jsonb_typeof(payload) = 'object'
    and payload ? 'version'
    and payload ? 'animals'
    and payload ? 'events'
    and payload ? 'ingredients'
    and payload ? 'rationLines'
    and jsonb_typeof(payload->'animals') = 'array'
    and jsonb_typeof(payload->'events') = 'array'
    and jsonb_typeof(payload->'ingredients') = 'array'
    and jsonb_typeof(payload->'rationLines') = 'array'
  )
);
alter table public.livestock_workspaces enable row level security;
revoke all on table public.livestock_workspaces from anon;
grant select, insert, update, delete on table public.livestock_workspaces to authenticated;
drop policy if exists "Users can read their livestock workspace" on public.livestock_workspaces;
create policy "Users can read their livestock workspace" on public.livestock_workspaces for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their livestock workspace" on public.livestock_workspaces;
create policy "Users can create their livestock workspace" on public.livestock_workspaces for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their livestock workspace" on public.livestock_workspaces;
create policy "Users can update their livestock workspace" on public.livestock_workspaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their livestock workspace" on public.livestock_workspaces;
create policy "Users can delete their livestock workspace" on public.livestock_workspaces for delete to authenticated using ((select auth.uid()) = user_id);
