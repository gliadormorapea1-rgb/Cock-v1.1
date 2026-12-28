import assert from "node:assert/strict";
import { extractFeedComposition } from "../supabase/functions/_shared/feed-source-extractor.ts";
const feedipediaHtml=`<html><head><title>Maize grain | Feedipedia</title><meta property="article:published_time" content="2025-03-10T00:00:00Z"></head><body><h1>Maize grain, North Africa</h1><table><tr><th>Parameter</th><th>Unit</th><th>Avg</th><th>SD</th><th>Min</th><th>Max</th><th>Nb</th></tr><tr><td>Dry matter</td><td>% as fed</td><td>86.2</td><td>1.1</td><td>84.9</td><td>90.6</td><td>78</td></tr><tr><td>Crude protein</td><td>% DM</td><td>8.8</td><td>0.5</td><td>8.1</td><td>10.5</td><td>78</td></tr><tr><td>Crude fibre</td><td>% DM</td><td>2.7</td><td>0.4</td><td>2.0</td><td>3.4</td><td>7</td></tr><tr><td>Ether extract</td><td>% DM</td><td>4.3</td><td>0.2</td><td>3.8</td><td>4.7</td><td>58</td></tr><tr><td>Calcium</td><td>g/kg DM</td><td>1.8</td><td>0.5</td><td>1.0</td><td>2.0</td><td>4</td></tr><tr><td>Phosphorus</td><td>g/kg DM</td><td>2.7</td><td>0.5</td><td>2.0</td><td>3.2</td><td>6</td></tr><tr><td>Gross energy</td><td>MJ/kg DM</td><td>18.7</td></tr></table></body></html>`;
const a=extractFeedComposition({source:"feedipedia",html:feedipediaHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-grain?tab=nutritional-tables"});
assert.equal(a.publicationDate,"2025-03-10");
assert.equal(a.values.find(x=>x.fieldKey==="cp_pct")?.value,8.8*.862);
assert.equal(a.values.find(x=>x.fieldKey==="ca_pct")?.value,.18*.862);
assert.equal(a.values.some(x=>x.fieldKey==="amen_kcal_kg"),false,"gross energy must never be mislabelled as AMEn");
const feedtablesHtml=`<html><head><title>Maize | Feed Tables</title></head><body><h1>Maize</h1><table><tr><th>Parameter</th><th>As fed</th><th>On DM</th><th>Unit</th><th>Other</th><th>Unit</th><th>SD</th><th>Range</th><th>Count</th></tr><tr><td>Dry matter</td><td>86.3</td><td>100</td><td>%</td><td></td><td>-</td><td>1.2</td><td>78.6 -98.7</td><td>7222</td></tr><tr><td>Crude protein</td><td>7.6</td><td>8.8</td><td>%</td><td></td><td>-</td><td>0.6</td><td>5.7 -10.8</td><td>7801</td></tr><tr><td>Calcium</td><td>0.4</td><td>0.5</td><td>g/kg</td><td></td><td>-</td><td>0.4</td><td>0 -8.4</td><td>934</td></tr><tr><td>AMEn broiler (kcal)</td><td>3090</td><td>3590</td><td>kcal/kg</td><td></td><td>-</td><td>120</td><td>2950 -3360</td><td>11</td></tr><tr><td>Available P broiler</td><td>0.6</td><td>0.7</td><td>g/kg</td><td></td><td>-</td><td></td><td></td><td></td></tr><tr><td>Lysine, ileal standardized, poultry</td><td>2.1</td><td>2.4</td><td>g/kg</td><td>90</td><td>%</td><td></td><td></td><td></td></tr><tr><td>Methionine, ileal standardized, poultry</td><td>1.5</td><td>1.8</td><td>g/kg</td><td>94</td><td>%</td><td></td><td></td><td></td></tr><tr><td>Phenylalanine, ileal standardized, poultry</td><td>3.4</td><td>4.0</td><td>g/kg</td><td>93</td><td>%</td><td></td><td></td><td></td></tr><tr><td>ADF</td><td>2.1</td><td>2.4</td><td>%</td><td></td><td>-</td><td></td><td></td><td>180</td></tr><tr><td>NDF</td><td>5.2</td><td>5.8</td><td>%</td><td></td><td>-</td><td></td><td></td><td>175</td></tr></table></body></html>`;
const b=extractFeedComposition({source:"inrae_feed_tables",html:feedtablesHtml,sourceUrl:"https://www.feedtables.com/content/maize"});
assert.equal(b.values.find(x=>x.fieldKey==="cp_pct")?.value,7.6);
assert.equal(b.values.find(x=>x.fieldKey==="ca_pct")?.value,.04);
assert.equal(b.values.find(x=>x.fieldKey==="amen_kcal_kg")?.value,3090,"broiler AMEn must be extracted from the poultry-specific row");
assert.equal(b.values.find(x=>x.fieldKey==="p_available_pct")?.value,.06);
assert.ok(Math.abs((b.values.find(x=>x.fieldKey==="sid_lysine_pct")?.value ?? 0)-.21)<1e-9);
assert.equal(b.values.find(x=>x.fieldKey==="sid_lysine_pct")?.basis,"standardized_ileal_digestible");
assert.ok(Math.abs((b.values.find(x=>x.fieldKey==="sid_methionine_pct")?.value ?? 0)-.15)<1e-9);
assert.ok(Math.abs((b.values.find(x=>x.fieldKey==="sid_phenylalanine_pct")?.value ?? 0)-.34)<1e-9);
assert.equal(b.values.find(x=>x.fieldKey==="adf_pct")?.value,2.1);
assert.equal(b.values.find(x=>x.fieldKey==="ndf_pct")?.value,5.2);
const noDm=extractFeedComposition({source:"feedipedia",html:"<table><tr><td>Crude protein</td><td>% DM</td><td>9</td></tr></table>",sourceUrl:"https://feedipedia.fao.org/x"});
assert.equal(noDm.values.length,0,"DM values must not be converted without a DM value");
const regionalHtml=`<html><body><h2>Maize grain, Europe</h2><div>86.3 Dry matter % as fed 9.4 Crude protein % DM 1.0 Calcium g/kg DM</div><h2>Maize grain, North Africa and Middle-east</h2><div>86.2 Dry matter % as fed 8.8 Crude protein % DM 1.8 Calcium g/kg DM</div></body></html>`;
const regional=extractFeedComposition({source:"feedipedia",html:regionalHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-grain",region:"North Africa and Middle-east"});
assert.equal(regional.values.find(x=>x.fieldKey==="cp_pct")?.value,8.8*.862,"the selected regional panel must be used, not the first region");
assert.equal(regional.values.find(x=>x.fieldKey==="ca_pct")?.value,.18*.862,"g/kg DM must be normalized to percent as-fed");
const missingRegion=extractFeedComposition({source:"feedipedia",html:regionalHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-grain",region:"Mars"});
assert.equal(missingRegion.values.length,0,"unknown regional panel must fail closed rather than mixing regional averages");

const forageHtml=`<html><head><title>Maize silage | Feedipedia</title></head><body><h2>Maize silage, dry matter 25-30%</h2><table><tr><td>Dry matter</td><td>% as fed</td><td>28.2</td></tr><tr><td>Crude protein</td><td>% DM</td><td>7.2</td></tr><tr><td>ADF</td><td>% DM</td><td>24.6</td></tr><tr><td>NDF</td><td>% DM</td><td>46.1</td></tr><tr><td>Ash</td><td>% DM</td><td>3.9</td></tr></table><h2>Maize silage, dry matter 30-35%</h2><table><tr><td>Dry matter</td><td>% as fed</td><td>32.5</td></tr><tr><td>Crude protein</td><td>% DM</td><td>6.9</td></tr><tr><td>ADF</td><td>% DM</td><td>23.3</td></tr><tr><td>NDF</td><td>% DM</td><td>44.3</td></tr></table></body></html>`;
const forage=extractFeedComposition({source:"feedipedia",html:forageHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables",region:"Maize silage, dry matter 30-35%"});
assert.equal(forage.values.find(x=>x.fieldKey==="dm_pct")?.value,32.5);
assert.ok(Math.abs((forage.values.find(x=>x.fieldKey==="cp_pct")?.value??0)-6.9*.325)<1e-9,"silage CP must be converted from DM to as-fed using the selected silage DM");
assert.ok(Math.abs((forage.values.find(x=>x.fieldKey==="adf_pct")?.value??0)-23.3*.325)<1e-9);
assert.ok(Math.abs((forage.values.find(x=>x.fieldKey==="ndf_pct")?.value??0)-44.3*.325)<1e-9);
assert.equal(forage.values.find(x=>x.fieldKey==="cp_pct")?.basis,"dry_matter");
const visibleDate=extractFeedComposition({source:"feedipedia",html:"<html><body>Last updated on September 25, 2019, 14:17</body></html>",sourceUrl:"https://feedipedia.fao.org/feeds/test"});
assert.equal(visibleDate.publicationDate,"2019-09-25");
assert.equal(visibleDate.publishedDateKind,"modified");


const forageCardHtml=`<html><body><h2>Maize silage, dry matter 25-30%</h2><div>28.2 Dry matter % as fed 7.2 Crude protein % DM 24.6 ADF % DM 46.1 NDF % DM 3.9 Ash % DM</div><h2>Maize silage, dry matter 30-35%</h2><div>32.5 Dry matter % as fed 6.9 Crude protein % DM 23.3 ADF % DM 44.3 NDF % DM 3.7 Ash % DM</div></body></html>`;
const forageCards=extractFeedComposition({source:"feedipedia",html:forageCardHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables",region:"Maize silage, dry matter 30-35%"});
assert.equal(forageCards.values.find(x=>x.fieldKey==="dm_pct")?.value,32.5);
assert.ok(Math.abs((forageCards.values.find(x=>x.fieldKey==="cp_pct")?.value??0)-6.9*.325)<1e-9,"Feedipedia card-layout CP must convert from DM to as-fed");
assert.ok(Math.abs((forageCards.values.find(x=>x.fieldKey==="adf_pct")?.value??0)-23.3*.325)<1e-9,"Feedipedia card-layout ADF must be extracted");
assert.ok(Math.abs((forageCards.values.find(x=>x.fieldKey==="ndf_pct")?.value??0)-44.3*.325)<1e-9,"Feedipedia card-layout NDF must be extracted");


const mixedForageHtml=`<html><body><h2>Maize silage, dry matter 30-35%</h2><table><tr><td>Dry matter</td><td>% as fed</td><td>32.5</td></tr></table><div>6.9 Crude protein % DM 23.3 ADF % DM 44.3 NDF % DM</div></body></html>`;
const mixedForage=extractFeedComposition({source:"feedipedia",html:mixedForageHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables",region:"Maize silage, dry matter 30-35%"});
assert.ok(Math.abs((mixedForage.values.find(x=>x.fieldKey==="cp_pct")?.value??0)-6.9*.325)<1e-9,"card fallback must fill nutrients missing from a partial HTML table");


const lowDmSilageHtml=`<html><body><h2>Maize silage, dry matter &lt; 25%</h2><div>23.5 Dry matter % as fed 8 Crude protein % DM 27 ADF % DM 49.3 NDF % DM</div></body></html>`;
const lowDmSilage=extractFeedComposition({source:"feedipedia",html:lowDmSilageHtml,sourceUrl:"https://feedipedia.fao.org/feeds/maize-silage?tab=nutritional-tables",region:"Maize silage, dry matter < 25%"});
assert.equal(lowDmSilage.values.find(x=>x.fieldKey==="dm_pct")?.value,23.5,"escaped less-than signs in Feedipedia section headings must remain searchable");
assert.ok(Math.abs((lowDmSilage.values.find(x=>x.fieldKey==="cp_pct")?.value??0)-8*.235)<1e-9);

console.log("Feed source extraction adapter tests passed.");
