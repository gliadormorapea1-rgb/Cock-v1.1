import { solve } from 'yalps';
import type { Model, Constraint } from 'yalps';
import type { Ingredient, NutrientKey, Requirement } from '../data/feedFormulationData';

export type FormulaLine={ingredientId:string;kg:number};
export type NutrientResult={key:NutrientKey;value:number|null;missingIngredients:string[]};
export type FormulaAnalysis={totalKg:number;costEgp:number|null;costPerKg:number|null;nutrients:Record<string,NutrientResult>;warnings:string[]};

export function calculateFormula(lines:FormulaLine[],ingredients:Ingredient[]):FormulaAnalysis{
 const map=new Map(ingredients.map((x)=>[x.id,x]));
 const invalidLines=lines.filter((x)=>!Number.isFinite(x.kg)||x.kg<0||!map.has(x.ingredientId));
 const active=lines.filter((x)=>x.kg>0&&Number.isFinite(x.kg)&&map.has(x.ingredientId));
 const totalKg=active.reduce((sum,line)=>sum+line.kg,0);
 const costComplete=active.length>0&&active.every((line)=>Number.isFinite(map.get(line.ingredientId)!.priceEgpKg));
 const costEgp=costComplete?active.reduce((sum,line)=>sum+line.kg*(map.get(line.ingredientId)!.priceEgpKg as number),0):null;
 const keys=new Set<NutrientKey>();
 active.forEach((line)=>Object.keys(map.get(line.ingredientId)!.nutrients).forEach((key)=>keys.add(key as NutrientKey)));
 const nutrients:Record<string,NutrientResult>={};
 keys.forEach((key)=>{
  const missing=active.filter((line)=>{
   const value=map.get(line.ingredientId)!.nutrients[key];
   return value===null||value===undefined||!Number.isFinite(value);
  }).map((line)=>map.get(line.ingredientId)!.name);
  const value=totalKg>0&&!missing.length?active.reduce((sum,line)=>sum+line.kg*(map.get(line.ingredientId)!.nutrients[key] as number),0)/totalKg:null;
  nutrients[key]={key,value,missingIngredients:missing};
 });
 const warnings:string[]=[];
 if(invalidLines.length)warnings.push('توجد أسطر بكميات سالبة/غير رقمية أو بخامات غير معروفة؛ لم تدخل في الحساب. راجع الأسطر قبل اعتماد النتيجة.');
 if(!totalKg)warnings.push('أدخل كميات خامات أكبر من صفر.');
 if(active.length&&!costComplete)warnings.push('سعر خامة واحدة على الأقل غير محدد؛ التكلفة غير مكتملة.');
 if(active.length){const completeME=active.every((line)=>Number.isFinite(map.get(line.ingredientId)!.nutrients.me_kcal_kg));const completeAMEn=active.every((line)=>Number.isFinite(map.get(line.ingredientId)!.nutrients.amen_kcal_kg));if(!completeME&&!completeAMEn)warnings.push('بيانات الطاقة غير مكتملة أو مختلطة: يلزم ME لكل الخامات أو AMEn لكل الخامات؛ لا تستخدم أحد الأساسين بدل الآخر.');}
 return{totalKg,costEgp,costPerKg:costEgp!==null&&totalKg>0?costEgp/totalKg:null,nutrients,warnings};
}

export type OptimizationResult={status:'optimal'|'partial'|'blocked'|'infeasible'|'unbounded'|'cycled'|'timedout';lines:FormulaLine[];costEgp:number|null;message:string;details:string[]};
export function optimizeLeastCost(ingredients:Ingredient[],batchKg:number,requirements:Requirement[],enabled:NutrientKey[],phaseId?:string,allowPartialConstraints=false):OptimizationResult{
 const maxFor=(item:Ingredient)=>phaseId&&item.phaseMaxInclusionPct?.[phaseId]!==undefined?(item.phaseMaxInclusionPct[phaseId]??0):item.maxInclusionPct;
 const minFor=(item:Ingredient)=>phaseId&&item.phaseMinInclusionPct?.[phaseId]!==undefined?(item.phaseMinInclusionPct[phaseId]??0):item.minInclusionPct;
 if(!(batchKg>0)||!Number.isFinite(batchKg))return{status:'blocked',lines:[],costEgp:null,message:'وزن العليقة يجب أن يكون أكبر من صفر.',details:[]};
 const unpricedRequired=ingredients.filter((item)=>minFor(item)>0&&!Number.isFinite(item.priceEgpKg));
 if(unpricedRequired.length)return{status:'blocked',lines:[],costEgp:null,message:'هناك خامة لها حد أدنى إلزامي لكن سعرها غير محدد.',details:unpricedRequired.map((item)=>item.name)};
 const invalidBounds=ingredients.filter((item)=>{const phaseMax=phaseId&&item.phaseMaxInclusionPct?.[phaseId]!==undefined?(item.phaseMaxInclusionPct[phaseId]??0):item.maxInclusionPct;const phaseMin=minFor(item);return !Number.isFinite(phaseMin)||!Number.isFinite(phaseMax)||phaseMin<0||phaseMax<0||phaseMax>100||phaseMin>phaseMax;});
 if(invalidBounds.length)return{status:'blocked',lines:[],costEgp:null,message:'راجع حدود الإضافة؛ يجب أن تكون بين 0 و100% والحد الأدنى لا يتجاوز الأعلى.',details:invalidBounds.map((item)=>item.name)};
 const invalidPrices=ingredients.filter((item)=>item.priceEgpKg!==null&&(!Number.isFinite(item.priceEgpKg)||item.priceEgpKg<0));
 if(invalidPrices.length)return{status:'blocked',lines:[],costEgp:null,message:'الأسعار يجب أن تكون أرقامًا صحيحة غير سالبة.',details:invalidPrices.map((item)=>item.name)};
 const items=ingredients.filter((item)=>(Number.isFinite(item.priceEgpKg)||allowPartialConstraints)&&maxFor(item)>0);
 if(items.length<2)return{status:'blocked',lines:[],costEgp:null,message:'أدخل أسعار خامتين متاحتين على الأقل.',details:[]};
 const requested=requirements.filter((item)=>enabled.includes(item.key)&&(item.kind==='minimum'||item.kind==='range'||item.kind==='added'));
 const invalidRequirements=requested.filter((item)=>!Number.isFinite(item.value)||item.value<0||(item.kind==='range'&&(!Number.isFinite(item.max??item.value)||(item.max??item.value)<item.value)));
 const unsupported=requested.filter((req)=>items.some((item)=>{const value=item.nutrients[req.key];return value===null||value===undefined||!Number.isFinite(value);}));
 const selected=allowPartialConstraints?requested.filter((req)=>!unsupported.includes(req)):requested;
 if(invalidRequirements.length)return{status:'blocked',lines:[],costEgp:null,message:'هناك قيد غذائي بقيمة غير صحيحة أو حد أعلى أقل من الحد الأدنى.',details:invalidRequirements.map((item)=>item.label)};
 if(!selected.length)return{status:'blocked',lines:[],costEgp:null,message:'اختر قيدًا غذائيًا واحدًا على الأقل قبل التحسين.',details:[]};
 if(!selected.some((item)=>item.key==='me_kcal_kg'||item.key==='amen_kcal_kg'))return{status:'blocked',lines:[],costEgp:null,message:'لا يمكن تشغيل أقل تكلفة دون تفعيل قيد الطاقة (ME أو AMEn) المطابق لملف السلالة.',details:['فعّل قيد الطاقة أولًا؛ لا يجوز أن يختار المحسّن خامات دون موازنة كثافة الطاقة.']};
 const missing:string[]=[];
 if(!allowPartialConstraints)selected.forEach((req)=>items.forEach((item)=>{
  const value=item.nutrients[req.key];
  if(value===null||value===undefined||!Number.isFinite(value))missing.push(item.name+' — '+req.label);
 }));
 if(missing.length)return{status:'blocked',lines:[],costEgp:null,message:'التحسين متوقف: بيانات بعض العناصر ناقصة في خامة مسعّرة. أدخل قيمًا موثقة أو اجعل حد استخدامها الأقصى صفرًا أو أزل القيد.',details:Array.from(new Set(missing)).slice(0,40)};
 if(allowPartialConstraints&&unsupported.length&&!selected.length)return{status:'blocked',lines:[],costEgp:null,message:'لا توجد قيود غذائية مكتملة البيانات يمكن تشغيل التحسين عليها.',details:unsupported.map((req)=>req.label)};
 const bounds:Record<string,Constraint>={batch:{equal:batchKg}};
 items.forEach((item)=>{
  bounds['min_'+item.id]={min:batchKg*minFor(item)/100};
  bounds['max_'+item.id]={max:batchKg*maxFor(item)/100};
 });
 selected.forEach((req)=>{
  bounds[req.key]=req.kind==='range'?{min:req.value*batchKg,max:(req.max??req.value)*batchKg}:{min:req.value*batchKg};
 });
 const variables:Record<string,Record<string,number>>={};
 items.forEach((item)=>{
  const coefficients:Record<string,number>={batch:1,cost:Number.isFinite(item.priceEgpKg)?item.priceEgpKg as number:100};
  coefficients['min_'+item.id]=1;
  coefficients['max_'+item.id]=1;
  selected.forEach((req)=>{coefficients[req.key]=item.nutrients[req.key] as number;});
  variables[item.id]=coefficients;
 });
 const model:Model<string,string>={direction:'minimize',objective:'cost',constraints:bounds,variables};
 const solution=solve(model,{checkCycles:true,maxPivots:20000});
 if(solution.status!=='optimal'){
  const message=solution.status==='infeasible'?'لا يوجد حل يحقق القيود كلها. اختبر المحرك القيود واحدًا تلو الآخر لتحديد ما قد يمنع الحل.':solution.status==='unbounded'?'المسألة غير محدودة؛ راجع حدود الاستخدام والأسعار.':'لم يؤكد المحلّل الوصول إلى حل أمثل؛ لم يتم اعتماد الناتج.';
  const details:string[]=[];
  if(solution.status==='infeasible'){
   const tryRelax=(excluded:string[])=>{
    const excludedSet=new Set(excluded);
    const relaxedBounds:Record<string,Constraint>={};
    Object.entries(bounds).forEach(([key,value])=>{if(!excludedSet.has(key))relaxedBounds[key]=value;});
    const relaxedVariables:Record<string,Record<string,number>>={};
    Object.entries(variables).forEach(([id,coefficients])=>{
     const next:Record<string,number>={};
     Object.entries(coefficients).forEach(([key,value])=>{if(!excludedSet.has(key))next[key]=value;});
     relaxedVariables[id]=next;
    });
    return solve({direction:'minimize',objective:'cost',constraints:relaxedBounds,variables:relaxedVariables},{checkCycles:true,maxPivots:20000});
   };
   selected.forEach((req)=>{
    if(tryRelax([req.key]).status==='optimal')details.push('رفع قيد '+req.label+' وحده يسمح بحل؛ راجع قيمة الاحتياج أو أساس بياناته.');
   });
   items.filter((item)=>minFor(item)>0||maxFor(item)<100).forEach((item)=>{
    if(tryRelax(['min_'+item.id,'max_'+item.id]).status==='optimal')details.push('تخفيف حدود الاستخدام للخامة '+item.name+' وحده يسمح بحل؛ راجع الحد الأدنى/الأقصى.');
   });
  }
  if(!details.length){
   details.push('القيود الغذائية المفعّلة: '+selected.map((item)=>item.label).join('، '));
   details.push('حدود الخامات المسعّرة: '+items.map((item)=>item.name+' ('+minFor(item)+'–'+maxFor(item)+'%)').join('؛ '));
  }
  return{status:solution.status,lines:[],costEgp:null,message,details};
 }
 const lines=solution.variables.filter((item)=>item[1]>0.000001).map((item)=>({ingredientId:item[0],kg:item[1]}));
 const total=lines.reduce((sum,line)=>sum+line.kg,0);
 const tolerance=Math.max(.001,batchKg*1e-7);
 if(Math.abs(total-batchKg)>Math.max(.01,batchKg*1e-6))return{status:'blocked',lines:[],costEgp:null,message:'فشل فحص وزن الناتج بعد التحسين؛ لم نعتمد الحل.',details:['المطلوب '+batchKg+' kg، الناتج '+total.toFixed(4)+' kg']};
 const lineMap=new Map(lines.map((line)=>[line.ingredientId,line.kg]));
 const verification:string[]=[];
 items.forEach((item)=>{
  const kg=lineMap.get(item.id)||0;
  const minKg=batchKg*minFor(item)/100;
  const maxKg=batchKg*maxFor(item)/100;
  if(kg<minKg-tolerance||kg>maxKg+tolerance)verification.push(item.name+' خارج حدود الاستخدام: '+kg.toFixed(5)+' kg');
 });
 selected.forEach((req)=>{
  const actual=lines.reduce((sum,line)=>sum+line.kg*(ingredients.find((item)=>item.id===line.ingredientId)!.nutrients[req.key] as number),0);
  const lower=req.value*batchKg;
  const upper=(req.max??req.value)*batchKg;
  const nutrientTolerance=Math.max(1e-6,Math.abs(lower)*1e-8);
  if(actual<lower-nutrientTolerance)verification.push(req.label+' أقل من الحد الأدنى: '+(actual/batchKg).toFixed(6)+' '+req.unit);
  if(req.kind==='range'&&actual>upper+Math.max(1e-6,Math.abs(upper)*1e-8))verification.push(req.label+' أعلى من الحد الأقصى: '+(actual/batchKg).toFixed(6)+' '+req.unit);
 });
 if(verification.length)return{status:'blocked',lines:[],costEgp:null,message:'لم يجتز حل Solver التحقق المستقل من القيود؛ لم يتم اعتماد التركيبة.',details:verification};
 const unpricedUsed=lines.filter((line)=>!Number.isFinite(ingredients.find((item)=>item.id===line.ingredientId)!.priceEgpKg)).map((line)=>ingredients.find((item)=>item.id===line.ingredientId)!.name);
 const pricedCost=lines.reduce((sum,line)=>{const price=ingredients.find((item)=>item.id===line.ingredientId)!.priceEgpKg;return sum+(Number.isFinite(price)?line.kg*(price as number):0);},0);
 const costComplete=unpricedUsed.length===0;
 if(!Number.isFinite(pricedCost)|| (costComplete&&Math.abs(pricedCost-solution.result)>Math.max(.01,Math.abs(pricedCost)*1e-7)))return{status:'blocked',lines:[],costEgp:null,message:'فشل التحقق المستقل من التكلفة؛ لم يتم اعتماد التركيبة.',details:['تكلفة Solver: '+solution.result,'التكلفة المعاد حسابها: '+pricedCost]};
 if(allowPartialConstraints&&(unsupported.length||unpricedUsed.length))return{status:'partial',lines,costEgp:costComplete?pricedCost:null,message:'تم إنشاء تركيبة أولية واجتازت القيود التي تتوفر لها بيانات كاملة فقط. ليست عليقة مكتملة الاعتماد؛ توجد عناصر غذائية أو أسعار لم تدخل التحسين النهائي.',details:[...(unsupported.length?['قيود لم تدخل التحسين لعدم اكتمال بياناتها: '+unsupported.map((req)=>req.label).join('، ')]:[]),...(unpricedUsed.length?['خامات مستخدمة بلا سعر موثق: '+unpricedUsed.join('، '),'استُخدم وزن حسابي مؤقت 100 ج.م/كجم للخامات غير المسعرة لتقليل استخدامها؛ هذا ليس سعر سوق ولا يدخل في التكلفة المعروضة.']:[]),'يلزم استكمال بيانات البريمكس والفيتامينات والعناصر النادرة والكولين وحمض اللينوليك قبل اعتماد العليقة.']};
 return{status:'optimal',lines,costEgp:pricedCost,message:'حل أمثل رياضيًا وفق الأسعار والقيود المفعّلة فقط، واجتاز فحص الوزن والحدود والتغذية والتكلفة. لا يعني اكتمال التوازن إذا كانت قيود SID أو الفيتامينات غير مدخلة.',details:[]};
}
export function requirementStatus(value:number|null,req:Requirement):'missing'|'low'|'ok'|'high'{
 if(value===null||!Number.isFinite(value))return'missing';
 if(req.kind==='range'){if(value<req.value-1e-6)return'low';if(value>(req.max??req.value)+1e-6)return'high';return'ok';}
 if(req.kind==='guidance')return'ok';
 return value+1e-6>=req.value?'ok':'low';
}
export function fmt(value:number|null,digits=3){return value===null||!Number.isFinite(value)?'غير متاح':value.toLocaleString('en-US',{maximumFractionDigits:digits});}
export type NutrientInputUnit='kcal/kg'|'MJ/kg'|'%'|'g/kg'|'mg/kg'|'IU/kg';
export function convertToCanonical(value:number,key:NutrientKey,unit:NutrientInputUnit):number{
 if((key==='me_kcal_kg'||key==='amen_kcal_kg')&&unit==='MJ/kg')return value*239.005736;
 if(unit==='g/kg')return value/10;
 return value;
}
export function convertFromCanonical(value:number,key:NutrientKey,unit:NutrientInputUnit):number{
 if((key==='me_kcal_kg'||key==='amen_kcal_kg')&&unit==='MJ/kg')return value/239.005736;
 if(unit==='g/kg')return value*10;
 return value;
}
export function massToKg(value:number,unit:'kg'|'g'):number{return unit==='g'?value/1000:value;}
export function massFromKg(value:number,unit:'kg'|'g'):number{return unit==='g'?value*1000:value;}

export type SupplementAmountResult={status:'ready'|'already_met'|'blocked';kg:number|null;message:string};
export function calculateSupplementAmount(
 currentValue:number|null,
 targetValue:number|null,
 productValue:number|null,
 carrierValue:number|null,
 batchKg:number,
 carrierAvailableKg:number
):SupplementAmountResult{
 const values=[currentValue,targetValue,productValue,carrierValue,batchKg,carrierAvailableKg];
 if(values.some((value)=>value===null||value===undefined||!Number.isFinite(value)))return{status:'blocked',kg:null,message:'لا يمكن الحساب: قيمة SID الحالية أو الهدف أو المنتج أو الخامة الحاملة غير متاحة.'};
 if((currentValue as number)>=(targetValue as number))return{status:'already_met',kg:0,message:'القيمة الحالية تحقق الهدف أو تتجاوزه؛ لا تحتاج إضافة.'};
 if((productValue as number)<=(carrierValue as number))return{status:'blocked',kg:null,message:'تركيز الحمض الأميني في المنتج يجب أن يكون أعلى من تركيزه في الخامة التي سيتم استبدالها.'};
 if(batchKg<=0||carrierAvailableKg<=0)return{status:'blocked',kg:null,message:'وزن الخلطة أو كمية الخامة الحاملة غير كافٍ.'};
 const amount=((targetValue as number)-(currentValue as number))*batchKg/((productValue as number)-(carrierValue as number));
 if(!Number.isFinite(amount)||amount<=0)return{status:'blocked',kg:null,message:'تعذر حساب كمية إضافة موجبة.'};
 if(amount>carrierAvailableKg+1e-9)return{status:'blocked',kg:amount,message:'كمية الإضافة المحسوبة أكبر من كمية الخامة الحاملة المتاحة؛ اختر خامة حاملة أخرى أو راجع التحليل.'};
 return{status:'ready',kg:amount,message:'كمية محسوبة باستبدال نفس الكمية من الخامة الحاملة للحفاظ على وزن الخلطة. ستُعاد جميع الحسابات بعد التطبيق.'};
}


export type FormulaAuditRow = {
 key:NutrientKey;
 label:string;
 unit:string;
 required:boolean;
 actual:number|null;
 target:number;
 max:number|null;
 status:'ok'|'low'|'high'|'missing'|'guidance';
 source?:string;
 sourceUrl?:string;
 missingIngredients:string[];
 unverifiedIngredients:string[];
};
export type FormulaAuditResult = {
 status:'balanced'|'needs_review'|'not_balanced';
 rows:FormulaAuditRow[];
 warnings:string[];
 passed:number;
 failed:number;
 missing:number;
 guidance:number;
 inclusionViolations:number;
};

/**
 * Independently reviews the current hand-built or optimized formula against
 * every recorded requirement for the selected phase, not only LP constraints.
 * "balanced" means matching the supplied requirement profile; it is not a
 * certification for nutrients or product guarantees absent from that profile.
 */
export function auditFormula(
 lines:FormulaLine[],
 ingredients:Ingredient[],
 requirements:Requirement[],
 phaseId?:string,
 targetBatchKg?:number
):FormulaAuditResult{
 const analysis=calculateFormula(lines,ingredients);
 const rows:FormulaAuditRow[]=requirements.map((req)=>{
  const actual=analysis.nutrients[req.key]?.value??null;
  let status:FormulaAuditRow['status']='missing';
  if(req.kind==='guidance')status=actual===null?'missing':'guidance';
  else if(actual!==null&&Number.isFinite(actual)){
   if(actual<req.value-1e-6)status='low';
   else if(req.kind==='range'&&actual>(req.max??req.value)+1e-6)status='high';
   else status='ok';
  }
  const missingIngredients=lines.filter((line)=>line.kg>0).filter((line)=>{const item=ingredients.find((candidate)=>candidate.id===line.ingredientId);const value=item?.nutrients[req.key];return !Number.isFinite(value);}).map((line)=>ingredients.find((candidate)=>candidate.id===line.ingredientId)?.name||line.ingredientId);
  const unverifiedIngredients=lines.filter((line)=>line.kg>0).filter((line)=>{const item=ingredients.find((candidate)=>candidate.id===line.ingredientId);const value=item?.nutrients[req.key];const key=String(req.key);const sourceUrl=item?.nutrientMeta?.[req.key]?.sourceUrl||(key.startsWith('sid_')?item?.sidSourceUrl:item?.sourceUrl);return Number.isFinite(value)&&!sourceUrl;}).map((line)=>ingredients.find((candidate)=>candidate.id===line.ingredientId)?.name||line.ingredientId);
  return {key:req.key,label:req.label,unit:req.unit,required:req.kind!=='guidance',actual,target:req.value,max:req.kind==='range'?(req.max??req.value):null,status,source:req.source,sourceUrl:req.sourceUrl,missingIngredients,unverifiedIngredients};
 });
 const warnings:string[]=[];
 const requiredRows=rows.filter((row)=>row.required);
 const failed=requiredRows.filter((row)=>row.status==='low'||row.status==='high').length;
 const missing=requiredRows.filter((row)=>row.status==='missing').length;
 const guidance=rows.filter((row)=>!row.required).length;
 if(!lines.some((line)=>line.kg>0))warnings.push('أدخل كميات خامات موجبة قبل مراجعة التوازن.');
 if(targetBatchKg!==undefined&&targetBatchKg>0&&Math.abs(analysis.totalKg-targetBatchKg)>Math.max(0.01,targetBatchKg*1e-6)){
  warnings.push('وزن الخلطة الحالي لا يساوي الوزن المستهدف؛ لا تعتمد التركيبة قبل تصحيح الوزن.');
 }
 if(analysis.warnings.some((warning)=>warning.includes('سعر خامة'))){
  warnings.push('التكلفة غير مكتملة لغياب سعر خامة واحدة على الأقل؛ لا يمكن تأكيد أقل تكلفة فعلية.');
 }
 const ingredientMap=new Map(ingredients.map((item)=>[item.id,item]));
 const quantities=new Map<string,number>();
 lines.forEach((line)=>quantities.set(line.ingredientId,(quantities.get(line.ingredientId)||0)+line.kg));
 let inclusionViolations=0;
 const checked=new Set<string>([...quantities.keys(),...ingredients.filter((item)=>{
  const min=phaseId&&item.phaseMinInclusionPct?.[phaseId]!==undefined?(item.phaseMinInclusionPct[phaseId]??0):item.minInclusionPct;
  return min>0;
 }).map((item)=>item.id)]);
 checked.forEach((id)=>{
  const item=ingredientMap.get(id);
  if(!item)return;
  const min=phaseId&&item.phaseMinInclusionPct?.[phaseId]!==undefined?(item.phaseMinInclusionPct[phaseId]??0):item.minInclusionPct;
  const max=phaseId&&item.phaseMaxInclusionPct?.[phaseId]!==undefined?(item.phaseMaxInclusionPct[phaseId]??0):item.maxInclusionPct;
  const actualPct=analysis.totalKg>0?(quantities.get(id)||0)/analysis.totalKg*100:0;
  if(actualPct<min-1e-6||actualPct>max+1e-6){
   inclusionViolations++;
   warnings.push(item.name+': نسبة الاستخدام '+actualPct.toFixed(3)+'% خارج الحدود المسموحة '+min+'–'+max+'%.');
  }
 });
 if(failed)warnings.push('هناك '+failed+' احتياج غذائي أقل من الحد المطلوب أو أعلى من النطاق المسموح.');
 if(missing)warnings.push('هناك '+missing+' احتياج إلزامي لا يمكن تقييمه بسبب نقص بيانات إحدى الخامات المستخدمة. راجع أسماء الخامات الناقصة بجوار كل عنصر في الجدول.');
 const unsourced=requirements.filter((req)=>req.kind!=='guidance'&&(!req.source||!req.sourceUrl));
 if(unsourced.length)warnings.push('بعض الاحتياجات الإلزامية لا تحمل اسم مصدر ورابطًا يمكن مراجعته: '+unsourced.map((req)=>req.label).join('، ')+'.');
 const unverifiedCount=rows.reduce((sum,row)=>sum+row.unverifiedIngredients.length,0);
 if(unverifiedCount)warnings.push('هناك '+unverifiedCount+' حالة مساهمة غذائية رقمية بلا رابط مصدر خاص بالعنصر الغذائي؛ راجع بطاقة الخامة قبل اعتماد النتيجة.');
 if(analysis.warnings.some((warning)=>warning.includes('طاقة')||warning.includes('ME')||warning.includes('AMEn'))){
  warnings.push('راجع أساس الطاقة: يجب أن تكون قيم الطاقة متجانسة على أساس ME أو AMEn، ولا يجوز خلطهما.');
 }
 const invalidFormula=analysis.warnings.some((warning)=>warning.includes('أسطر بكميات')||warning.includes('أدخل كميات'));
 if(invalidFormula&&!warnings.some((warning)=>warning.includes('كميات')))warnings.push('توجد كميات أو خامات غير صالحة في التركيبة.');
 const status:FormulaAuditResult['status']=failed>0||inclusionViolations>0?'not_balanced':missing>0||warnings.length>0?'needs_review':'balanced';
 return {status,rows,warnings:Array.from(new Set(warnings)),passed:requiredRows.filter((row)=>row.status==='ok').length,failed,missing,guidance,inclusionViolations};
}
