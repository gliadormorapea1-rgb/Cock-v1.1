create table if not exists public.poultry_feed_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"version":1,"ingredients":[],"lines":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint poultry_feed_workspaces_payload_object check (jsonb_typeof(payload) = 'object')
);
alter table public.poultry_feed_workspaces enable row level security;
revoke all on table public.poultry_feed_workspaces from anon, authenticated;
grant select, insert, update, delete on table public.poultry_feed_workspaces to authenticated;
drop policy if exists "Users manage their own feed formulation workspace" on public.poultry_feed_workspaces;
create policy "Users manage their own feed formulation workspace"
  on public.poultry_feed_workspaces for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
comment on table public.poultry_feed_workspaces is
  'Private user workspace for broiler feed formulation. Nutrient reference datasets remain versioned in application source; this table stores user edits and formulations.';
