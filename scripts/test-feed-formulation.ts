import assert from 'node:assert/strict';
import {calculateFeedStock,dailyFeedPerBirdGrams,cumulativeMortalityPct,calculateLiveweightFcr,validateDailyRecord} from '../src/utils/flockManagement.ts';
import {estimateFlockFeed,FEED_CONSUMPTION_CURVES,getPhaseAgeBounds} from '../src/data/feedConsumptionData.ts';
import {NUTRIENT_FIELDS,POULTRY_NUTRITION_KNOWLEDGE,SOURCE_REFERENCES} from '../src/data/feedFormulationData.ts';
const dailyRecord={date:'2026-12-24',ageDays:10,liveBirds:9850,deadBirds:15,feedKg:490,averageWeightG:350};
assert.deepEqual(validateDailyRecord(dailyRecord),[]);
assert.ok(validateDailyRecord({...dailyRecord,ageDays:0}).length>0);
assert.ok(validateDailyRecord({...dailyRecord,feedKg:-1}).length>0);
assert.ok(Math.abs((dailyFeedPerBirdGrams(490,9850)??0)-49.7461928934)<1e-8);
assert.equal(dailyFeedPerBirdGrams(100,0),null);
assert.ok(Math.abs((cumulativeMortalityPct(10000,9850)??0)-1.5)<1e-9);
assert.equal(cumulativeMortalityPct(10000,10001),null);
assert.equal(calculateLiveweightFcr([],10000,40).fcr,null);
const fcrExample=calculateLiveweightFcr([
 {id:'f1',date:'2026-12-20',ageDays:1,liveBirds:10000,deadBirds:0,feedKg:100,averageWeightG:null},
 {id:'f2',date:'2026-12-24',ageDays:10,liveBirds:9850,deadBirds:15,feedKg:39900,averageWeightG:2500}
],10000,40);
assert.ok(Math.abs((fcrExample.fcr??0)-(40000/24225))<1e-10);
assert.ok(Math.abs((fcrExample.gainKg??0)-24225)<1e-9);
assert.equal(calculateLiveweightFcr([{id:'z',date:'2026-12-24',ageDays:10,liveBirds:10000,deadBirds:0,feedKg:0,averageWeightG:2500}],10000,40).fcr,null);
assert.equal(calculateLiveweightFcr([{id:'m',date:'2026-12-24',ageDays:10,liveBirds:10000,deadBirds:0,feedKg:100,averageWeightG:null}],10000,40).fcr,null);
assert.equal(calculateLiveweightFcr([{id:'n',date:'2026-12-24',ageDays:10,liveBirds:10000,deadBirds:0,feedKg:100,averageWeightG:2500}],10000,2600).fcr,null);

assert.equal(calculateFeedStock([
 {id:'1',date:'2026-12-20',kind:'opening',quantityKg:1000,note:'opening'},
 {id:'2',date:'2026-12-21',kind:'receipt',quantityKg:500,note:'receipt'},
 {id:'3',date:'2026-12-22',kind:'issue',quantityKg:250,note:'use'}
]),1250);
assert.equal(calculateFeedStock([{id:'bad',date:'x',kind:'issue',quantityKg:-20,note:'bad'}]),0);

const ah=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:9,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0})!;
assert.equal(ah.days[0].gramsPerBird,48);assert.equal(ah.totalKg,480);
const male=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'male',currentAgeDays:9,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0})!;
assert.equal(male.days[0].gramsPerBird,50);
const female=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'female',currentAgeDays:9,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0})!;
assert.equal(female.days[0].gramsPerBird,46);
const waste=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:9,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:5})!;
assert.equal(waste.totalKg,504);
const mortality=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:9,daysToFeed:2,liveBirds:10000,expectedMortalityPct:10,wastePct:0,cycleEndAgeDay:42})!;
assert.ok(mortality.days[1].birds<mortality.days[0].birds);
assert.equal(estimateFlockFeed({profileId:'cobb500_medium_large',sex:'as_hatched',currentAgeDays:9,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0}),null);
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:56,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0}),null);
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:9,daysToFeed:1,liveBirds:0,expectedMortalityPct:0,wastePct:0}),null);

const wholeCycle=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:0,daysToFeed:42,liveBirds:10000,expectedMortalityPct:8,wastePct:3,cycleEndAgeDay:42})!;
const starterCycle=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:0,daysToFeed:10,liveBirds:10000,expectedMortalityPct:8,wastePct:3,phaseStartAgeDay:0,phaseEndAgeDay:10,cycleEndAgeDay:42})!;
const growerCycle=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:10,daysToFeed:14,liveBirds:10000,expectedMortalityPct:8,wastePct:3,phaseStartAgeDay:11,phaseEndAgeDay:24,cycleEndAgeDay:42})!;
const finisher1Cycle=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:24,daysToFeed:15,liveBirds:10000,expectedMortalityPct:8,wastePct:3,phaseStartAgeDay:25,phaseEndAgeDay:39,cycleEndAgeDay:42})!;
const finisher2Cycle=estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:39,daysToFeed:3,liveBirds:10000,expectedMortalityPct:8,wastePct:3,phaseStartAgeDay:40,phaseEndAgeDay:42,cycleEndAgeDay:42})!;
const phaseSum=starterCycle.totalKg+growerCycle.totalKg+finisher1Cycle.totalKg+finisher2Cycle.totalKg;
assert.ok(Math.abs(phaseSum-wholeCycle.totalKg)<1e-8,'phase-by-phase feed estimate must equal whole-cycle estimate when mortality is spread over the full cycle');
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:9,daysToFeed:2,liveBirds:10000,expectedMortalityPct:10,wastePct:0,cycleEndAgeDay:1}),null,'cycle end age cannot be shorter than the requested estimate');
assert.equal(FEED_CONSUMPTION_CURVES.length,3);
const starterBounds=getPhaseAgeBounds('0–10 أيام','11–24 يومًا')!;
assert.deepEqual(starterBounds,{startDay:0,endDay:10});
const growerBounds=getPhaseAgeBounds('11–24 يومًا','25–39 يومًا')!;
assert.deepEqual(growerBounds,{startDay:11,endDay:24});
assert.deepEqual(getPhaseAgeBounds('40 يومًا–التسويق',undefined,56),{startDay:40,endDay:56});
assert.deepEqual(getPhaseAgeBounds('>50 days',undefined,56),{startDay:51,endDay:56});
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:7,daysToFeed:3,liveBirds:10000,expectedMortalityPct:0,wastePct:0,phaseStartAgeDay:0,phaseEndAgeDay:10})?.endAgeDays,10);
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:7,daysToFeed:4,liveBirds:10000,expectedMortalityPct:0,wastePct:0,phaseStartAgeDay:0,phaseEndAgeDay:10}),null,'starter estimate must reject days beyond its phase');
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:10,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0,phaseStartAgeDay:0,phaseEndAgeDay:10}),null,'starter must reject a flock whose next feeding day is after phase end');
assert.equal(estimateFlockFeed({profileId:'ross_2_3_5kg',sex:'as_hatched',currentAgeDays:10,daysToFeed:1,liveBirds:10000,expectedMortalityPct:0,wastePct:0,phaseStartAgeDay:11,phaseEndAgeDay:24})?.startAgeDays,11,'grower begins at its configured first age day');


import {strFromU8,unzipSync} from 'fflate';
import {createXlsxWorkbook} from '../src/utils/xlsxExport.ts';
import { ADDED_MICRONUTRIENT_KEYS, REFERENCE_INGREDIENTS, REQUIREMENT_PROFILES } from '../src/data/feedFormulationData.ts';
import type { Ingredient, NutrientKey, Requirement } from '../src/data/feedFormulationData.ts';
import { auditFormula, calculateFormula, calculateSupplementAmount, convertFromCanonical, convertToCanonical, massToKg, optimizeLeastCost } from '../src/utils/feedFormulationEngine.ts';

const lightProfile=REQUIREMENT_PROFILES.find((x)=>x.id==='ross_le_2kg')!;
const mediumProfile=REQUIREMENT_PROFILES.find((x)=>x.id==='ross_2_3_5kg')!;
const heavyProfile=REQUIREMENT_PROFILES.find((x)=>x.id==='ross_gt_3_5kg')!;
assert.equal(lightProfile.phases.length,3);
assert.equal(mediumProfile.phases.length,4);
assert.equal(heavyProfile.phases.length,5);
assert.equal(lightProfile.phases[0].requirements.find((x)=>x.key==='sid_lysine_pct')?.value,1.32);
assert.equal(mediumProfile.phases[3].requirements.find((x)=>x.key==='amen_kcal_kg')?.value,3125);
assert.equal(heavyProfile.phases[4].requirements.find((x)=>x.key==='amen_kcal_kg')?.value,3150);
assert.equal(heavyProfile.phases[4].requirements.find((x)=>x.key==='cp_pct')?.value,17);
const rossStarterMg=lightProfile.phases[0].requirements.find((x)=>x.key==='magnesium_pct')!;
const rossStarterK=lightProfile.phases[0].requirements.find((x)=>x.key==='k_pct')!;
assert.equal(rossStarterMg.kind,'range','Ross magnesium must enforce both lower and upper bounds');
assert.equal(rossStarterMg.value,0.05);
assert.equal(rossStarterMg.max,0.30);
assert.equal(rossStarterK.kind,'range','Ross potassium must enforce both lower and upper bounds');
assert.equal(rossStarterK.value,0.60);
assert.equal(rossStarterK.max,0.90);
assert.ok(ADDED_MICRONUTRIENT_KEYS.length >= 18);
for (const key of ADDED_MICRONUTRIENT_KEYS) {
  assert.equal(REFERENCE_INGREDIENTS.find((x)=>x.id==='yellow-maize')!.nutrients[key], 0, 'base-ingredient added-micronutrient contribution must be explicitly zero');
  assert.equal(REFERENCE_INGREDIENTS.find((x)=>x.id==='soybean-meal-48')!.nutrients[key], 0, 'base-ingredient added-micronutrient contribution must be explicitly zero');
}
assert.equal(lightProfile.phases[0].requirements.find((x)=>x.key==='vitamin_a_iu_kg')?.kind,'added');
assert.equal(lightProfile.phases[0].requirements.find((x)=>x.key==='copper_mg_kg')?.kind,'added');
const vitaminProductSlot=REFERENCE_INGREDIENTS.find((x)=>x.id==='vitamin-premix-product')!;
const traceProductSlot=REFERENCE_INGREDIENTS.find((x)=>x.id==='trace-mineral-premix-product')!;
const cholineProductSlot=REFERENCE_INGREDIENTS.find((x)=>x.id==='choline-chloride-product')!;
for(const slot of [vitaminProductSlot,traceProductSlot,cholineProductSlot]){
 assert.equal(slot.priceEgpKg,null,'supplement slots must not invent a price');
 assert.equal(slot.maxInclusionPct,0,'supplement slots must remain disabled until the manufacturer label is entered');
 assert.deepEqual(slot.nutrients,{},'supplement slots must not contain invented concentrations');
}
for(const key of ADDED_MICRONUTRIENT_KEYS){
 assert.equal(vitaminProductSlot.nutrients[key],undefined);
 assert.equal(traceProductSlot.nutrients[key],undefined);
 assert.equal(cholineProductSlot.nutrients[key],undefined);
}
assert.ok(lightProfile.phases[0].requirements.some((x)=>x.key==='choline_mg_kg'&&x.kind==='minimum'));

const addedNutrientRequirements: Requirement[] = [
 {key:'amen_kcal_kg',label:'AMEn',labelEn:'AMEn',unit:'kcal/kg',value:100,kind:'minimum'},
 {key:'vitamin_a_iu_kg',label:'Vitamin A added',labelEn:'Vitamin A added',unit:'IU/kg',value:2,kind:'added'}
];
const baseForAdded: Ingredient = {id:'base-added',name:'Base',nameEn:'Base',category:'grain',priceEgpKg:1,minInclusionPct:0,maxInclusionPct:100,nutrients:{amen_kcal_kg:200,vitamin_a_iu_kg:0},source:'test',sourceUrl:'https://example.org/test-nutrient-matrix',sourceBasis:'test',notes:'',isReference:false};
const premixForAdded: Ingredient = {id:'premix-added',name:'Premix',nameEn:'Premix',category:'بريمكس',priceEgpKg:5,minInclusionPct:0,maxInclusionPct:100,phaseMinInclusionPct:{starter:0.1,grower:0.2},phaseMaxInclusionPct:{starter:0.1,grower:0.2},nutrients:{amen_kcal_kg:0,vitamin_a_iu_kg:2000},source:'test',sourceUrl:'https://example.org/test-nutrient-matrix',sourceBasis:'test',notes:'',isReference:false};
const addedSolve=optimizeLeastCost([baseForAdded,premixForAdded],1000,addedNutrientRequirements,['amen_kcal_kg','vitamin_a_iu_kg'],'starter');
assert.equal(addedSolve.status,'optimal','added micronutrient requirement should be included in LP constraints');
assert.ok(Math.abs((addedSolve.lines.find((x)=>x.ingredientId==='premix-added')?.kg??0)-1)<1e-5,'phase-specific fixed premix rate must be enforced');
const growerAddedSolve=optimizeLeastCost([baseForAdded,premixForAdded],1000,addedNutrientRequirements,['amen_kcal_kg','vitamin_a_iu_kg'],'grower');
assert.equal(growerAddedSolve.status,'optimal');
assert.ok(Math.abs((growerAddedSolve.lines.find((x)=>x.ingredientId==='premix-added')?.kg??0)-2)<1e-5,'different phase premix rate must be enforced');

const maize=REFERENCE_INGREDIENTS.find((x)=>x.id==='yellow-maize')!;
const soy=REFERENCE_INGREDIENTS.find((x)=>x.id==='soybean-meal-48')!;
const analysis=calculateFormula(
 [{ingredientId:maize.id,kg:100},{ingredientId:soy.id,kg:100}],
 [{...maize,priceEgpKg:20},{...soy,priceEgpKg:30}]
);
assert.equal(analysis.totalKg,200);
const invalidLineAnalysis=calculateFormula([{ingredientId:maize.id,kg:-2},{ingredientId:'missing-ingredient',kg:3}],[maize]);
assert.equal(invalidLineAnalysis.totalKg,0);
assert.ok(invalidLineAnalysis.warnings.some((x)=>x.includes('سالبة')));
assert.equal(analysis.nutrients.me_kcal_kg,undefined);
assert.equal(maize.nutrients.sid_lysine_pct,0.21,'maize SID lysine must come from the Feedtables poultry matrix, as-fed');
assert.equal(maize.nutrients.sid_methionine_cystine_pct,0.32,'maize SID Met+Cys must use the Feedtables as-fed value');
assert.equal(maize.sidSource,'Feedtables – standardized ileal digestibility (poultry), maize');
assert.equal(soy.nutrients.sid_lysine_pct,2.53);
assert.equal(soy.nutrients.sid_methionine_cystine_pct,1.14);
assert.equal(soy.nutrients.sid_isoleucine_pct,1.84);
assert.equal(soy.nutrients.sid_arginine_pct,3.04);
assert.equal(soy.nutrients.sid_tryptophan_pct,0.57);
assert.equal(soy.nutrients.sid_leucine_pct,3.07);
assert.ok(soy.name.includes('48%'));
assert.ok(soy.sourceBasis.includes('protein + oil') || soy.notes.includes('Type 48'),'soybean reference identity must not be presented as 48% crude protein');
assert.equal(maize.nutrients.p_available_pct,0.06);
assert.equal(soy.nutrients.p_available_pct,0.14);
const soy44=REFERENCE_INGREDIENTS.find((x)=>x.id==='soybean-meal-44-46')!;
assert.equal(soy44.nutrients.amen_kcal_kg,2220);
assert.equal(soy44.nutrients.sid_lysine_pct,2.38);
assert.equal(soy44.nutrients.sid_methionine_cystine_pct,1.06);
assert.equal(soy44.nutrients.p_available_pct,0.14);
assert.ok(soy44.maxInclusionPct>0,'market-linked soybean 44-46 reference matrix should be eligible for formulation');
const soybeanOil=REFERENCE_INGREDIENTS.find((x)=>x.id==='soybean-oil-market')!;
assert.equal(soybeanOil.nutrients.amen_kcal_kg,8980);
assert.equal(soybeanOil.nutrients.sid_lysine_pct,0);
assert.equal(soybeanOil.priceEgpKg,79);
const methionine=REFERENCE_INGREDIENTS.find((x)=>x.id==='dl-methionine-feedtables')!;
assert.equal(methionine.nutrients.sid_methionine_pct,99);
assert.equal(methionine.maxInclusionPct,1);
const starterProfile=REQUIREMENT_PROFILES.find((x)=>x.id==='ross_2_3_5kg')!;
const starterCoreKeys:NutrientKey[]=['amen_kcal_kg','sid_lysine_pct','sid_methionine_pct','sid_methionine_cystine_pct','sid_threonine_pct','sid_valine_pct','sid_isoleucine_pct','sid_arginine_pct','sid_tryptophan_pct','sid_leucine_pct'];
const draftIds=['yellow-maize','soybean-meal-44-46','soybean-oil-market','dl-methionine-feedtables','l-lysine-hcl-feedtables','l-threonine-feedtables'];
const draftIngredients=draftIds.map((id)=>{
 const item=REFERENCE_INGREDIENTS.find((x)=>x.id===id)!;
 const price=id==='yellow-maize'?14.8:id==='soybean-meal-44-46'?26.5:id==='soybean-oil-market'?79:null;
 return {...item,priceEgpKg:price};
});
const starterDraft=optimizeLeastCost(draftIngredients,100,starterProfile.phases[0].requirements,starterCoreKeys,'starter',true);
assert.equal(starterDraft.status,'partial','starter automatic mode should create an energy/SID amino-acid draft and mark missing prices');
assert.ok(starterDraft.lines.length>0,'starter automatic mode should return ingredient quantities');
assert.ok(starterDraft.lines.some((x)=>x.ingredientId==='dl-methionine-feedtables'),'starter draft should supplement SID methionine when required');
assert.equal(starterDraft.costEgp,null,'starter draft cost must remain hidden when amino-acid prices are missing');
assert.equal(REFERENCE_INGREDIENTS.find((x)=>x.id==='l-lysine-hcl-feedtables')?.nutrients.sid_lysine_pct,79.8);

assert.ok(!analysis.warnings.some((x)=>x.includes('ME')||x.includes('AMEn')),'complete AMEn data must not trigger an ME warning');
assert.ok(analysis.nutrients.amen_kcal_kg?.value!==null);
const expectedEnergy=((maize.nutrients.amen_kcal_kg as number)+(soy.nutrients.amen_kcal_kg as number))/2;
assert.ok(Math.abs((analysis.nutrients.amen_kcal_kg?.value as number)-expectedEnergy)<1e-9);
assert.equal(analysis.costEgp,5000);
assert.equal(analysis.costPerKg,25);
const mixedEnergy=calculateFormula([{ingredientId:'m1',kg:50},{ingredientId:'m2',kg:50}],[
 {...maize,id:'m1',nutrients:{...maize.nutrients,amen_kcal_kg:null}},
 {...soy,id:'m2'}
]);
assert.ok(mixedEnergy.warnings.some((x)=>x.includes('بيانات الطاقة غير مكتملة')));
const cobb=REQUIREMENT_PROFILES.find((x)=>x.id==='cobb500_medium_large')!;
assert.equal(cobb.phases.length,5);
assert.equal(cobb.phases[0].requirements.find((x)=>x.key==='amen_kcal_kg')?.value,2900);
assert.ok(cobb.phases[0].requirements.some((x)=>x.key==='digestible_lysine_pct'));
assert.ok(!cobb.phases[0].requirements.some((x)=>x.key==='sid_lysine_pct'),'Cobb digestible AA must not be mislabeled as SID');
const hubbard=REQUIREMENT_PROFILES.find((x)=>x.id==='hubbard_efficiency_plus_1_8_2_2')!;
assert.ok(hubbard.phases[0].requirements.some((x)=>x.key==='sid_lysine_pct'&&x.kind==='guidance'),'Hubbard Dig. values are display-only, not SID optimizer constraints');
const pricedReference=[{...maize,priceEgpKg:20},{...soy,priceEgpKg:30}];
const rossRealMatrixGuard=optimizeLeastCost(pricedReference,1000,lightProfile.phases[0].requirements,['amen_kcal_kg','sid_lysine_pct']);
assert.equal(rossRealMatrixGuard.status,'infeasible','the two-reference-ingredient-only mix cannot reach Ross starter energy and SID lysine simultaneously');
const cobbRealMatrixGuard=optimizeLeastCost(pricedReference,1000,cobb.phases[0].requirements,['amen_kcal_kg','digestible_lysine_pct']);
assert.equal(cobbRealMatrixGuard.status,'blocked','Cobb formulation must stop until digestible-AA ingredient data exist');
assert.ok(cobbRealMatrixGuard.details.some((x)=>x.includes('Digestible')));

const missingSid=calculateFormula(
 [{ingredientId:'maize',kg:50},{ingredientId:'soy',kg:50}],
 [
  {...maize,id:'maize',nutrients:{...maize.nutrients,sid_lysine_pct:0.5}},
  {...soy,id:'soy',nutrients:{...soy.nutrients,sid_lysine_pct:null}}
 ]
);
assert.equal(missingSid.nutrients.sid_lysine_pct?.value,null);
assert.deepEqual(missingSid.nutrients.sid_lysine_pct?.missingIngredients,['كسب فول الصويا 48%']);

const synthetic=(id:string,name:string,price:number,energy:number,lys:number,max=100):Ingredient=>({
 id,name,nameEn:name,category:'test',priceEgpKg:price,minInclusionPct:0,maxInclusionPct:max,
 nutrients:{me_kcal_kg:energy,sid_lysine_pct:lys},source:'test',sourceUrl:'https://example.org/test-nutrient-matrix',sourceBasis:'test',notes:'',isReference:false
});
const phaseBoundItem={...synthetic('phase','Phase bound',1,3000,1),phaseMaxInclusionPct:{starter:20,finisher:60}};
const phaseBoundResult=optimizeLeastCost([phaseBoundItem,synthetic('phase2','Other',2,4000,1)],100,[{key:'me_kcal_kg',label:'ME',labelEn:'ME',unit:'kcal/kg',value:2800,kind:'minimum'}],['me_kcal_kg'],'starter');
assert.equal(phaseBoundResult.status,'optimal');
const partialIngredientA={...synthetic('pa','Partial A',1,3200,1),nutrients:{amen_kcal_kg:3200,sid_lysine_pct:1,ca_pct:0.2}};
const partialIngredientB={...synthetic('pb','Partial B',2,3600,1.5),nutrients:{amen_kcal_kg:3600,sid_lysine_pct:1.5,ca_pct:0.3}};
const partialReqs:Requirement[]=[
 {key:'amen_kcal_kg',label:'AMEn',labelEn:'AMEn',unit:'kcal/kg',value:3000,kind:'minimum'},
 {key:'sid_lysine_pct',label:'SID Lys',labelEn:'SID Lys',unit:'%',value:0.9,kind:'minimum'},
 {key:'sid_valine_pct',label:'SID Val',labelEn:'SID Val',unit:'%',value:0.8,kind:'minimum'}
];
const partialSolution=optimizeLeastCost([partialIngredientA,partialIngredientB],100,partialReqs,['amen_kcal_kg','sid_lysine_pct','sid_valine_pct'],undefined,true);
assert.equal(partialSolution.status,'partial','automatic mode may show a clearly labelled draft when some nutrient matrices are incomplete');
assert.ok(partialSolution.lines.length>0);
assert.ok(partialSolution.details.some((x)=>x.includes('SID Val')));
const pricedDraft={...synthetic('priced-draft','Priced draft',1,3200,1),nutrients:{amen_kcal_kg:3200,sid_methionine_pct:0}};
const unpricedMeth={...synthetic('unpriced-meth','Unpriced methionine',2,4630,0.5),priceEgpKg:null,nutrients:{amen_kcal_kg:4630,sid_methionine_pct:99}};
const unpricedDraft=optimizeLeastCost([pricedDraft,unpricedMeth],100,[
 {key:'amen_kcal_kg',label:'AMEn',labelEn:'AMEn',unit:'kcal/kg',value:3000,kind:'minimum'},
 {key:'sid_methionine_pct',label:'SID Met',labelEn:'SID Met',unit:'%',value:0.5,kind:'minimum'}
],['amen_kcal_kg','sid_methionine_pct'],undefined,true);
assert.equal(unpricedDraft.status,'partial','an unpriced amino-acid supplement may be used in draft mode only');
assert.equal(unpricedDraft.costEgp,null,'total formula cost must remain unavailable if a used ingredient has no price');
assert.ok(unpricedDraft.lines.some((line)=>line.ingredientId==='unpriced-meth'));
assert.ok((phaseBoundResult.lines.find(x=>x.ingredientId==='phase')?.kg??0)<=20.000001,'phase-specific inclusion cap must be applied by optimizer');
const invalidPhaseBound=optimizeLeastCost([{...phaseBoundItem,phaseMaxInclusionPct:{starter:101}},synthetic('phase3','Other 2',2,4000,1)],100,[{key:'me_kcal_kg',label:'ME',labelEn:'ME',unit:'kcal/kg',value:3000,kind:'minimum'}],['me_kcal_kg'],'starter');
assert.equal(invalidPhaseBound.status,'blocked','phase-specific bounds above 100% must be rejected');

const testIngredients=[synthetic('a','A',1,3000,0.8),synthetic('b','B',2,4000,1.5)];
const requirements:Requirement[]=[
 {key:'me_kcal_kg',label:'ME',labelEn:'ME',unit:'kcal/kg',value:3500,kind:'minimum'},
 {key:'sid_lysine_pct',label:'SID Lysine',labelEn:'SID Lysine',unit:'%',value:1,kind:'minimum'}
];
const optimal=optimizeLeastCost(testIngredients,100,requirements,['me_kcal_kg','sid_lysine_pct']);
assert.equal(optimal.status,'optimal');
const mix=Object.fromEntries(optimal.lines.map((x)=>[x.ingredientId,x.kg]));
assert.ok(Math.abs((mix.a??0)-50)<1e-6);
assert.ok(Math.abs((mix.b??0)-50)<1e-6);
assert.ok(Math.abs((optimal.costEgp??0)-150)<1e-6);
const amenIngredients=[synthetic('am','AM',1,3000,0.8),{...synthetic('bm','BM',2,4000,1.5),nutrients:{amen_kcal_kg:4000,sid_lysine_pct:1.5}},{...synthetic('am','AM',1,3000,0.8),nutrients:{amen_kcal_kg:3000,sid_lysine_pct:0.8}}].filter((item,index)=>index!==0);
const amenReq:Requirement[]=[{key:'amen_kcal_kg',label:'AMEn',labelEn:'AMEn',unit:'kcal/kg',value:3500,kind:'minimum'}];
const amenSolution=optimizeLeastCost(amenIngredients,100,amenReq,['amen_kcal_kg']);
assert.equal(amenSolution.status,'optimal');
assert.ok(Math.abs((amenSolution.costEgp??0)-150)<1e-6);


const impossible=optimizeLeastCost([testIngredients[0],synthetic('b','B',2,4000,1.5,40)],100,requirements,['me_kcal_kg','sid_lysine_pct']);
assert.equal(impossible.status,'infeasible');
assert.ok(impossible.details.some((x)=>x.includes('B')));

const blocked=optimizeLeastCost([testIngredients[0],{...testIngredients[1],nutrients:{me_kcal_kg:4000}}],100,requirements,['me_kcal_kg','sid_lysine_pct']);
assert.equal(blocked.status,'blocked');
const noEnergy=optimizeLeastCost(testIngredients,100,requirements,['sid_lysine_pct']);
assert.equal(noEnergy.status,'blocked','least-cost optimization must require an energy constraint');

assert.ok(Math.abs(convertToCanonical(1,'me_kcal_kg','MJ/kg')-239.005736)<1e-9);
assert.ok(Math.abs(convertFromCanonical(239.005736,'me_kcal_kg','MJ/kg')-1)<1e-9);
assert.ok(Math.abs(convertToCanonical(1,'amen_kcal_kg','MJ/kg')-239.005736)<1e-9);
assert.equal(convertToCanonical(10,'cp_pct','g/kg'),1);
assert.equal(massToKg(500,'g'),0.5);

const supplement=calculateSupplementAmount(1.10,1.32,78.8,0.27,1000,100);
assert.equal(supplement.status,'ready');
assert.ok(Math.abs((supplement.kg??0)-2.80147)<0.0001);
assert.equal(calculateSupplementAmount(null,1.32,78.8,0.27,1000,100).status,'blocked');

const workbook=createXlsxWorkbook([{name:'اختبار',rows:[['العنصر','القيمة'],['عليقة',1000]]}]);
const archive=unzipSync(workbook);
assert.ok(archive['xl/workbook.xml']);
assert.ok(strFromU8(archive['xl/worksheets/sheet1.xml']).includes('عليقة'));
const macroMatrixKeys:NutrientKey[]=['amen_kcal_kg','cp_pct','sid_lysine_pct','sid_methionine_pct','sid_methionine_cystine_pct','sid_threonine_pct','sid_valine_pct','sid_isoleucine_pct','sid_arginine_pct','sid_tryptophan_pct','sid_leucine_pct','ca_pct','p_available_pct','na_pct','cl_pct','k_pct','magnesium_pct','choline_mg_kg','linoleic_acid_pct'];
for(const id of ['yellow-maize','soybean-meal-44-46','soybean-oil-market','limestone','dicalcium-phosphate-anhydrous','common-salt','sodium-bicarbonate-feed-grade','l-lysine-hcl-feedtables','dl-methionine-feedtables','l-threonine-feedtables','l-tryptophan-feedtables']){
 const item=REFERENCE_INGREDIENTS.find((x)=>x.id===id)!;
 assert.ok(item, 'automatic macro matrix ingredient exists: '+id);
 for(const key of macroMatrixKeys)assert.ok(Number.isFinite(item.nutrients[key]),id+' must have a complete '+key+' matrix');
}
assert.equal(maize.nutrients.ca_pct,0.04,'maize calcium uses the as-fed Feedtables poultry matrix');
assert.equal(maize.nutrients.na_pct,0.003);
assert.equal(maize.nutrients.cl_pct,0.05);
assert.equal(maize.nutrients.choline_mg_kg,532);
assert.equal(maize.nutrients.linoleic_acid_pct,1.83);
assert.equal(soy44.nutrients.choline_mg_kg,2792);
assert.equal(soy44.nutrients.linoleic_acid_pct,0.69);
assert.equal(soybeanOil.nutrients.linoleic_acid_pct,51.2);
const macroRequirements:Requirement[]=[
 {key:'amen_kcal_kg',label:'AMEn',labelEn:'AMEn',unit:'kcal/kg',value:3000,kind:'minimum'},
 {key:'sid_lysine_pct',label:'SID Lys',labelEn:'SID Lys',unit:'%',value:1,kind:'minimum'},
 {key:'ca_pct',label:'Ca',labelEn:'Ca',unit:'%',value:0.95,kind:'minimum'},
 {key:'p_available_pct',label:'Available P',labelEn:'Available P',unit:'%',value:0.5,kind:'minimum'},
 {key:'na_pct',label:'Na',labelEn:'Na',unit:'%',value:0.18,max:0.23,kind:'range'},
 {key:'cl_pct',label:'Cl',labelEn:'Cl',unit:'%',value:0.18,max:0.23,kind:'range'},
 {key:'k_pct',label:'K',labelEn:'K',unit:'%',value:0.6,kind:'minimum'},
 {key:'magnesium_pct',label:'Mg',labelEn:'Mg',unit:'%',value:0.05,kind:'minimum'},
 {key:'choline_mg_kg',label:'Choline',labelEn:'Choline',unit:'mg/kg',value:1700,kind:'minimum'},
 {key:'linoleic_acid_pct',label:'Linoleic acid',labelEn:'Linoleic acid',unit:'%',value:1.25,kind:'minimum'}
];
macroRequirements.forEach((requirement)=>{requirement.source='Test requirement profile';requirement.sourceUrl='https://example.org/test-requirements';});
const macroNutrients={amen_kcal_kg:3000,sid_lysine_pct:1,ca_pct:0.95,p_available_pct:0.5,na_pct:0.18,cl_pct:0.18,k_pct:0.6,magnesium_pct:0.05,choline_mg_kg:1700,linoleic_acid_pct:1.25};
const macroTestItems:Ingredient[]=[
 {...synthetic('macro-a','Macro A',10,3000,1),sidSourceUrl:'https://example.org/test-sid-source',nutrients:{...macroNutrients,sid_threonine_pct:0.7}},
 {...synthetic('macro-b','Macro B',20,3000,1),sidSourceUrl:'https://example.org/test-sid-source',nutrients:{...macroNutrients}}
];
const macroBalanced=optimizeLeastCost(macroTestItems,100,macroRequirements,macroRequirements.map((x)=>x.key));
assert.equal(macroBalanced.status,'optimal','the optimizer must enforce macro minerals, choline and linoleic acid when their matrices are complete');
assert.equal(macroBalanced.lines.find((x)=>x.ingredientId==='macro-a')?.kg,100);
assert.equal(macroBalanced.costEgp,1000);
console.log('Feed formulation tests passed: flock feed curves, mortality/waste forecast, weighted analysis, missing SID guard, LP optimum/infeasibility, unit conversions, supplementation, and XLSX archive.');


// Uploaded poultry nutrition references: useful analysis fields and source provenance must remain available.
const nutrientKeys=NUTRIENT_FIELDS.map((field)=>field.key);
for(const key of ['ash_pct','nfe_pct','available_lysine_pct','total_histidine_pct','total_phenylalanine_pct','sid_histidine_pct','sid_phenylalanine_pct'])assert.ok(nutrientKeys.includes(key as any),`missing extracted nutrient field: ${key}`);
assert.ok(SOURCE_REFERENCES.some((source)=>source.title.includes('أسس تغذية دواجن – الجزء الأول')));
assert.ok(SOURCE_REFERENCES.some((source)=>source.title.includes('أسس تغذية دواجن – الجزء الثاني')));
assert.ok(SOURCE_REFERENCES.some((source)=>source.title.includes('حساب احتياجات الطيور من الطاقة والبروتين')));
assert.ok(POULTRY_NUTRITION_KNOWLEDGE.some((item)=>item.application.includes('الليسين المتاح')&&item.application.includes('SID')));
assert.ok(POULTRY_NUTRITION_KNOWLEDGE.some((item)=>item.mode==='quality'&&item.title.includes('الملوثات')));
assert.ok(POULTRY_NUTRITION_KNOWLEDGE.some((item)=>item.mode==='reference'&&item.title.includes('الصيانة')));


const auditedBalanced = auditFormula(
 [{ingredientId:'macro-a',kg:50},{ingredientId:'macro-b',kg:50}],
 macroTestItems,
 macroRequirements,
 undefined,
 100
);
assert.equal(auditedBalanced.status,'balanced','independent audit should confirm all supplied requirements when they are met');
assert.equal(auditedBalanced.passed,macroRequirements.length);
assert.equal(auditedBalanced.failed,0);
assert.equal(auditedBalanced.missing,0);

const auditWithMissing = auditFormula(
 [{ingredientId:'macro-a',kg:50},{ingredientId:'macro-b',kg:50}],
 macroTestItems,
 [...macroRequirements,{key:'sid_threonine_pct',label:'SID Thr',labelEn:'SID Thr',unit:'%',value:0.65,kind:'minimum'}],
 undefined,
 100
);
assert.equal(auditWithMissing.status,'needs_review','missing formula nutrient data must prevent a balanced label');
assert.equal(auditWithMissing.missing,1);

const auditWithExcess = auditFormula(
 [{ingredientId:'macro-a',kg:50},{ingredientId:'macro-b',kg:50}],
 macroTestItems.map((item)=>({...item,nutrients:{...item.nutrients,na_pct:0.3}})),
 macroRequirements,
 undefined,
 100
);
assert.equal(auditWithExcess.status,'not_balanced','a nutrient above its allowed range must fail the audit');
assert.equal(auditWithExcess.failed,1);

const auditWithInclusionViolation = auditFormula(
 [{ingredientId:'macro-a',kg:60},{ingredientId:'macro-b',kg:40}],
 [{...macroTestItems[0],maxInclusionPct:50},macroTestItems[1]],
 macroRequirements,
 undefined,
 100
);
assert.equal(auditWithInclusionViolation.status,'not_balanced','ingredient inclusion limits must be independently verified');
assert.equal(auditWithInclusionViolation.inclusionViolations,1);

const auditWithWrongBatch = auditFormula(
 [{ingredientId:'macro-a',kg:50},{ingredientId:'macro-b',kg:50}],
 macroTestItems,
 macroRequirements,
 undefined,
 120
);
assert.equal(auditWithWrongBatch.status,'needs_review','formula weight must match the requested batch size');
assert.ok(auditWithWrongBatch.warnings.some((warning)=>warning.includes('وزن الخلطة')));


const ingredientGapAudit = auditFormula(
 [{ingredientId:'macro-a',kg:50},{ingredientId:'macro-b',kg:50}],
 [macroTestItems[0],{...macroTestItems[1],nutrients:{...macroTestItems[1].nutrients,sid_threonine_pct:undefined}}],
 [{key:'sid_threonine_pct',label:'SID Thr',labelEn:'SID Thr',unit:'%',value:0.65,kind:'minimum',source:'Test source',sourceUrl:'https://example.org/source'}],
 undefined,
 100
);
assert.equal(ingredientGapAudit.status,'needs_review');
assert.deepEqual(ingredientGapAudit.rows[0].missingIngredients,['Macro B']);
assert.equal(ingredientGapAudit.rows[0].sourceUrl,'https://example.org/source');

const unsourcedAudit = auditFormula(
 [{ingredientId:'macro-a',kg:100}],macroTestItems,
 [{key:'sid_lysine_pct',label:'SID Lys',labelEn:'SID Lys',unit:'%',value:1,kind:'minimum'}],undefined,100
);
assert.ok(unsourcedAudit.warnings.some((warning)=>warning.includes('لا تحمل اسم مصدر')));


const unverifiedIngredientAudit = auditFormula(
 [{ingredientId:'macro-a',kg:100}],
 [{...macroTestItems[0],sourceUrl:'https://example.org/general-feed-matrix',sidSourceUrl:undefined,nutrientMeta:undefined}],
 [{key:'sid_lysine_pct',label:'SID Lys',labelEn:'SID Lys',unit:'%',value:1,kind:'minimum',source:'Test source',sourceUrl:'https://example.org/source'}],undefined,100
);
assert.deepEqual(unverifiedIngredientAudit.rows[0].unverifiedIngredients,['Macro A'],'a general ingredient URL must not verify SID values without a SID-specific source URL');
assert.ok(unverifiedIngredientAudit.warnings.some((warning)=>warning.includes('بلا رابط مصدر')));
const sidSpecificSourceAudit = auditFormula(
 [{ingredientId:'macro-a',kg:100}],
 [{...macroTestItems[0],sourceUrl:'',nutrientMeta:undefined,sidSourceUrl:'https://example.org/sid-only'}],
 [{key:'sid_lysine_pct',label:'SID Lys',labelEn:'SID Lys',unit:'%',value:1,kind:'minimum'}],undefined,100
);
assert.deepEqual(sidSpecificSourceAudit.rows[0].unverifiedIngredients,[],'a SID-specific source URL must verify SID data even without a general ingredient URL');
