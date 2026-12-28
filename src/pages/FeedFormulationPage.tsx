import React,{useEffect,useMemo,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {FarmerFeedMode} from '../components/FarmerFeedMode';
import {AutomaticBroilerMode} from '../components/AutomaticBroilerMode';
import {PoultryNeedsCalculator} from '../components/PoultryNeedsCalculator';
import {EgyptianFeedBrandComparison} from '../components/EgyptianFeedBrandComparison';
import {Activity,BookOpen,Calculator,Download,FlaskConical,Plus,Printer,RotateCcw,Scale,Trash2,TrendingDown,Upload,AlertTriangle,RefreshCw} from 'lucide-react';
import '../styles/feed-formulation.css';
import {createXlsxWorkbook} from '../utils/xlsxExport';
import {getSupabaseClient} from '../lib/supabase';
import {NUTRIENT_FIELDS,REFERENCE_INGREDIENTS,REQUIREMENT_PROFILES,ROSS_AA_RATIOS,SOURCE_REFERENCES,POULTRY_NUTRITION_KNOWLEDGE,type Ingredient,type NutrientKey} from '../data/feedFormulationData';
import {estimateFlockFeed,getPhaseAgeBounds,type FeedCurveSex} from '../data/feedConsumptionData';
import {calculateFeedStock,dailyFeedPerBirdGrams,cumulativeMortalityPct,calculateLiveweightFcr,validateDailyRecord,type FlockDailyRecord,type FeedStockMovement} from '../utils/flockManagement';
import {auditFormula,calculateFormula,calculateSupplementAmount,convertFromCanonical,convertToCanonical,fmt,massFromKg,massToKg,optimizeLeastCost,requirementStatus,type FormulaLine,type NutrientInputUnit} from '../utils/feedFormulationEngine';

type NutrientProvenance={source:string;sourceUrl:string;updatedAt:string;basis:string};
type RequirementOverride={value?:number;kind?:'minimum'|'range'|'guidance'|'added';source?:string;sourceUrl?:string;updatedAt?:string;basis?:string};
type LabAnalysis={id:string;ingredientId:string;sampleDate:string;labName:string;reportNumber:string;method:string;notes:string;values:Partial<Record<NutrientKey,number>>;createdAt:string};
type Tab='automatic'|'simple'|'farm'|'needs'|'formula'|'ingredients'|'requirements'|'amino'|'additives'|'lab'|'sources';
type Workspace={needsModel?:Record<string,unknown>;ingredients:Ingredient[];lines:FormulaLine[];batchKg:number;formulaName:string;profileId:string;phaseId:string;massUnit?:'kg'|'g';amenTarget?:number|null;amenTargetSource?:string;amenTargetUrl?:string;labAnalyses?:LabAnalysis[];requirementOverrides?:Record<string,Partial<Record<NutrientKey,RequirementOverride>>>;flock?:{liveBirds:number;currentAgeDays:number;daysToFeed:number;sex:FeedCurveSex;expectedMortalityPct:number;wastePct:number;placedBirds?:number;placementDate?:string;placementWeightG?:number};dailyRecords?:FlockDailyRecord[];stockMovements?:FeedStockMovement[];houseName?:string};
const KEY='cock-broiler-feed-v1';
const LIBRARY_UPDATED='2026-12-24';
const defaults=():Ingredient[]=>REFERENCE_INGREDIENTS.map((x)=>({...x,nutrients:{...x.nutrients},nutrientMeta:Object.fromEntries(Object.entries(x.nutrients).filter(([,v])=>v!==null&&v!==undefined).map(([key])=>[key,{source:(key.startsWith('sid_')||key==='p_available_pct')?(x.sidSource||x.source):x.source,sourceUrl:(key.startsWith('sid_')||key==='p_available_pct')?(x.sidSourceUrl||x.sourceUrl):x.sourceUrl,updatedAt:LIBRARY_UPDATED,basis:x.sourceBasis}])) as Partial<Record<NutrientKey,NutrientProvenance>>}));
const makeId=()=>globalThis.crypto?.randomUUID?.()||('custom-'+Date.now());
function saveFile(name:string,data:string,type:string){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function saveBlob(name:string,data:Uint8Array,type:string){const blob=new Blob([data.buffer as ArrayBuffer],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}

export const FeedFormulationPage:React.FC=()=>{
 const [tab,setTab]=useState<Tab>('automatic');
 const [ingredientSearch,setIngredientSearch]=useState('');
 const [sourceSearch,setSourceSearch]=useState('');
 const [knowledgeSearch,setKnowledgeSearch]=useState('');
 const [aminoSearch,setAminoSearch]=useState('');
 const [labAnalyses,setLabAnalyses]=useState<LabAnalysis[]>([]);
 const [requirementOverrides,setRequirementOverrides]=useState<Record<string,Partial<Record<NutrientKey,RequirementOverride>>>>({});
 const [labIngredientId,setLabIngredientId]=useState('yellow-maize');
 const [labSampleDate,setLabSampleDate]=useState(new Date().toISOString().slice(0,10));
 const [labName,setLabName]=useState('');
 const [labReportNumber,setLabReportNumber]=useState('');
 const [labMethod,setLabMethod]=useState('');
 const [labNotes,setLabNotes]=useState('');
 const [labSelectedNutrient,setLabSelectedNutrient]=useState<NutrientKey>('cp_pct');
 const [labValue,setLabValue]=useState('');
 const [labValues,setLabValues]=useState<Partial<Record<NutrientKey,number>>>({});
 const [ingredientCategory,setIngredientCategory]=useState('all');
 const [ingredients,setIngredients]=useState<Ingredient[]>(defaults);
 const [farmerSelectedIngredientIds,setFarmerSelectedIngredientIds]=useState<string[]|null>(null);
 const [lines,setLines]=useState<FormulaLine[]>([{ingredientId:'yellow-maize',kg:0},{ingredientId:'soybean-meal-48',kg:0}]);
 const [batchKg,setBatchKg]=useState(0);
 const [liveBirds,setLiveBirds]=useState(0);
 const [placedBirds,setPlacedBirds]=useState(0);
 const [placementDate,setPlacementDate]=useState(new Date().toISOString().slice(0,10));
 const [placementWeightG,setPlacementWeightG]=useState(0);
 const [houseName,setHouseName]=useState('عنبر 1');
 const [dailyRecords,setDailyRecords]=useState<FlockDailyRecord[]>([]);
 const [stockMovements,setStockMovements]=useState<FeedStockMovement[]>([]);
 const [logDate,setLogDate]=useState(new Date().toISOString().slice(0,10));
 const [logAgeDays,setLogAgeDays]=useState(1);
 const [logLiveBirds,setLogLiveBirds]=useState(0);
 const [logDeadBirds,setLogDeadBirds]=useState(0);
 const [logFeedKg,setLogFeedKg]=useState('');
 const [logWeightG,setLogWeightG]=useState('');
 const [stockDate,setStockDate]=useState(new Date().toISOString().slice(0,10));
 const [stockKind,setStockKind]=useState<'opening'|'receipt'>('opening');
 const [stockQty,setStockQty]=useState('');
 const [stockNote,setStockNote]=useState('');
 const [currentAgeDays,setCurrentAgeDays]=useState(0);
 const [daysToFeed,setDaysToFeed]=useState(7);
 const [flockSex,setFlockSex]=useState<FeedCurveSex>('as_hatched');
 const [expectedMortalityPct,setExpectedMortalityPct]=useState(0);
 const [wastePct,setWastePct]=useState(0);
 const [massUnit,setMassUnit]=useState<'kg'|'g'>('kg');
 const [energyUnit,setEnergyUnit]=useState<'kcal/kg'|'MJ/kg'>('kcal/kg');
 const [percentUnit,setPercentUnit]=useState<'%'|'g/kg'>('%');
 const [formulaName,setFormulaName]=useState('عليقة بداري تسمين');
 const [profileId,setProfileId]=useState('ross_2_3_5kg');
 const [phaseId,setPhaseId]=useState('starter');
 const [amenTarget,setAmenTarget]=useState<number|null>(null);
 const [amenTargetSource,setAmenTargetSource]=useState('');
 const [amenTargetUrl,setAmenTargetUrl]=useState('');
 const [notice,setNotice]=useState('');
 const navigate=useNavigate();
 const [needsModel,setNeedsModel]=useState<Record<string,unknown>>({});
 const [loaded,setLoaded]=useState(false);
 const [cloudUser,setCloudUser]=useState<string|null>(null);
 const [cloudLabel,setCloudLabel]=useState('حفظ محلي');
 const [result,setResult]=useState<ReturnType<typeof optimizeLeastCost>|null>(null);
 const [constraints,setConstraints]=useState<NutrientKey[]>(['amen_kcal_kg','sid_lysine_pct','sid_methionine_pct','sid_threonine_pct','ca_pct','p_available_pct']);
 const [supplementProductId,setSupplementProductId]=useState('l-lysine-hcl-feedtables');
 const [supplementNutrient,setSupplementNutrient]=useState<NutrientKey>('sid_lysine_pct');
 const [carrierId,setCarrierId]=useState('yellow-maize');
 const importRef=useRef<HTMLInputElement>(null);
 const profile=REQUIREMENT_PROFILES.find((x)=>x.id===profileId)||REQUIREMENT_PROFILES[1];
 const phaseIndex=Math.max(0,profile.phases.findIndex((x)=>x.id===phaseId));
  const phase=profile.phases[phaseIndex]||profile.phases[0];
  const phaseBounds=getPhaseAgeBounds(phase.age,profile.phases[phaseIndex+1]?.age,56);
  const nextFeedAge=currentAgeDays+1;
  const phaseAgeValid=!!phaseBounds&&nextFeedAge>=phaseBounds.startDay&&nextFeedAge<=phaseBounds.endDay;
  const remainingPhaseDays=phaseAgeValid&&phaseBounds?phaseBounds.endDay-nextFeedAge+1:0;
  const effectiveDaysToFeed=phaseAgeValid?Math.min(daysToFeed,remainingPhaseDays):0;
 const activeRequirements=useMemo(()=>phase.requirements.map((r)=>{const override=requirementOverrides[profileId+'::'+phaseId]?.[r.key];return override?{...r,...override}:r;}),[phase,profileId,phaseId,requirementOverrides]);
 const energyRequirement=activeRequirements.find((r)=>r.key==='me_kcal_kg'||r.key==='amen_kcal_kg');
 const energyKey=energyRequirement?.key||'me_kcal_kg';
 const energyLabel=energyKey==='amen_kcal_kg'?'AMEn':'ME';
 const displayRequirements=useMemo(()=>{const rows=[...activeRequirements];if(amenTarget!==null&&Number.isFinite(amenTarget)&&amenTarget>0){const existing=rows.findIndex((r)=>r.key==='amen_kcal_kg');const custom={key:'amen_kcal_kg' as NutrientKey,label:'AMEn (هدف المستخدم)',labelEn:'AMEn (user-provided target)',value:amenTarget,unit:'kcal/kg',kind:'minimum' as const,source:amenTargetSource||undefined,sourceUrl:amenTargetUrl||undefined,basis:'User-defined AMEn target'};if(existing>=0)rows[existing]={...rows[existing],...custom};else rows.push(custom);}return rows;},[activeRequirements,amenTarget,amenTargetSource,amenTargetUrl]);
 const analysis=useMemo(()=>calculateFormula(lines,ingredients),[lines,ingredients]);
 const formulaAudit=useMemo(()=>auditFormula(lines,ingredients,displayRequirements,phaseId,batchKg),[lines,ingredients,displayRequirements,phaseId,batchKg]);
 const formulaWarnings=useMemo(()=>{const warnings=[...analysis.warnings];if(analysis.totalKg>0&&Math.abs(analysis.totalKg-batchKg)>0.01)warnings.push('وزن الخلطة الحالي '+analysis.totalKg.toFixed(2)+' kg لا يساوي الوزن المستهدف '+batchKg+' kg؛ راجع الكميات قبل اعتماد التقرير.');return warnings;},[analysis,batchKg]);
 const included=lines.filter((x)=>x.kg>0);
 const supplementProduct=ingredients.find((x)=>x.id===supplementProductId);
 const carrier=ingredients.find((x)=>x.id===carrierId);
 const carrierLine=lines.find((x)=>x.ingredientId===carrierId);
 const supplementTarget=activeRequirements.find((x)=>x.key===supplementNutrient)?.value??null;
 const supplementPlan=useMemo(()=>calculateSupplementAmount(analysis.nutrients[supplementNutrient]?.value??null,supplementTarget,supplementProduct?.nutrients[supplementNutrient]??null,carrier?.nutrients[supplementNutrient]??null,analysis.totalKg,carrierLine?.kg??0),[analysis,supplementNutrient,supplementTarget,supplementProduct,carrier,carrierLine]);
 const flockEstimate=useMemo(()=>estimateFlockFeed({profileId,sex:flockSex,currentAgeDays,daysToFeed:effectiveDaysToFeed,liveBirds,expectedMortalityPct,wastePct,phaseStartAgeDay:phaseBounds?.startDay,phaseEndAgeDay:phaseBounds?.endDay}),[profileId,flockSex,currentAgeDays,effectiveDaysToFeed,liveBirds,expectedMortalityPct,wastePct,phaseBounds?.startDay,phaseBounds?.endDay]);
 const feedStockKg=useMemo(()=>calculateFeedStock(stockMovements),[stockMovements]);
 const lastDailyRecord=dailyRecords[0];
 const observedDailyFeed=lastDailyRecord?dailyFeedPerBirdGrams(lastDailyRecord.feedKg,lastDailyRecord.liveBirds):null;
 const mortalityPct=cumulativeMortalityPct(placedBirds,lastDailyRecord?.liveBirds??liveBirds);
 const liveweightFcr=useMemo(()=>calculateLiveweightFcr(dailyRecords,placedBirds,placementWeightG),[dailyRecords,placedBirds,placementWeightG]);
 const workspace:Workspace={needsModel,ingredients,lines,batchKg,formulaName,profileId,phaseId,massUnit,amenTarget,amenTargetSource,amenTargetUrl,labAnalyses,requirementOverrides,flock:{liveBirds,currentAgeDays,daysToFeed,sex:flockSex,expectedMortalityPct,wastePct,placedBirds,placementDate,placementWeightG},dailyRecords,stockMovements,houseName};

 function applySaved(value:Partial<Workspace>){
  if(value.needsModel&&typeof value.needsModel==='object')setNeedsModel(value.needsModel);
  if(Array.isArray(value.ingredients)){
  const saved=value.ingredients.map((item:any)=>{
   const base=REFERENCE_INGREDIENTS.find((x)=>x.id===item.id);
   const merged={...base,...item,nutrients:{...(base?.nutrients||{}),...(item.nutrients||{})},
    priceEgpKg:item.priceEgpKg??base?.priceEgpKg??null,
    priceSource:item.priceSource||base?.priceSource,priceSourceUrl:item.priceSourceUrl||base?.priceSourceUrl,priceUpdatedAt:item.priceUpdatedAt||base?.priceUpdatedAt,
    phaseMaxInclusionPct:base?.phaseMaxInclusionPct||item.phaseMaxInclusionPct,
    inclusionSource:base?.inclusionSource||item.inclusionSource,inclusionSourceUrl:base?.inclusionSourceUrl||item.inclusionSourceUrl,inclusionBasis:base?.inclusionBasis||item.inclusionBasis,
    nutrientMeta:{...(base?.nutrientMeta||{}),...(item.nutrientMeta||{})}};
   if(item.id==='vitamin-mineral-premix')return {...merged,minInclusionPct:0,maxInclusionPct:0,phaseMinInclusionPct:{},phaseMaxInclusionPct:{}};
   return merged;
  });
  const supplementIds=['vitamin-premix-product','trace-mineral-premix-product','choline-chloride-product'];
  const missingSupplements=REFERENCE_INGREDIENTS.filter((item)=>supplementIds.includes(item.id)&&!saved.some((entry:any)=>entry.id===item.id));
  setIngredients([...saved,...missingSupplements]);
}
  if(Array.isArray(value.labAnalyses))setLabAnalyses(value.labAnalyses);
  if(value.requirementOverrides&&typeof value.requirementOverrides==='object')setRequirementOverrides(value.requirementOverrides);
  if(Array.isArray(value.lines))setLines(value.lines);
  if(typeof value.batchKg==='number')setBatchKg(value.batchKg);
  if(value.flock){setLiveBirds(value.flock.liveBirds??0);setCurrentAgeDays(value.flock.currentAgeDays??0);setDaysToFeed(value.flock.daysToFeed??7);setFlockSex(value.flock.sex??'as_hatched');setExpectedMortalityPct(value.flock.expectedMortalityPct??0);setWastePct(value.flock.wastePct??0);setPlacedBirds(value.flock.placedBirds??0);setPlacementDate(value.flock.placementDate??new Date().toISOString().slice(0,10));setPlacementWeightG(value.flock.placementWeightG??0);}
  if(Array.isArray(value.dailyRecords))setDailyRecords(value.dailyRecords);
  if(Array.isArray(value.stockMovements))setStockMovements(value.stockMovements);
  if(typeof value.houseName==='string')setHouseName(value.houseName);
  if(value.massUnit==='kg'||value.massUnit==='g')setMassUnit(value.massUnit);
  if(typeof value.amenTarget==='number')setAmenTarget(value.amenTarget);else setAmenTarget(null);
  if(typeof value.amenTargetSource==='string')setAmenTargetSource(value.amenTargetSource);
  if(typeof value.amenTargetUrl==='string')setAmenTargetUrl(value.amenTargetUrl);
  if(typeof value.formulaName==='string')setFormulaName(value.formulaName);
  if(value.profileId)setProfileId(value.profileId);
  if(value.phaseId)setPhaseId(value.phaseId);
 }
 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    const client=getSupabaseClient();
    const auth=client?await client.auth.getUser():null;
    const user=auth?.data.user;
    if(!active)return;
    if(user){
     setCloudUser(user.id);
     const {data,error}=await client!.from('poultry_feed_workspaces').select('payload').eq('user_id',user.id).maybeSingle();
     if(!active)return;
     if(!error&&data?.payload){applySaved(data.payload as Workspace);setCloudLabel('متصل بسحابة Supabase');}
     else {const raw=localStorage.getItem(KEY);if(raw)applySaved(JSON.parse(raw));setCloudLabel('متصل؛ لم تتم المزامنة بعد');}
    }else{const raw=localStorage.getItem(KEY);if(raw)applySaved(JSON.parse(raw));}
   }catch{setCloudLabel('حفظ محلي على هذا الجهاز');}
   finally{if(active)setLoaded(true);}
  })();
  return()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!loaded)return;
  localStorage.setItem(KEY,JSON.stringify(workspace));
  if(cloudUser){
   const timer=window.setTimeout(()=>{
    getSupabaseClient()?.from('poultry_feed_workspaces').upsert({user_id:cloudUser,payload:workspace,updated_at:new Date().toISOString()},{onConflict:'user_id'})
     .then(({error})=>setCloudLabel(error?'تعذرت المزامنة؛ البيانات محفوظة محليًا':'متزامن مع Supabase'));
   },900);
   return()=>window.clearTimeout(timer);
  }
  setCloudLabel('محفوظ محليًا في المتصفح');
 },[loaded,needsModel,ingredients,lines,batchKg,formulaName,profileId,phaseId,massUnit,amenTarget,amenTargetSource,amenTargetUrl,labAnalyses,requirementOverrides,liveBirds,currentAgeDays,daysToFeed,flockSex,expectedMortalityPct,wastePct,placedBirds,placementDate,placementWeightG,dailyRecords,stockMovements,houseName,cloudUser]);

 useEffect(()=>{
  if(phaseAgeValid&&daysToFeed>remainingPhaseDays)setDaysToFeed(remainingPhaseDays);
 },[phaseAgeValid,remainingPhaseDays,daysToFeed]);

 useEffect(()=>{
  if(!profile.phases.some((x)=>x.id===phaseId))setPhaseId(profile.phases[0].id);
  const firstRequirements=profile.phases[0]?.requirements||[];
  const nextEnergy=firstRequirements.find((r)=>r.key==='me_kcal_kg'||r.key==='amen_kcal_kg')?.key;
  const digestibleKeys:NutrientKey[]=['digestible_lysine_pct','digestible_methionine_cystine_pct','digestible_methionine_pct','digestible_threonine_pct','digestible_valine_pct','digestible_isoleucine_pct','digestible_arginine_pct','digestible_tryptophan_pct','digestible_leucine_pct'];
  const sidKeys:NutrientKey[]=['sid_lysine_pct','sid_methionine_cystine_pct','sid_methionine_pct','sid_threonine_pct','sid_valine_pct','sid_isoleucine_pct','sid_arginine_pct','sid_tryptophan_pct','sid_leucine_pct'];
  const targetAminoKeys=firstRequirements.map((r)=>r.key).filter((key)=>sidKeys.includes(key)||digestibleKeys.includes(key));
  setConstraints((old)=>{const hadEnergy=old.includes('me_kcal_kg')||old.includes('amen_kcal_kg');const withoutEnergy=old.filter((key)=>key!=='me_kcal_kg'&&key!=='amen_kcal_kg');const selectedAmino=old.filter((key)=>sidKeys.includes(key)||digestibleKeys.includes(key));const withoutAmino=withoutEnergy.filter((key)=>!sidKeys.includes(key)&&!digestibleKeys.includes(key));const mappedAmino=selectedAmino.map((key)=>{const index=sidKeys.indexOf(key);return index>=0?digestibleKeys[index]:sidKeys[digestibleKeys.indexOf(key)];}).filter((key)=>targetAminoKeys.includes(key));return [...(hadEnergy&&nextEnergy?[...withoutAmino,nextEnergy]:withoutAmino),...mappedAmino];});
  setResult(null);
 },[profileId]);
 const updateLine=(id:string,kg:number)=>setLines((old)=>old.some((x)=>x.ingredientId===id)?old.map((x)=>x.ingredientId===id?{...x,kg}:x):[...old,{ingredientId:id,kg}]);
 const updateIngredient=(id:string,patch:Partial<Ingredient>)=>setIngredients((old)=>old.map((x)=>x.id===id?{...x,...patch}:x));
 const updateRequirementOverride=(key:NutrientKey,patch:RequirementOverride)=>{const group=profileId+'::'+phaseId;setRequirementOverrides((old)=>({...old,[group]:{...old[group],[key]:{...old[group]?.[key],...patch}}}));};
 const updateNutrientMeta=(id:string,key:NutrientKey,patch:Partial<NutrientProvenance>)=>setIngredients((old)=>old.map((item)=>{if(item.id!==id)return item;const current=item.nutrientMeta?.[key]||{source:item.source||'إدخال يدوي',sourceUrl:item.sourceUrl||'',updatedAt:LIBRARY_UPDATED,basis:item.sourceBasis||''};return {...item,nutrientMeta:{...item.nutrientMeta,[key]:{...current,...patch}}};}));
 const addCatalogItem=(category:string)=>{const name=window.prompt('اسم المنتج أو الإضافة؟');if(!name?.trim())return;const item:Ingredient={id:makeId(),name:name.trim(),nameEn:'',category,priceEgpKg:null,minInclusionPct:0,maxInclusionPct:category==='بريمكس'?2:5,nutrients:{},nutrientMeta:{},source:'بيانات المورد مطلوبة',sourceUrl:'',sourceBasis:'أدخل شهادة TDS/COA ومعدل الإضافة الفعلي للمنتج.',notes:'لا تستخدم في عليقة فعلية قبل إدخال ضمانات المورد ومعدل الإضافة.',isReference:false};setIngredients((old)=>[...old,item]);setIngredientSearch(item.name);setTab('ingredients');};
 const addLabValue=()=>{if(labValue.trim()===''||!Number.isFinite(Number(labValue))){setNotice('أدخل قيمة رقمية صحيحة للتحليل.');return;}setLabValues((old)=>({...old,[labSelectedNutrient]:Number(labValue)}));setLabValue('');};
 const saveLabAnalysis=()=>{if(!labIngredientId||!labName.trim()||!Object.keys(labValues).length){setNotice('حدد الخامة واسم المعمل وأضف عنصرًا غذائيًا واحدًا على الأقل.');return;}const record:LabAnalysis={id:makeId(),ingredientId:labIngredientId,sampleDate:labSampleDate,labName:labName.trim(),reportNumber:labReportNumber.trim(),method:labMethod.trim(),notes:labNotes.trim(),values:{...labValues},createdAt:new Date().toISOString()};setLabAnalyses((old)=>[record,...old]);setLabValues({});setLabNotes('');setNotice('تم حفظ التحليل في سجل الخامة. لم يتم استبدال القيم المرجعية تلقائيًا.');};
 const applyLabAnalysis=(record:LabAnalysis)=>{const item=ingredients.find((x)=>x.id===record.ingredientId);if(!item)return;const nutrientMeta={...item.nutrientMeta};for(const key of Object.keys(record.values) as NutrientKey[]){nutrientMeta[key]={source:'تحليل معمل: '+record.labName,sourceUrl:'',updatedAt:record.sampleDate,basis:[record.reportNumber?'رقم التقرير '+record.reportNumber:'',record.method?'الطريقة '+record.method:'',record.notes].filter(Boolean).join(' · ')||'تحليل عينة خامة'};}updateIngredient(item.id,{nutrients:{...item.nutrients,...record.values},nutrientMeta});setNotice('تم تطبيق قيم التحليل على مصفوفة الخامة الحالية؛ سجل التحليل الأصلي ما زال محفوظًا.');setTab('ingredients');setIngredientSearch(item.name);};
 const addIngredient=()=>{
  const name=window.prompt('اسم الخامة بالعربية؟');
  if(!name?.trim())return;
  const item:Ingredient={id:makeId(),name:name.trim(),nameEn:'',category:'خامة مضافة',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:100,nutrients:{},source:'إدخال المستخدم',sourceUrl:'',sourceBasis:'قيمة يدوية؛ أدخل مرجعًا أو تحليلًا موثقًا.',notes:'لا تستخدم في تحسين غذائي قبل إدخال القيم الموثقة.',isReference:false};
  setIngredients((old)=>[...old,item]);setTab('ingredients');
 };
 const removeIngredient=(item:Ingredient)=>{
  if(!window.confirm('حذف '+item.name+'؟'))return;
  setIngredients((old)=>old.filter((x)=>x.id!==item.id));setLines((old)=>old.filter((x)=>x.ingredientId!==item.id));
 };
 const restore=()=>{
  if(!window.confirm('استعادة قاعدة الخامات المرجعية الأصلية وحذف الخامات المضافة؟'))return;
  setIngredients(defaults());setNotice('تمت استعادة القيم المرجعية الأصلية.');
 };
 const exportJson=()=>saveFile('broiler-feed-workspace.json',JSON.stringify(workspace,null,2),'application/json');
 const importJson=(file:File)=>{
  const reader=new FileReader();reader.onload=()=>{try{const value=JSON.parse(String(reader.result));if(!Array.isArray(value.ingredients)||!Array.isArray(value.lines))throw Error('invalid');applySaved(value);setNotice('تم استيراد مساحة العمل.');}catch{setNotice('ملف غير صالح؛ استخدم ملف JSON صادرًا من النظام.');}};reader.readAsText(file);
 };
 const exportCsv=()=>{
  const rows:string[][]=[
   ['BROILER FEED FORMULATION REPORT'],['Formula',formulaName],['Profile',profile.label],['Phase',phase.label],['Age',phase.age],['Batch target kg',String(batchKg)],['Actual formula kg',String(analysis.totalKg)],['Total cost EGP',String(analysis.costEgp??'')],['Cost per kg EGP',String(analysis.costPerKg??'')],
   [],['INGREDIENTS'],['Ingredient','Quantity kg','Inclusion %','Price EGP/kg','Line cost EGP','Source','SID source','SID source URL'],
   ...included.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId)!;return[item.nameEn||item.name,String(line.kg),String(analysis.totalKg?line.kg/analysis.totalKg*100:0),String(item.priceEgpKg??''),String(item.priceEgpKg===null?'':line.kg*item.priceEgpKg),item.source,item.sidSource||'',item.sidSourceUrl||''];}),
   [],['NUTRIENT ANALYSIS'],['Nutrient','Calculated value','Unit'],
   ...displayRequirements.map((r)=>[r.label,String(analysis.nutrients[r.key]?.value??''),r.unit]),
   [],['REQUIREMENT COMPARISON'],['Nutrient','Target','Calculated','Difference','Unit','Kind'],
   ...displayRequirements.map((r)=>{const v=analysis.nutrients[r.key]?.value??null;return[r.label,String(r.value)+(r.max?' - '+r.max:''),String(v??''),String(v===null?'':v-r.value),r.unit,r.kind];}),
   [],['SOURCES'],['Source','URL','SID source','SID source URL','Basis / notes'],
   ...ingredients.filter((x)=>included.some((line)=>line.ingredientId===x.id)).map((x)=>[x.source,x.sourceUrl,x.sidSource||'',x.sidSourceUrl||'',x.sourceBasis+' '+x.notes]),
   ...(amenTarget!==null&&amenTargetSource?[[amenTargetSource,amenTargetUrl,'User-defined AMEn minimum: '+amenTarget+' kcal/kg']]:[]),
   ...SOURCE_REFERENCES.map((x)=>[x.title,x.url,x.details]),
   [],['WARNINGS'],...formulaWarnings.map((x)=>[x])
  ];
  saveFile('broiler-feed-formulation-report.csv','\uFEFF'+rows.map((r)=>r.map((v)=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');
 };
 const exportXlsx=()=>{
  const formulaRows=(included.length?included:[]).map((line)=>{
   const item=ingredients.find((x)=>x.id===line.ingredientId)!;
   return[item.name,item.nameEn,item.category,line.kg,analysis.totalKg?line.kg/analysis.totalKg*100:0,item.priceEgpKg??'',item.priceEgpKg===null?'':line.kg*item.priceEgpKg,item.source,item.sourceUrl,item.sidSource||'',item.sidSourceUrl||''];
  });
  const nutritionRows=displayRequirements.map((r)=>{
   const value=analysis.nutrients[r.key]?.value??null;
   return[r.label,r.labelEn,r.value,r.max??'',value??'',value===null?'':value-r.value,r.unit,r.kind];
  });
  const databaseRows=ingredients.map((item)=>[
   item.name,item.nameEn,item.category,item.priceEgpKg??'',item.minInclusionPct,item.maxInclusionPct,
   ...NUTRIENT_FIELDS.map((field)=>item.nutrients[field.key]??''),
   item.source,item.sourceUrl,item.sidSource||'',item.sidSourceUrl||'',item.sourceBasis,item.notes,(item.editedNutrients||[]).join('; ')
  ]);
  const sheets=[
   {name:'ملخص',rows:[['تقرير تركيب علائق بداري التسمين'],['اسم العليقة',formulaName],['فئة Ross',profile.label],['المرحلة',phase.label],['العمر',phase.age],['وزن الخلطة المستهدف kg',batchKg],['الوزن الحالي kg',analysis.totalKg],['التكلفة الإجمالية EGP',analysis.costEgp??'غير مكتملة'],['تكلفة kg EGP',analysis.costPerKg??'غير مكتملة'],[],['تحذيرات'],...formulaWarnings.map((x)=>[x]),['ملاحظة','النتيجة لا تُعد متوازنة بالكامل إذا كانت بيانات SID أو premix أو قيود غذائية لازمة غير مكتملة.']]},
   {name:'مكونات العليقة',rows:[['الخامة','الاسم الإنجليزي','النوع','الكمية kg','النسبة %','السعر EGP/kg','تكلفة السطر EGP','المصدر','رابط المصدر','مصدر SID','رابط SID'],...formulaRows]},
   {name:'التحليل الغذائي',rows:[['العنصر','English','الحد الأدنى','الحد الأعلى','الموجود','الفرق عن الحد الأدنى','الوحدة','نوع القيد'],...nutritionRows]},
   {name:'قاعدة الخامات',rows:[['الخامة','English','النوع','السعر EGP/kg','أقل %','أعلى %',...NUTRIENT_FIELDS.map((field)=>field.label+' ('+field.unit+')'),'المصدر','رابط المصدر','مصدر SID','رابط SID','أساس القيم','ملاحظات','حقول عُدلت يدويًا'],...databaseRows]},
   {name:'المراجع',rows:[['المرجع','الرابط','التفاصيل'],...(amenTarget!==null&&amenTargetSource?[[amenTargetSource,amenTargetUrl,'User-defined AMEn minimum: '+amenTarget+' kcal/kg']]:[]),...SOURCE_REFERENCES.map((x)=>[x.title,x.url,x.details])]}
  ];
  const bytes=createXlsxWorkbook(sheets);
  saveBlob('broiler-feed-formulation-report.xlsx',bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 };

 const saveDailyRecord=()=>{
  const recordWithoutId={date:logDate,ageDays:logAgeDays,liveBirds:logLiveBirds,deadBirds:logDeadBirds,feedKg:Number(logFeedKg),averageWeightG:logWeightG.trim()===''?null:Number(logWeightG)};
  const errors=validateDailyRecord(recordWithoutId);
  if(errors.length){setNotice(errors.join(' '));return;}
  if(placedBirds>0&&logLiveBirds>placedBirds){setNotice('عدد الطيور الحية لا يمكن أن يتجاوز عدد التسكين.');return;}
  const record:FlockDailyRecord={id:makeId(),...recordWithoutId};
  setDailyRecords(old=>[record,...old.filter(x=>x.date!==record.date)]);
  setLiveBirds(record.liveBirds);setCurrentAgeDays(record.ageDays);
  setStockMovements(old=>[...old.filter(x=>!(x.kind==='issue'&&x.date===record.date&&x.note==='صرف استهلاك يومي - '+houseName)),{id:makeId(),date:record.date,kind:'issue',quantityKg:record.feedKg,note:'صرف استهلاك يومي - '+houseName}]);
  setNotice('تم حفظ السجل اليومي وإضافة استهلاك العلف إلى حركة المخزون. راجع رصيد المخزن بعد التسجيل.');
 };
 const addStockMovement=()=>{
  const quantity=Number(stockQty);
  if(!Number.isFinite(quantity)||quantity<=0){setNotice('أدخل كمية مخزون أكبر من صفر.');return;}
  setStockMovements(old=>[...old,{id:makeId(),date:stockDate,kind:stockKind,quantityKg:quantity,note:stockNote.trim()||(stockKind==='opening'?'رصيد افتتاحي':'استلام علف')}]);
  setStockQty('');setStockNote('');setNotice('تم تسجيل حركة المخزون.');
 };
 const run=()=>{
  if(!constraints.length){setNotice('اختر قيدًا غذائيًا واحدًا على الأقل.');return;}
  if(!Number.isFinite(batchKg)||batchKg<=0){setNotice('احسب احتياج القطيع واعتمد كمية الخلطة أولًا قبل تشغيل التحسين.');return;}
  if(amenTarget!==null&&constraints.includes('amen_kcal_kg')&&(!amenTargetSource.trim()||!amenTargetUrl.trim())){setNotice('أدخل اسم مصدر ورابط موثوق لهدف AMEn قبل استخدامه في التحسين.');return;}
  const optimizerIngredients=farmerSelectedIngredientIds?.length?ingredients.filter(item=>farmerSelectedIngredientIds.includes(item.id)):ingredients;
  const res=optimizeLeastCost(optimizerIngredients,batchKg,displayRequirements,constraints,phaseId);setResult(res);
  if(res.status==='optimal'){setLines(res.lines);setNotice('تم إيجاد حل أمثل للقيود المفعّلة فقط؛ راجع اكتمال بقية الاحتياجات.');}
  else setNotice(res.message);
 };
 const runQualityPreserving=()=>{
  if(!Number.isFinite(batchKg)||batchKg<=0){setNotice('حدد وزن خلطة صحيح قبل إعادة التحسين.');return;}
  if(amenTarget!==null&&displayRequirements.some(r=>r.key==='amen_kcal_kg')&&(!amenTargetSource.trim()||!amenTargetUrl.trim())){setNotice('أدخل مصدرًا ورابطًا موثقًا لهدف AMEn أولًا.');return;}
  const allQualityConstraints=displayRequirements.filter(r=>r.kind==='minimum'||r.kind==='range').map(r=>r.key);
  const optimizerIngredients=farmerSelectedIngredientIds?.length?ingredients.filter(item=>farmerSelectedIngredientIds.includes(item.id)):ingredients;
  const res=optimizeLeastCost(optimizerIngredients,batchKg,displayRequirements,allQualityConstraints,phaseId);setResult(res);
  if(res.status==='optimal'){setLines(res.lines);setNotice('تمت إعادة تحسين العليقة بأقل تكلفة مع فرض جميع الاحتياجات الغذائية المسجلة وحدود الخامات. راجع التحليل المستقل قبل الاعتماد.');}
  else setNotice('لم يتم خفض التكلفة؛ لم يكتمل حل يحقق كل الاحتياجات: '+res.message);
 };
 const toggle=(key:NutrientKey,checked:boolean)=>setConstraints((old)=>checked?[...old,key]:old.filter((x)=>x!==key));

 return <div className="page-container feed-page" dir="rtl">
  <section className="feed-print-report" aria-hidden="true">
   <h1>تقرير تركيب علائق بداري التسمين</h1><p>{formulaName} · {profile.label} · {phase.label} · {phase.age}</p>
   <p>وزن الخلطة المطلوب: {batchKg} kg | الوزن الحالي: {analysis.totalKg.toFixed(2)} kg | التكلفة: {analysis.costEgp===null?'غير مكتملة':analysis.costEgp.toFixed(2)+' ج.م'} | تكلفة kg: {analysis.costPerKg===null?'غير مكتملة':analysis.costPerKg.toFixed(2)+' ج.م'}</p>
   <h2>مكونات العليقة</h2><table><thead><tr><th>الخامة</th><th>kg</th><th>%</th><th>ج.م/kg</th><th>التكلفة</th></tr></thead><tbody>{included.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId)!;return <tr key={line.ingredientId}><td>{item.name}</td><td>{line.kg.toFixed(3)}</td><td>{analysis.totalKg?(line.kg/analysis.totalKg*100).toFixed(3):'0'}</td><td>{item.priceEgpKg??'—'}</td><td>{item.priceEgpKg===null?'—':(line.kg*item.priceEgpKg).toFixed(2)}</td><td>{item.source}</td><td>{item.sidSource||'—'}</td></tr>;})}</tbody></table>
   <h2>التحليل الغذائي ومقارنة الاحتياجات</h2><table><thead><tr><th>العنصر</th><th>المطلوب</th><th>الموجود</th><th>الفرق</th><th>الوحدة</th></tr></thead><tbody>{displayRequirements.map((r)=>{const v=analysis.nutrients[r.key]?.value??null;return <tr key={r.key}><td>{r.label} ({r.labelEn})</td><td>{r.value}{r.max?'–'+r.max:''}</td><td>{fmt(v,4)}</td><td>{v===null?'—':(v-r.value).toFixed(4)}</td><td>{r.unit}</td></tr>;})}</tbody></table>
   <h2>المراجع</h2><ul>{included.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId)!;return <li key={item.id}>{item.source} — {item.sourceUrl}{item.sidSource?' | '+item.sidSource+' — '+item.sidSourceUrl:''}</li>;})}{amenTarget!==null&&amenTargetSource?<li>{amenTargetSource} — {amenTargetUrl} (AMEn target {amenTarget} kcal/kg)</li>:null}{SOURCE_REFERENCES.map((x)=><li key={x.url}>{x.title} — {x.url}</li>)}</ul>
   <h2>التحذيرات</h2><ul>{formulaWarnings.map((x)=><li key={x}>{x}</li>)}<li>التركيبة لا تعتبر مكتملة التوازن ما لم تكتمل بيانات SID والمضافات الدقيقة والقيود المطلوبة.</li></ul>
  </section>
  <section className="feed-hero"><div className="feed-kicker"><FlaskConical size={16}/> Broiler Feed Formulation System</div><h1>نظام تركيب علائق بداري التسمين</h1><p>حساب غذائي فعلي من كميات الخامات، قاعدة بيانات قابلة للتعديل، مقارنة بالاحتياجات، وتحسين رياضي للتكلفة.</p><div className="feed-hero-meta"><span>{profile.breed} · {profile.edition}</span><span>Feedipedia</span><span>{cloudLabel}</span></div><div className="feed-hero-actions"><button type="button" className="feed-primary-btn" onClick={()=>setTab('sources')}><BookOpen size={16}/> المصادر والمراجع العلمية</button><button type="button" className="feed-secondary-btn" onClick={()=>navigate('/admin/scientific-updates')}><RefreshCw size={16}/>مركز التحديث اليدوي</button></div></section>
  <div className="feed-tabs">
   <button className={tab==='automatic'?'active':''} onClick={()=>setTab('automatic')}>التغذية التلقائية</button>
   <button className={tab==='simple'?'active':''} onClick={()=>setTab('simple')}>وضع المزارع البسيط</button>
   <button className={tab==='farm'?'active':''} onClick={()=>setTab('farm')}>إدارة المزرعة</button>
   <button className={tab==='needs'?'active':''} onClick={()=>setTab('needs')}><Activity size={16}/> الاحتياجات ومعدل النمو</button>
   <button className={tab==='formula'?'active':''} onClick={()=>setTab('formula')}><Calculator size={16}/> تركيب العليقة</button>
   <button className={tab==='ingredients'?'active':''} onClick={()=>setTab('ingredients')}><FlaskConical size={16}/> قاعدة الخامات</button>
   <button className={tab==='requirements'?'active':''} onClick={()=>setTab('requirements')}><Scale size={16}/> الاحتياجات والنقص</button>
   <button className={tab==='amino'?'active':''} onClick={()=>setTab('amino')}>الأحماض الأمينية</button>
   <button className={tab==='additives'?'active':''} onClick={()=>setTab('additives')}>الإضافات والـPremix</button>
   <button className={tab==='lab'?'active':''} onClick={()=>setTab('lab')}><FlaskConical size={16}/> التحاليل المعملية</button>
   <button className={tab==='sources'?'active':''} onClick={()=>setTab('sources')}><BookOpen size={16}/> المصادر</button>
  </div>
  {notice&&<div className="feed-notice"><AlertTriangle size={16}/><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
  {tab==='automatic'&&<AutomaticBroilerMode ingredients={ingredients} onUpdateIngredient={(id,patch)=>setIngredients(old=>old.map(item=>item.id===id?{...item,...patch}:item))} onOpenAdvanced={()=>setTab('formula')}/>}
  {tab==='needs'&&<PoultryNeedsCalculator currentFormulaCostPerKg={analysis.costPerKg} currentFormulaCrudeProteinPct={analysis.nutrients.cp_pct?.value ?? null} savedModelState={needsModel} modelStateReady={loaded} onModelStateChange={setNeedsModel} onApplyCalculatedTargets={(energyDensity,cpPct,nextProfileId,nextPhaseId,dailyBatchKg)=>{const selectedProfile=REQUIREMENT_PROFILES.find(x=>x.id===nextProfileId);const selectedPhase=selectedProfile?.phases.find(x=>x.id===nextPhaseId);if(!selectedProfile||!selectedPhase||cpPct===null||!Number.isFinite(cpPct)){setNotice('تعذر نقل الأهداف؛ راجع ملف السلالة واستهلاك العلف.');return;}const energyKey=selectedPhase.requirements.some(r=>r.key==='me_kcal_kg')?'me_kcal_kg':null;setProfileId(nextProfileId);setPhaseId(nextPhaseId);setRequirementOverrides(old=>({...old,[nextProfileId+'::'+nextPhaseId]:{...old[nextProfileId+'::'+nextPhaseId],cp_pct:{value:cpPct,kind:'minimum',source:'النموذج التعليمي لاحتياجات الطائر',sourceUrl:'',updatedAt:new Date().toISOString().slice(0,10),basis:'تركيز CP محسوب من الاحتياج اليومي ÷ استهلاك العلف؛ قيمة تقديرية وليست مواصفة سلالة.'},...(energyKey&&energyDensity!==null?{[energyKey]:{value:energyDensity,kind:'minimum',source:'النموذج التعليمي للطاقة',sourceUrl:'',updatedAt:new Date().toISOString().slice(0,10),basis:'تركيز طاقة محسوب من النموذج التعليمي؛ يُستخدم فقط عندما يكون أساس الطاقة في المصفوفة ME.'}}:{})}}));setConstraints(old=>Array.from(new Set([...old,'cp_pct',...(energyKey?['me_kcal_kg' as NutrientKey]:[])])));if(dailyBatchKg!==null&&Number.isFinite(dailyBatchKg)&&dailyBatchKg>0)setBatchKg(Number(dailyBatchKg.toFixed(3)));setTab('formula');setNotice(energyKey&&energyDensity!==null?'تم نقل CP والطاقة ذات أساس ME إلى قيود مخصصة؛ راجع المصادر قبل التحسين.':energyKey?'تم نقل CP فقط. لم ننقل الطاقة لأن نموذج Kleiber يعطي BMR تقديريًا وليس ME؛ لا تستخدمه كهدف طاقة للعليقة.':'تم نقل CP كقيد مخصص. لم ننقل الطاقة لأن مواصفة السلالة تستخدم AMEn بينما النموذج التعليمي لا ينتج AMEn؛ احتفظ بهدف AMEn الرسمي.');}} onApplyOfficialPhase={(nextProfileId,nextPhaseId,dailyBatchKg,destination='formula')=>{setProfileId(nextProfileId);setPhaseId(nextPhaseId);if(dailyBatchKg!==null&&Number.isFinite(dailyBatchKg)&&dailyBatchKg>0)setBatchKg(Number(dailyBatchKg.toFixed(3)));setTab(destination);setNotice(destination==='requirements'?'تم تحديث السلالة والمرحلة. راجع مقارنة التركيبة الحالية بالاحتياجات الرسمية، بما في ذلك SID والمعادن والإضافات.':'تم نقل السلالة والمرحلة الرسمية إلى مُركّب العلائق. تم ضبط وزن الخلطة على احتياج يوم واحد إذا أدخلت عدد الطيور واستهلاكها؛ راجع الخامات والأسعار والقيود قبل اعتماد أي تركيبة.');}}/>}
  {tab==='simple'&&<FarmerFeedMode mode="poultry" feeds={REFERENCE_INGREDIENTS.filter(x=>!['بريمكس','بريمكس فيتامينات','بريمكس عناصر نادرة','كلوريد الكولين','أحماض أمينية صناعية','إضافات أعلاف'].includes(x.category)).map(x=>({id:x.id,name:x.name,category:x.category,source:x.source,sourceUrl:x.sourceUrl,note:x.notes}))} onAdvanced={(selected,details)=>{if(!selected.length){setNotice('اختار خامة واحدة على الأقل قبل الانتقال للحساب.');return;}setFarmerSelectedIngredientIds(selected.map(item=>item.id));setIngredients(old=>old.map(item=>{const picked=selected.find(x=>x.id===item.id);return picked?{...item,priceEgpKg:picked.priceEgpKg??item.priceEgpKg}:item;}));setLines(old=>{const next=[...old];selected.forEach(item=>{if(!next.some(line=>line.ingredientId===item.id))next.push({ingredientId:item.id,kg:0});});return next;});if(details){setLiveBirds(details.count);setCurrentAgeDays(details.ageDays);setDaysToFeed(details.days);setFlockSex('as_hatched');setProfileId('ross_2_3_5kg');setPhaseId(details.ageDays<10?'starter':details.ageDays<24?'grower':details.ageDays<39?'finisher1':'finisher2');}setTab('formula');setNotice('تم نقل الخامات وبيانات القطيع. راجع المرحلة والعمر، ثم أدخل كميات الخامات أو شغّل التحسين بعد مراجعة توافر القيود الغذائية.');}}/>}
  {tab==='farm'&&<section className="feed-panel">
   <div className="feed-panel-heading"><div><h2>إدارة دورة التربية والقطيع</h2><p>سجل التسكين والمتابعة اليومية وحركة العلف للعنبر. البيانات تحفظ مع مساحة العمل.</p></div></div>
   <div className="feed-settings-grid">
    <label>اسم العنبر<input value={houseName} onChange={e=>setHouseName(e.target.value)}/></label>
    <label>تاريخ التسكين<input type="date" value={placementDate} onChange={e=>setPlacementDate(e.target.value)}/></label>
    <label>عدد الكتاكيت عند التسكين<input type="number" min="1" value={placedBirds||''} onChange={e=>setPlacedBirds(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label>
    <label>عدد الطيور الحية حاليًا<input type="number" min="0" value={liveBirds||''} onChange={e=>setLiveBirds(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label>
   </div>
   <div className="feed-summary-grid" style={{marginTop:14}}>
    <div className="feed-metric"><span>عدد التسكين</span><strong>{placedBirds.toLocaleString('en')}</strong></div>
    <div className="feed-metric"><span>الطيور الحية بآخر تسجيل</span><strong>{(lastDailyRecord?.liveBirds??liveBirds).toLocaleString('en')}</strong></div>
    <div className="feed-metric"><span>النفوق التراكمي</span><strong>{mortalityPct===null?'—':mortalityPct.toFixed(2)+'%'}</strong></div>
   </div>
   <h3 style={{marginTop:20}}>معامل التحويل الغذائي (FCR)</h3>
   <div className="feed-settings-grid">
    <label>متوسط وزن الكتكوت عند التسكين (جم)<input type="number" min="1" step="any" value={placementWeightG} onChange={e=>setPlacementWeightG(Math.max(0,Number(e.target.value)||0))}/></label>
   </div>
   <div className="feed-summary-grid" style={{marginTop:12}}>
    <div className="feed-metric"><span>FCR التراكمي الظاهري</span><strong>{liveweightFcr.fcr===null?'—':liveweightFcr.fcr.toFixed(3)}</strong></div>
    <div className="feed-metric"><span>إجمالي العلف المسجل</span><strong>{liveweightFcr.feedKg===null?'—':liveweightFcr.feedKg.toFixed(2)+' kg'}</strong></div>
    <div className="feed-metric"><span>الزيادة في الوزن الحي</span><strong>{liveweightFcr.gainKg===null?'—':liveweightFcr.gainKg.toFixed(2)+' kg'}</strong></div>
   </div>
   <p className="feed-reference-note">{liveweightFcr.reason||('آخر وزن مستخدم: '+liveweightFcr.averageWeightG+' جم بتاريخ '+liveweightFcr.measurementDate+'. الحساب على أساس الزيادة في الكتلة الحية للطيور الباقية فقط؛ لا يتضمن وزن الطيور النافقة، لذلك ليس FCR مصححًا للنفوق.')}</p>
   <h3 style={{marginTop:20}}>السجل اليومي للعنبر</h3>
   <div className="feed-settings-grid">
    <label>التاريخ<input type="date" value={logDate} onChange={e=>setLogDate(e.target.value)}/></label>
    <label>العمر (يوم)<input type="number" min="1" max="70" value={logAgeDays} onChange={e=>setLogAgeDays(Math.max(1,Math.floor(Number(e.target.value)||1)))}/></label>
    <label>الطيور الحية<input type="number" min="0" value={logLiveBirds||''} onChange={e=>setLogLiveBirds(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label>
    <label>النافق اليوم<input type="number" min="0" value={logDeadBirds} onChange={e=>setLogDeadBirds(Math.max(0,Math.floor(Number(e.target.value)||0)))}/></label>
    <label>العلف المستهلك (كجم)<input type="number" min="0" step="0.01" value={logFeedKg} onChange={e=>setLogFeedKg(e.target.value)}/></label>
    <label>متوسط الوزن (جم) - اختياري<input type="number" min="0" step="any" value={logWeightG} onChange={e=>setLogWeightG(e.target.value)}/></label>
   </div>
   <div className="feed-actions"><button className="feed-primary-btn" onClick={saveDailyRecord}>حفظ السجل اليومي + صرف العلف</button></div>
   {lastDailyRecord&&<p className="feed-reference-note">آخر استهلاك فعلي مسجل: {observedDailyFeed===null?'—':observedDailyFeed.toFixed(1)+' جم/طائر/يوم'} · وزن العينة: {lastDailyRecord.averageWeightG??'غير مسجل'} جم. النفوق اليومي لا يساوي النفوق التراكمي؛ التراكمي محسوب من عدد التسكين والحي.</p>}
   <div className="feed-table-wrap" style={{marginTop:12}}><table className="feed-table"><thead><tr><th>التاريخ</th><th>العمر</th><th>الحي</th><th>النافق</th><th>العلف kg</th><th>جم/طائر</th><th>الوزن جم</th></tr></thead><tbody>{dailyRecords.map(r=><tr key={r.id}><td>{r.date}</td><td>{r.ageDays}</td><td>{r.liveBirds.toLocaleString('en')}</td><td>{r.deadBirds}</td><td>{r.feedKg.toFixed(2)}</td><td>{dailyFeedPerBirdGrams(r.feedKg,r.liveBirds)?.toFixed(1)??'—'}</td><td>{r.averageWeightG??'—'}</td></tr>)}</tbody></table></div>
   <h3 style={{marginTop:22}}>مخزون العلف وحركة الاستلام والصرف</h3>
   <div className="feed-summary-grid"><div className="feed-metric"><span>الرصيد الحالي</span><strong>{feedStockKg.toFixed(2)} kg</strong></div><div className="feed-metric"><span>الرصيد بالطن</span><strong>{(feedStockKg/1000).toFixed(3)} طن</strong></div><div className="feed-metric"><span>عدد الحركات</span><strong>{stockMovements.length}</strong></div></div>
   <div className="feed-settings-grid">
    <label>نوع الحركة<select value={stockKind} onChange={e=>setStockKind(e.target.value as 'opening'|'receipt')}><option value="opening">رصيد افتتاحي</option><option value="receipt">استلام علف</option></select></label>
    <label>التاريخ<input type="date" value={stockDate} onChange={e=>setStockDate(e.target.value)}/></label>
    <label>الكمية (كجم)<input type="number" min="0" step="0.01" value={stockQty} onChange={e=>setStockQty(e.target.value)}/></label>
    <label>ملاحظة<input value={stockNote} onChange={e=>setStockNote(e.target.value)} placeholder="نوع العلف / رقم الشحنة"/></label>
   </div>
   <div className="feed-actions"><button className="feed-secondary-btn" onClick={addStockMovement}>تسجيل رصيد / استلام</button></div>
   <div className="feed-table-wrap" style={{marginTop:12}}><table className="feed-table"><thead><tr><th>التاريخ</th><th>الحركة</th><th>الكمية kg</th><th>ملاحظة</th></tr></thead><tbody>{[...stockMovements].sort((a,b)=>b.date.localeCompare(a.date)).map(m=><tr key={m.id}><td>{m.date}</td><td>{m.kind==='issue'?'صرف':m.kind==='receipt'?'استلام':'رصيد افتتاحي'}</td><td>{m.kind==='issue'?'-':''}{m.quantityKg.toFixed(2)}</td><td>{m.note}</td></tr>)}</tbody></table></div>
   {feedStockKg<0?<p className="feed-warning">تحذير: رصيد المخزون سالب. سجل الرصيد الافتتاحي أو الاستلامات الناقصة قبل الاعتماد على الرصيد.</p>:null}
   <p className="feed-reference-note">تنبيه محاسبي: الصرف اليومي يُسجل من بيانات الاستهلاك الفعلي، ولا يساوي بالضرورة العلف المقدم ناقص المتبقي إلا إذا سجلت الكميات على هذا الأساس. النظام لا يوزع مخزونًا بين عدة عنابر تلقائيًا في هذه النسخة.</p>
  </section>}
  {tab==='formula'&&<>
   <section className="feed-panel">
    <div className="feed-panel-heading"><div><h2>إعداد الخلطة</h2><p>حدد السلالة والمرحلة، ثم احسب كمية العلف من بيانات القطيع.</p></div></div>
    <div className="feed-settings-grid">
     <label>اسم العليقة<input value={formulaName} onChange={(e)=>setFormulaName(e.target.value)}/></label>
     <label>السلالة / وزن التسويق<select value={profileId} onChange={(e)=>setProfileId(e.target.value)}>{REQUIREMENT_PROFILES.map((x)=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
     <label>مرحلة التغذية<select value={phaseId} onChange={(e)=>setPhaseId(e.target.value)}>{profile.phases.map((x)=><option key={x.id} value={x.id}>{x.label} · {x.age}</option>)}</select></label>
     <label>وزن خلطة التحسين (kg)<input type="number" min="0" step="any" value={batchKg||''} onChange={(e)=>setBatchKg(Math.max(0,Number(e.target.value)||0))} placeholder="احسبه من بيانات القطيع"/></label>
    </div>
    <p className="feed-reference-note">المواصفة: {profile.weightLabel} · {profile.edition}. نظام الطاقة: {energyLabel}. وزن خلطة التحسين لا يُفترض تلقائيًا؛ احسبه من القطيع أو أدخله يدويًا.</p>
   </section>
   <section className="feed-panel">
    <div className="feed-panel-heading"><div><h2>بيانات القطيع واحتياج العلف</h2><p>توقع كمية العلف للفترة القادمة اعتمادًا على استهلاك الطائر حسب العمر والجنس.</p></div></div>
    <div className="feed-settings-grid">
     <label>عدد الطيور الحية حاليًا<input type="number" min="1" step="1" value={liveBirds||''} onChange={(e)=>setLiveBirds(Math.max(0,Math.floor(Number(e.target.value)||0)))} placeholder="مثال: 10000"/></label>
     <label>العمر الحالي (يوم)<input type="number" min="0" max="55" step="1" value={currentAgeDays} onChange={(e)=>setCurrentAgeDays(Math.max(0,Math.min(55,Math.floor(Number(e.target.value)||0))))}/></label>
     <label>عدد أيام التغذية المطلوبة<input type="number" min="1" max={remainingPhaseDays||1} step="1" value={daysToFeed} disabled={!phaseAgeValid} onChange={(e)=>setDaysToFeed(Math.max(1,Math.min(remainingPhaseDays,Math.floor(Number(e.target.value)||1))))}/><small>المتاح داخل {phase.label}: {remainingPhaseDays} يومًا كحد أقصى.</small></label>
     <label>نوع القطيع / منحنى الاستهلاك<select value={flockSex} onChange={(e)=>setFlockSex(e.target.value as FeedCurveSex)}><option value="as_hatched">مختلط (As-hatched)</option><option value="male">ذكور</option><option value="female">إناث</option></select></label>
     <label>نفوق متوقع خلال الفترة (%)<input type="number" min="0" max="100" step="0.1" value={expectedMortalityPct} onChange={(e)=>setExpectedMortalityPct(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></label>
     <label>هدر العلف (%)<input type="number" min="0" max="100" step="0.1" value={wastePct} onChange={(e)=>setWastePct(Math.max(0,Math.min(100,Number(e.target.value)||0)))}/></label>
    </div>
    {!phaseBounds?<p className="feed-warning">تعذر قراءة حدود العمر لهذه المرحلة من بيانات السلالة؛ لا يمكن حساب كمية العلف بأمان.</p>:!phaseAgeValid?<p className="feed-warning">العمر الحالي لا يقع داخل مرحلة {phase.label}. المرحلة المحددة: {phase.age}. اختر المرحلة المطابقة للعمر؛ لن يتم حساب أو اعتماد كمية على مرحلة غير مناسبة.</p>:daysToFeed>remainingPhaseDays?<p className="feed-warning">مدة التغذية المطلوبة تتجاوز المتبقي في مرحلة {phase.label}. قلّل المدة إلى {remainingPhaseDays} يومًا أو أقل.</p>:flockEstimate?<><div className="feed-summary-grid" style={{marginTop:14}}>
     <div className="feed-metric"><span>استهلاك الطائر في أول يوم</span><strong>{flockEstimate.days[0].gramsPerBird.toFixed(0)} g</strong><em>اليوم {flockEstimate.startAgeDays}</em></div>
     <div className="feed-metric"><span>احتياج القطيع في أول يوم</span><strong>{flockEstimate.dailyKg.toFixed(2)} kg</strong><em>بعد توزيع النفوق المتوقع</em></div>
     <div className="feed-metric"><span>إجمالي العلف للفترة</span><strong>{flockEstimate.totalKg.toFixed(2)} kg</strong><em>{(flockEstimate.totalKg/1000).toFixed(3)} طن · شامل الهدر</em></div>
    </div>
    <div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العمر</th><th>استهلاك الطائر (g/day)</th><th>الطيور المقدرة</th><th>علف القطيع (kg/day)</th></tr></thead><tbody>{flockEstimate.days.map((day)=><tr key={day.ageDay}><td>{day.ageDay}</td><td>{day.gramsPerBird}</td><td>{Math.round(day.birds).toLocaleString('en')}</td><td>{day.feedKg.toFixed(2)}</td></tr>)}</tbody><tfoot><tr><td colSpan={3}>الإجمالي شامل الهدر {wastePct}%</td><td>{flockEstimate.totalKg.toFixed(2)} kg</td></tr></tfoot></table></div>
    <div className="feed-actions"><button className="feed-primary-btn" onClick={()=>{setBatchKg(Number(flockEstimate.totalKg.toFixed(2)));setNotice('تم اعتماد كمية العلف المحسوبة كوزن خلطة التحسين.');}}>اعتماد الكمية كوزن خلطة التحسين</button></div>
    <p className="feed-reference-note">المنحنى: {flockEstimate.curve.label} · {flockEstimate.curve.source}. الاستهلاك التراكمي في المرجع محسوب للطائر الحي. افتراض الحساب: توزيع النفوق المتوقع خطيًا خلال الفترة، والهدر يضاف بعد حساب الاستهلاك. هذه أهداف أداء وليست ضمانًا لاستهلاك المزرعة الفعلي.</p></>:<p className="feed-warning">{profileId.startsWith('ross_')?'أدخل عدد الطيور الحية، وتأكد من صحة العمر وعدد الطيور، وأن مدة التغذية داخل حدود المرحلة المختارة.':'لا يوجد حاليًا منحنى استهلاك موثق لهذه السلالة داخل المكتبة؛ لن نستخدم منحنى Ross بدلًا منها.'}</p>}
   </section>
   <section className="feed-panel">
    <div className="feed-panel-heading"><div><h2>كميات الخامات</h2><p>تغيير أي كمية يعيد حساب النسب والتحليل فورًا.</p></div><button className="feed-secondary-btn" onClick={()=>setTab('ingredients')}>إدارة الخامات</button></div>
    <div className="feed-add-row"><select id="feed-add-item" defaultValue=""><option value="">اختر خامة لإضافتها</option>{ingredients.filter((x)=>!lines.some((l)=>l.ingredientId===x.id)).map((x)=><option key={x.id} value={x.id}>{x.name}</option>)}</select><button className="feed-secondary-btn" onClick={()=>{const el=document.getElementById('feed-add-item') as HTMLSelectElement|null;if(el?.value)updateLine(el.value,0);}}>إضافة</button></div>
    <div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>الخامة</th><th>الكمية ({massUnit})</th><th>النسبة</th><th>السعر/kg</th><th>التكلفة</th><th></th></tr></thead><tbody>
     {lines.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId);if(!item)return null;return <tr key={line.ingredientId}><td><strong>{item.name}</strong><small>{item.nameEn}</small></td><td><input className="feed-number" type="number" min="0" step={massUnit==='g'?'1':'0.01'} value={massFromKg(line.kg,massUnit)} onChange={(e)=>updateLine(item.id,Math.max(0,massToKg(Number(e.target.value),massUnit)))}/></td><td>{analysis.totalKg?(line.kg/analysis.totalKg*100).toFixed(2):'0.00'}%</td><td>{item.priceEgpKg??'—'}</td><td>{item.priceEgpKg===null?'—':(line.kg*item.priceEgpKg).toFixed(2)}</td><td><button className="feed-icon-btn" onClick={()=>setLines((old)=>old.filter((x)=>x.ingredientId!==item.id))}><Trash2 size={15}/></button></td></tr>;})}
    </tbody><tfoot><tr><td>الإجمالي</td><td>{analysis.totalKg.toFixed(2)} kg</td><td>{analysis.totalKg?'100%':'0%'}</td><td>—</td><td>{analysis.costEgp===null?'غير مكتمل':analysis.costEgp.toFixed(2)+' ج.م'}</td><td/></tr></tfoot></table></div>
    <div className="feed-actions"><button className="feed-primary-btn" onClick={()=>setNotice('التحليل الغذائي يتحدث تلقائيًا عند تعديل الكميات.')}>حساب التحليل</button><button className="feed-secondary-btn" onClick={exportXlsx}><Download size={15}/> Excel (.xlsx)</button><button className="feed-secondary-btn" onClick={exportCsv}><Download size={15}/> CSV</button><button className="feed-secondary-btn" onClick={()=>window.print()}><Printer size={15}/> طباعة / PDF</button></div>
   </section>
   <section className="feed-summary-grid">
    <div className="feed-metric"><span>وزن الخلطة الحالي</span><strong>{analysis.totalKg.toFixed(2)} kg</strong><em>المستهدف {batchKg} kg</em></div>
    <div className="feed-metric"><span>التكلفة الإجمالية</span><strong>{analysis.costEgp===null?'—':analysis.costEgp.toFixed(2)+' ج.م'}</strong><em>تحتاج أسعار كل الخامات</em></div>
    <div className="feed-metric"><span>تكلفة الكيلوجرام</span><strong>{analysis.costPerKg===null?'—':analysis.costPerKg.toFixed(2)+' ج.م'}</strong><em>حسب الأسعار المدخلة</em></div>
   </section>
   <section className="feed-panel"><h2>التوزيع النسبي للخامات</h2><div className="feed-composition-chart">{included.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId);const pct=analysis.totalKg?line.kg/analysis.totalKg*100:0;return item?<div className="feed-composition-row" key={line.ingredientId}><span>{item.name}</span><div className="feed-composition-track"><div style={{width:Math.min(100,pct)+'%'}}/></div><strong>{pct.toFixed(2)}%</strong></div>:null;})}</div></section>
   <section className="feed-panel"><h2>التحليل الغذائي للعليقة</h2><div className="feed-nutrient-grid">{[['me_kcal_kg','طاقة ME حسب Ross'],['amen_kcal_kg','طاقة AMEn من Feedipedia'],['dm_pct','المادة الجافة DM'],['moisture_pct','الرطوبة'],['cp_pct','البروتين CP'],['ee_pct','الدهون EE'],['cf_pct','الألياف CF'],['ca_pct','الكالسيوم'],['p_total_pct','الفوسفور الكلي'],['p_available_pct','الفوسفور المتاح'],['sid_lysine_pct','لايسين SID'],['sid_methionine_pct','ميثيونين SID'],['sid_threonine_pct','ثريونين SID']].map(([key,label])=><div className="feed-nutrient-card" key={key}><span>{label}</span><strong>{fmt(analysis.nutrients[key]?.value??null,(key==='me_kcal_kg'||key==='amen_kcal_kg')?0:4)}</strong></div>)}</div>{formulaWarnings.map((x)=><p className="feed-warning" key={x}>{x}</p>)}</section>
   <section className="feed-panel">
     <div className="feed-panel-heading"><div><h2>المراجعة الغذائية المستقلة</h2><p>يفحص النظام كل احتياج مسجل للمرحلة الحالية، حتى العناصر التي لم تُفعّل كقيود داخل محسن أقل تكلفة.</p></div></div>
     <div className={formulaAudit.status==='balanced'?'feed-optimal-result':formulaAudit.status==='not_balanced'?'feed-error-result':'feed-warning'}>
      <strong>{formulaAudit.status==='balanced'?'مطابقة للاحتياجات المسجلة':formulaAudit.status==='not_balanced'?'التركيبة غير متوازنة':'المراجعة غير مكتملة'}</strong>
      <p>{formulaAudit.passed} احتياج مطابق · {formulaAudit.failed} غير مطابق · {formulaAudit.missing} لا يمكن تقييمه · {formulaAudit.guidance} بند إرشادي.</p>
      <p>مخالفات حدود استخدام الخامات: {formulaAudit.inclusionViolations}.</p>
     </div>
     {formulaAudit.warnings.map((warning)=><p className="feed-warning" key={warning}>{warning}</p>)}
     <div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العنصر الغذائي</th><th>المطلوب</th><th>الموجود</th><th>الحالة</th><th>المصدر</th><th>الخامات التي ينقصها التحليل</th><th>قيم بلا مصدر موثق</th></tr></thead><tbody>
      {formulaAudit.rows.map((row)=>{const label=row.status==='ok'?'مطابق':row.status==='low'?'ناقص':row.status==='high'?'أعلى من الحد':row.status==='guidance'?'إرشادي':'بيانات غير كافية';return <tr key={row.key}><td>{row.label}</td><td>{row.target}{row.max!==null?'–'+row.max:''} {row.unit}</td><td>{fmt(row.actual,4)}</td><td><span className={'feed-state feed-state-'+(row.status==='guidance'?'ok':row.status)}>{label}</span></td><td>{row.sourceUrl?<a href={row.sourceUrl} target="_blank" rel="noreferrer">{row.source||'فتح المصدر'} ↗</a>:row.source||'غير محدد'}</td><td>{row.missingIngredients.length?row.missingIngredients.join('، '):'—'}</td><td>{row.unverifiedIngredients.length?row.unverifiedIngredients.join('، '):'—'}</td></tr>;})}
     </tbody></table></div>
     <p className="feed-reference-note">هذه مراجعة مستقلة لكل الاحتياجات المسجلة في ملف السلالة والمرحلة، وليست شهادة اعتماد علف. لا يمكن تأكيد اكتمال التوازن لأي عنصر غير موجود في ملف الاحتياجات أو لا تتوفر له بيانات موثوقة في الخامات أو البريمكس.</p>
    </section>
    <section className="feed-panel"><div className="feed-panel-heading"><div><h2><TrendingDown size={18}/> Least-Cost Optimization</h2><p>حل برمجة خطية حقيقي باستخدام YALPS.</p></div></div>
   <div className="feed-subpanel">
    <h3>{energyKey==='amen_kcal_kg'?'تعديل هدف AMEn للملف الحالي':'قيد طاقة AMEn اختياري'}</h3>
    <p>{energyKey==='amen_kcal_kg'?'الملف الحالي يحدد الطاقة على أساس AMEn. اترك الحقل فارغًا لاستخدام القيمة الرسمية، أو أدخل هدفًا بديلًا مع مصدره ورابطه.':'الملف الحالي يحدد الطاقة على أساس ME. يمكنك إضافة قيد AMEn منفصل فقط إذا كانت بيانات الخامات موثقة على أساس AMEn؛ لا تستبدل ME بـ AMEn.'}</p>
    <div className="feed-settings-grid">
     <label>الحد الأدنى AMEn (kcal/kg)<input type="number" min="0" step="1" value={amenTarget??''} onChange={(e)=>setAmenTarget(e.target.value===''?null:Number(e.target.value))}/></label>
     <label>اسم مصدر هدف AMEn<input value={amenTargetSource} onChange={(e)=>setAmenTargetSource(e.target.value)} placeholder="اسم المرجع أو المواصفة"/></label>
     <label>رابط المصدر<input value={amenTargetUrl} onChange={(e)=>setAmenTargetUrl(e.target.value)} placeholder="https://..."/></label>
    </div>
    <p className="feed-reference-note">عند إدخال هدف AMEn، يُستخدم مع مصدره ورابطه. عند تغيير السلالة، يبدّل النظام قيد الطاقة الافتراضي تلقائيًا بين ME وAMEn حسب المواصفة المختارة. لا تفعّل الأساسين معًا إلا إذا كانت بيانات كل الخامات موثقة على الأساسين.</p>
   </div>
   <div className="feed-constraints"><strong>القيود المطلوب فرضها:</strong>{displayRequirements.filter((x)=>x.kind==='minimum'||x.kind==='range').map((r)=><label key={r.key}><input type="checkbox" checked={constraints.includes(r.key)} onChange={(e)=>toggle(r.key,e.target.checked)}/>{r.label} · {r.value}{r.max?'–'+r.max:''} {r.unit}</label>)}</div><p className="feed-warning">إذا كانت قيمة قيد غذائي مفقودة في خامة مسعّرة، سيوقف النظام التحسين بدل افتراض صفر. أساس الطاقة المختار هنا هو {energyLabel} وفق مواصفة {profile.breed}. يجب أن تتوافر قيم {energyLabel} موثقة لكل خامة مسعّرة قبل التحسين؛ لا يستخدم المحرك ME بدل AMEn أو العكس. لا تلغِ قيد الطاقة لمجرد تجاوز نقص البيانات. كما أن اكتمال الحل يتطلب بيانات الأحماض الأمينية على الأساس الذي تحدده السلالة (SID أو Digestible) وبقية العناصر المطلوبة.</p><button className="feed-optimize-btn" onClick={run}><TrendingDown size={16}/> تشغيل التحسين</button>{result&&<div className={result.status==='optimal'?'feed-optimal-result':'feed-error-result'}><strong>{result.status==='optimal'?'حل أمثل':'لم يتم اعتماد حل'}</strong><p>{result.message}</p>{result.details.map((x)=><small key={x}>{x}؛ </small>)}</div>}</section>
   <EgyptianFeedBrandComparison analysis={analysis} requirements={displayRequirements} phaseLabel={phase.label} formulaName={formulaName} onOptimize={runQualityPreserving}/>
  </>}
  {tab==='ingredients'&&<section className="feed-panel feed-ingredients-panel">
   <div className="feed-panel-heading feed-ingredients-heading">
    <div>
     <h2>قاعدة الخامات</h2>
     <p>ابحث عن الخامة، راجع بياناتها الأساسية، وافتح التفاصيل لتعديل التركيب الغذائي والمراجع.</p>
     <div className="feed-unit-selectors">
      <label>وحدة الطاقة<select value={energyUnit} onChange={(e)=>setEnergyUnit(e.target.value as 'kcal/kg'|'MJ/kg')}><option value="kcal/kg">kcal/kg</option><option value="MJ/kg">MJ/kg</option></select></label>
      <label>وحدة النسب الغذائية<select value={percentUnit} onChange={(e)=>setPercentUnit(e.target.value as '%'|'g/kg')}><option value="%">%</option><option value="g/kg">g/kg</option></select></label>
     </div>
    </div>
    <div className="feed-actions-inline feed-ingredient-actions">
     <button className="feed-primary-btn" onClick={addIngredient}><Plus size={15}/> إضافة خامة</button>
     <button className="feed-secondary-btn" onClick={restore}><RotateCcw size={15}/> استعادة الأصل</button>
     <button className="feed-secondary-btn" onClick={exportJson}><Download size={15}/> تصدير JSON</button>
     <button className="feed-secondary-btn" onClick={()=>importRef.current?.click()}><Upload size={15}/> استيراد JSON</button>
     <input ref={importRef} hidden type="file" accept=".json,application/json" onChange={(e)=>{const f=e.target.files?.[0];if(f)importJson(f);e.currentTarget.value='';}}/>
    </div>
   </div>
   <div className="feed-ingredient-toolbar">
    <label className="feed-ingredient-search"><span>بحث عن خامة</span><input type="search" value={ingredientSearch} onChange={(e)=>setIngredientSearch(e.target.value)} placeholder="اكتب اسم الذرة أو الصويا أو الاسم الإنجليزي..."/></label>
    <label className="feed-ingredient-filter"><span>تصنيف الخامات</span><select value={ingredientCategory} onChange={(e)=>setIngredientCategory(e.target.value)}><option value="all">كل التصنيفات</option>{Array.from(new Set(ingredients.map((x)=>x.category).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'ar')).map((category)=><option key={category} value={category}>{category}</option>)}</select></label>
    <div className="feed-ingredient-count"><strong>{ingredients.filter((item)=>(ingredientCategory==='all'||item.category===ingredientCategory)&&(!ingredientSearch.trim()||[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(ingredientSearch.trim().toLowerCase())))).length}</strong><span>خامة معروضة من {ingredients.length}</span></div>
   </div>
   <div className="feed-ingredient-list">
    {ingredients.filter((item)=>(ingredientCategory==='all'||item.category===ingredientCategory)&&(!ingredientSearch.trim()||[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(ingredientSearch.trim().toLowerCase())))).map((item)=>{
     const nutrientGroups=[
      {title:'الطاقة والمكونات الأساسية',keys:['me_kcal_kg','amen_kcal_kg','dm_pct','moisture_pct','cp_pct','ee_pct','cf_pct']},
      {title:'المعادن',keys:['ca_pct','p_total_pct','p_available_pct','na_pct','cl_pct','k_pct']},
      {title:'الأحماض الأمينية الكلية',keys:NUTRIENT_FIELDS.filter((f)=>f.key.startsWith('total_')).map((f)=>f.key)},
      {title:'الأحماض الأمينية المهضومة SID',keys:NUTRIENT_FIELDS.filter((f)=>f.key.startsWith('sid_')).map((f)=>f.key)}
     ];
     return <article className="feed-ingredient-card" key={item.id}>
      <div className="feed-ingredient-card-top">
       <div className="feed-ingredient-identity"><span className="feed-ingredient-symbol"><FlaskConical size={18}/></span><div><h3>{item.name}</h3><p>{item.nameEn||'لا يوجد اسم إنجليزي'} · {item.category}</p></div></div>
       <div className="feed-ingredient-tags"><span className={item.isReference?'feed-tag-reference':'feed-tag-custom'}>{item.isReference?'خامة مرجعية':'خامة مضافة'}</span><span className="feed-tag-price">{item.priceEgpKg===null?'السعر غير مدخل':item.priceEgpKg.toLocaleString('en-US')+' ج.م / كجم'}</span></div>
      </div>
      <div className="feed-ingredient-quick-grid">
       <label>السعر (ج.م / كجم)<input className="feed-number" type="number" min="0" step="any" value={item.priceEgpKg??''} placeholder="أدخل السعر" onChange={(e)=>updateIngredient(item.id,{priceEgpKg:e.target.value===''?null:Number(e.target.value)})}/></label>
       <label>أقل نسبة استخدام %<input className="feed-number" type="number" min="0" max="100" step="any" value={item.minInclusionPct} onChange={(e)=>updateIngredient(item.id,{minInclusionPct:Number(e.target.value)})}/></label>
       <label>أعلى نسبة استخدام %<input className="feed-number" type="number" min="0" max="100" step="any" value={item.phaseMaxInclusionPct?.[phaseId]??item.maxInclusionPct} onChange={(e)=>updateIngredient(item.id,item.phaseMaxInclusionPct?{phaseMaxInclusionPct:{...item.phaseMaxInclusionPct,[phaseId]:Number(e.target.value)}}:{maxInclusionPct:Number(e.target.value)})}/></label>
      </div>
      <small className="feed-reference-note">لو الحد الأقصى 100% فهذا معناه عدم وجود سقف ثابت موثق لهذه الخامة في البيانات، وليس توصية باستخدامها بهذه النسبة؛ يجب أن تحد الكميةَ قيودُ الطاقة والعناصر الغذائية أو مواصفات المورد.</small>
      {(item.recommendedPhaseMaxInclusionPct)?<p className="feed-reference-note">الحدود القصوى الإرشادية المنشورة حسب المرحلة: {Object.entries(item.recommendedPhaseMaxInclusionPct).map(([phase,value])=>`${phase}: ${value??0}%`).join(' · ')}. توصية مرجعية وليست حدًا مفعلًا للمحسّن؛ يلزم إدخال مصفوفة غذائية مطابقة أولًا.</p>:null}
      {(item.priceSource||item.inclusionSource)?<p className="feed-reference-note">{item.priceSource?`مصدر السعر: ${item.priceSource} · ${item.priceUpdatedAt||""}. `:""}{item.inclusionSource?`مصدر حد الاستخدام: ${item.inclusionSource}. ${item.inclusionBasis||""}`:""}{item.priceSourceUrl?<a href={item.priceSourceUrl} target="_blank" rel="noreferrer"> مصدر السعر</a>:null}{item.inclusionSourceUrl?<a href={item.inclusionSourceUrl} target="_blank" rel="noreferrer"> مرجع حد الاستخدام</a>:null}</p>:null}
      <details className="feed-ingredient-details">
       <summary><span>تفاصيل الخامة والتركيب الغذائي والمصادر</span><span className="feed-details-hint">فتح / إغلاق</span></summary>
       <div className="feed-ingredient-detail-body">
        <div className="feed-ingredient-section"><h4>بيانات التعريف</h4><div className="feed-ingredient-fields">
         <label>اسم الخامة<input value={item.name} onChange={(e)=>updateIngredient(item.id,{name:e.target.value})}/></label>
         <label>الاسم الإنجليزي<input value={item.nameEn} placeholder="English name" onChange={(e)=>updateIngredient(item.id,{nameEn:e.target.value})}/></label>
         <label>تصنيف الخامة<input value={item.category} placeholder="نوع الخامة" onChange={(e)=>updateIngredient(item.id,{category:e.target.value})}/></label>
        </div></div>
        {nutrientGroups.map((group)=><div className="feed-ingredient-section" key={group.title}><h4>{group.title}</h4><div className="feed-nutrient-edit-grid">
         {group.keys.map((key)=>{const field=NUTRIENT_FIELDS.find((f)=>f.key===key);if(!field)return null;const unit=((field.key==='me_kcal_kg'||field.key==='amen_kcal_kg')?energyUnit:field.unit==='%'?percentUnit:field.unit) as NutrientInputUnit;const value=item.nutrients[field.key];return <label key={field.key}><span>{field.label} <small>{unit}</small></span><input className="feed-number" type="number" step="any" value={value===null||value===undefined?'':convertFromCanonical(value,field.key,unit)} placeholder="غير متاح" onChange={(e)=>{const raw=e.target.value;const canonical:number|null=raw===''?null:convertToCanonical(Number(raw),field.key,unit);const nextNutrients={...item.nutrients,[field.key]:canonical};const editedKeys=[...(item.editedNutrients||[]),field.key];if(field.key==='dm_pct'){nextNutrients.moisture_pct=canonical===null?null:100-canonical;editedKeys.push('moisture_pct');}if(field.key==='moisture_pct'){nextNutrients.dm_pct=canonical===null?null:100-canonical;editedKeys.push('dm_pct');}const oldMeta=item.nutrientMeta?.[field.key];const nutrientMeta={...item.nutrientMeta,[field.key]:{source:oldMeta?.source||(field.key.startsWith('sid_')?(item.sidSource||item.source):(item.source||'إدخال يدوي')),sourceUrl:oldMeta?.sourceUrl||(field.key.startsWith('sid_')?(item.sidSourceUrl||item.sourceUrl):item.sourceUrl)||'',updatedAt:new Date().toISOString().slice(0,10),basis:oldMeta?.basis||item.sourceBasis||'تعديل يدوي'}};updateIngredient(item.id,{nutrients:nextNutrients,nutrientMeta,editedNutrients:Array.from(new Set(editedKeys))});}}/></label>;})}
        </div></div>)}
        <details className="feed-value-provenance"><summary>توثيق مصدر وتاريخ كل قيمة غذائية</summary><div className="feed-value-provenance-list">{NUTRIENT_FIELDS.filter((field)=>item.nutrients[field.key]!==null&&item.nutrients[field.key]!==undefined).map((field)=>{const meta=item.nutrientMeta?.[field.key]||{source:field.key.startsWith('sid_')?(item.sidSource||item.source):item.source,sourceUrl:field.key.startsWith('sid_')?(item.sidSourceUrl||item.sourceUrl):item.sourceUrl,updatedAt:LIBRARY_UPDATED,basis:item.sourceBasis};return <div className="feed-value-provenance-row" key={field.key}><strong>{field.label}</strong><label>المصدر<input value={meta.source||''} onChange={(e)=>updateNutrientMeta(item.id,field.key,{source:e.target.value})}/></label><label>رابط المصدر<input value={meta.sourceUrl||''} placeholder="https://..." onChange={(e)=>updateNutrientMeta(item.id,field.key,{sourceUrl:e.target.value})}/></label><label>تاريخ التحديث<input type="date" value={meta.updatedAt||''} onChange={(e)=>updateNutrientMeta(item.id,field.key,{updatedAt:e.target.value})}/></label><label>أساس القيمة<input value={meta.basis||''} onChange={(e)=>updateNutrientMeta(item.id,field.key,{basis:e.target.value})}/></label></div>;})}</div></details>
        <div className="feed-ingredient-section"><h4>المصادر وأساس البيانات</h4><div className="feed-ingredient-fields">
         <label>مصدر التركيب الغذائي<input value={item.source} onChange={(e)=>updateIngredient(item.id,{source:e.target.value})}/></label>
         <label>رابط مصدر التركيب<input value={item.sourceUrl} placeholder="https://..." onChange={(e)=>updateIngredient(item.id,{sourceUrl:e.target.value})}/></label>
         <label>مصدر قيم SID<input value={item.sidSource||''} placeholder="مرجع الهضم" onChange={(e)=>updateIngredient(item.id,{sidSource:e.target.value})}/></label>
         <label>رابط مصدر SID<input value={item.sidSourceUrl||''} placeholder="https://..." onChange={(e)=>updateIngredient(item.id,{sidSourceUrl:e.target.value})}/></label>
         <label className="feed-field-wide">أساس القيم الغذائية<textarea value={item.sourceBasis} onChange={(e)=>updateIngredient(item.id,{sourceBasis:e.target.value})}/></label>
         <label className="feed-field-wide">ملاحظات وتحذيرات<textarea value={item.notes} onChange={(e)=>updateIngredient(item.id,{notes:e.target.value})}/></label>
        </div>
        {item.editedNutrients?.length?<p className="feed-edited-note">قيم عُدلت يدويًا: {item.editedNutrients.map((key)=>NUTRIENT_FIELDS.find((x)=>x.key===key)?.label||key).join('، ')}</p>:null}
       </div></div>
      </details>
      <div className="feed-ingredient-card-footer"><span>{item.source||'لم يتم تحديد مصدر'}</span><button className="feed-danger-text" onClick={()=>removeIngredient(item)}><Trash2 size={14}/> حذف الخامة</button></div>
     </article>;
    })}
    {ingredients.filter((item)=>(ingredientCategory==='all'||item.category===ingredientCategory)&&(!ingredientSearch.trim()||[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(ingredientSearch.trim().toLowerCase())))).length===0?<div className="feed-ingredient-empty">لا توجد خامات مطابقة للبحث أو التصنيف المحدد.</div>:null}
   </div>
   <p className="feed-warning">القيمة الفارغة تعني أن البيانات غير متاحة، ولا تعني صفرًا. Total Amino Acids منفصلة عن SID Amino Acids؛ لا تدخل قيم SID إلا من مرجع هضم موثوق أو تحليل مناسب. راجع أساس كل قيمة قبل استخدامها في التحسين.</p>
  </section>}
  {tab==='requirements'&&<section className="feed-panel">
   <div className="feed-panel-heading"><div><h2>الاحتياجات الغذائية وحساب النقص</h2><p>مقارنة مباشرة مع العليقة الحالية.</p></div></div>
   <div className="feed-settings-grid"><label>وزن التسويق<select value={profileId} onChange={(e)=>setProfileId(e.target.value)}>{REQUIREMENT_PROFILES.map((x)=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label><label>المرحلة<select value={phaseId} onChange={(e)=>setPhaseId(e.target.value)}>{profile.phases.map((x)=><option key={x.id} value={x.id}>{x.label} · {x.age}</option>)}</select></label></div>
   <p className="feed-reference-note">السلالة: {profile.breed} · فئة وزن التسويق: {profile.weightLabel} · {profile.reference} · {profile.edition}. الاحتياجات لكل kg علف. قاعدة الاحتياجات الحالية تحتوي ملف Ross 308 فقط؛ أضفنا حقل السلالة لتوسعتها بمراجع السلالات الأخرى عند توفر مواصفاتها الرسمية.</p>
   <div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العنصر</th><th>المطلوب</th><th>الموجود</th><th>الفرق</th><th>الحالة</th><th>المؤشر</th><th>النوع</th><th>مصدر الاحتياج / تاريخ التحديث</th></tr></thead><tbody>
    {activeRequirements.map((r)=>{const v=analysis.nutrients[r.key]?.value??null;const state=r.kind==='guidance'?(v===null?'missing':'ok'):requirementStatus(v,r);const delta=v===null?null:v-r.value;const label=r.kind==='guidance'?(v===null?'بيانات ناقصة':'إرشادي'):state==='missing'?'بيانات ناقصة':state==='low'?'ناقص':state==='high'?'زائد':'مطابق';return <tr key={r.key}><td><strong>{r.label}</strong><small>{r.labelEn}</small></td><td><input className="feed-number" type="number" step="any" value={r.value} onChange={(e)=>{const value=Number(e.target.value);if(Number.isFinite(value))updateRequirementOverride(r.key,{value,updatedAt:new Date().toISOString().slice(0,10)});}}/> {r.max?'–'+r.max:''} {r.unit}</td><td>{fmt(v,4)}</td><td>{delta===null?'—':(delta>0?'+':'')+delta.toFixed(4)+' '+r.unit}</td><td><span className={'feed-state feed-state-'+state}>{label}</span></td><td>{v===null||r.kind==='guidance'?<span className="feed-meter-empty">—</span>:<div className={'feed-meter feed-meter-'+state}><div style={{width:Math.min(100,Math.max(0,v/r.value*100))+'%'}}/></div>}</td><td>{r.kind==='guidance'?'إرشادي':r.kind==='added'?'إضافة/kg':r.kind==='range'?'نطاق':'حد أدنى'}</td><td><details className="feed-requirement-provenance"><summary>{r.source||profile.reference}<small>{r.updatedAt||profile.edition}</small></summary><label>المصدر<input value={r.source||''} onChange={(e)=>updateRequirementOverride(r.key,{source:e.target.value})}/></label><label>رابط المصدر<input value={r.sourceUrl||''} onChange={(e)=>updateRequirementOverride(r.key,{sourceUrl:e.target.value})}/></label><label>تاريخ التحديث<input type="date" value={r.updatedAt||''} onChange={(e)=>updateRequirementOverride(r.key,{updatedAt:e.target.value})}/></label><label>أساس القيمة<input value={r.basis||''} onChange={(e)=>updateRequirementOverride(r.key,{basis:e.target.value})}/></label></details></td></tr>;})}
   </tbody></table></div><p className="feed-warning">لا يُحسب الفرق عند غياب تحليل أي خامة مشاركة. CP إرشادي وفق ملاحظة Ross وليس قيدًا مستقلًا. بيانات الـ premix لازمة لتقييم الفيتامينات والمعادن الدقيقة.</p>

   <div className="feed-subpanel">
    <div className="feed-panel-heading"><div><h2>حساب إضافة الأحماض الأمينية الصناعية</h2><p>حساب كمية الاستبدال للوصول إلى احتياج SID مع الحفاظ على وزن الخلطة الحالي.</p></div></div>
    <div className="feed-settings-grid">
     <label>الحمض الأميني المطلوب<select value={supplementNutrient} onChange={(e)=>setSupplementNutrient(e.target.value as NutrientKey)}>{activeRequirements.filter((x)=>x.key.startsWith('sid_')).map((x)=><option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
     <label>المنتج الصناعي<select value={supplementProductId} onChange={(e)=>setSupplementProductId(e.target.value)}>{ingredients.filter((x)=>x.category==='أحماض أمينية صناعية').map((x)=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
     <label>الخامة الحاملة التي سيتم استبدالها<select value={carrierId} onChange={(e)=>setCarrierId(e.target.value)}>{included.map((line)=>{const item=ingredients.find((x)=>x.id===line.ingredientId);return item?<option key={item.id} value={item.id}>{item.name} · {line.kg.toFixed(3)} kg</option>:null;})}</select></label>
     <label>الاحتياج المستهدف<input value={supplementTarget===null?'غير متاح':supplementTarget+' %'} readOnly/></label>
    </div>
    <p className="feed-warning">يتطلب الحساب قيمة SID للمنتج الصناعي وللخامة الحاملة. نسبة الهضم العامة في مواصفة المصنع أو Total Amino Acid لا تُعامل تلقائيًا كـ SID.</p>
    <div className={supplementPlan.status==='ready'?'feed-optimal-result':'feed-error-result'}><strong>{supplementPlan.status==='ready'?'كمية الإضافة المحسوبة':supplementPlan.status==='already_met'?'الاحتياج متحقق':'تعذر حساب الإضافة'}</strong><p>{supplementPlan.message}</p>{supplementPlan.kg!==null?<p>الكمية: {supplementPlan.kg.toFixed(4)} kg من المنتج، مع خفض الخامة الحاملة بنفس الكمية.</p>:null}</div>
    <p className="feed-reference-note" dir="ltr">x (kg) = (Target SID % − Current SID %) × Current batch kg ÷ (Product SID % − Carrier SID %)</p>
    <button className="feed-primary-btn" disabled={supplementPlan.status!=='ready'||supplementProductId===carrierId} onClick={()=>{
     if(supplementPlan.status!=='ready'||supplementPlan.kg===null||supplementProductId===carrierId)return;
     setLines((old)=>{
      let productFound=false;
      const next=old.map((line)=>{
       if(line.ingredientId===carrierId)return {...line,kg:line.kg-supplementPlan.kg!};
       if(line.ingredientId===supplementProductId){productFound=true;return {...line,kg:line.kg+supplementPlan.kg!};}
       return line;
      }).filter((line)=>line.kg>1e-9);
      if(!productFound)next.push({ingredientId:supplementProductId,kg:supplementPlan.kg!});
      return next;
     });
     setNotice('تم تطبيق الإضافة باستبدال نفس الكمية من الخامة الحاملة؛ أُعيد حساب كل العناصر الغذائية والتكلفة.');
    }}>تطبيق الإضافة وإعادة حساب العليقة</button>
   </div>
  </section>}
  {tab==='amino'&&<section className="feed-panel"><div className="feed-panel-heading"><div><h2>قاعدة الأحماض الأمينية الكلية وSID</h2><p>عرض منفصل يمنع الخلط بين التركيز الكلي والقابل للهضم اللفائفي القياسي. القيم مأخوذة من مصفوفة كل خامة ومراجعها المسجلة.</p></div></div><label className="feed-ingredient-search">بحث في الأحماض الأمينية<input type="search" value={aminoSearch} onChange={(e)=>setAminoSearch(e.target.value)} placeholder="اسم خامة أو حمض أميني"/></label><div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>الخامة</th><th>الحمض الأميني</th><th>كلي (%)</th><th>SID (%)</th><th>مصدر الكلي</th><th>مصدر SID</th><th>تاريخ التحديث</th></tr></thead><tbody>{ingredients.filter((item)=>[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(aminoSearch.trim().toLowerCase()))).flatMap((item)=>NUTRIENT_FIELDS.filter((field)=>field.key.startsWith('total_')).map((totalField)=>{const suffix=totalField.key.slice(6);const sidKey=('sid_'+suffix) as NutrientKey;const total=item.nutrients[totalField.key];const sid=item.nutrients[sidKey];if((total===null||total===undefined)&&(sid===null||sid===undefined))return null;const totalMeta=item.nutrientMeta?.[totalField.key];const sidMeta=item.nutrientMeta?.[sidKey];return <tr key={item.id+totalField.key}><td><strong>{item.name}</strong><small>{item.nameEn}</small></td><td>{totalField.label.replace(' كلي','')}</td><td>{total??'—'}</td><td>{sid??'—'}</td><td>{totalMeta?.source||item.source}</td><td>{sidMeta?.source||item.sidSource||'غير موثق'}</td><td>{totalMeta?.updatedAt||LIBRARY_UPDATED} / {sidMeta?.updatedAt||'—'}</td></tr>;})).filter(Boolean)}</tbody></table></div><p className="feed-warning">لا يتم اشتقاق SID من Total Amino Acids أو من معامل هضم عام. إذا لم تتوفر قيمة SID موثقة ستظهر كغير متاحة.</p></section>}
  {tab==='additives'&&<section className="feed-panel"><div className="feed-panel-heading"><div><h2>مكتبة إضافات الأعلاف والـPremix</h2><p>تضم الأحماض الأمينية الصناعية والبريمكسات والإضافات الأخرى. بيانات المنتج ومعدل الاستخدام يجب أن تأتي من TDS/COA للمورد.</p></div><div className="feed-actions-inline"><button className="feed-primary-btn" onClick={()=>addCatalogItem('إضافات أعلاف')}>إضافة منتج</button><button className="feed-secondary-btn" onClick={()=>addCatalogItem('بريمكس')}>إضافة Premix</button><button className="feed-secondary-btn" onClick={()=>addCatalogItem('أحماض أمينية صناعية')}>إضافة حمض أميني</button></div></div><div className="feed-additive-grid">{ingredients.filter((item)=>['أحماض أمينية صناعية','بريمكس','إضافات أعلاف','إنزيمات','مضادات سموم','مصدر صوديوم وكلوريد'].includes(item.category)||/premix|additive|enzyme|toxin|acid/i.test(item.category)).map((item)=><article className="feed-additive-card" key={item.id}><div><span className="feed-additive-category">{item.category}</span><h3>{item.name}</h3><p>{item.nameEn}</p></div><div className="feed-additive-rates"><label>أقل إضافة %<input type="number" min="0" max="100" step="any" value={item.minInclusionPct} onChange={(e)=>updateIngredient(item.id,{minInclusionPct:Number(e.target.value)})}/></label><label>أعلى إضافة %<input type="number" min="0" max="100" step="any" value={item.maxInclusionPct} onChange={(e)=>updateIngredient(item.id,{maxInclusionPct:Number(e.target.value)})}/></label></div><p className="feed-reference-note">{item.source||'مصدر المنتج غير محدد'} · {item.sourceUrl?'رابط المصدر مسجل':'يلزم إضافة رابط TDS/COA'}</p><button className="feed-secondary-btn" onClick={()=>{setIngredientSearch(item.name);setTab('ingredients');}}>تعديل الضمانات والقيم الغذائية</button></article>)}</div><div className="feed-source-notice"><strong>بيانات Premix المطلوبة</strong><p>معدل الإضافة kg/ton، وضمانات A وD3 وE وK وفيتامينات B، وZn وMn وFe وCu وI وSe، وأي Ca/P أو إنزيمات أو coccidiostat. لا يوجد معدل عام يصلح لكل المنتجات.</p></div></section>}
  {tab==='lab'&&<section className="feed-panel"><div className="feed-panel-heading"><div><h2>سجل التحاليل المعملية للخامات</h2><p>احفظ كل عينة كتاريخ مستقل، ثم اختر صراحةً تطبيق نتائجها على مصفوفة الخامة المستخدمة في الحساب.</p></div></div><div className="feed-lab-form"><label>الخامة<select value={labIngredientId} onChange={(e)=>setLabIngredientId(e.target.value)}>{ingredients.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>تاريخ أخذ العينة<input type="date" value={labSampleDate} onChange={(e)=>setLabSampleDate(e.target.value)}/></label><label>اسم المعمل<input value={labName} onChange={(e)=>setLabName(e.target.value)} placeholder="اسم المعمل"/></label><label>رقم التقرير<input value={labReportNumber} onChange={(e)=>setLabReportNumber(e.target.value)} placeholder="اختياري"/></label><label>طريقة التحليل<input value={labMethod} onChange={(e)=>setLabMethod(e.target.value)} placeholder="مثال: Kjeldahl / NIR"/></label><label>العنصر الغذائي<select value={labSelectedNutrient} onChange={(e)=>setLabSelectedNutrient(e.target.value as NutrientKey)}>{NUTRIENT_FIELDS.map((field)=><option key={field.key} value={field.key}>{field.label} ({field.unit})</option>)}</select></label><label>القيمة<input type="number" step="any" value={labValue} onChange={(e)=>setLabValue(e.target.value)} placeholder="أدخل نتيجة المعمل"/></label><button className="feed-secondary-btn" onClick={addLabValue}>إضافة نتيجة للتحليل</button><label className="feed-lab-wide">ملاحظات<textarea value={labNotes} onChange={(e)=>setLabNotes(e.target.value)} placeholder="أساس الوزن as-fed أو DM، رقم العينة، ظروف القياس..."/></label></div>{Object.keys(labValues).length>0?<div className="feed-lab-pending"><strong>نتائج جاهزة للحفظ</strong>{Object.entries(labValues).map(([key,value])=><span key={key}>{NUTRIENT_FIELDS.find((field)=>field.key===key)?.label}: {value} {NUTRIENT_FIELDS.find((field)=>field.key===key)?.unit}<button onClick={()=>setLabValues((old)=>{const next={...old};delete next[key as NutrientKey];return next;})}>×</button></span>)}</div>:null}<button className="feed-primary-btn" onClick={saveLabAnalysis}>حفظ التحليل في سجل الخامة</button><h3>سجل التحاليل المحفوظة ({labAnalyses.length})</h3><div className="feed-lab-records">{labAnalyses.map((record)=><article className="feed-lab-record" key={record.id}><div><strong>{ingredients.find((x)=>x.id===record.ingredientId)?.name||'خامة محذوفة'} · {record.sampleDate}</strong><p>{record.labName} {record.reportNumber?'· '+record.reportNumber:''} {record.method?'· '+record.method:''}</p><p>{Object.entries(record.values).map(([key,value])=>(NUTRIENT_FIELDS.find((field)=>field.key===key)?.label||key)+': '+value).join(' | ')}</p>{record.notes?<small>{record.notes}</small>:null}</div><div className="feed-actions-inline"><button className="feed-secondary-btn" onClick={()=>applyLabAnalysis(record)}>تطبيق على مصفوفة الخامة</button><button className="feed-danger-text" onClick={()=>setLabAnalyses((old)=>old.filter((x)=>x.id!==record.id))}>حذف السجل</button></div></article>)}{labAnalyses.length===0?<p className="feed-reference-note">لم تُسجل تحاليل معملية بعد.</p>:null}</div><p className="feed-warning">التحليل المعملي لا يساوي تلقائيًا قياس SID. لا تدخل نتائج البروتين أو الأحماض الأمينية الكلية في حقول SID؛ استخدم تحليل هضم لفائفي موثق لذلك.</p></section>}
  {tab==='sources'&&<section className="feed-panel">
   <div className="feed-panel-heading"><div><h2>مكتبة المصادر والبيانات الغذائية</h2><p>ابحث عن الخامة واعرض القيم المرجعية الموجودة داخل الموقع مباشرة؛ افتح الروابط الخارجية فقط عند الحاجة لمراجعة المرجع الأصلي.</p></div></div>
   <div className="feed-source-explorer">
    <label>ابحث في قاعدة البيانات المدمجة<input type="search" value={sourceSearch} onChange={(e)=>setSourceSearch(e.target.value)} placeholder="مثال: ذرة، Soybean meal، زيت الصويا..."/></label>
    <div className="feed-source-results">{ingredients.filter((item)=>!sourceSearch.trim()||[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(sourceSearch.trim().toLowerCase()))).slice(0,12).map((item)=>{
     const keys=['me_kcal_kg','amen_kcal_kg','cp_pct','ee_pct','cf_pct','ca_pct','p_total_pct','p_available_pct','sid_lysine_pct','sid_methionine_pct'];
     const values=keys.map((key)=>{const field=NUTRIENT_FIELDS.find((f)=>f.key===key);const value=item.nutrients[key as NutrientKey];return field&&value!==null&&value!==undefined?{label:field.label,value,unit:field.unit}:null;}).filter((x):x is {label:string;value:number;unit:string}=>x!==null);
     return <article className="feed-source-ingredient" key={item.id}><div className="feed-source-ingredient-head"><div><strong>{item.name}</strong><small>{item.nameEn||item.category}</small></div><button className="feed-secondary-btn" onClick={()=>{setIngredientSearch(item.name);setTab('ingredients');}}>فتح بطاقة الخامة</button></div>
      {values.length?<div className="feed-source-values">{values.map((v)=><span key={v.label}><small>{v.label}</small><b>{v.value.toFixed(3)} {v.unit}</b></span>)}</div>:<p className="feed-reference-note">لا توجد قيم غذائية مدخلة لهذه الخامة حتى الآن.</p>}
      <p>{item.sourceBasis}</p><div className="feed-source-links"><span>المصدر: {item.source||'غير محدد'}</span>{item.sourceUrl?<a href={item.sourceUrl} target="_blank" rel="noreferrer">مراجعة المرجع ↗</a>:null}{item.sidSourceUrl?<a href={item.sidSourceUrl} target="_blank" rel="noreferrer">مرجع SID ↗</a>:null}</div>
     </article>;
    })}{ingredients.filter((item)=>!sourceSearch.trim()||[item.name,item.nameEn,item.category].some((v)=>v.toLowerCase().includes(sourceSearch.trim().toLowerCase()))).length===0?<p className="feed-ingredient-empty">لا توجد خامات مطابقة.</p>:null}</div>
   </div>
   <div className="feed-source-notice"><strong>ما الذي يعمل دون إنترنت خارجي؟</strong><p>القيم المرجعية الموجودة في قاعدة الخامات، واحتياجات Ross، ونسب الأحماض الأمينية، والحسابات كلها معروضة من بيانات الموقع. الروابط التالية للمراجعة والتوثيق وليست مطلوبة في كل مرة. لا يتم سحب قاعدة Feedipedia أو Feedtables كاملة لحظيًا؛ نضيف القيم الموثقة إلى قاعدة الموقع مع تسجيل مصدر كل قيمة، ونترك غير المتاح فارغًا.</p></div>
   <h3>معلومات مستخرجة من الملفات العلمية المرفوعة</h3>
   <p className="feed-reference-note">خلاصات عملية من المذكرات والكتب المرفوعة مع الصفحات. استُخدمت لتوسيع التحليل وفحوص الجودة، ولم نحول المعادلات التعليمية القديمة إلى احتياجات لسلالات تجارية.</p>
   <label>ابحث في المعلومات المستخرجة<input type="search" value={knowledgeSearch} onChange={(e)=>setKnowledgeSearch(e.target.value)} placeholder="الأحماض الأمينية، الأفلاتوكسين، الألياف، الطاقة..."/></label>
   <div className="feed-source-list">{POULTRY_NUTRITION_KNOWLEDGE.filter((k)=>!knowledgeSearch.trim()||[k.category,k.title,k.detail,k.application,k.source].some((v)=>v.toLowerCase().includes(knowledgeSearch.trim().toLowerCase()))).map((k)=><article key={k.title}><div><span className="feed-additive-category">{k.category} · {k.mode==='quality'?'فحص جودة':k.mode==='reference'?'مرجع تعليمي':'قابل للاستخدام'}</span><strong>{k.title}</strong><p>{k.detail}</p><p><b>تطبيقه في الموقع:</b> {k.application}</p><small>{k.source}</small></div></article>)}</div>
   <h3>المراجع العلمية الأصلية</h3><div className="feed-source-list">{SOURCE_REFERENCES.map((s)=><article key={s.title}><div><strong>{s.title}</strong><p>{s.details}</p></div>{s.url?<a href={s.url} target="_blank" rel="noreferrer">فتح المصدر ↗</a>:<span className="feed-reference-note">ملف مرفوع داخل المحادثة</span>}</article>)}</div>
   <h3>نسب توازن البروتين المثالي – Ross Appendix 1</h3><div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العمر</th><th>Met+Cys</th><th>Met</th><th>Thr</th><th>Val</th><th>Ile</th><th>Arg</th><th>Trp</th><th>Leu</th></tr></thead><tbody>{ROSS_AA_RATIOS.map((r)=><tr key={r.age}><td>{r.age}</td><td>{r.metCys}%</td><td>{r.met}%</td><td>{r.thr}%</td><td>{r.val}%</td><td>{r.ile}%</td><td>{r.arg}%</td><td>{r.trp}%</td><td>{r.leu}%</td></tr>)}</tbody></table></div>
   <h3>المعادلات</h3><div className="feed-equations" dir="ltr"><code>Mix nutrient = Σ(quantity kg × nutrient per kg) / total kg</code><code>Cost = Σ(quantity kg × price per kg)</code><code>AMEn as-fed = AMEn (MJ/kg DM) × DM fraction × 239.005736</code><code>DM nutrient as-fed = DM value × DM fraction</code></div>
   <ul className="feed-method-list"><li>تحويل القيم من DM إلى as-fed باستخدام DM المنشور لنفس بطاقة الخام.</li><li>طاقة Ross محفوظة في ME، وطاقة Feedipedia للدجاج اللاحم محفوظة في AMEn منفصلة؛ يمنع المحرك خلطهما داخل تحليل واحد أو قيد تحسين واحد.</li><li>الأحماض الأمينية المنشورة كنسبة من البروتين تُحسب كأحماض أمينية كلية؛ لا تتحول إلى SID.</li><li>لا يُستنتج الفوسفور المتاح من الفوسفور الكلي دون معامل موثق لنوع المصدر.</li><li>القيم غير المنشورة تبقى فارغة. لا يمكن إعلان تركيبة كاملة التوازن حتى استكمال بيانات SID والمضافات الدقيقة.</li></ul>
  </section>}
 </div>;
};
