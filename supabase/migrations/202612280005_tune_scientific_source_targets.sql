update public.scientific_data_sources
set url = case id
  when 'inrae_feed_tables' then 'https://www.feedtables.com/content/tables'
  when 'adisseo' then 'https://www.adisseo.com/mea'
  else url
end,
updated_at = now()
where id in ('inrae_feed_tables','adisseo');