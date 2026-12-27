import {solve} from 'yalps';
import type {Model,Constraint} from 'yalps';
import type {LivestockAnimal,LivestockEvent,LivestockFeedIngredient,LivestockRationLine,LivestockSpeciesId} from '../data/livestockData';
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
   for(const [field] of nutrientFields)nutrientKnown[field]=false;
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

export interface LivestockLeastCostConstraints {
 minCrudeProteinPctDM?:number;minMeMcalKgDM?:number;minNdfPctDM?:number;maxNdfPctDM?:number;
 minCalciumPctDM?:number;minPhosphorusPctDM?:number;
 minAdfPctDM?:number;maxAdfPctDM?:number;minStarchPctDM?:number;maxStarchPctDM?:number;maxEtherExtractPctDM?:number;
 inclusionBounds?:Record<string,{minPct?:number;maxPct?:number}>;
}
export interface LivestockLeastCostLine {ingredientId:string;kg:number;inclusionPct:number}
export interface LivestockLeastCostResult {
 status:'optimal'|'blocked'|'infeasible'|'unbounded'|'cycled'|'timedout';
 lines:LivestockLeastCostLine[];costEgp:number|null;costPerKg:number|null;message:string;details:string[];
}
export function optimizeLivestockLeastCost(ingredients:LivestockFeedIngredient[],batchKg:number,requirements:LivestockLeastCostConstraints,speciesId:LivestockSpeciesId='cattle'):LivestockLeastCostResult {
 const fields=['minCrudeProteinPctDM','minMeMcalKgDM','minNdfPctDM','maxNdfPctDM','minCalciumPctDM','minPhosphorusPctDM'] as const;
 const activeConstraints=fields.filter(key=>requirements[key]!==undefined);
 const empty=(status:LivestockLeastCostResult['status'],message:string,details:string[]=[]):LivestockLeastCostResult=>({status,lines:[],costEgp:null,costPerKg:null,message,details});
 if(!Number.isFinite(batchKg)||batchKg<=0)return empty('blocked','وزن الخلطة يجب أن يكون أكبر من صفر.');
 if(!activeConstraints.includes('minMeMcalKgDM'))return empty('blocked','يجب إدخال حد أدنى للطاقة ME على أساس المادة الجافة قبل تشغيل أقل تكلفة.');
 if(!activeConstraints.length)return empty('blocked','أدخل قيدًا غذائيًا واحدًا على الأقل.');
 for(const key of activeConstraints){const value=requirements[key] as number;if(!Number.isFinite(value)||value<0)return empty('blocked','قيمة القيد الغذائي غير صحيحة.',[key]);}
 if(requirements.maxNdfPctDM!==undefined&&requirements.minNdfPctDM!==undefined&&requirements.maxNdfPctDM<requirements.minNdfPctDM)return empty('blocked','الحد الأعلى للألياف أقل من الحد الأدنى.');
 const candidates=ingredients.filter(item=>(requirements.inclusionBounds?.[item.id]?.maxPct??100)>0);
 if(candidates.length<2)return empty('blocked','أدخل بيانات وأسعار خامتين على الأقل.');
 const prepared=candidates.map(item=>{
  const bounds=requirements.inclusionBounds?.[item.id]??{};
  const minPct=bounds.minPct??0,maxPct=bounds.maxPct??100;
  if(!Number.isFinite(minPct)||!Number.isFinite(maxPct)||minPct<0||maxPct>100||minPct>maxPct)return {item,error:'حدود استخدام غير صحيحة'};
  if(!Number.isFinite(item.priceEgpPerKg)||item.priceEgpPerKg===null||item.priceEgpPerKg<0)return {item,error:'السعر غير متاح أو غير صحيح'};
  if(!Number.isFinite(item.dryMatterPct)||item.dryMatterPct===null||item.dryMatterPct<=0||item.dryMatterPct>100)return {item,error:'المادة الجافة غير متاحة'};
  if(item.nutrientBasis!=='dry_matter'&&item.nutrientBasis!=='as_fed')return {item,error:'أساس العناصر غير محدد'};
  const dm=item.dryMatterPct/100;
  const nutrient=(value:number|null,basisFactor:number)=>value===null||!Number.isFinite(value)||value<0?null:value/100*basisFactor;
  const cp=nutrient(item.crudeProteinPct,item.nutrientBasis==='dry_matter'?dm:1);
  const ndf=nutrient(item.ndfPct,item.nutrientBasis==='dry_matter'?dm:1);
  const ca=nutrient(item.calciumPct,item.nutrientBasis==='dry_matter'?dm:1);
  const phosphorus=nutrient(item.phosphorusPct,item.nutrientBasis==='dry_matter'?dm:1);
  const adf=nutrient(item.adfPct??null,item.nutrientBasis==='dry_matter'?dm:1);
  const starch=nutrient(item.starchPct??null,item.nutrientBasis==='dry_matter'?dm:1);
  const etherExtract=nutrient(item.etherExtractPct??null,item.nutrientBasis==='dry_matter'?dm:1);
  const me=item.meMcalKg===null||!Number.isFinite(item.meMcalKg)||item.meMcalKg<0?null:item.meMcalKg*(item.nutrientBasis==='dry_matter'?dm:1);
  const missing:string[]=[];
  if(requirements.minCrudeProteinPctDM!==undefined&&cp===null)missing.push('CP');
  if((requirements.minNdfPctDM!==undefined||requirements.maxNdfPctDM!==undefined)&&ndf===null)missing.push('NDF');
  if(requirements.minCalciumPctDM!==undefined&&ca===null)missing.push('Ca');
  if(requirements.minPhosphorusPctDM!==undefined&&phosphorus===null)missing.push('P');
  if((requirements.minAdfPctDM!==undefined||requirements.maxAdfPctDM!==undefined)&&adf===null)missing.push('ADF');
  if((requirements.minStarchPctDM!==undefined||requirements.maxStarchPctDM!==undefined)&&starch===null)missing.push('Starch');
  if(requirements.maxEtherExtractPctDM!==undefined&&etherExtract===null)missing.push('EE');
  if(me===null)missing.push('ME');
  return {item,minPct,maxPct,dm,cp,ndf,ca,phosphorus,adf,starch,etherExtract,me,error:missing.length?'عناصر ناقصة: '+missing.join(', '):null};
 });
 const invalid=prepared.filter(x=>x.error);
 if(invalid.length)return empty('blocked','التحسين متوقف لأن بعض الخامات الممكن استخدامها ينقصها سعر أو تحليل أو أساس بيانات واضح.',invalid.map(x=>x.item.name+': '+x.error));
 type NormalizedIngredient={item:LivestockFeedIngredient;minPct:number;maxPct:number;dm:number;cp:number|null;ndf:number|null;ca:number|null;phosphorus:number|null;adf:number|null;starch:number|null;etherExtract:number|null;me:number|null;error:string|null};
 const normalized=prepared as unknown as NormalizedIngredient[];
 const bounds:Record<string,Constraint>={batch:{equal:batchKg}};
 normalized.forEach(x=>{bounds['min_'+x.item.id]={min:batchKg*x.minPct/100};bounds['max_'+x.item.id]={max:batchKg*x.maxPct/100};});
 const constraints:Record<string,number[]>={};
 const addConstraint=(key:string,coeff:(x:NormalizedIngredient)=>number)=>{constraints[key]=normalized.map(coeff);bounds[key]={min:0};};
 if(requirements.minCrudeProteinPctDM!==undefined)addConstraint('cp',x=>(x.cp??0)-requirements.minCrudeProteinPctDM!/100*x.dm);
 if(requirements.minMeMcalKgDM!==undefined)addConstraint('me',x=>(x.me??0)-requirements.minMeMcalKgDM!*x.dm);
 if(requirements.minNdfPctDM!==undefined)addConstraint('ndf_min',x=>(x.ndf??0)-requirements.minNdfPctDM!/100*x.dm);
 if(requirements.maxNdfPctDM!==undefined)addConstraint('ndf_max',x=>requirements.maxNdfPctDM!/100*x.dm-(x.ndf??0));
 if(requirements.minCalciumPctDM!==undefined)addConstraint('ca',x=>(x.ca??0)-requirements.minCalciumPctDM!/100*x.dm);
 if(requirements.minPhosphorusPctDM!==undefined)addConstraint('p',x=>(x.phosphorus??0)-requirements.minPhosphorusPctDM!/100*x.dm);
 if(requirements.minAdfPctDM!==undefined)addConstraint('adf_min',x=>(x.adf??0)-requirements.minAdfPctDM!/100*x.dm);
 if(requirements.maxAdfPctDM!==undefined)addConstraint('adf_max',x=>requirements.maxAdfPctDM!/100*x.dm-(x.adf??0));
 if(requirements.minStarchPctDM!==undefined)addConstraint('starch_min',x=>(x.starch??0)-requirements.minStarchPctDM!/100*x.dm);
 if(requirements.maxStarchPctDM!==undefined)addConstraint('starch_max',x=>requirements.maxStarchPctDM!/100*x.dm-(x.starch??0));
 if(requirements.maxEtherExtractPctDM!==undefined)addConstraint('ee_max',x=>requirements.maxEtherExtractPctDM!/100*x.dm-(x.etherExtract??0));
 const variables:Record<string,Record<string,number>>={};
 normalized.forEach((x,i)=>{
  const row:Record<string,number>={batch:1,cost:x.item.priceEgpPerKg as number,['min_'+x.item.id]:1,['max_'+x.item.id]:1};
  Object.entries(constraints).forEach(([key,coefficients])=>row[key]=coefficients[i]);
  variables[x.item.id]=row;
 });
 const model:Model<string,string>={direction:'minimize',objective:'cost',constraints:bounds,variables};
 const solution=solve(model,{checkCycles:true,maxPivots:20000});
 if(solution.status!=='optimal')return empty(solution.status,solution.status==='infeasible'?'لا توجد تركيبة تحقق القيود الغذائية وحدود الخامات والأسعار الحالية.': 'لم يؤكد المحلّل الوصول إلى حل أمثل؛ لم يتم اعتماد أي تركيبة.');
 const lines=solution.variables.filter((entry)=>entry[1]>1e-7).map(([ingredientId,kg])=>({ingredientId,kg,inclusionPct:kg/batchKg*100}));
 const total=lines.reduce((sum,line)=>sum+line.kg,0);
 if(Math.abs(total-batchKg)>Math.max(.001,batchKg*1e-7))return empty('blocked','فشل التحقق المستقل من وزن الخلطة.');
 const actual=calculateLivestockRation(lines.map(line=>({speciesId,ingredientId:line.ingredientId,inclusionPct:line.inclusionPct})),ingredients,batchKg);
 if(!actual.isComplete)return empty('blocked','الحل الرياضي لم يجتز فحص اكتمال بيانات العليقة.',actual.missingData);
 const cost=lines.reduce((sum,line)=>sum+line.kg*(ingredients.find(item=>item.id===line.ingredientId)!.priceEgpPerKg as number),0);
 if(!Number.isFinite(cost)||Math.abs(cost-(solution.result??cost))>Math.max(.01,cost*1e-7))return empty('blocked','فشل التحقق المستقل من التكلفة.');
 const verify:string[]=[];
 const actualNutrientPercent=(field:'adfPct'|'starchPct'|'etherExtractPct'):number|null=>{
  let dryMatterKg=0,nutrientKg=0;
  for(const line of lines){
   const item=normalized.find(x=>x.item.id===line.ingredientId);
   const value=item?.item[field]??null;
   if(!item||typeof value!=='number'||!Number.isFinite(value)||value<0)return null;
   const dmKg=line.kg*item.dm;
   dryMatterKg+=dmKg;
   nutrientKg+=line.kg*(item.item.nutrientBasis==='dry_matter'?item.dm:1)*value/100;
  }
  return dryMatterKg>0?nutrientKg/dryMatterKg*100:null;
 };
 const check=(key:keyof LivestockLeastCostConstraints,actualValue:number|null,threshold:number,mode:'min'|'max')=>{
  if(actualValue===null)return;
  if(mode==='min'&&actualValue+1e-6<threshold)verify.push(key+' أقل من القيد.');
  if(mode==='max'&&actualValue-1e-6>threshold)verify.push(key+' أعلى من القيد.');
 };
 check('minCrudeProteinPctDM',actual.crudeProteinPct,requirements.minCrudeProteinPctDM??0,'min');
 check('minMeMcalKgDM',actual.meMcalKg,requirements.minMeMcalKgDM??0,'min');
 check('minNdfPctDM',actual.ndfPct,requirements.minNdfPctDM??0,'min');
 check('maxNdfPctDM',actual.ndfPct,requirements.maxNdfPctDM??100,'max');
 check('minCalciumPctDM',actual.calciumPct,requirements.minCalciumPctDM??0,'min');
 check('minPhosphorusPctDM',actual.phosphorusPct,requirements.minPhosphorusPctDM??0,'min');
 check('minAdfPctDM',actualNutrientPercent('adfPct'),requirements.minAdfPctDM??0,'min');
 check('maxAdfPctDM',actualNutrientPercent('adfPct'),requirements.maxAdfPctDM??100,'max');
 check('minStarchPctDM',actualNutrientPercent('starchPct'),requirements.minStarchPctDM??0,'min');
 check('maxStarchPctDM',actualNutrientPercent('starchPct'),requirements.maxStarchPctDM??100,'max');
 check('maxEtherExtractPctDM',actualNutrientPercent('etherExtractPct'),requirements.maxEtherExtractPctDM??100,'max');
 if(verify.length)return empty('blocked','لم يجتز الناتج فحص التحقق المستقل؛ لم يتم اعتماده.',verify);
 return {status:'optimal',lines,costEgp:cost,costPerKg:cost/batchKg,message:'حل أقل تكلفة أمثل رياضيًا ضمن القيود التي أدخلتها، واجتاز فحص الوزن والتكلفة والتركيب. لا يعني ذلك اكتمال كل الاحتياجات الغذائية أو صلاحية العليقة دون مراجعة.',details:[]};
}
