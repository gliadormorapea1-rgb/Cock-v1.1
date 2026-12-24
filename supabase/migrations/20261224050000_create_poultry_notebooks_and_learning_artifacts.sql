-- Persistent, per-user notebooks, source records, and generated learning artifacts.
create table if not exists public.poultry_notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists poultry_notebooks_user_updated_idx on public.poultry_notebooks (user_id, updated_at desc);
alter table public.poultry_notebooks enable row level security;
revoke all on public.poultry_notebooks from anon;
grant select, insert, update, delete on public.poultry_notebooks to authenticated;
drop policy if exists "Users manage own poultry notebooks" on public.poultry_notebooks;
create policy "Users manage own poultry notebooks" on public.poultry_notebooks
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table if not exists public.poultry_notebook_sources (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.poultry_notebooks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('encyclopedia_chapter','pasted_text','pdf','website','youtube')),
  title text not null check (char_length(title) between 1 and 300),
  source_ref text not null default '',
  extracted_text text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint poultry_notebook_sources_text_size check (char_length(extracted_text) <= 500000)
);
create index if not exists poultry_notebook_sources_notebook_idx on public.poultry_notebook_sources (notebook_id, created_at);
alter table public.poultry_notebook_sources enable row level security;
revoke all on public.poultry_notebook_sources from anon;
grant select, insert, update, delete on public.poultry_notebook_sources to authenticated;
drop policy if exists "Users manage own poultry notebook sources" on public.poultry_notebook_sources;
create policy "Users manage own poultry notebook sources" on public.poultry_notebook_sources
  for all to authenticated using (
    (select auth.uid()) = user_id
    and exists (select 1 from public.poultry_notebooks n where n.id = notebook_id and n.user_id = (select auth.uid()))
  ) with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.poultry_notebooks n where n.id = notebook_id and n.user_id = (select auth.uid()))
  );

create table if not exists public.poultry_learning_artifacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notebook_id uuid references public.poultry_notebooks(id) on delete set null,
  chapter_slug text not null default '',
  chapter_title text not null default '',
  artifact_type text not null check (artifact_type in ('study_guide','mind_map','flashcards','quiz','slides','infographic','audio_script','video_storyboard','data_table')),
  title text not null check (char_length(title) between 1 and 240),
  content jsonb not null,
  source_manifest jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists poultry_learning_artifacts_user_created_idx on public.poultry_learning_artifacts (user_id, created_at desc);
create index if not exists poultry_learning_artifacts_chapter_idx on public.poultry_learning_artifacts (user_id, chapter_slug, created_at desc);
alter table public.poultry_learning_artifacts enable row level security;
revoke all on public.poultry_learning_artifacts from anon;
grant select, insert, update, delete on public.poultry_learning_artifacts to authenticated;
drop policy if exists "Users manage own poultry learning artifacts" on public.poultry_learning_artifacts;
create policy "Users manage own poultry learning artifacts" on public.poultry_learning_artifacts
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
