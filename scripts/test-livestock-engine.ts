import assert from 'node:assert/strict';
import {calculateLivestockRation,summarizeHerd,validateAnimalTag,summarizeEvents} from '../src/utils/livestockEngine.ts';
import type {LivestockAnimal,LivestockFeedIngredient,LivestockEvent} from '../src/data/livestockData.ts';
const ingredients:LivestockFeedIngredient[]=[
{id:'a',name:'علف أ',dryMatterPct:90,crudeProteinPct:20,meMcalKg:2.5,ndfPct:30,calciumPct:1,phosphorusPct:.5},
{id:'b',name:'علف ب',dryMatterPct:88,crudeProteinPct:10,meMcalKg:2.8,ndfPct:20,calciumPct:.5,phosphorusPct:.3}
];
const result=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:60},{speciesId:'cattle',ingredientId:'b',inclusionPct:40}],ingredients,1000);
assert.equal(result.isComplete,true);
const withUnused=calculateLivestockRation([{speciesId:'cattle',ingredientId:'a',inclusionPct:100},{speciesId:'cattle',ingredientId:'empty',inclusionPct:0}],ingredients,100);
assert.equal(withUnused.crudeProteinPct,20,'zero-inclusion ingredients must not invalidate weighted nutrient averages');assert.equal(result.totalInclusionPct,100);assert.equal(result.crudeProteinPct,16);assert.equal(result.batchKg,1000);assert.equal(result.ingredientResults[0].kg,600);
assert.equal(calculateLivestockRation([{ingredientId:'a',inclusionPct:80}],ingredients).isComplete,false);
assert.equal(calculateLivestockRation([{ingredientId:'a',inclusionPct:100}],[{...ingredients[0],meMcalKg:null}]).missingData.includes('علف أ: الطاقة الممثلة ME'),true);
const animals=[{id:'1',tag:'C-01',speciesId:'cattle',breed:'بلدي',sex:'female',birthDate:'2024-01-01',weightKg:400,status:'active',purpose:'dairy',source:'',notes:'',createdAt:''}] as LivestockAnimal[];
assert.equal(summarizeHerd(animals).total,1);assert.equal(summarizeHerd(animals).females,1);assert.equal(validateAnimalTag('c-01',animals),false);assert.equal(validateAnimalTag('C-02',animals),true);
const events=[{id:'e1',animalId:'1',animalTag:'C-01',speciesId:'cattle',type:'milk',date:'2026-01-01',title:'حليب',details:'',quantity:12,unit:'لتر',amount:null,createdAt:''},{id:'e2',animalId:'1',animalTag:'C-01',speciesId:'cattle',type:'expense',date:'2026-01-01',title:'علف',details:'',quantity:null,unit:'',amount:100,createdAt:''}] as LivestockEvent[];
assert.equal(summarizeEvents(events).milkLitres,12);assert.equal(summarizeEvents(events).expenses,100);
console.log('Livestock engine tests passed');
