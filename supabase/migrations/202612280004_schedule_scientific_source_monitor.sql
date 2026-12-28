create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create schema if not exists private;

create table if not exists private.scientific_source_scan_guard (
  id boolean primary key default true check (id = true),
  scan_token text not null,
  last_attempt_at timestamptz,
  last_success_at timestamptz
);
alter table private.scientific_source_scan_guard enable row level security;
revoke all on private.scientific_source_scan_guard from public, anon, authenticated;
grant usage on schema private to service_role;
grant all on private.scientific_source_scan_guard to service_role;

insert into private.scientific_source_scan_guard (id, scan_token)
values (true, encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (id) do nothing;

select cron.schedule(
  'monitor-scientific-data-sources',
  '23 3 * * *',
  $job$
    select net.http_post(
      url := 'https://psmhgpkgjjmltswwlyvj.supabase.co/functions/v1/scan-scientific-sources',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_NdzcBlWDvNZyn2LJX4VFLQ_s3gK01cx',
        'x-scan-token', (select scan_token from private.scientific_source_scan_guard where id = true)
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
  $job$
);
