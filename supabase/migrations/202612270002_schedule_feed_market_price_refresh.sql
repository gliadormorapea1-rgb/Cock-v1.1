create extension if not exists pgcrypto with schema extensions;

create table if not exists public.feed_market_refresh_guard (
  id boolean primary key default true check (id = true),
  refresh_token text not null,
  last_attempt_at timestamptz,
  last_success_at timestamptz
);
alter table public.feed_market_refresh_guard enable row level security;
revoke all on public.feed_market_refresh_guard from anon, authenticated;
grant all on public.feed_market_refresh_guard to service_role;
insert into public.feed_market_refresh_guard (id, refresh_token)
values (true, encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

select cron.schedule(
  'refresh-egypt-feed-market-prices',
  '15 4 * * *',
  $job$
    select net.http_post(
      url := 'https://psmhgpkgjjmltswwlyvj.supabase.co/functions/v1/refresh-feed-market-prices',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_NdzcBlWDvNZyn2LJX4VFLQ_s3gK01cx',
        'x-refresh-token', (select refresh_token from public.feed_market_refresh_guard where id = true)
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
  $job$
);
