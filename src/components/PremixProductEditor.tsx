import React, { useState } from 'react';
import { ADDED_MICRONUTRIENT_KEYS, REQUIREMENT_PROFILES, type FeedPhase, type Ingredient, type NutrientKey, type Requirement, type RequirementProfile } from '../data/feedFormulationData';

type SupplementKind = 'vitamin' | 'trace' | 'choline';
type Props = { kind: SupplementKind; ingredient: Ingredient; profile: RequirementProfile; onSave: (id: string, patch: Partial<Ingredient>) => void };
const GROUP_KEYS: Record<Exclude<SupplementKind, 'choline'>, NutrientKey[]> = {
  vitamin: ['vitamin_a_iu_kg','vitamin_d3_iu_kg','vitamin_e_iu_kg','vitamin_k_mg_kg','thiamin_mg_kg','riboflavin_mg_kg','niacin_mg_kg','pantothenic_acid_mg_kg','pyridoxine_mg_kg','biotin_mg_kg','folic_acid_mg_kg','vitamin_b12_mg_kg'],
  trace: ['copper_mg_kg','iodine_mg_kg','iron_mg_kg','manganese_mg_kg','selenium_mg_kg','zinc_mg_kg'],
};
const TITLES: Record<SupplementKind, string> = {
  vitamin: 'بريمكس الفيتامينات',
  trace: 'بريمكس العناصر المعدنية النادرة',
  choline: 'كلوريد الكولين',
};
const DESCRIPTIONS: Record<SupplementKind, string> = {
  vitamin: 'أدخل تركيز الفيتامينات الاثني عشر كما في بطاقة الشركة. لا يدخل في هذا المنتج كلوريد الكولين أو العناصر المعدنية النادرة أو الملح.',
  trace: 'أدخل تركيز النحاس واليود والحديد والمنجنيز والسيلينيوم والزنك كما في بطاقة الشركة. لا يدخل في هذا المنتج بريمكس الفيتامينات أو كلوريد الكولين أو الملح.',
  choline: 'أدخل نسبة مركب كلوريد الكولين الفعّال في المنتج كما هي على البطاقة. سيحسب النظام مكافئ الكولين والكلوريد من التركيب الجزيئي، حتى يحتسب الكلوريد ضمن توازن الأملاح.',
};
const LABELS: Record<NutrientKey, string> = {
  vitamin_a_iu_kg:'فيتامين A',vitamin_d3_iu_kg:'فيتامين D3',vitamin_e_iu_kg:'فيتامين E',vitamin_k_mg_kg:'فيتامين K',
  thiamin_mg_kg:'ثيامين B1',riboflavin_mg_kg:'ريبوفلافين B2',niacin_mg_kg:'نياسين',pantothenic_acid_mg_kg:'حمض البانتوثينيك',
  pyridoxine_mg_kg:'بيريدوكسين B6',biotin_mg_kg:'بيوتين',folic_acid_mg_kg:'حمض الفوليك',vitamin_b12_mg_kg:'فيتامين B12',
  copper_mg_kg:'النحاس',iodine_mg_kg:'اليود',iron_mg_kg:'الحديد',manganese_mg_kg:'المنجنيز',selenium_mg_kg:'السيلينيوم',zinc_mg_kg:'الزنك',
  choline_mg_kg:'الكولين الفعّال',cl_pct:'الكلوريد',
};
const UNITS: Partial<Record<NutrientKey,string>> = {
  vitamin_a_iu_kg:'IU/kg',vitamin_d3_iu_kg:'IU/kg',vitamin_e_iu_kg:'IU/kg',vitamin_k_mg_kg:'mg/kg',
  thiamin_mg_kg:'mg/kg',riboflavin_mg_kg:'mg/kg',niacin_mg_kg:'mg/kg',pantothenic_acid_mg_kg:'mg/kg',
  pyridoxine_mg_kg:'mg/kg',biotin_mg_kg:'mg/kg',folic_acid_mg_kg:'mg/kg',vitamin_b12_mg_kg:'mg/kg',
  copper_mg_kg:'mg/kg',iodine_mg_kg:'mg/kg',iron_mg_kg:'mg/kg',manganese_mg_kg:'mg/kg',selenium_mg_kg:'mg/kg',zinc_mg_kg:'mg/kg',
  choline_mg_kg:'mg/kg',cl_pct:'%',
};
const field: React.CSSProperties = { width:'100%',padding:'10px 11px',border:'1px solid var(--border)',borderRadius:9,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit' };
const muted: React.CSSProperties = { color:'var(--text-muted)',fontSize:12,lineHeight:1.7 };
const phaseIds = [...new Set(REQUIREMENT_PROFILES.flatMap((p)=>p.phases.map((phase)=>phase.id)))];
const reqKeys = (phase: FeedPhase) => phase.requirements.filter((r)=>r.kind==='minimum'||r.kind==='range'||r.kind==='added').map((r)=>r.key);

export const PremixProductEditor: React.FC<Props> = ({kind,ingredient,profile,onSave}) => {
  const groupKeys = kind==='choline' ? ['choline_mg_kg' as NutrientKey] : GROUP_KEYS[kind];
  const requirements = profile.phases[0].requirements.filter((r)=>groupKeys.includes(r.key));
  const [name,setName] = useState(ingredient.isReference?'':ingredient.name);
  const [source,setSource] = useState(ingredient.isReference?'':ingredient.source);
  const [sourceUrl,setSourceUrl] = useState(ingredient.sourceUrl);
  const [updatedAt,setUpdatedAt] = useState(ingredient.priceUpdatedAt || new Date().toISOString().slice(0,10));
  const [price,setPrice] = useState(ingredient.priceEgpKg==null?'':String(ingredient.priceEgpKg));
  const [values,setValues] = useState<Record<string,string>>(()=>Object.fromEntries(groupKeys.map((key)=>[key,ingredient.nutrients[key]==null?'':String(ingredient.nutrients[key])])));
  const [rates,setRates] = useState<Record<string,string>>(()=>Object.fromEntries(profile.phases.map((phase)=>[phase.id,ingredient.phaseMinInclusionPct?.[phase.id]==null?'':String((ingredient.phaseMinInclusionPct[phase.id]??0)*10)])));
  const [cholineChloridePct,setCholineChloridePct] = useState(()=>ingredient.nutrients.choline_mg_kg==null?'':String(ingredient.nutrients.choline_mg_kg*139.62/(104.17*10000)));
  const [confirmed,setConfirmed] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const save = () => {
    const productName=name.trim(),manufacturer=source.trim(),url=sourceUrl.trim(),priceValue=Number(price);
    if(!productName||!manufacturer){window.alert('أدخل اسم المنتج والشركة أو مرجع بطاقة المواصفات/شهادة التحليل. رابط المستند اختياري إذا كانت البطاقة ورقية.');return;}
    if(!Number.isFinite(priceValue)||priceValue<=0){window.alert('أدخل سعر المنتج بالجنيه لكل كجم.');return;}
    if(!confirmed){window.alert('أكد أن المنتج منفصل عن مجموعات المكملات الأخرى وأن المكونات غير المستهدفة لا تضيف عناصر غذائية مؤثرة غير مدخلة.');return;}
    const ratesPct:Record<string,number>={};
    for(const phase of profile.phases){
      const raw=rates[phase.id];
      const kgPerTon=raw===''||raw===undefined?NaN:Number(raw);
      if(!Number.isFinite(kgPerTon)||kgPerTon<0||kgPerTon>1000){window.alert('أدخل معدل الشركة لكل مرحلة بالكجم/طن. استخدم صفرًا إذا كانت الشركة لا توصي باستخدام المنتج في هذه المرحلة.');return;}
      ratesPct[phase.id]=kgPerTon/10;
    }
    const nutrientKeys=[...new Set([...ADDED_MICRONUTRIENT_KEYS,...profile.phases.flatMap(reqKeys),'cl_pct' as NutrientKey])];
    const nutrients:Partial<Record<NutrientKey,number>>=Object.fromEntries(nutrientKeys.map((key)=>[key,0]));
    if(kind==='choline'){
      const activePct=Number(cholineChloridePct);
      if(!Number.isFinite(activePct)||activePct<0||activePct>100){window.alert('أدخل نسبة كلوريد الكولين الفعّال من 0 إلى 100%.');return;}
      // Molecular weights: choline cation 104.17 g/mol, chloride 35.45 g/mol, choline chloride 139.62 g/mol.
      nutrients.choline_mg_kg=activePct/100*104.17/139.62*1000000;
      nutrients.cl_pct=activePct/100*35.45/139.62*100;
    }else{
      for(const key of groupKeys){
        const raw=values[key]??'';
        const value=raw.trim()===''?NaN:Number(raw);
        if(!Number.isFinite(value)||value<0){window.alert('أكمل تركيز كل عنصر من بطاقة الشركة، واكتب صفرًا فقط إذا أكدت البطاقة عدم وجوده.');return;}
        nutrients[key]=value;
      }
    }
    const phaseMinInclusionPct:Record<string,number>=Object.fromEntries(phaseIds.map((id)=>[id,0]));
    const phaseMaxInclusionPct:Record<string,number>=Object.fromEntries(phaseIds.map((id)=>[id,0]));
    profile.phases.forEach((phase)=>{phaseMinInclusionPct[phase.id]=ratesPct[phase.id];phaseMaxInclusionPct[phase.id]=ratesPct[phase.id];});
    const nutrientMeta=Object.fromEntries(nutrientKeys.map((key)=>[key,{
      source:manufacturer,sourceUrl:url,updatedAt,
      basis:kind==='choline'&&key==='choline_mg_kg'?'محسوب من نسبة كلوريد الكولين الفعّال المعلنة؛ الكولين الفعّال = 104.17/139.62 من كتلة مركب كلوريد الكولين.':
      kind==='choline'&&key==='cl_pct'?'محسوب من نسبة كلوريد الكولين الفعّال المعلنة؛ الكلوريد = 35.45/139.62 من كتلة المركب.':
      groupKeys.includes(key)?'تركيز العنصر لكل كجم منتج طبقًا لبطاقة الشركة.':'مساهمة صفرية مفترضة لمنتج المكمل المنفصل؛ لا تستخدم هذا الصف إذا كانت بطاقة المنتج تشير إلى مساهمة أخرى غير مدخلة.'
    }])) as NonNullable<Ingredient['nutrientMeta']>;
    onSave(ingredient.id,{
      name:productName,nameEn:productName,category:kind==='vitamin'?'بريمكس فيتامينات':kind==='trace'?'بريمكس عناصر نادرة':'كلوريد الكولين',
      priceEgpKg:priceValue,priceSource:'سعر مورد أدخله المستخدم',priceSourceUrl:'',priceUpdatedAt:new Date().toISOString().slice(0,10),
      minInclusionPct:0,maxInclusionPct:0,phaseMinInclusionPct,phaseMaxInclusionPct,
      nutrients,nutrientMeta,source:manufacturer,sourceUrl:url,
      sourceBasis:'تركيزات المنتج من TDS/COA؛ القيم لكل كجم منتج. معدل الإضافة مقيد بتعليمات الشركة لكل مرحلة. المساهمات غير المستهدفة صفرية فقط وفق تأكيد المستخدم لمكونات المنتج.',
      notes:'منتج مكمل منفصل؛ لا تغيّر معدل الإضافة المثبت دون بطاقة الشركة ومراجعة مختص تغذية. راجع مساهمة الكلوريد مع منتج كلوريد الكولين.',
      isReference:false,editedNutrients:nutrientKeys
    });
    setExpanded(false);
  };
  const title= TITLES[kind];
  return <details open={expanded} onToggle={(event)=>setExpanded(event.currentTarget.open)} style={{marginTop:12,border:'1px solid var(--border)',borderRadius:12,padding:12}}>
    <summary style={{cursor:'pointer',fontWeight:800}}>{title} · {ingredient.priceEgpKg==null?'بيانات المنتج غير مكتملة':'بيانات محفوظة'}</summary>
    <p style={muted}>{DESCRIPTIONS[kind]}</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:9}}>
      <label>اسم المنتج<input style={field} value={name} onChange={(e)=>setName(e.target.value)} placeholder="اسم المنتج التجاري"/></label>
      <label>السعر (ج.م/كجم)<input style={field} type="number" min="0.01" step="0.01" value={price} onChange={(e)=>setPrice(e.target.value)} placeholder="سعر المورد"/></label>
      <label>الشركة المصنعة<input style={field} value={source} onChange={(e)=>setSource(e.target.value)} placeholder="اسم الشركة"/></label>
      <label>رابط TDS / COA<input style={field} type="url" value={sourceUrl} onChange={(e)=>setSourceUrl(e.target.value)} placeholder="https://..."/></label>
      <label>تاريخ البطاقة<input style={field} type="date" value={updatedAt} onChange={(e)=>setUpdatedAt(e.target.value)}/></label>
    </div>
    {kind==='choline'?<label style={{display:'block',marginTop:10}}>نسبة كلوريد الكولين الفعّال في المنتج (%)
      <input style={field} type="number" min="0" max="100" step="0.01" value={cholineChloridePct} onChange={(e)=>setCholineChloridePct(e.target.value)} placeholder="من بطاقة الشركة"/>
      <span style={muted}>الحساب الكيميائي: الكولين الفعّال = 74.61% من مركب كلوريد الكولين النقي، والكلوريد = 25.39%. تُضرب النسب في تركيز المركب الفعّال المعلن.</span>
    </label>:<div style={{marginTop:10}}>
      <strong>تركيز العناصر في كل كجم منتج</strong>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:9,marginTop:8}}>
        {requirements.map((requirement:Requirement)=><label key={requirement.key}>{requirement.label} ({requirement.unit})
          <input style={field} type="number" min="0" step="any" value={values[requirement.key]??''} onChange={(e)=>setValues((old)=>({...old,[requirement.key]:e.target.value}))} placeholder="من بطاقة الشركة"/>
        </label>)}
      </div>
    </div>}
    <strong style={{display:'block',marginTop:12}}>معدل الإضافة المكتوب من الشركة (كجم/طن علف)</strong>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:9,marginTop:8}}>
      {profile.phases.map((phase)=><label key={phase.id}>{phase.label}
        <input style={field} type="number" min="0" max="1000" step="0.01" value={rates[phase.id]??''} onChange={(e)=>setRates((old)=>({...old,[phase.id]:e.target.value}))} placeholder="كجم/طن"/>
      </label>)}
    </div>
    <label style={{display:'flex',alignItems:'flex-start',gap:8,marginTop:12,fontSize:12,lineHeight:1.6}}>
      <input type="checkbox" checked={confirmed} onChange={(e)=>setConfirmed(e.target.checked)}/>
      أؤكد أن هذا المنتج منفصل حسب تصنيفه، وأن أي مساهمة غذائية أخرى غير الحقول المعروضة غير موجودة أو غير مؤثرة وفق بطاقة الشركة.
    </label>
    <button type="button" onClick={save} style={{...field,width:'auto',marginTop:10,fontWeight:800,cursor:'pointer'}}>حفظ بطاقة المنتج ومعدل الإضافة</button>
  </details>;
};
