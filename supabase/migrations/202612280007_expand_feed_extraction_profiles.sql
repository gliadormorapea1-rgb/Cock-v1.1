-- Expand source-approved extraction profiles for protein meals, by-products, hay and silage.
-- Every profile selects a specific Feedipedia subsection where a page contains multiple products.
-- No extracted values are written into active ingredient matrices automatically.

insert into public.scientific_feed_extraction_profiles
 (id,source_id,ingredient_key,feed_name,source_page_url,region,enabled)
values
 ('feedipedia_soybean_44_46','feedipedia','soybean-meal-44-46','Soybean meal 44-46% reference matrix','https://feedipedia.fao.org/feeds/soybean-meal?tab=nutritional-tables','Soybean meal, low protein, type 44-46 and similar',true),
 ('feedipedia_sunflower_meal','feedipedia','sunflower-meal-36-market','Sunflower meal, solvent-extracted non-dehulled','https://feedipedia.fao.org/feeds/sunflower-meal?tab=nutritional-tables','Sunflower meal, solvent-extracted, non-dehulled',true),
 ('feedipedia_wheat_bran','feedipedia','wheat-bran-market','Wheat bran','https://feedipedia.fao.org/feeds/wheat-bran?tab=nutritional-tables','Wheat bran',true),
 ('feedipedia_corn_gluten_feed','feedipedia','corn-gluten-feed-market','Corn gluten feed','https://feedipedia.fao.org/feeds/corn-gluten-feed?tab=nutritional-tables','Corn gluten feed',true),
 ('feedipedia_corn_gluten_meal','feedipedia','corn-gluten-meal-60-market','Corn gluten meal','https://feedipedia.fao.org/feeds/corn-gluten-meal?tab=nutritional-tables','Maize gluten meal',true),
 ('feedipedia_ddgs','feedipedia','ddgs-market','Maize DDGS','https://feedipedia.fao.org/feeds/corn-distillers-grain?tab=nutritional-tables','Maize distillers dried grains and solubles',true),
 ('feedipedia_alfalfa_hay','feedipedia','alfalfa-hay-market','Alfalfa hay','https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables','Alfalfa hay',true),
 ('feedipedia_timothy_hay','feedipedia','timothy-hay-market','Timothy hay','https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables','Timothy (Phleum pratense), hay',true),
 ('feedipedia_sorghum_hay','feedipedia','sorghum-hay-market','Sorghum hay','https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables','Sorghum hay',true),
 ('feedipedia_buffel_hay','feedipedia','buffel-grass-hay-market','Buffel grass hay','https://feedipedia.fao.org/feeds/buffel-grass-cenchrus-ciliaris?tab=nutritional-tables','Buffel grass (Cenchrus ciliaris), hay',true),
 ('feedipedia_maize_silage_lt25','feedipedia','maize-silage-under25-market','Maize silage DM below 25%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter < 25%',true),
 ('feedipedia_maize_silage_25_30','feedipedia','maize-silage-25-30-market','Maize silage DM 25-30%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 25-30%',true),
 ('feedipedia_maize_silage_30_35','feedipedia','maize-silage-30-35-market','Maize silage DM 30-35%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 30-35%',true),
 ('feedipedia_maize_silage_35_40','feedipedia','maize-silage-35-40-market','Maize silage DM 35-40%','https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables','Maize silage, dry matter 35-40%',true),
 ('feedipedia_alfalfa_silage','feedipedia','alfalfa-silage-market','Alfalfa silage','https://feedipedia.fao.org/feeds/alfalfa-medicago-sativa?tab=nutritional-tables','Alfalfa, silage',true),
 ('feedipedia_sorghum_silage','feedipedia','sorghum-silage-market','Sorghum silage','https://feedipedia.fao.org/feeds/sorghum-forage?tab=nutritional-tables','Sorghum, aerial part, silage',true),
 ('feedipedia_timothy_silage','feedipedia','timothy-silage-market','Timothy silage','https://feedipedia.fao.org/feeds/timothy-grass-phleum-pratense?tab=nutritional-tables','Timothy grass (Phleum pratense) silage',true),
 ('feedtables_soybean_46','inrae_feed_tables','soybean-meal-46-market','Soybean meal 46% – INRAE Feed Tables','https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil','global',true),
 ('feedtables_sunflower_meal','inrae_feed_tables','sunflower-meal-36-market','Sunflower meal, oil below 5%, non-dehulled','https://www.feedtables.com/content/sunflower-meal-oil-5-non-dehulled','global',true),
 ('feedtables_wheat_bran','inrae_feed_tables','wheat-bran-market','Wheat bran – INRAE Feed Tables','https://www.feedtables.com/content/wheat-bran','global',true),
 ('feedtables_corn_gluten_feed','inrae_feed_tables','corn-gluten-feed-market','Corn gluten feed – INRAE Feed Tables','https://www.feedtables.com/content/corn-gluten-feed','global',true),
 ('feedtables_corn_gluten_meal','inrae_feed_tables','corn-gluten-meal-60-market','Corn gluten meal – INRAE Feed Tables','https://www.feedtables.com/content/corn-gluten-meal','global',true),
 ('feedtables_ddgs','inrae_feed_tables','ddgs-market','Maize DDGS, oil below 6%, dried','https://www.feedtables.com/content/maize-distillers-grains-and-solubles-oil-6-dried','global',true)
on conflict(source_id,ingredient_key,source_page_url) do update
set feed_name=excluded.feed_name,region=excluded.region,enabled=excluded.enabled;

comment on table public.scientific_feed_extraction_profiles is
'Approved source-specific feed pages and subsections. Hay and silage profiles are for ruminant reference only and remain locked out of poultry formulation.';
