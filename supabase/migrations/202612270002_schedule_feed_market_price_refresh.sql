select cron.schedule(
  'refresh-egypt-feed-market-prices',
  '15 4 * * *',
  $job$
    select net.http_post(
      url := 'https://psmhgpkgjjmltswwlyvj.supabase.co/functions/v1/refresh-feed-market-prices',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_NdzcBlWDvNZyn2LJX4VFLQ_s3gK01cx'
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
  $job$
);
