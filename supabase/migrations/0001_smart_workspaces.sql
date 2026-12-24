-- Per-user encrypted-at-rest workspace backup. RLS prevents cross-account reads/writes.
create table if not exists public.smart_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"version":1,"cases":[],"customDiseases":[]}'::jsonb,
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint smart_workspaces_payload_shape check (
    jsonb_typeof(payload) = 'object'
    and payload ? 'version'
    and payload ? 'cases'
    and payload ? 'customDiseases'
    and jsonb_typeof(payload->'cases') = 'array'
    and jsonb_typeof(payload->'customDiseases') = 'array'
  )
);

alter table public.smart_workspaces enable row level security;
revoke all on public.smart_workspaces from anon;
grant select, insert, update, delete on public.smart_workspaces to authenticated;

drop policy if exists "Users read own smart workspace" on public.smart_workspaces;
create policy "Users read own smart workspace"
  on public.smart_workspaces for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users create own smart workspace" on public.smart_workspaces;
create policy "Users create own smart workspace"
  on public.smart_workspaces for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own smart workspace" on public.smart_workspaces;
create policy "Users update own smart workspace"
  on public.smart_workspaces for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own smart workspace" on public.smart_workspaces;
create policy "Users delete own smart workspace"
  on public.smart_workspaces for delete to authenticated
  using (auth.uid() = user_id);

create index if not exists smart_workspaces_updated_at_idx
  on public.smart_workspaces (updated_at desc);

comment on table public.smart_workspaces is
  'Private per-user JSON backup for Cock Smart Poultry Suite. Row Level Security is mandatory.';
