-- Structured feed-composition extraction: candidates remain staged until human approval.
alter table public.scientific_update_runs add column if not exists requested_by uuid references auth.users(id) on delete set null;
create table if not exists public.scientific_feed_extraction_profiles (
 id text primary key,
 source_id text not null references public.scientific_data_sources(id) on delete cascade,
 ingredient_key text not null,
 feed_name text not null,
 source_page_url text not null,
 region text not null default 'global',
 enabled boolean not null default true,
 created_at timestamptz not null default now(),
 unique(source_id, ingredient_key, source_page_url)
);
alter table public.scientific_feed_extraction_profiles enable row level security;
drop policy if exists "Authenticated can read feed extraction profiles" on public.scientific_feed_extraction_profiles;
create policy "Authenticated can read feed extraction profiles" on public.scientific_feed_extraction_profiles for select to authenticated using (true);
revoke insert,update,delete on public.scientific_feed_extraction_profiles from anon,authenticated;
grant select on public.scientific_feed_extraction_profiles to authenticated;
grant all on public.scientific_feed_extraction_profiles to service_role;

insert into public.scientific_feed_extraction_profiles(id,source_id,ingredient_key,feed_name,source_page_url,region) values
 ('feedipedia_maize_grain','feedipedia','yellow-maize','Maize grain','https://feedipedia.fao.org/feeds/maize-grain?tab=nutritional-tables','Maize grain, yellow'),
 ('feedtables_maize','inrae_feed_tables','yellow-maize','Maize','https://www.feedtables.com/content/maize','global')
on conflict(source_id,ingredient_key,source_page_url) do update set feed_name=excluded.feed_name,region=excluded.region;

comment on table public.scientific_feed_extraction_profiles is 'Approved source-specific feed pages used by the structured extraction adapter; profiles do not authorize automatic production-data changes.';

update public.scientific_data_sources set adapter='feed_composition_extractor' where id in ('feedipedia','inrae_feed_tables');
