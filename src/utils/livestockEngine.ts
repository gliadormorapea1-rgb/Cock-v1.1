import type {LivestockAnimal,LivestockEvent,LivestockFeedIngredient,LivestockRationLine} from '../data/livestockData';
export interface RationResult {
 totalInclusionPct:number; isComplete:boolean; missingData:string[]; mixedSpecies:boolean;
 dryMatterPct:number|null; crudeProteinPct:number|null; meMcalKg:number|null;
 ndfPct:number|null; calciumPct:number|null; phosphorusPct:number|null;
 batchKg:number|null; totalAsFedKg:number|null; totalDryMatterKg:number|null; totalCostEgp:number|null;
 ingredientResults:{ingredientId:string;inclusionPct:number;kg:number|null;dryMatterKg:number|null;costEgp:number|null}[];
}
const nutrientFields = [
 ['crudeProteinPct','البروتين الخام'],['meMcalKg','الطاقة ME'],['ndfPct','NDF'],['calciumPct','الكالسيوم'],['phosphorusPct','الفوسفور']
] as const;
export function calculateLivestockRation(lines:LivestockRationLine[],ingredients:LivestockFeedIngredient[],batchKg:number|null=null):RationResult{
 const total=lines.reduce((s,l)=>s+(Number.isFinite(l.inclusionPct)?l.inclusionPct:0),0);
 const active=lines.filter(l=>l.inclusionPct>0);
 const missingData:string[]=[];
 const speciesIds=new Set(active.map(l=>l.speciesId));
 const mixedSpecies=speciesIds.size>1;
 if(mixedSpecies) missingData.push('لا يمكن خلط أنواع حيوانية مختلفة في تركيبة واحدة.');
 let dmMass=0,asFedMass=0,totalCost=0,costKnown=true;
 const nutrientMass:Record<string,number>={crudeProteinPct:0,meMcalKg:0,ndfPct:0,calciumPct:0,phosphorusPct:0};
 const nutrientKnown:Record<string,boolean>={crudeProteinPct:true,meMcalKg:true,ndfPct:true,calciumPct:true,phosphorusPct:true};
 const kgValid=batchKg!==null&&Number.isFinite(batchKg)&&batchKg>0;
 const scale=kgValid?batchKg/100:1;
 const ingredientResults=lines.map(line=>{
  const item=ingredients.find(x=>x.id===line.ingredientId);
  const asFedKg=line.inclusionPct*scale;
  if(!item){if(line.inclusionPct>0)missingData.push('خامة غير موجودة');return {ingredientId:line.ingredientId,inclusionPct:line.inclusionPct,kg:kgValid?asFedKg:null,dryMatterKg:null,costEgp:null};}
  if(line.inclusionPct<=0)return {ingredientId:line.ingredientId,inclusionPct:line.inclusionPct,kg:kgValid?0:null,dryMatterKg:0,costEgp:0};
  if(typeof item.dryMatterPct!=='number'||!Number.isFinite(item.dryMatterPct)||item.dryMatterPct<=0||item.dryMatterPct>100){
   missingData.push(item.name+': المادة الجافة % غير صحيحة أو غير متاحة');
   for(const [field,label] of nutrientFields)nutrientKnown[field]=false;
   return {ingredientId:line.ingredientId,inclusionPct:line.inclusionPct,kg:kgValid?asFedKg:null,dryMatterKg:null,costEgp:null};
  }
  const dmFraction=item.dryMatterPct/100,dmKg=asFedKg*dmFraction;
  asFedMass+=asFedKg;dmMass+=dmKg;
  if(typeof item.priceEgpPerKg==='number'&&Number.isFinite(item.priceEgpPerKg)&&item.priceEgpPerKg>=0)totalCost+=asFedKg*item.priceEgpPerKg;else costKnown=false;
  if(item.nutrientBasis==='unknown'||!item.nutrientBasis){
   missingData.push(item.name+': أساس قيم العناصر غير محدد (DM أو As-fed)');
   for(const [field] of nutrientFields)nutrientKnown[field]=false;
  } else {
   for(const [field,label] of nutrientFields){
    const value=item[field];
    if(typeof value!=='number'||!Number.isFinite(value)||value<0){nutrientKnown[field]=false;missingData.push(item.name+': '+label+' غير متاح');continue;}
    const nutrientKg=item.nutrientBasis==='dry_matter'?dmKg*value/100:asFedKg*value/100;
    nutrientMass[field]+=nutrientKg;
   }
  }
  return {ingredientId:line.ingredientId,inclusionPct:line.inclusionPct,kg:kgValid?asFedKg:null,dryMatterKg:kgValid?dmKg:null,costEgp:kgValid&&typeof item.priceEgpPerKg==='number'?asFedKg*item.priceEgpPerKg:null};
 });
 const dmPct=asFedMass>0?dmMass/asFedMass*100:null;
 const nutrientResult=(field:string)=>dmMass>0&&nutrientKnown[field]?nutrientMass[field]/dmMass*100:null;
 const validInclusion=Math.abs(total-100)<0.0001&&active.length>0;
 if(!validInclusion)missingData.push('يجب أن يساوي مجموع نسب الإدراج 100%.');
 const complete=validInclusion&&!mixedSpecies&&missingData.length===0&&dmMass>0;
 return {totalInclusionPct:total,isComplete:complete,missingData:[...new Set(missingData)],mixedSpecies,
  dryMatterPct:dmPct,crudeProteinPct:nutrientResult('crudeProteinPct'),meMcalKg:nutrientResult('meMcalKg'),
  ndfPct:nutrientResult('ndfPct'),calciumPct:nutrientResult('calciumPct'),phosphorusPct:nutrientResult('phosphorusPct'),
  batchKg:kgValid?batchKg:null,totalAsFedKg:kgValid?asFedMass:null,totalDryMatterKg:kgValid?dmMass:null,
  totalCostEgp:kgValid&&costKnown?totalCost:null,ingredientResults};
}
export function summarizeHerd(animals:LivestockAnimal[]){
 const active=animals.filter(a=>a.status==='active'),females=active.filter(a=>a.sex==='female').length;
 const weighted=active.filter(a=>typeof a.weightKg==='number'&&a.weightKg>0);
 return {total:active.length,females,males:active.filter(a=>a.sex==='male').length,young:active.filter(a=>{if(!a.birthDate)return false;const age=(Date.now()-new Date(a.birthDate).getTime())/86400000;return age<365;}).length,knownWeights:weighted,averageWeight:weighted.length?weighted.reduce((s,a)=>s+(a.weightKg||0),0)/weighted.length:0};
}
export function validateAnimalTag(tag:string,animals:LivestockAnimal[],ignoreId?:string){const normalized=tag.trim().toLocaleLowerCase();return normalized.length>0&&!animals.some(a=>a.id!==ignoreId&&a.tag.trim().toLocaleLowerCase()===normalized);}
export function summarizeEvents(events:LivestockEvent[]){return {health:events.filter(e=>e.type==='health').length,reproduction:events.filter(e=>e.type==='reproduction').length,milkLitres:events.filter(e=>e.type==='milk').reduce((s,e)=>s+(e.quantity||0),0),expenses:events.filter(e=>e.type==='expense').reduce((s,e)=>s+(e.amount||0),0),income:events.filter(e=>e.type==='sale').reduce((s,e)=>s+(e.amount||0),0)};}
