import assert from 'node:assert/strict';
import {LIVESTOCK_DISEASES} from '../src/data/livestockDiseasesData.ts';
import {calculateLivestockRation,optimizeLivestockLeastCost,summarizeHerd,validateAnimalTag,summarizeEvents} from '../src/utils/livestockEngine.ts';
import type {LivestockAnimal,LivestockFeedIngredient,LivestockEvent} from '../src/data/livestockData.ts';
import {LIVESTOCK_SCIENTIFIC_SOURCES,SCIENTIFIC_FEED_REFERENCES} from '../src/data/livestockScientificData.ts';
import {LIVESTOCK_REQUIREMENT_PROFILES,BEEF_GROWTH_REFERENCE} from '../src/data/livestockRequirementsData.ts';
import {calculateBeefGrowthRequirements,calculateDairyReferenceDailyAmounts,getSmallRuminantReferenceProfile} from '../src/utils/livestockRequirementsEngine.ts';
import {calculateExpectedDate,calculateExpensePerMilkUnit,calculateWeightChange,getUpcomingCalvingDates,getUpcomingHealthFollowUps,summarizeFinancials,summarizeMilkProduction} from '../src/utils/livestockOperationsEngine.ts';
import {calculateBuffaloDairyRequirements} from '../src/utils/livestockRequirementsEngine.ts';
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
const missingStarchConstraint=optimizeLivestockLeastCost(ingredients,1000,{minMeMcalKgDM:2.4,maxStarchPctDM:35},'cattle');
assert.equal(missingStarchConstraint.status,'blocked','starch constraints must block ingredients without starch analysis');
const analysedIngredients=ingredients.map(item=>({...item,adfPct:25,starchPct:30,etherExtractPct:3}));
const extendedNutrientSolution=optimizeLivestockLeastCost(analysedIngredients,1000,{minMeMcalKgDM:2.4,minAdfPctDM:20,maxAdfPctDM:35,maxStarchPctDM:40,maxEtherExtractPctDM:6},'cattle');
assert.equal(extendedNutrientSolution.status,'optimal','ADF, starch and ether extract constraints should be enforced when lab data exists');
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
const individualDmiReference=calculateDairyReferenceDailyAmounts('dairy-early-lactation',20);
assert.equal(individualDmiReference.status,'calculated');
if(individualDmiReference.status==='calculated')assert.ok(Math.abs(individualDmiReference.dailyMetrics.find(m=>m.key==='cp')!.dailyAmount-3.48)<1e-9);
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

assert.equal(LIVESTOCK_DISEASES.length,17,'disease library is limited to cattle and buffalo');
for(const id of ['fmd','lsd','brucellosis','mastitis-cattle','milk-fever','bloat','haemorrhagic-septicaemia','theileriosis-cattle','anthrax','mammalian-tuberculosis','bovine-babesiosis','bovine-viral-diarrhoea','infectious-bovine-rhinotracheitis','bovine-anaplasmosis','paratuberculosis-cattle','contagious-bovine-pleuropneumonia','leptospirosis-cattle']){
 assert.ok(LIVESTOCK_DISEASES.some(d=>d.id===id),'missing cattle/buffalo disease: '+id);
}
for(const excluded of ['ppr','goat-enterotoxemia','goat-pregnancy-toxemia','orf','caseous-lymphadenitis','coccidiosis-sheep','coccidiosis-goat','footrot-sheep','small-ruminant-pneumonia','surra-camel']){
 assert.ok(!LIVESTOCK_DISEASES.some(d=>d.id===excluded),'excluded species disease remains: '+excluded);
}
for(const disease of LIVESTOCK_DISEASES) assert.ok(disease.speciesIds.every(id=>id==='cattle'||id==='buffalo'),'disease species must be cattle or buffalo only');
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='fmd')?.speciesIds,['cattle','buffalo']);
assert.deepEqual(LIVESTOCK_DISEASES.find(d=>d.id==='haemorrhagic-septicaemia')?.speciesIds,['cattle','buffalo']);
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='brucellosis')?.zoonotic.includes('مشترك'),'brucellosis must be marked zoonotic');
assert.ok(LIVESTOCK_DISEASES.find(d=>d.id==='milk-fever')?.urgency==='emergency');

assert.ok(LIVESTOCK_DISEASES.length>=5,'disease library should include at least five reviewed records');
assert.equal(new Set(LIVESTOCK_DISEASES.map(d=>d.id)).size,LIVESTOCK_DISEASES.length,'disease ids must be unique');
for(const disease of LIVESTOCK_DISEASES){
 assert.ok(disease.nameAr&&disease.nameEn&&disease.agent&&disease.summary,'disease core fields required: '+disease.id);
 assert.ok(disease.speciesIds.length>0,'species scope required: '+disease.id);
 assert.ok(disease.clinicalSigns.length>0&&disease.diagnostics.length>0&&disease.prevention.length>0,'clinical, diagnostic and prevention data required: '+disease.id);
 assert.ok(disease.sourceLinks.length>0&&disease.sourceIds.length>0,'source references required: '+disease.id);
 for(const sourceId of disease.sourceIds) assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(source=>source.id===sourceId),'missing source registry entry '+sourceId+' for '+disease.id);
}
console.log('Livestock disease library validation passed');

const operationEvents:LivestockEvent[]=[
 {id:'m1',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'milk',date:'2026-12-20',title:'milk',details:'',quantity:12,unit:'L',amount:null,createdAt:''},
 {id:'m2',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'milk',date:'2026-12-21',title:'milk',details:'',quantity:14,unit:'L',amount:null,createdAt:''},
 {id:'w1',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'weight',date:'2026-12-01',title:'weight',details:'',quantity:300,unit:'kg',amount:null,createdAt:''},
 {id:'w2',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'weight',date:'2026-12-11',title:'weight',details:'',quantity:310,unit:'kg',amount:null,createdAt:''},
 {id:'h1',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'health',date:'2026-12-01',title:'تحصين',details:'موعد المتابعة: 2026-12-28',quantity:null,unit:'',amount:null,createdAt:''},
 {id:'e1',animalId:'',animalTag:'القطيع العام',speciesId:'cattle',type:'expense',date:'2026-12-22',title:'علف',details:'علف',quantity:null,unit:'',amount:500,createdAt:''},
 {id:'s1',animalId:'',animalTag:'القطيع العام',speciesId:'cattle',type:'sale',date:'2026-12-22',title:'لبن',details:'لبن',quantity:null,unit:'',amount:900,createdAt:''}
];
assert.equal(calculateExpectedDate('2026-12-01',30),'2026-12-31');
assert.equal(calculateExpectedDate('2026-02-30',30),null);
assert.equal(calculateExpectedDate('2026-12-01',0),null);
const milkSummary=summarizeMilkProduction(operationEvents,'2026-12-01');
assert.equal(milkSummary.total,26);
assert.equal(milkSummary.records,2);
assert.equal(milkSummary.animalCount,1);
const financeSummary=summarizeFinancials(operationEvents,'2026-12-01','2026-12-31');
assert.equal(financeSummary.incomeEgp,900);
assert.equal(financeSummary.expensesEgp,500);
assert.equal(financeSummary.netEgp,400);
assert.equal(financeSummary.byAnimal[0]?.netEgp,400);
assert.equal(financeSummary.byCategory.find(x=>x.label==='الأعلاف والتغذية')?.expensesEgp,500);
assert.equal(financeSummary.byCategory.find(x=>x.label==='مبيعات اللبن')?.incomeEgp,900);
assert.equal(getUpcomingHealthFollowUps(operationEvents,'2026-12-25')[0]?.followUpDate,'2026-12-28');
const weightChange=calculateWeightChange(operationEvents,'a1');
assert.equal(weightChange?.change,10);
assert.equal(weightChange?.days,10);
assert.equal(weightChange?.kgPerDay,1);
console.log('Livestock operations analytics and workflow calculations passed');

const mixedMilk=[...operationEvents,{id:'m3',animalId:'a2',animalTag:'A2',speciesId:'buffalo',type:'milk',date:'2026-12-22',title:'milk',details:'',quantity:5,unit:'kg',amount:null,createdAt:''}];
const mixedSummary=summarizeMilkProduction(mixedMilk,'2026-12-01');
assert.equal(mixedSummary.total,null,'mixed units must not be summed');
assert.equal(mixedSummary.totalsByUnit.length,2);
assert.equal(calculateExpensePerMilkUnit(operationEvents,'2026-12-01','2026-12-31'),500/26);
const calvingEvents:LivestockEvent[]=[{id:'r1',animalId:'a1',animalTag:'A1',speciesId:'cattle',type:'reproduction',date:'2026-12-01',title:'تلقيح',details:'موعد الولادة التقديري: 2027-01-15',quantity:null,unit:'',amount:null,createdAt:''}];
assert.equal(getUpcomingCalvingDates(calvingEvents,'2026-12-25')[0]?.expectedDate,'2027-01-15');
console.log('Livestock production unit and calving forecast checks passed');

const buffaloDaily=calculateBuffaloDairyRequirements({bodyWeightKg:500,fatCorrectedMilk4PctKgDay:10});
assert.equal(buffaloDaily.status,'calculated');
if(buffaloDaily.status==='calculated'){
 assert.equal(buffaloDaily.maintenance.meMcalDay,14.2);
 assert.equal(buffaloDaily.milkProduction.meMcalDay,12.4);
 assert.ok(Math.abs(buffaloDaily.total.meMcalDay-26.6)<1e-9);
 assert.ok(Math.abs(buffaloDaily.total.tdnKgDay-6.9)<1e-9);
 assert.equal(buffaloDaily.total.crudeProteinGDay,1264);
 assert.ok(Math.abs(buffaloDaily.total.calciumGDay-47.3)<1e-9);
 assert.ok(Math.abs(buffaloDaily.total.phosphorusGDay-30.8)<1e-9);
}
assert.equal(calculateBuffaloDairyRequirements({bodyWeightKg:400,fatCorrectedMilk4PctKgDay:10}).status,'unavailable');
assert.equal(calculateBuffaloDairyRequirements({bodyWeightKg:650,fatCorrectedMilk4PctKgDay:10}).status,'unavailable');
assert.equal(calculateBuffaloDairyRequirements({bodyWeightKg:500,fatCorrectedMilk4PctKgDay:-1}).status,'unavailable');
assert.ok(LIVESTOCK_SCIENTIFIC_SOURCES.some(s=>s.id==='icar-ccari-buffalo'&&s.url==='https://ccari.res.in/dss/buffalo.html'));
console.log('Buffalo dairy source-bounded requirement calculator tests passed');

const leastCost=optimizeLivestockLeastCost(ingredients,100,{
 minCrudeProteinPctDM:14,minMeMcalKgDM:2.6,maxNdfPctDM:45,minCalciumPctDM:.7,minPhosphorusPctDM:.4
},'cattle');
assert.equal(leastCost.status,'optimal',leastCost.message);
assert.ok(leastCost.costEgp!==null&&leastCost.costEgp>0);
assert.ok(leastCost.costPerKg!==null&&leastCost.costPerKg>0);
assert.ok(Math.abs(leastCost.lines.reduce((sum,line)=>sum+line.kg,0)-100)<1e-5);
assert.ok(leastCost.lines.every(line=>line.kg>0&&line.inclusionPct>0));
assert.equal(optimizeLivestockLeastCost(ingredients,100,{minCrudeProteinPctDM:14},'cattle').status,'blocked');
assert.equal(optimizeLivestockLeastCost(ingredients,100,{minMeMcalKgDM:4},'cattle').status,'infeasible');
const missingNutrientIngredients:LivestockFeedIngredient[]=[...ingredients,{id:'c',name:'خامة ج',dryMatterPct:90,crudeProteinPct:15,meMcalKg:2.7,ndfPct:30,calciumPct:null,phosphorusPct:.4,nutrientBasis:'dry_matter',sourceKind:'lab',priceEgpPerKg:7}];
assert.equal(optimizeLivestockLeastCost(missingNutrientIngredients,100,{minMeMcalKgDM:2.5,minCalciumPctDM:.5},'buffalo').status,'blocked');
console.log('Livestock least-cost optimization tests passed');

assert.equal(SCIENTIFIC_FEED_REFERENCES.length,13,'feed reference library should include thirteen sourced materials');
for(const id of ['alfalfa-hay','barley-grain','maize-silage-low-dm','sunflower-meal-solvent','soybean-meal-48','wheat-straw','berseem-fresh','berseem-hay','cottonseed-meal-low-fibre-high-oil']){
 const feed=SCIENTIFIC_FEED_REFERENCES.find(item=>item.id===id);
 assert.ok(feed,'missing sourced feed reference '+id);
 assert.equal(feed?.sourceId,'feedipedia');
 assert.ok((feed?.sampleCounts.crudeProteinDM??0)>0,'feed CP sample count should be present '+id);
}
assert.equal(SCIENTIFIC_FEED_REFERENCES.find(x=>x.id==='maize-silage-low-dm')?.sampleCounts.ndfDM,11,'small NDF sample size should be preserved');
console.log('Expanded feed reference library tests passed');

assert.equal(SCIENTIFIC_FEED_REFERENCES.find(x=>x.id==='berseem-hay')?.sampleCounts.ndfDM,2,'very small NDF sample size should remain visible');
assert.ok(SCIENTIFIC_FEED_REFERENCES.find(x=>x.id==='berseem-fresh')?.values.dryMatterAsFed?.mean===12.5);
console.log('Egyptian berseem and wheat straw reference checks passed');
