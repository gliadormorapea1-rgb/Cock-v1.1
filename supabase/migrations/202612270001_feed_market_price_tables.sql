create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table if not exists public.feed_market_prices (
  commodity_code text primary key,
  market_name text not null,
  price_egp_ton numeric(12,2) not null check (price_egp_ton > 0),
  price_egp_kg numeric(12,4) generated always as (price_egp_ton / 1000) stored,
  source_name text not null,
  source_url text not null,
  market_date date not null,
  fetched_at timestamptz not null default now(),
  source_note text not null default 'سعر سوق استرشادي؛ قد يختلف حسب المحافظة والنقل.'
);

create table if not exists public.feed_market_price_history (
  id bigint generated always as identity primary key,
  commodity_code text not null,
  market_name text not null,
  price_egp_ton numeric(12,2) not null check (price_egp_ton > 0),
  source_name text not null,
  source_url text not null,
  market_date date not null,
  fetched_at timestamptz not null default now(),
  unique (commodity_code, source_name, market_date)
);

alter table public.feed_market_prices enable row level security;
alter table public.feed_market_price_history enable row level security;

drop policy if exists "Public can read feed market prices" on public.feed_market_prices;
create policy "Public can read feed market prices"
  on public.feed_market_prices for select to anon, authenticated using (true);

drop policy if exists "Public can read feed market price history" on public.feed_market_price_history;
create policy "Public can read feed market price history"
  on public.feed_market_price_history for select to anon, authenticated using (true);

revoke insert, update, delete on public.feed_market_prices from anon, authenticated;
revoke insert, update, delete on public.feed_market_price_history from anon, authenticated;
grant select on public.feed_market_prices to anon, authenticated;
grant select on public.feed_market_price_history to anon, authenticated;
grant all on public.feed_market_prices to service_role;
grant all on public.feed_market_price_history to service_role;
grant usage, select on sequence public.feed_market_price_history_id_seq to service_role;
