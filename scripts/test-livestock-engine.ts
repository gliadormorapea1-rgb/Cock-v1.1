import assert from 'node:assert/strict';
import {LIVESTOCK_DISEASES} from '../src/data/livestockDiseasesData.ts';
import {calculateLivestockRation,summarizeHerd,validateAnimalTag,summarizeEvents} from '../src/utils/livestockEngine.ts';
import type {LivestockAnimal,LivestockFeedIngredient,LivestockEvent} from '../src/data/livestockData.ts';
import {LIVESTOCK_SCIENTIFIC_SOURCES,SCIENTIFIC_FEED_REFERENCES} from '../src/data/livestockScientificData.ts';
import {LIVESTOCK_REQUIREMENT_PROFILES,BEEF_GROWTH_REFERENCE} from '../src/data/livestockRequirementsData.ts';
import {calculateBeefGrowthRequirements,calculateDairyReferenceDailyAmounts,getSmallRuminantReferenceProfile} from '../src/utils/livestockRequirementsEngine.ts';
const ingredients:LivestockFeedIngredient[]=[
{id:'a',name:'علف أ',dryMatterPct:90,crudeProteinPct:20,meMcalKg:2.5,ndfPct:30,calciumPct:1,phosphorusPct:.5,nutrientBasis:'dry_matter',sourceKind:'lab',priceEgpPerKg:10},
{id:'b',name:'علف ب',dryMatterPct:88,crudeProteinPct:10,meMcalKg:2.8,ndfPct:20,calciumPct:.5,phosphorusPct:.3,nutrientBasis:'dry_matter',sourceKind:'lab',priceEgpPerKg:8}
];
const result=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:60},{speciesId:'cattle',ingredientId:'b',inclusionPct:40}],ingredients,1000);
assert.equal(result.isComplete,true);
const withUnused=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:100},{speciesId:'cattle',ingredientId:'empty',inclusionPct:0}],ingredients,100);
assert.equal(withUnused.crudeProteinPct,20,'zero-inclusion ingredients must not invalidate weighted nutrient averages');assert.equal(result.totalInclusionPct,100);assert.ok(Math.abs((result.crudeProteinPct??0)-16.053811659192824)<1e-9,'protein is calculated on total dry matter, not as-fed weight');assert.equal(result.batchKg,1000);assert.equal(result.ingredientResults[0].kg,600);assert.equal(result.totalAsFedKg,1000);assert.ok(Math.abs((result.totalDryMatterKg??0)-892)<1e-9);assert.ok(Math.abs((result.totalCostEgp??0)-9200)<1e-9);
assert.equal(calculateLivestockRation([{ingredientId:'a',inclusionPct:80}],ingredients).isComplete,false);
const missingEnergy=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:100}],[{...ingredients[0],meMcalKg:null}]); assert.equal(missingEnergy.missingData.some(x=>x.includes('الطاقة ME')),true);
const animals=[{id:'1',tag:'C-01',speciesId:'cattle',breed:'بلدي',sex:'female',birthDate:'2024-01-01',weightKg:400,status:'active',purpose:'dairy',source:'',notes:'',createdAt:''}] as LivestockAnimal[];
assert.equal(summarizeHerd(animals).total,1);assert.equal(summarizeHerd(animals).females,1);assert.equal(validateAnimalTag('c-01',animals),false);assert.equal(validateAnimalTag('C-02',animals),true);
const events=[{id:'e1',animalId:'1',animalTag:'C-01',speciesId:'cattle',type:'milk',date:'2026-01-01',title:'حليب',details:'',quantity:12,unit:'لتر',amount:null,createdAt:''},{id:'e2',animalId:'1',animalTag:'C-01',speciesId:'cattle',type:'expense',date:'2026-01-01',title:'علف',details:'',quantity:null,unit:'',amount:100,createdAt:''}] as LivestockEvent[];
assert.equal(summarizeEvents(events).milkLitres,12);assert.equal(summarizeEvents(events).expenses,100);
assert.equal(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id==='nasem-dairy-2021'),true);
assert.equal(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id==='nrc-small-ruminants-2007'),true);
assert.equal(SCIENTIFIC_FEED_REFERENCES.length>=4,true);
for(const feed of SCIENTIFIC_FEED_REFERENCES){assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id===feed.sourceId));for(const item of Object.values(feed.values)){assert.ok(item.min<=item.mean&&item.mean<=item.max);}}
assert.equal(SCIENTIFIC_FEED_REFERENCES.find(x=>x.id==='maize-na-me')?.values.crudeProteinDM?.mean,8.8);
console.log('Livestock engine and scientific reference tests passed');

const asFedBasis:LivestockFeedIngredient={...ingredients[0],id:'c',name:'علف محسوب كما يقدم',dryMatterPct:50,crudeProteinPct:10,nutrientBasis:'as_fed'};
const asFedResult=calculateLivestockRation([{speciesId:'sheep',ingredientId:'c',inclusionPct:100}],[asFedBasis],100);
assert.equal(asFedResult.crudeProteinPct,20,'as-fed nutrient values must be converted to a dry-matter basis');
const unknownBasis=calculateLivestockRation([{speciesId:'cattle',ingredientId:'u',inclusionPct:100}],[{...ingredients[0],id:'u',nutrientBasis:'unknown'}],100);
assert.equal(unknownBasis.crudeProteinPct,null,'unknown legacy basis must not be silently assumed');
assert.equal(unknownBasis.isComplete,false);
const mixed=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:50},{speciesId:'buffalo',ingredientId:'b',inclusionPct:50}],ingredients,100);
assert.equal(mixed.mixedSpecies,true,'one ration cannot mix species');
assert.equal(mixed.isComplete,false);
const noPrice=calculateLivestockRation([{speciesId:'cattle',ingredientId:'x',inclusionPct:100}],[{...ingredients[0],id:'x',priceEgpPerKg:null}],100);
assert.equal(noPrice.totalCostEgp,null,'cost must be unavailable if a price is missing');

assert.equal(LIVESTOCK_REQUIREMENT_PROFILES.some(p=>p.id==='dairy-early-lactation'&&p.metrics.some(m=>m.key==='dmi'&&m.value===25.8)),true);
assert.equal(LIVESTOCK_REQUIREMENT_PROFILES.some(p=>p.id==='sheep-maintenance'),true);
assert.equal(LIVESTOCK_REQUIREMENT_PROFILES.some(p=>p.id==='goat-general'),true);
assert.equal(LIVESTOCK_REQUIREMENT_PROFILES.find(p=>p.id==='camel-maintenance')?.metrics.find(m=>m.key==='me')?.value,104);
assert.equal(LIVESTOCK_REQUIREMENT_PROFILES.find(p=>p.id==='buffalo-research-needed')?.status,'not_available');
assert.equal(BEEF_GROWTH_REFERENCE.rows.length,7);
for(const row of BEEF_GROWTH_REFERENCE.rows){assert.equal(row.neGain.length,5);assert.equal(row.mpKgDay.length,5);assert.equal(row.cpKgDay.length,5);}
for(const profile of LIVESTOCK_REQUIREMENT_PROFILES){if(profile.status!=='not_available')assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id===profile.sourceId),profile.id+' must have a registered source');}

const exactGrid = calculateBeefGrowthRequirements({bodyWeightKg:272,averageDailyGainKg:0.91});
assert.equal(exactGrid.status,'calculated');
if(exactGrid.status==='calculated'){
 assert.equal(exactGrid.netEnergyMaintenanceMcalDay,5);
 assert.equal(exactGrid.netEnergyGainMcalDay,2.58);
 assert.equal(exactGrid.metabolizableProteinKgDay,0.51);
 assert.equal(exactGrid.crudeProteinKgDay,0.79);
}
const interpolated = calculateBeefGrowthRequirements({bodyWeightKg:317.5,averageDailyGainKg:1.135});
assert.equal(interpolated.status,'calculated');
if(interpolated.status==='calculated'){
 assert.ok(Math.abs(interpolated.netEnergyMaintenanceMcalDay-5.605)<1e-9);
 assert.ok(Math.abs(interpolated.netEnergyGainMcalDay-3.6975)<1e-9);
 assert.ok(Math.abs(interpolated.metabolizableProteinKgDay-0.6025)<1e-9);
 assert.ok(Math.abs(interpolated.crudeProteinKgDay-0.9375)<1e-9);
 assert.ok(interpolated.sourceUrl.includes('msdvetmanual.com'));
}
const outOfRangeWeight=calculateBeefGrowthRequirements({bodyWeightKg:700,averageDailyGainKg:0.9});
assert.equal(outOfRangeWeight.status,'unavailable','must refuse weight extrapolation');
const outOfRangeGain=calculateBeefGrowthRequirements({bodyWeightKg:300,averageDailyGainKg:2});
assert.equal(outOfRangeGain.status,'unavailable','must refuse ADG extrapolation');
const invalidInput=calculateBeefGrowthRequirements({bodyWeightKg:0,averageDailyGainKg:-0.1});
assert.equal(invalidInput.status,'unavailable');
console.log('Livestock requirements interpolation tests passed');

const dairyReference = calculateDairyReferenceDailyAmounts('dairy-early-lactation');
assert.equal(dairyReference.status,'calculated');
if(dairyReference.status==='calculated'){
 assert.equal(dairyReference.dryMatterIntakeKgDay,25.8);
 assert.ok(Math.abs(dairyReference.dailyMetrics.find(m=>m.key==='cp')!.dailyAmount-4.4892)<1e-9);
 assert.ok(Math.abs(dairyReference.dailyMetrics.find(m=>m.key==='mp')!.dailyAmount-2.6316)<1e-9);
 assert.ok(Math.abs(dairyReference.dailyMetrics.find(m=>m.key==='nel')!.dailyAmount-46.44)<1e-9);
 assert.ok(Math.abs(dairyReference.dailyMetrics.find(m=>m.key==='ca')!.dailyAmount-165.12)<1e-9);
 assert.equal(dairyReference.dailyMetrics.find(m=>m.key==='ca')!.dailyUnit,'g/day');
 assert.ok(dairyReference.profile.sourceUrl.includes('merckvetmanual.com'));
}
const wrongSpeciesReference=calculateDairyReferenceDailyAmounts('sheep-maintenance');
assert.equal(wrongSpeciesReference.status,'unavailable','dairy reference calculator must reject other species');
const missingDairyReference=calculateDairyReferenceDailyAmounts('missing-profile');
assert.equal(missingDairyReference.status,'unavailable');
console.log('Dairy reference daily amount tests passed');

const sheepProfile = getSmallRuminantReferenceProfile('sheep-maintenance');
assert.equal(sheepProfile.status,'available');
if(sheepProfile.status==='available'){
 assert.equal(sheepProfile.profile.speciesId,'sheep');
 assert.equal(sheepProfile.profile.sourceId,'merck-sheep-2025');
 assert.equal(sheepProfile.profile.metrics.find(m=>m.key==='cp')?.value,7);
 assert.equal(sheepProfile.profile.metrics.find(m=>m.key==='tdn')?.value,50);
}
const goatProfile = getSmallRuminantReferenceProfile('goat-general');
assert.equal(goatProfile.status,'available');
if(goatProfile.status==='available'){
 assert.equal(goatProfile.profile.speciesId,'goat');
 assert.equal(goatProfile.profile.sourceId,'merck-goat-2026');
 assert.equal(goatProfile.profile.metrics.find(m=>m.key==='cp-kid-young')?.value,16);
 assert.equal(goatProfile.profile.metrics.find(m=>m.key==='cp-early-lact')?.value,20);
 assert.equal(goatProfile.profile.metrics.find(m=>m.key==='ca-lact')?.value,.65);
}
assert.equal(getSmallRuminantReferenceProfile('dairy-early-lactation').status,'unavailable','small-ruminant lookup must reject dairy cattle profiles');
assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id==='merck-sheep-2025'&&s.url.includes('/nutrition-sheep/')));
assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id==='merck-goat-2026'&&s.url.includes('/nutrition-goats/')));
console.log('Sheep and goat reference profile tests passed');

assert.ok(LIVESTOCK_DISEASES.length>=18,'disease library should include the expanded source-reviewed set');
for(const id of ['brucellosis','orf','caseous-lymphadenitis','coccidiosis-sheep','coccidiosis-goat','mastitis-cattle','milk-fever','bloat','footrot-sheep','small-ruminant-pneumonia','haemorrhagic-septicaemia','theileriosis-cattle','surra-camel']){
 assert.ok(LIVESTOCK_DISEASES.some(d=>d.id===id),'missing disease record: '+id);
}
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='brucellosis')?.zoonotic.includes('مشترك'),'brucellosis must be marked zoonotic');
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='coccidiosis-sheep')?.speciesIds,['sheep']);
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='coccidiosis-goat')?.speciesIds,['goat']);
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='orf')?.zoonotic.includes('مشترك'));
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='milk-fever')?.urgency==='emergency');
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='haemorrhagic-septicaemia')?.speciesIds,['cattle','buffalo']);
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='theileriosis-cattle')?.speciesIds,['cattle']);
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='surra-camel')?.speciesIds,['camel']);

assert.ok(LIVESTOCK_DISEASES.length>=5,'disease library should include at least five reviewed records');
assert.equal(new Set(LIVESTOCK_DISEASES.map(d=>d.id)).size,LIVESTOCK_DISEASES.length,'disease ids must be unique');
for(const disease of LIVESTOCK_DISEASES){
 assert.ok(disease.nameAr&&disease.nameEn&&disease.agent&&disease.summary,'disease core fields required: '+disease.id);
 assert.ok(disease.speciesIds.length>0,'species scope required: '+disease.id);
 assert.ok(disease.clinicalSigns.length>0&&disease.diagnostics.length>0&&disease.prevention.length>0,'clinical, diagnostic and prevention data required: '+disease.id);
 assert.ok(disease.sourceLinks.length>0&&disease.sourceIds.length>0,'source references required: '+disease.id);
 for(const sourceId of disease.sourceIds) assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(source=>source.id===sourceId),'missing source registry entry '+sourceId+' for '+disease.id);
}
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='fmd')?.speciesIds,['cattle','buffalo','sheep','goat']);
assert.ok(!LIVESTOCK_DISEASES.find(d=>d.id==='fmd')?.speciesIds.includes('camel'),'dromedary camels must not be added as FMD susceptible');
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='goat-enterotoxemia')?.speciesIds,['goat'],'goat-only source must not be generalized to sheep');
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='ppr')?.urgency==='emergency');
console.log('Livestock disease library validation passed');
