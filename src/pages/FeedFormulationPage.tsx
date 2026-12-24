import React,{useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Calculator,Download,FlaskConical,Plus,Printer,RotateCcw,Scale,Trash2,TrendingDown,Upload,AlertTriangle} from 'lucide-react';
import '../styles/feed-formulation.css';
import {createXlsxWorkbook} from '../utils/xlsxExport';
import {getSupabaseClient} from '../lib/supabase';
import {NUTRIENT_FIELDS,REFERENCE_INGREDIENTS,REQUIREMENT_PROFILES,ROSS_AA_RATIOS,SOURCE_REFERENCES,type Ingredient,type NutrientKey} from '../data/feedFormulationData';
import {calculateFormula,calculateSupplementAmount,convertFromCanonical,convertToCanonical,fmt,massFromKg,massToKg,optimizeLeastCost,requirementStatus,type FormulaLine,type NutrientInputUnit} from '../utils/feedFormulationEngine';

type Tab='formula'|'ingredients'|'requirements'|'sources';
type Workspace={ingredients:Ingredient[];lines:FormulaLine[];batchKg:number;formulaName:string;profileId:string;phaseId:string;massUnit?:'kg'|'g';amenTarget?:number|null;amenTargetSource?:string;amenTargetUrl?:string};
const KEY='cock-broiler-feed-v1';
const defaults=():Ingredient[]=>REFERENCE_INGREDIENTS.map((x)=>({...x,nutrients:{...x.nutrients}}));
const makeId=()=>globalThis.crypto?.randomUUID?.()||('custom-'+Date.now());
function saveFile(name:string,data:string,type:string){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function saveBlob(name:string,data:Uint8Array,type:string){const blob=new Blob([data.buffer as ArrayBuffer],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}

export const FeedFormulationPage:React.FC=()=>{
 const [tab,setTab]=useState<Tab>('formula');
 const [ingredientSearch,setIngredientSearch]=useState('');
 const [sourceSearch,setSourceSearch]=useState('');
 const [ingredientCategory,setIngredientCategory]=useState('all');
 const [ingredients,setIngredients]=useState<Ingredient[]>(defaults);
 const [lines,setLines]=useState<FormulaLine[]>([{ingredientId:'yellow-maize',kg:0},{ingredientId:'soybean-meal-48',kg:0}]);
 const [batchKg,setBatchKg]=useState(1000);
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
 const [loaded,setLoaded]=useState(false);
 const [cloudUser,setCloudUser]=useState<string|null>(null);
 const [cloudLabel,setCloudLabel]=useState('حفظ محلي');
 const [result,setResult]=useState<ReturnType<typeof optimizeLeastCost>|null>(null);
 const [constraints,setConstraints]=useState<NutrientKey[]>(['me_kcal_kg','sid_lysine_pct','sid_methionine_pct','sid_threonine_pct','ca_pct','p_available_pct']);
 const [supplementProductId,setSupplementProductId]=useState('l-lysine-hcl-feedtables');
 const [supplementNutrient,setSupplementNutrient]=useState<NutrientKey>('sid_lysine_pct');
 const [carrierId,setCarrierId]=useState('yellow-maize');
 const importRef=useRef<HTMLInputElement>(null);
 const profile=REQUIREMENT_PROFILES.find((x)=>x.id===profileId)||REQUIREMENT_PROFILES[1];
 const phase=profile.phases.find((x)=>x.id===phaseId)||profile.phases[0];
 const displayRequirements=useMemo(()=>{const rows=[...phase.requirements];if(amenTarget!==null&&Number.isFinite(amenTarget)&&amenTarget>0)rows.push({key:'amen_kcal_kg' as NutrientKey,label:'AMEn (هدف مضاف من المستخدم)',labelEn:'AMEn (user-provided target)',value:amenTarget,unit:'kcal/kg',kind:'minimum' as const});return rows;},[phase,amenTarget]);
 const analysis=useMemo(()=>calculateFormula(lines,ingredients),[lines,ingredients]);
 const formulaWarnings=useMemo(()=>{const warnings=[...analysis.warnings];if(analysis.totalKg>0&&Math.abs(analysis.totalKg-batchKg)>0.01)warnings.push('وزن الخلطة الحالي '+analysis.totalKg.toFixed(2)+' kg لا يساوي الوزن المستهدف '+batchKg+' kg؛ راجع الكميات قبل اعتماد التقرير.');return warnings;},[analysis,batchKg]);
 const included=lines.filter((x)=>x.kg>0);
 const supplementProduct=ingredients.find((x)=>x.id===supplementProductId);
 const carrier=ingredients.find((x)=>x.id===carrierId);
 const carrierLine=lines.find((x)=>x.ingredientId===carrierId);
 const supplementTarget=phase.requirements.find((x)=>x.key===supplementNutrient)?.value??null;
 const supplementPlan=useMemo(()=>calculateSupplementAmount(analysis.nutrients[supplementNutrient]?.value??null,supplementTarget,supplementProduct?.nutrients[supplementNutrient]??null,carrier?.nutrients[supplementNutrient]??null,analysis.totalKg,carrierLine?.kg??0),[analysis,supplementNutrient,supplementTarget,supplementProduct,carrier,carrierLine]);
 const workspace:Workspace={ingredients,lines,batchKg,formulaName,profileId,phaseId,massUnit,amenTarget,amenTargetSource,amenTargetUrl};

 function applySaved(value:Partial<Workspace>){
  if(Array.isArray(value.ingredients))setIngredients(value.ingredients);
  if(Array.isArray(value.lines))setLines(value.lines);
  if(typeof value.batchKg==='number')setBatchKg(value.batchKg);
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
 },[loaded,ingredients,lines,batchKg,formulaName,profileId,phaseId,massUnit,amenTarget,amenTargetSource,amenTargetUrl,cloudUser]);

 useEffect(()=>{if(!profile.phases.some((x)=>x.id===phaseId))setPhaseId(profile.phases[0].id);},[profileId]);
 const updateLine=(id:string,kg:number)=>setLines((old)=>old.some((x)=>x.ingredientId===id)?old.map((x)=>x.ingredientId===id?{...x,kg}:x):[...old,{ingredientId:id,kg}]);
 const updateIngredient=(id:string,patch:Partial<Ingredient>)=>setIngredients((old)=>old.map((x)=>x.id===id?{...x,...patch}:x));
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

 const run=()=>{
  if(!constraints.length){setNotice('اختر قيدًا غذائيًا واحدًا على الأقل.');return;}
  if(constraints.includes('amen_kcal_kg')&&(!amenTargetSource.trim()||!amenTargetUrl.trim())){setNotice('أدخل اسم مصدر ورابط موثوق لهدف AMEn قبل استخدامه في التحسين.');return;}
  const res=optimizeLeastCost(ingredients,batchKg,displayRequirements,constraints);setResult(res);
  if(res.status==='optimal'){setLines(res.lines);setNotice('تم إيجاد حل أمثل للقيود المفعّلة فقط؛ راجع اكتمال بقية الاحتياجات.');}
  else setNotice(res.message);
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
  <section className="feed-hero"><div className="feed-kicker"><FlaskConical size={16}/> Broiler Feed Formulation System</div><h1>نظام تركيب علائق بداري التسمين</h1><p>حساب غذائي فعلي من كميات الخامات، قاعدة بيانات قابلة للتعديل، مقارنة بالاحتياجات، وتحسين رياضي للتكلفة.</p><div className="feed-hero-meta"><span>Ross 2022</span><span>Feedipedia</span><span>{cloudLabel}</span></div></section>
  <div className="feed-tabs">
   <button className={tab==='formula'?'active':''} onClick={()=>setTab('formula')}><Calculator size={16}/> تركيب العليقة</button>
   <button className={tab==='ingredients'?'active':''} onClick={()=>setTab('ingredients')}><FlaskConical size={16}/> قاعدة الخامات</button>
   <button className={tab==='requirements'?'active':''} onClick={()=>setTab('requirements')}><Scale size={16}/> الاحتياجات والنقص</button>
   <button className={tab==='sources'?'active':''} onClick={()=>setTab('sources')}><BookOpen size={16}/> المصادر</button>
  </div>
  {notice&&<div className="feed-notice"><AlertTriangle size={16}/><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
  {tab==='formula'&&<>
   <section className="feed-panel">
    <div className="feed-panel-heading"><div><h2>إعداد الخلطة</h2><p>حدد السلالة وفئة وزن التسويق والمرحلة والوزن الكلي.</p></div></div>
    <div className="feed-settings-grid">
     <label>اسم العليقة<input value={formulaName} onChange={(e)=>setFormulaName(e.target.value)}/></label>
     <label>السلالة / وزن التسويق<select value={profileId} onChange={(e)=>setProfileId(e.target.value)}>{REQUIREMENT_PROFILES.map((x)=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
     <label>مرحلة التغذية<select value={phaseId} onChange={(e)=>setPhaseId(e.target.value)}>{profile.phases.map((x)=><option key={x.id} value={x.id}>{x.label} · {x.age}</option>)}</select></label>
     <label>وزن الخلطة <div className="feed-unit-input"><input type="number" min="0.001" step="any" value={massFromKg(batchKg,massUnit)} onChange={(e)=>setBatchKg(Math.max(0,massToKg(Number(e.target.value),massUnit)))}/><select value={massUnit} onChange={(e)=>setMassUnit(e.target.value as 'kg'|'g')}><option value="kg">kg</option><option value="g">g</option></select></div></label>
    </div>
    <p className="feed-reference-note">المواصفة: {profile.weightLabel} · {profile.edition}. طاقة Ross تُحفظ في خانة ME، وبيانات Feedipedia في خانة AMEn منفصلة؛ لا تخلط الأساسين. القيم لكل kg علف وليست استهلاك الطائر اليومي.</p>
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
   <section className="feed-panel"><div className="feed-panel-heading"><div><h2><TrendingDown size={18}/> Least-Cost Optimization</h2><p>حل برمجة خطية حقيقي باستخدام YALPS.</p></div></div>
   <div className="feed-subpanel">
    <h3>قيد طاقة AMEn اختياري</h3>
    <p>مواصفة Ross تعرض طاقة ME، بينما بيانات Feedipedia هنا AMEn. لا تنسخ قيمة ME إلى AMEn. أدخل هدف AMEn من مرجع موثوق إذا كنت تريد تشغيل التحسين على أساس AMEn بدلًا من ME.</p>
    <div className="feed-settings-grid">
     <label>الحد الأدنى AMEn (kcal/kg)<input type="number" min="0" step="1" value={amenTarget??''} onChange={(e)=>setAmenTarget(e.target.value===''?null:Number(e.target.value))}/></label>
     <label>اسم مصدر هدف AMEn<input value={amenTargetSource} onChange={(e)=>setAmenTargetSource(e.target.value)} placeholder="اسم المرجع أو المواصفة"/></label>
     <label>رابط المصدر<input value={amenTargetUrl} onChange={(e)=>setAmenTargetUrl(e.target.value)} placeholder="https://..."/></label>
    </div>
    <p className="feed-reference-note">عند إدخال الهدف، يظهر كقيد مستقل. أزل تحديد ME من قيود التحسين إذا اخترت AMEn، ولا تفعّل الأساسين معًا إلا إذا كانت جميع بيانات الخامات موثقة على الأساسين.</p>
   </div>
   <div className="feed-constraints"><strong>القيود المطلوب فرضها:</strong>{displayRequirements.filter((x)=>x.kind==='minimum'||x.kind==='range').map((r)=><label key={r.key}><input type="checkbox" checked={constraints.includes(r.key)} onChange={(e)=>toggle(r.key,e.target.checked)}/>{r.label} · {r.value}{r.max?'–'+r.max:''} {r.unit}</label>)}</div><p className="feed-warning">إذا كانت قيمة قيد غذائي مفقودة في خامة مسعّرة، سيوقف النظام التحسين بدل افتراض صفر. تنبيه مهم: Ross يطلب ME، بينما مصفوفات Feedipedia المتاحة هنا هي AMEn؛ لا يستبدل المحرك إحداهما بالأخرى. لذلك سيظل قيد ME مانعًا للتحسين حتى إدخال قيم ME موثقة ومتوافقة لكل خامة مسعّرة. لا تلغِ قيد الطاقة لمجرد تجاوز هذا المنع؛ أي حل دون قيد طاقة لا يصلح كعليقة مكتملة. كما أن مصفوفة SID غير مكتملة لكل الخامات.</p><button className="feed-optimize-btn" onClick={run}><TrendingDown size={16}/> تشغيل التحسين</button>{result&&<div className={result.status==='optimal'?'feed-optimal-result':'feed-error-result'}><strong>{result.status==='optimal'?'حل أمثل':'لم يتم اعتماد حل'}</strong><p>{result.message}</p>{result.details.map((x)=><small key={x}>{x}؛ </small>)}</div>}</section>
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
       <label>أعلى نسبة استخدام %<input className="feed-number" type="number" min="0" max="100" step="any" value={item.maxInclusionPct} onChange={(e)=>updateIngredient(item.id,{maxInclusionPct:Number(e.target.value)})}/></label>
      </div>
      <details className="feed-ingredient-details">
       <summary><span>تفاصيل الخامة والتركيب الغذائي والمصادر</span><span className="feed-details-hint">فتح / إغلاق</span></summary>
       <div className="feed-ingredient-detail-body">
        <div className="feed-ingredient-section"><h4>بيانات التعريف</h4><div className="feed-ingredient-fields">
         <label>اسم الخامة<input value={item.name} onChange={(e)=>updateIngredient(item.id,{name:e.target.value})}/></label>
         <label>الاسم الإنجليزي<input value={item.nameEn} placeholder="English name" onChange={(e)=>updateIngredient(item.id,{nameEn:e.target.value})}/></label>
         <label>تصنيف الخامة<input value={item.category} placeholder="نوع الخامة" onChange={(e)=>updateIngredient(item.id,{category:e.target.value})}/></label>
        </div></div>
        {nutrientGroups.map((group)=><div className="feed-ingredient-section" key={group.title}><h4>{group.title}</h4><div className="feed-nutrient-edit-grid">
         {group.keys.map((key)=>{const field=NUTRIENT_FIELDS.find((f)=>f.key===key);if(!field)return null;const unit=((field.key==='me_kcal_kg'||field.key==='amen_kcal_kg')?energyUnit:field.unit==='%'?percentUnit:field.unit) as NutrientInputUnit;const value=item.nutrients[field.key];return <label key={field.key}><span>{field.label} <small>{unit}</small></span><input className="feed-number" type="number" step="any" value={value===null||value===undefined?'':convertFromCanonical(value,field.key,unit)} placeholder="غير متاح" onChange={(e)=>{const raw=e.target.value;const canonical:number|null=raw===''?null:convertToCanonical(Number(raw),field.key,unit);const nextNutrients={...item.nutrients,[field.key]:canonical};const editedKeys=[...(item.editedNutrients||[]),field.key];if(field.key==='dm_pct'){nextNutrients.moisture_pct=canonical===null?null:100-canonical;editedKeys.push('moisture_pct');}if(field.key==='moisture_pct'){nextNutrients.dm_pct=canonical===null?null:100-canonical;editedKeys.push('dm_pct');}updateIngredient(item.id,{nutrients:nextNutrients,editedNutrients:Array.from(new Set(editedKeys))});}}/></label>;})}
        </div></div>)}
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
   <p className="feed-reference-note">{profile.reference} · {profile.edition}. مواصفات لكل kg علف.</p>
   <div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العنصر</th><th>المطلوب</th><th>الموجود</th><th>الفرق</th><th>الحالة</th><th>المؤشر</th><th>النوع</th></tr></thead><tbody>
    {phase.requirements.map((r)=>{const v=analysis.nutrients[r.key]?.value??null;const state=r.kind==='guidance'?(v===null?'missing':'ok'):requirementStatus(v,r);const delta=v===null?null:v-r.value;const label=r.kind==='guidance'?(v===null?'بيانات ناقصة':'إرشادي'):state==='missing'?'بيانات ناقصة':state==='low'?'ناقص':state==='high'?'زائد':'مطابق';return <tr key={r.key}><td><strong>{r.label}</strong><small>{r.labelEn}</small></td><td>{r.value}{r.max?'–'+r.max:''} {r.unit}</td><td>{fmt(v,4)}</td><td>{delta===null?'—':(delta>0?'+':'')+delta.toFixed(4)+' '+r.unit}</td><td><span className={'feed-state feed-state-'+state}>{label}</span></td><td>{v===null||r.kind==='guidance'?<span className="feed-meter-empty">—</span>:<div className={'feed-meter feed-meter-'+state}><div style={{width:Math.min(100,Math.max(0,v/r.value*100))+'%'}}/></div>}</td><td>{r.kind==='guidance'?'إرشادي':r.kind==='added'?'إضافة/kg':r.kind==='range'?'نطاق':'حد أدنى'}</td></tr>;})}
   </tbody></table></div><p className="feed-warning">لا يُحسب الفرق عند غياب تحليل أي خامة مشاركة. CP إرشادي وفق ملاحظة Ross وليس قيدًا مستقلًا. بيانات الـ premix لازمة لتقييم الفيتامينات والمعادن الدقيقة.</p>

   <div className="feed-subpanel">
    <div className="feed-panel-heading"><div><h2>حساب إضافة الأحماض الأمينية الصناعية</h2><p>حساب كمية الاستبدال للوصول إلى احتياج SID مع الحفاظ على وزن الخلطة الحالي.</p></div></div>
    <div className="feed-settings-grid">
     <label>الحمض الأميني المطلوب<select value={supplementNutrient} onChange={(e)=>setSupplementNutrient(e.target.value as NutrientKey)}>{phase.requirements.filter((x)=>x.key.startsWith('sid_')).map((x)=><option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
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
   <h3>المراجع العلمية الأصلية</h3><div className="feed-source-list">{SOURCE_REFERENCES.map((s)=><article key={s.url}><div><strong>{s.title}</strong><p>{s.details}</p></div><a href={s.url} target="_blank" rel="noreferrer">فتح المصدر ↗</a></article>)}</div>
   <h3>نسب توازن البروتين المثالي – Ross Appendix 1</h3><div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العمر</th><th>Met+Cys</th><th>Met</th><th>Thr</th><th>Val</th><th>Ile</th><th>Arg</th><th>Trp</th><th>Leu</th></tr></thead><tbody>{ROSS_AA_RATIOS.map((r)=><tr key={r.age}><td>{r.age}</td><td>{r.metCys}%</td><td>{r.met}%</td><td>{r.thr}%</td><td>{r.val}%</td><td>{r.ile}%</td><td>{r.arg}%</td><td>{r.trp}%</td><td>{r.leu}%</td></tr>)}</tbody></table></div>
   <h3>المعادلات</h3><div className="feed-equations" dir="ltr"><code>Mix nutrient = Σ(quantity kg × nutrient per kg) / total kg</code><code>Cost = Σ(quantity kg × price per kg)</code><code>AMEn as-fed = AMEn (MJ/kg DM) × DM fraction × 239.005736</code><code>DM nutrient as-fed = DM value × DM fraction</code></div>
   <ul className="feed-method-list"><li>تحويل القيم من DM إلى as-fed باستخدام DM المنشور لنفس بطاقة الخام.</li><li>طاقة Ross محفوظة في ME، وطاقة Feedipedia للدجاج اللاحم محفوظة في AMEn منفصلة؛ يمنع المحرك خلطهما داخل تحليل واحد أو قيد تحسين واحد.</li><li>الأحماض الأمينية المنشورة كنسبة من البروتين تُحسب كأحماض أمينية كلية؛ لا تتحول إلى SID.</li><li>لا يُستنتج الفوسفور المتاح من الفوسفور الكلي دون معامل موثق لنوع المصدر.</li><li>القيم غير المنشورة تبقى فارغة. لا يمكن إعلان تركيبة كاملة التوازن حتى استكمال بيانات SID والمضافات الدقيقة.</li></ul>
  </section>}
 </div>;
};
