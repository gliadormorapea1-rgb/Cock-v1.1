-- Daily refresh of registered Egyptian feed-company sources.
create table if not exists public.feed_catalog_refresh_guard (
  id boolean primary key default true check (id = true),
  refresh_token text not null,
  last_attempt_at timestamptz,
  last_success_at timestamptz
);
alter table public.feed_catalog_refresh_guard enable row level security;
revoke all on public.feed_catalog_refresh_guard from anon, authenticated;
grant all on public.feed_catalog_refresh_guard to service_role;

insert into public.feed_catalog_refresh_guard (id, refresh_token)
values (true, encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

do $$
declare existing_job bigint;
begin
  select jobid into existing_job from cron.job where jobname='refresh-egyptian-feed-company-catalog';
  if existing_job is not null then perform cron.unschedule(existing_job); end if;
end $$;

select cron.schedule(
  'refresh-egyptian-feed-company-catalog',
  '0 5 * * *',
  $job$
    select net.http_post(
      url := 'https://psmhgpkgjjmltswwlyvj.supabase.co/functions/v1/refresh-feed-company-catalog',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_NdzcBlWDvNZyn2LJX4VFLQ_s3gK01cx',
        'x-refresh-token', (select refresh_token from public.feed_catalog_refresh_guard where id = true)
      ),
      body := '{"mode":"scheduled"}'::jsonb,
      timeout_milliseconds := 120000
    );
  $job$
);
