-- Correct the Feed Tables soybean key to match the exact catalog item id.
update public.scientific_feed_extraction_profiles
set ingredient_key = 'soybean-meal-46-protein-plus-oil-market'
where source_id = 'inrae_feed_tables'
  and ingredient_key = 'soybean-meal-46-protein-plus-oil'
  and enabled = true;
