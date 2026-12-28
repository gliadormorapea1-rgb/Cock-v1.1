create extension if not exists pgcrypto with schema extensions;

create table if not exists public.scientific_data_sources (
  id text primary key,
  name text not null,
  category text not null check (category in ('ingredients','requirements','prices','premix_medicines','diseases','performance')),
  source_type text not null check (source_type in ('official','research_database','government','market','manufacturer','research')),
  url text not null,
  region text not null default 'global',
  cadence_hours integer not null default 168 check (cadence_hours between 1 and 8760),
  trust_level text not null default 'high' check (trust_level in ('high','medium','indicative')),
  enabled boolean not null default true,
  requires_human_review boolean not null default true,
  adapter text not null default 'http_change_monitor',
  last_checked_at timestamptz,
  last_changed_at timestamptz,
  last_http_status integer,
  etag text,
  last_modified text,
  content_fingerprint text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scientific_update_runs (
  id uuid primary key default gen_random_uuid(),
  source_id text references public.scientific_data_sources(id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null check (status in ('running','unchanged','change_detected','failed','skipped')),
  http_status integer,
  message text,
  fingerprint text,
  created_at timestamptz not null default now()
);

create table if not exists public.scientific_staged_updates (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.scientific_data_sources(id),
  run_id uuid references public.scientific_update_runs(id) on delete set null,
  entity_type text not null check (entity_type in ('ingredient','requirement_profile','market_price','premix','medicine','disease','vaccine','growth_guide','other')),
  entity_key text,
  field_key text,
  old_value jsonb,
  proposed_value jsonb,
  unit text,
  publication_date date,
  detected_at timestamptz not null default now(),
  source_url text not null,
  source_fingerprint text,
  confidence numeric(4,3) check (confidence between 0 and 1),
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected','superseded')),
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.scientific_data_versions (
  id uuid primary key default gen_random_uuid(),
  staged_update_id uuid references public.scientific_staged_updates(id) on delete set null,
  source_id text references public.scientific_data_sources(id) on delete set null,
  entity_type text not null,
  entity_key text not null,
  field_key text not null,
  old_value jsonb,
  new_value jsonb not null,
  unit text,
  source_url text not null,
  publication_date date,
  approved_by uuid,
  approved_at timestamptz not null default now(),
  version_number integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists scientific_sources_category_idx on public.scientific_data_sources(category, enabled);
create index if not exists scientific_runs_source_date_idx on public.scientific_update_runs(source_id, started_at desc);
create index if not exists scientific_staged_review_idx on public.scientific_staged_updates(review_status, detected_at desc);
create index if not exists scientific_versions_entity_idx on public.scientific_data_versions(entity_type, entity_key, field_key, version_number desc);

alter table public.scientific_data_sources enable row level security;
alter table public.scientific_update_runs enable row level security;
alter table public.scientific_staged_updates enable row level security;
alter table public.scientific_data_versions enable row level security;

drop policy if exists "Public can read scientific source registry" on public.scientific_data_sources;
create policy "Public can read scientific source registry" on public.scientific_data_sources for select to anon, authenticated using (true);
drop policy if exists "Authenticated can read scientific update runs" on public.scientific_update_runs;
create policy "Authenticated can read scientific update runs" on public.scientific_update_runs for select to authenticated using (true);
drop policy if exists "Authenticated can read staged scientific updates" on public.scientific_staged_updates;
create policy "Authenticated can read staged scientific updates" on public.scientific_staged_updates for select to authenticated using (true);
drop policy if exists "Authenticated can read scientific data versions" on public.scientific_data_versions;
create policy "Authenticated can read scientific data versions" on public.scientific_data_versions for select to authenticated using (true);

revoke insert, update, delete on public.scientific_data_sources from anon, authenticated;
revoke insert, update, delete on public.scientific_update_runs from anon, authenticated;
revoke insert, update, delete on public.scientific_staged_updates from anon, authenticated;
revoke insert, update, delete on public.scientific_data_versions from anon, authenticated;
grant select on public.scientific_data_sources to anon, authenticated;
grant select on public.scientific_update_runs, public.scientific_staged_updates, public.scientific_data_versions to authenticated;
grant all on public.scientific_data_sources, public.scientific_update_runs, public.scientific_staged_updates, public.scientific_data_versions to service_role;

insert into public.scientific_data_sources
(id,name,category,source_type,url,region,cadence_hours,trust_level,requires_human_review,adapter)
values
('feedipedia','Feedipedia – INRAE/CIRAD/AFZ/FAO','ingredients','research_database','https://www.feedipedia.org/','global',168,'high',true,'http_change_monitor'),
('inrae_feed_tables','INRAE-CIRAD-AFZ Feed Tables','ingredients','research_database','https://www.feedtables.com/','global',168,'high',true,'http_change_monitor'),
('aviagen_ross','Aviagen Ross Broiler Nutrition & Performance Guides','requirements','official','https://aviagen.com/brands/ross/','global',168,'high',true,'http_change_monitor'),
('cobb_genetics','Cobb Genetics Broiler Management & Nutrition Guides','requirements','official','https://www.cobbgenetics.com/','global',168,'high',true,'http_change_monitor'),
('egypt_agriculture','وزارة الزراعة المصرية – قطاع الشؤون الاقتصادية','prices','government','https://www.agri.gov.eg/','EG',168,'high',true,'http_change_monitor'),
('egypt_feed_market','علف برو – أسعار خامات الأعلاف المصرية','prices','market','https://alafpro.com/prices/','EG',24,'indicative',true,'http_change_monitor'),
('woah','WOAH – World Organisation for Animal Health','diseases','official','https://www.woah.org/','global',168,'high',true,'http_change_monitor'),
('fao','FAO – Animal Production and Health','diseases','official','https://www.fao.org/animal-health/','global',168,'high',true,'http_change_monitor'),
('who_amr','WHO – Antimicrobial Resistance','diseases','official','https://www.who.int/health-topics/antimicrobial-resistance','global',168,'high',true,'http_change_monitor'),
('ema_vet','European Medicines Agency – Veterinary Medicines','premix_medicines','official','https://www.ema.europa.eu/en/veterinary-regulatory-overview','global',168,'high',true,'http_change_monitor'),
('fda_cvm','FDA Center for Veterinary Medicine','premix_medicines','official','https://www.fda.gov/animal-veterinary','US',168,'high',true,'http_change_monitor'),
('adisseo','Adisseo – Feed Additives & Technical Documentation','premix_medicines','manufacturer','https://www.adisseo.com/','global',336,'medium',true,'http_change_monitor'),
('evonik','Evonik Animal Nutrition','premix_medicines','manufacturer','https://animal-nutrition.evonik.com/','global',336,'medium',true,'http_change_monitor'),
('aviagen_performance','Aviagen Ross Performance Objectives','performance','official','https://aviagen.com/brands/ross/','global',168,'high',true,'http_change_monitor')
on conflict (id) do update set
 name=excluded.name, category=excluded.category, source_type=excluded.source_type,
 url=excluded.url, region=excluded.region, cadence_hours=excluded.cadence_hours,
 trust_level=excluded.trust_level, requires_human_review=excluded.requires_human_review,
 updated_at=now();

create or replace function public.scientific_update_source_registry_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists scientific_source_registry_updated_at on public.scientific_data_sources;
create trigger scientific_source_registry_updated_at before update on public.scientific_data_sources
for each row execute function public.scientific_update_source_registry_updated_at();
