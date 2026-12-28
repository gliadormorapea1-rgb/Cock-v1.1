-- Central catalog for Egyptian commercial feed brands, products and dated price observations.
create table if not exists public.feed_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  normalized_name text not null unique,
  country_code text not null default 'EG',
  official_url text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.feed_company_sources (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.feed_companies(id) on delete cascade,
  source_type text not null check (source_type in ('manufacturer','distributor','marketplace','other')),
  source_name text not null,
  source_url text not null,
  governorate text,
  enabled boolean not null default true,
  last_scanned_at timestamptz,
  last_scan_status text,
  last_scan_message text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(company_id, source_url)
);

create table if not exists public.feed_company_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.feed_companies(id) on delete cascade,
  product_name text not null,
  product_key text not null,
  phase text not null default 'unknown' check (phase in ('starter','grower','finisher','layer','unknown')),
  species text not null default 'broiler',
  guaranteed_values jsonb not null default '{}'::jsonb,
  declared_ingredients text,
  data_basis text,
  source_id uuid references public.feed_company_sources(id) on delete set null,
  source_url text not null,
  confidence numeric(4,3) check (confidence between 0 and 1),
  verification_status text not null default 'discovered' check (verification_status in ('discovered','reviewed','rejected')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(company_id, product_key, phase)
);

create table if not exists public.feed_company_price_observations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.feed_company_products(id) on delete cascade,
  price_egp_ton numeric(12,2) not null check (price_egp_ton > 0),
  price_egp_kg numeric(12,4) generated always as (price_egp_ton / 1000) stored,
  currency text not null default 'EGP' check (currency = 'EGP'),
  seller_name text,
  governorate text,
  source_type text not null check (source_type in ('manufacturer','distributor','marketplace','other')),
  source_url text not null,
  published_at timestamptz,
  observed_at timestamptz not null default now(),
  confidence numeric(4,3) check (confidence between 0 and 1),
  price_note text,
  created_at timestamptz not null default now()
);

create table if not exists public.feed_company_scan_runs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.feed_companies(id) on delete cascade,
  source_id uuid references public.feed_company_sources(id) on delete set null,
  status text not null check (status in ('running','completed','partial','no_data','failed')),
  pages_scanned integer not null default 0,
  products_found integer not null default 0,
  prices_found integer not null default 0,
  message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists feed_company_sources_company_idx on public.feed_company_sources(company_id, enabled);
create index if not exists feed_company_products_company_phase_idx on public.feed_company_products(company_id, phase);
create index if not exists feed_company_products_values_gin_idx on public.feed_company_products using gin(guaranteed_values);
create index if not exists feed_company_prices_product_date_idx on public.feed_company_price_observations(product_id, observed_at desc);
create index if not exists feed_company_scans_company_date_idx on public.feed_company_scan_runs(company_id, started_at desc);

alter table public.feed_companies enable row level security;
alter table public.feed_company_sources enable row level security;
alter table public.feed_company_products enable row level security;
alter table public.feed_company_price_observations enable row level security;
alter table public.feed_company_scan_runs enable row level security;

drop policy if exists "Public can read feed companies" on public.feed_companies;
create policy "Public can read feed companies" on public.feed_companies for select to anon, authenticated using (true);
drop policy if exists "Public can read feed company sources" on public.feed_company_sources;
create policy "Public can read feed company sources" on public.feed_company_sources for select to anon, authenticated using (true);
drop policy if exists "Public can read feed company products" on public.feed_company_products;
create policy "Public can read feed company products" on public.feed_company_products for select to anon, authenticated using (true);
drop policy if exists "Public can read feed company prices" on public.feed_company_price_observations;
create policy "Public can read feed company prices" on public.feed_company_price_observations for select to anon, authenticated using (true);
drop policy if exists "Authenticated can read feed company scans" on public.feed_company_scan_runs;
create policy "Authenticated can read feed company scans" on public.feed_company_scan_runs for select to authenticated using (true);

revoke insert, update, delete on public.feed_companies, public.feed_company_sources, public.feed_company_products, public.feed_company_price_observations, public.feed_company_scan_runs from anon, authenticated;
grant select on public.feed_companies, public.feed_company_sources, public.feed_company_products, public.feed_company_price_observations to anon, authenticated;
grant select on public.feed_company_scan_runs to authenticated;
grant all on public.feed_companies, public.feed_company_sources, public.feed_company_products, public.feed_company_price_observations, public.feed_company_scan_runs to service_role;

create or replace view public.feed_company_products_with_latest_price as
select p.*, c.name as company_name, lp.price_egp_ton, lp.price_egp_kg, lp.seller_name,
       lp.governorate as price_governorate, lp.source_type as price_source_type,
       lp.source_url as price_source_url, lp.published_at as price_published_at,
       lp.observed_at as price_observed_at, lp.confidence as price_confidence
from public.feed_company_products p
join public.feed_companies c on c.id=p.company_id
left join lateral (
  select x.* from public.feed_company_price_observations x
  where x.product_id=p.id
  order by x.observed_at desc limit 1
) lp on true;

grant select on public.feed_company_products_with_latest_price to anon, authenticated;
