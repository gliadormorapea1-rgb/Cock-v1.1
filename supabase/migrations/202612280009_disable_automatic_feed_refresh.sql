-- All external-source scans and Egyptian feed market price refreshes are user-triggered only.
-- Remove any previously installed cron jobs so no background refresh runs.
do $$
declare job record;
begin
  for job in
    select jobid from cron.job
    where jobname in ('monitor-scientific-data-sources','refresh-egypt-feed-market-prices')
  loop
    perform cron.unschedule(job.jobid);
  end loop;
end $$;
