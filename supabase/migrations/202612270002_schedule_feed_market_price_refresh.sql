select cron.schedule(
  'refresh-egypt-feed-market-prices',
  '15 4 * * *',
  $job$
    select net.http_post(
      url := 'https://bvnwtlmuuxklzkufomxt.supabase.co/functions/v1/refresh-feed-market-prices',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'sb_publishable_7c0sh1v4yzb-Z70lrQ8Niw_aLFOP9Cd'
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
  $job$
);
