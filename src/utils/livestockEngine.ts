import type {LivestockAnimal,LivestockEvent,LivestockFeedIngredient,LivestockRationLine} from '../data/livestockData';
export interface RationResult {
 totalInclusionPct:number; isComplete:boolean; missingData:string[];
 dryMatterPct:number|null; crudeProteinPct:number|null; meMcalKg:number|null;
 ndfPct:number|null; calciumPct:number|null; phosphorusPct:number|null;
 batchKg:number|null; ingredientResults:{ingredientId:string;inclusionPct:number;kg:number|null}[];
}
const weighted=(lines:LivestockRationLine[],ingredients:LivestockFeedIngredient[],field:keyof LivestockFeedIngredient):number|null=>{
 const active=lines.filter(line=>line.inclusionPct>0);const total=active.reduce((s,l)=>s+l.inclusionPct,0);if(total<=0)return null;
 let sum=0,weight=0;
 for(const line of active){const item=ingredients.find(x=>x.id===line.ingredientId);const value=item?.[field];if(typeof value!=='number'||!Number.isFinite(value))return null;sum+=value*line.inclusionPct;weight+=line.inclusionPct;}
 return weight?sum/weight:null;
};
export function calculateLivestockRation(lines:LivestockRationLine[],ingredients:LivestockFeedIngredient[],batchKg:number|null=null):RationResult{
 const total=lines.reduce((s,l)=>s+(Number.isFinite(l.inclusionPct)?l.inclusionPct:0),0);
 const missingData:string[]=[];
 const active=lines.filter(l=>l.inclusionPct>0);
 for(const line of active){const ingredient=ingredients.find(x=>x.id===line.ingredientId);if(!ingredient){missingData.push('خامة غير موجودة');continue;}for(const [field,label] of [['dryMatterPct','المادة الجافة'],['crudeProteinPct','البروتين الخام'],['meMcalKg','الطاقة الممثلة ME'],['ndfPct','الألياف NDF'],['calciumPct','الكالسيوم'],['phosphorusPct','الفوسفور']] as const){if(typeof ingredient[field]!=='number'||!Number.isFinite(ingredient[field] as number))missingData.push(ingredient.name+': '+label);}}
 const isComplete=Math.abs(total-100)<0.0001&&active.length>0&&missingData.length===0;
 const kgValid=batchKg!==null&&Number.isFinite(batchKg)&&batchKg>0;
 return {totalInclusionPct:total,isComplete,missingData:[...new Set(missingData)],
 dryMatterPct:weighted(lines,ingredients,'dryMatterPct'),crudeProteinPct:weighted(lines,ingredients,'crudeProteinPct'),
 meMcalKg:weighted(lines,ingredients,'meMcalKg'),ndfPct:weighted(lines,ingredients,'ndfPct'),
 calciumPct:weighted(lines,ingredients,'calciumPct'),phosphorusPct:weighted(lines,ingredients,'phosphorusPct'),
 batchKg:kgValid?batchKg:null,ingredientResults:lines.map(l=>({ingredientId:l.ingredientId,inclusionPct:l.inclusionPct,kg:kgValid?batchKg*l.inclusionPct/100:null}))};
}
export function summarizeHerd(animals:LivestockAnimal[]){
 const active=animals.filter(a=>a.status==='active');const females=active.filter(a=>a.sex==='female').length;
 return {total:active.length,females,males:active.filter(a=>a.sex==='male').length,young:active.filter(a=>{if(!a.birthDate)return false;const age=(Date.now()-new Date(a.birthDate).getTime())/86400000;return age<365;}).length,knownWeights:active.filter(a=>typeof a.weightKg==='number'&&a.weightKg>0),averageWeight:active.filter(a=>typeof a.weightKg==='number'&&a.weightKg>0).length?active.filter(a=>typeof a.weightKg==='number'&&a.weightKg>0).reduce((s,a)=>s+(a.weightKg||0),0)/active.filter(a=>typeof a.weightKg==='number'&&a.weightKg>0).length:0};
}
export function validateAnimalTag(tag:string,animals:LivestockAnimal[],ignoreId?:string){const normalized=tag.trim().toLocaleLowerCase();return normalized.length>0&&!animals.some(a=>a.id!==ignoreId&&a.tag.trim().toLocaleLowerCase()===normalized);}
export function summarizeEvents(events:LivestockEvent[]){return {health:events.filter(e=>e.type==='health').length,reproduction:events.filter(e=>e.type==='reproduction').length,milkLitres:events.filter(e=>e.type==='milk').reduce((s,e)=>s+(e.quantity||0),0),expenses:events.filter(e=>e.type==='expense').reduce((s,e)=>s+(e.amount||0),0),income:events.filter(e=>e.type==='sale').reduce((s,e)=>s+(e.amount||0),0)};}
