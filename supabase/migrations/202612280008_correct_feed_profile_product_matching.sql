-- Keep source profiles aligned with the exact commercial feed description.
-- In particular, distinguish soybean protein+oil classification from crude-protein grade,
-- and use the dehulled sunflower meal profile for the approx. 36% CP product.

update public.scientific_feed_extraction_profiles
set region='Sunflower meal, solvent-extracted, dehulled and partially dehulled',
    feed_name='Sunflower meal, solvent-extracted, dehulled and partially dehulled'
where id='feedipedia_sunflower_meal';

update public.scientific_feed_extraction_profiles
set source_page_url='https://www.feedtables.com/content/sunflower-meal-oil-5-dehulled',
    feed_name='Sunflower meal, oil below 5%, dehulled'
where id='feedtables_sunflower_meal';

update public.scientific_feed_extraction_profiles
set source_page_url='https://www.feedtables.com/content/maize-distillers-grains-solubles-ethanol-production-dried',
    feed_name='Maize distillers grains with solubles, ethanol production, dried'
where id='feedtables_ddgs';

delete from public.scientific_feed_extraction_profiles
where id='feedtables_soybean_46';

insert into public.scientific_feed_extraction_profiles
 (id,source_id,ingredient_key,feed_name,source_page_url,region,enabled)
values
 ('feedtables_soybean_protein_plus_oil','inrae_feed_tables','soybean-meal-46-protein-plus-oil',
  'Soybean meal 46% protein + oil','https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil','global',true)
on conflict(source_id,ingredient_key,source_page_url) do update
set feed_name=excluded.feed_name,region=excluded.region,enabled=excluded.enabled;
