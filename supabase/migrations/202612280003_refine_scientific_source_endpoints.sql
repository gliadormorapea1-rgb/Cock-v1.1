update public.scientific_data_sources set url = case id
 when 'feedipedia' then 'https://feedipedia.fao.org/'
 when 'inrae_feed_tables' then 'https://www.feedtables.com/content/welcome'
 when 'aviagen_ross' then 'https://aviagen.com/tmea/brands/ross/products/ross-308'
 when 'cobb_genetics' then 'https://www.cobbgenetics.com/en_US/resources'
 when 'woah' then 'https://www.woah.org/en/what-we-do/publications/'
 when 'fao' then 'https://www.fao.org/animal-health/en'
 when 'who_amr' then 'https://www.who.int/health-topics/antimicrobial-resistance'
 when 'ema_vet' then 'https://www.ema.europa.eu/en/veterinary-regulatory-overview'
 when 'fda_cvm' then 'https://www.fda.gov/animal-veterinary'
 when 'adisseo' then 'https://www.adisseo.com/'
 when 'evonik' then 'https://animal-nutrition.evonik.com/'
 when 'aviagen_performance' then 'https://aviagen.com/tmea/brands/ross/products/ross-308'
 else url end,
 updated_at = now()
where id in ('feedipedia','inrae_feed_tables','aviagen_ross','cobb_genetics','woah','fao','who_amr','ema_vet','fda_cvm','adisseo','evonik','aviagen_performance');