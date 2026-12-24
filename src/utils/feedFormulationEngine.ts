import { solve } from 'yalps';
import type { Model, Constraint } from 'yalps';
import type { Ingredient, NutrientKey, Requirement } from '../data/feedFormulationData';

export type FormulaLine={ingredientId:string;kg:number};
export type NutrientResult={key:NutrientKey;value:number|null;missingIngredients:string[]};
export type FormulaAnalysis={totalKg:number;costEgp:number|null;costPerKg:number|null;nutrients:Record<string,NutrientResult>;warnings:string[]};

export function calculateFormula(lines:FormulaLine[],ingredients:Ingredient[]):FormulaAnalysis{
 const map=new Map(ingredients.map((x)=>[x.id,x]));
 const active=lines.filter((x)=>x.kg>0&&map.has(x.ingredientId));
 const totalKg=active.reduce((s,x)=>s+x.kg,0);
 const costComplete=active.every((x)=>map.get(x.ingredientId)!.priceEgpKg!==null);
 const costEgp=costComplete?active.reduce((s,x)=>s+x.kg*(map.get(x.ingredientId)!.priceEgpKg as number),0):null;
 const keys=new Set<NutrientKey>();
 active.forEach((line)=>Object.keys(map.get(line.ingredientId)!.nutrients).forEach((key)=>keys.add(key as NutrientKey)));
 const nutrients:Record<string,NutrientResult>={};
 keys.forEach((key)=>{
  const missing=active.filter((line)=>map.get(line.ingredientId)!.nutrients[key]===null||map.get(line.ingredientId)!.nutrients[key]===undefined).map((line)=>map.get(line.ingredientId)!.name);
  const value=totalKg>0&&!missing.length?active.reduce((s,line)=>s+line.kg*(map.get(line.ingredientId)!.nutrients[key] as number),0)/totalKg:null;
  nutrients[key]={key,value,missingIngredients:missing};
 });
 const warnings:string[]=[];
 if(!totalKg)warnings.push('أدخل كميات خامات أكبر من صفر.');
 if(!costComplete)warnings.push('سعر خامة واحدة على الأقل غير محدد؛ التكلفة غير مكتملة.');
 return {totalKg,costEgp,costPerKg:costEgp!==null&&totalKg>0?costEgp/totalKg:null,nutrients,warnings};
}

export type OptimizationResult={status:'optimal'|'blocked'|'infeasible'|'unbounded'|'cycled'|'timedout';lines:FormulaLine[];costEgp:number|null;message:string;details:string[]};
export function optimizeLeastCost(ingredients:Ingredient[],batchKg:number,requirements:Requirement[],enabled:NutrientKey[]):OptimizationResult{
 if(!(batchKg>0))return{status:'blocked',lines:[],costEgp:null,message:'وزن العليقة يجب أن يكون أكبر من صفر.',details:[]};
 const items=ingredients.filter((x)=>x.priceEgpKg!==null&&Number.isFinite(x.priceEgpKg));
 if(items.length<2)return{status:'blocked',lines:[],costEgp:null,message:'أدخل أسعار خامتين على الأقل.',details:[]};
 const constraintsUsed=requirements.filter((r)=>enabled.includes(r.key)&&(r.kind==='minimum'||r.kind==='range'));
 const missing:string[]=[];
 constraintsUsed.forEach((r)=>items.forEach((item)=>{const v=item.nutrients[r.key];if(v===null||v===undefined||!Number.isFinite(v))missing.push(item.name+' — '+r.label);}));
 if(missing.length)return{status:'blocked',lines:[],costEgp:null,message:'التحسين متوقف: بيانات بعض العناصر ناقصة في خامة مسعّرة. أدخل قيمًا موثقة أو أزل القيد.',details:Array.from(new Set(missing)).slice(0,40)};
 const bounds:Record<string,Constraint>={batch:{equal:batchKg}};
 items.forEach((item)=>{bounds['min_'+item.id]={min:batchKg*item.minInclusionPct/100};bounds['max_'+item.id]={max:batchKg*item.maxInclusionPct/100};});
 constraintsUsed.forEach((r)=>{bounds[r.key]=r.kind==='range'?{min:r.value*batchKg,max:(r.max??r.value)*batchKg}:{min:r.value*batchKg};});
 const variables:Record<string,Record<string,number>>={};
 items.forEach((item)=>{
  const c:Record<string,number>={batch:1,cost:item.priceEgpKg as number};
  c['min_'+item.id]=1;c['max_'+item.id]=1;
  constraintsUsed.forEach((r)=>{c[r.key]=item.nutrients[r.key] as number;});
  variables[item.id]=c;
 });
 const model:Model<string,string>={direction:'minimize',objective:'cost',constraints:bounds,variables};
 const result=solve(model,{checkCycles:true,maxPivots:20000});
 if(result.status!=='optimal'){
  const msg=result.status==='infeasible'?'لا يوجد حل يحقق القيود كلها. راجع حدود الاستخدام والاحتياجات.':result.status==='unbounded'?'المسألة غير محدودة؛ راجع الحدود الدنيا والعليا.':'لم يؤكد المحلّل الوصول إلى حل أمثل؛ لم يتم اعتماد الناتج.';
  return{status:result.status,lines:[],costEgp:null,message:msg,details:constraintsUsed.map((x)=>x.label)};
 }
 const lines=result.variables.filter((x)=>x[1]>0.000001).map((x)=>({ingredientId:x[0],kg:x[1]}));
 const sum=lines.reduce((s,x)=>s+x.kg,0);
 if(Math.abs(sum-batchKg)>Math.max(.01,batchKg*1e-6))return{status:'blocked',lines:[],costEgp:null,message:'فشل فحص وزن الناتج بعد التحسين؛ لم نعتمد الحل.',details:['المطلوب '+batchKg+' kg، الناتج '+sum.toFixed(4)+' kg']};
 return{status:'optimal',lines,costEgp:result.result,message:'حل أمثل رياضيًا وفق الأسعار والقيود المفعّلة فقط. لا يعني اكتمال التوازن إذا كانت قيود SID أو الفيتامينات غير مدخلة.',details:[]};
}
export function requirementStatus(value:number|null,r:Requirement):'missing'|'low'|'ok'|'high'{
 if(value===null||!Number.isFinite(value))return'missing';
 if(r.kind==='range'){if(value<r.value-1e-6)return'low';if(value>(r.max??r.value)+1e-6)return'high';return'ok';}
 if(r.kind==='guidance')return 'ok';
 return value+1e-6>=r.value?'ok':'low';
}
export function fmt(value:number|null,digits=3){return value===null||!Number.isFinite(value)?'غير متاح':value.toLocaleString('en-US',{maximumFractionDigits:digits});}

export type NutrientInputUnit='kcal/kg'|'MJ/kg'|'%'|'g/kg'|'mg/kg'|'IU/kg';
export function convertToCanonical(value:number,key:NutrientKey,unit:NutrientInputUnit):number{
 if(key==='me_kcal_kg'&&unit==='MJ/kg')return value*239.005736;
 if(unit==='g/kg')return value/10;
 return value;
}
export function convertFromCanonical(value:number,key:NutrientKey,unit:NutrientInputUnit):number{
 if(key==='me_kcal_kg'&&unit==='MJ/kg')return value/239.005736;
 if(unit==='g/kg')return value*10;
 return value;
}
export function massToKg(value:number,unit:'kg'|'g'):number{return unit==='g'?value/1000:value;}
export function massFromKg(value:number,unit:'kg'|'g'):number{return unit==='g'?value*1000:value;}
