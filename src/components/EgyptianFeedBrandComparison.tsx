import React,{useCallback,useEffect,useMemo,useState} from 'react';
import type {FormulaAnalysis} from '../utils/feedFormulationEngine';
import type {Requirement,NutrientKey} from '../data/feedFormulationData';
import {getSupabaseClient} from '../lib/supabase';

type Company={id:string;name:string;official_url:string|null};
type Product={
 id:string;company_id:string;company_name:string;product_name:string;phase:string;species:string;
 guaranteed_values:Partial<Record<NutrientKey,number>>;declared_ingredients:string|null;source_url:string;
 verification_status:string;confidence:number|null;price_egp_ton:number|string|null;price_egp_kg:number|string|null;seller_name:string|null;
 price_governorate:string|null;price_source_type:string|null;price_source_url:string|null;
 price_published_at:string|null;price_observed_at:string|null;price_confidence:number|null;
};
type Scan={id:string;company_id:string;status:string;pages_scanned:number;products_found:number;prices_found:number;message:string|null;started_at:string};
const PHASES=[{value:'starter',label:'بادئ'},{value:'grower',label:'نامي'},{value:'finisher',label:'ناهي'},{value:'layer',label:'بياض'}];
const KNOWN_COMPANIES=[
 {name:'دلتا مصر للأعلاف',url:'https://deltamasrgroup.com/ar/home-ar/'},
 {name:'الدقهلية للدواجن',url:'https://dakahliapoultry.com/ar'},
 {name:'Five Star Feed Mills',url:'https://www.fivestar.com.eg/feeds/products.php'},
 {name:'أعلاف الوادي – Wadi Group',url:'https://www.wadigroup.com/'},
 {name:'مجموعة سامي عايد',url:'https://samyayedgroup.com/'},
 {name:'القائد للأعلاف',url:'https://alqaed.net/whoWe'},
 {name:'الإيمان للأعلاف',url:'https://alemanfoundation.com/about'},
 {name:'الأهرام للدواجن / Cairo 3A',url:'https://pyramidpoultry.com/ar-about.html'},
 {name:'العادل للأعلاف',url:'https://aladel-feed.com/'},
 {name:'الدكتور سيد زكريا للأعلاف',url:'https://www.doctorsayedzakaria.com/ar/من-نحن/'},
];
const phaseLabel=(phase:string)=>PHASES.find(x=>x.value===phase)?.label||'مرحلة غير محددة';
const toPhase=(phase:string)=>/starter|باد[ئىي]/i.test(phase)?'starter':/grower|نام[ىي]/i.test(phase)?'grower':/finisher|ناه[ىي]/i.test(phase)?'finisher':/layer|بياض/i.test(phase)?'layer':'unknown';
const money=(value:number|string|null|undefined)=>value==null?'غير متاح':Number(value).toLocaleString('en',{maximumFractionDigits:2})+' ج.م';
const FRESH_DAYS=14;

export const EgyptianFeedBrandComparison:React.FC<{analysis:FormulaAnalysis;requirements:Requirement[];phaseLabel:string;formulaName:string;onOptimize:()=>void}> = ({analysis,requirements,phaseLabel:currentPhase,formulaName,onOptimize})=>{
 const [companies,setCompanies]=useState<Company[]>([]);
 const [products,setProducts]=useState<Product[]>([]);
 const [scans,setScans]=useState<Scan[]>([]);
 const [companyName,setCompanyName]=useState('');
 const [officialUrl,setOfficialUrl]=useState('');
 const [sourceUrl,setSourceUrl]=useState('');
 const [sourceType,setSourceType]=useState<'manufacturer'|'distributor'|'marketplace'|'other'>('manufacturer');
 const [sourceName,setSourceName]=useState('');
 const [governorate,setGovernorate]=useState('الفيوم');
 const [selectedCompany,setSelectedCompany]=useState('');
 const [formMode,setFormMode]=useState<'company'|'source'>('company');
 const [loading,setLoading]=useState(false);
 const [refreshing,setRefreshing]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [signedIn,setSignedIn]=useState(false);
 const [lastLoaded,setLastLoaded]=useState<string|null>(null);
 const client=getSupabaseClient();

 const load=useCallback(async()=>{
  if(!client){setError('اتصال Supabase غير مهيأ في هذه النسخة.');return;}
  const [c,p,s,auth]=await Promise.all([
   client.from('feed_companies').select('id,name,official_url').order('name'),
   client.from('feed_company_products_with_latest_price').select('*').order('company_name').order('product_name'),
   client.from('feed_company_scan_runs').select('id,company_id,status,pages_scanned,products_found,prices_found,message,started_at').order('started_at',{ascending:false}).limit(15),
   client.auth.getUser(),
  ]);
  if(c.error||p.error){setError(c.error?.message||p.error?.message||'تعذر تحميل كتالوج الشركات.');return;}
  setCompanies((c.data||[]) as Company[]);setProducts((p.data||[]) as Product[]);
  setScans((s.data||[]) as Scan[]);setSignedIn(Boolean(auth.data.user));
  setLastLoaded(new Date().toISOString());setError('');
 },[client]);

 useEffect(()=>{void load();},[load]);

 const submitScan=async()=>{
  if(!client)return;
  setLoading(true);setError('');setMessage('');
  try{
   const body=formMode==='company'
    ?{mode:'register_company',companyName,officialUrl:officialUrl||sourceUrl,sourceUrl:sourceUrl||officialUrl,sourceType,sourceName:sourceName||companyName,governorate}
    :{mode:'add_source',companyId:selectedCompany,sourceUrl,sourceType,sourceName:sourceName||'مصدر أسعار/منتجات',governorate};
   const {data,error:invokeError}=await client.functions.invoke('scan-company-feed-catalog',{body});
   if(invokeError)throw invokeError;
   if(data?.error)throw new Error(data.error);
   setMessage(data?.message||'اكتمل فحص المصدر.');
   if(formMode==='company'){setCompanyName('');setOfficialUrl('');}
   setSourceUrl('');setSourceName('');
   await load();
  }catch(e){setError(e instanceof Error?e.message:'فشل فحص المصدر.');}
  finally{setLoading(false);}
 };

 const refreshCompany=async(company:Company)=>{
  if(!client)return;
  setRefreshing(true);setError('');setMessage('');
  try{
   const sources=await client.from('feed_company_sources').select('id,source_url,source_type,source_name,governorate').eq('company_id',company.id).eq('enabled',true);
   if(sources.error)throw sources.error;
   if(!sources.data?.length)throw new Error('لا يوجد مصدر مسجل لهذه الشركة.');
   const results=[];
   for(const source of sources.data){
    const {data,error:invokeError}=await client.functions.invoke('scan-company-feed-catalog',{body:{mode:'rescan_source',companyId:company.id,sourceId:source.id}});
    if(invokeError)throw invokeError;
    if(data?.error)throw new Error(data.error);
    results.push(data?.message||'تم الفحص');
   }
   setMessage(results.join(' '));await load();
  }catch(e){setError(e instanceof Error?e.message:'فشل تحديث الشركة.');}
  finally{setRefreshing(false);}
 };

 const activeRequirements=useMemo(()=>requirements.filter(r=>r.kind==='minimum'||r.kind==='range'),[requirements]);
 const formulaGaps=useMemo(()=>activeRequirements.map(r=>{
  const actual=analysis.nutrients[r.key]?.value??null;
  const missing=actual===null;
  const low=actual!==null&&actual<r.value-0.0001;
  const high=actual!==null&&r.max!==undefined&&actual>r.max+0.0001;
  return {key:r.key,label:r.label,unit:r.unit,target:r.value,max:r.max,actual,status:missing?'missing':low?'low':high?'high':'ok',missingIngredients:analysis.nutrients[r.key]?.missingIngredients||[]};
 }),[activeRequirements,analysis]);
 const formulaCost=analysis.costPerKg;
 const candidates=useMemo(()=>products.map(p=>{
  const correctPhase=toPhase(p.phase)===toPhase(currentPhase);
  const values=p.guaranteed_values||{};
  const missing=activeRequirements.filter(r=>values[r.key]===undefined||values[r.key]===null);
  const failed=activeRequirements.filter(r=>{const v=values[r.key];return v!==undefined&&v!==null&&(v<r.value-0.0001||(r.max!==undefined&&v>r.max+0.0001));});
  const priceDate=p.price_observed_at||p.price_published_at;
  const ageDays=priceDate?(Date.now()-new Date(priceDate).getTime())/86400000:Infinity;
  const fresh=ageDays<=FRESH_DAYS;
  const priceKnown=p.price_egp_kg!==null&&p.price_egp_kg!==undefined;
  const meets=missing.length===0&&failed.length===0;
  return {...p,correctPhase,missing,failed,meets,fresh,ageDays,priceKnown,comparable:correctPhase&&meets&&fresh&&priceKnown&&(p.confidence??0)>=0.85};
 }),[products,activeRequirements,currentPhase]);
 const eligible=candidates.filter(p=>p.comparable).sort((a,b)=>Number(a.price_egp_kg||Infinity)-Number(b.price_egp_kg||Infinity));
 const selectedBest=eligible[0];

 return <section className="feed-panel feed-brand-compare feed-brand-sync">
  <div className="feed-panel-heading"><div><h2>مقارنة العليقة بشركات الأعلاف المصرية</h2><p>كتالوج مركزي على Supabase: يكتشف المنتجات والضمانات والأسعار المنشورة من مواقع الشركات والموزعين، ثم يحدث المقارنة تلقائيًا بعد كل فحص ناجح.</p></div><button className="feed-secondary-btn" onClick={()=>void load()} disabled={loading||refreshing}>تحديث عرض البيانات</button></div>
  <div className="feed-brand-summary">
   <div><span>تكلفة عليقتك</span><strong>{formulaCost===null?'غير مكتملة':money(formulaCost)+'/كجم'}</strong><small>{formulaName} · {currentPhase}</small></div>
   <div><span>شركات مسجلة</span><strong>{companies.length}</strong><small>قاعدة مشتركة على Supabase</small></div>
   <div><span>منتجات مكتشفة</span><strong>{products.length}</strong><small>من صفحات ومصادر المنتجات</small></div>
   <div><span>مطابقة قابلة للمقارنة</span><strong>{eligible.length}</strong><small>بيانات غذائية مكتملة وسعر حديث</small></div>
  </div>
  {selectedBest?<div className="feed-brand-best"><strong>أقل سعر لمنتج مطابق غذائيًا وحديث السعر في مرحلة {currentPhase}:</strong> {selectedBest.company_name} — {selectedBest.product_name} · {money(selectedBest.price_egp_kg)}/كجم. {selectedBest.price_governorate||'المحافظة غير محددة'}.</div>:<div className="feed-source-notice"><strong>لا توجد مقارنة مكتملة حتى الآن</strong><p>لا نعلن منتجًا أفضل قيمة إلا عند اكتمال كل قيود المرحلة ووجود سعر حديث موثق. السعر غير المنشور أو غير واضح الوحدة يظل «غير متاح» بدل تخمينه.</p></div>}
  <div className="feed-brand-sync-actions">
   <button className="feed-secondary-btn" onClick={()=>{setFormMode('company');setMessage('');setError('');}} type="button">إضافة شركة وموقعها</button>
   <button className="feed-secondary-btn" onClick={()=>{setFormMode('source');setMessage('');setError('');}} type="button" disabled={!companies.length}>إضافة مصدر أسعار لشركة</button>
   <span>{signedIn?'الحساب متصل ويمكنك تسجيل مصدر جديد.':'يجب تسجيل الدخول لإضافة الشركات وتشغيل الفحص؛ عرض الكتالوج متاح للقراءة.'}</span>
  </div>
  <div className="feed-brand-entry">
   <h3>{formMode==='company'?'تسجيل شركة جديدة وفحص موقعها تلقائيًا':'ربط مصدر إضافي لأسعار أو منتجات شركة مسجلة'}</h3>
   {formMode==='company'?<label>اسم الشركة<input list="cock-feed-companies" value={companyName} onChange={e=>setCompanyName(e.target.value)} placeholder="مثال: شركة أعلاف مصرية"/><datalist id="cock-feed-companies">{KNOWN_COMPANIES.map(c=><option key={c.name} value={c.name}/>)}</datalist></label>:<label>الشركة<select value={selectedCompany} onChange={e=>setSelectedCompany(e.target.value)}><option value="">اختر الشركة</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
   <div className="feed-settings-grid">
    {formMode==='company'?<label>الموقع الرسمي للشركة<input value={officialUrl} onChange={e=>setOfficialUrl(e.target.value)} placeholder="https://company.com"/></label>:null}
    <label>رابط صفحة المنتجات أو الأسعار<input value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://..."/></label>
    <label>نوع المصدر<select value={sourceType} onChange={e=>setSourceType(e.target.value as typeof sourceType)}><option value="manufacturer">الشركة المصنعة</option><option value="distributor">موزع معتمد</option><option value="marketplace">منصة بيع</option><option value="other">مصدر آخر</option></select></label>
    <label>اسم المصدر / الموزع<input value={sourceName} onChange={e=>setSourceName(e.target.value)} placeholder="اسم الشركة أو الموزع"/></label>
    <label>المحافظة<input value={governorate} onChange={e=>setGovernorate(e.target.value)} placeholder="الفيوم"/></label>
   </div>
   <p className="feed-warning">الفحص يقرأ بيانات المنتجات المنظمة والضمانات التي تظهر بوضوح في الموقع. لا يمكن ضمان استخراج السعر إذا كانت الشركة لا تنشره أو تعرضه بعد تسجيل دخول/طلب عرض سعر؛ في هذه الحالة أضف رابط موزع ينشر السعر. لا يتم توليد أسعار تقديرية.</p>
   <button className="feed-primary-btn" onClick={()=>void submitScan()} disabled={!signedIn||loading||(formMode==='company'?(!companyName.trim()||!(officialUrl||sourceUrl).trim()):(!selectedCompany||!sourceUrl.trim()))}>{loading?'جاري الفحص والاستخراج...':formMode==='company'?'حفظ الشركة وفحص منتجاتها تلقائيًا':'حفظ المصدر وفحصه تلقائيًا'}</button>
  </div>
  {message?<div className="feed-optimal-result"><strong>نتيجة الفحص</strong><p>{message}</p></div>:null}
  {error?<div className="feed-error-result"><strong>تعذر إكمال العملية</strong><p>{error}</p></div>:null}
  <div className="feed-brand-directory"><h3>الشركات المصرية المعروفة – روابط بداية للبحث</h3><p>اختيار الاسم يملأ نموذج الشركة فقط؛ لا يعني أن الموقع نشر سعرًا أو بطاقة غذائية. يلزم حفظ الشركة ثم فحص المصدر.</p><div>{KNOWN_COMPANIES.map(c=><button key={c.name} type="button" onClick={()=>{setFormMode('company');setCompanyName(c.name);setOfficialUrl(c.url);setSourceUrl(c.url);}}>{c.name}</button>)}</div></div>
  <div className="feed-brand-products">
   {companies.map(company=>{
    const rows=candidates.filter(p=>p.company_id===company.id);
    const last=scans.find(s=>s.company_id===company.id);
    return <article key={company.id}>
     <div className="feed-brand-product-head"><div><strong>{company.name}</strong><small>{rows.length} منتج مسجل · {last?new Date(last.started_at).toLocaleString('ar-EG'):'لم يُفحص بعد'}</small></div><button className="feed-secondary-btn" onClick={()=>void refreshCompany(company)} disabled={refreshing||loading}>{refreshing?'جاري الفحص...':'فحص وتحديث الشركة'}</button></div>
     {company.official_url?<p className="feed-reference-note"><a href={company.official_url} target="_blank" rel="noreferrer">الموقع الرسمي</a></p>:null}
     {rows.length===0?<p>لم تُكتشف منتجات منظمة بعد. أضف صفحة المنتجات أو رابط موزع ثم أعد الفحص.</p>:rows.map(p=><div className="feed-brand-product-row" key={p.id}>
      <div className="feed-brand-product-head"><div><strong>{p.product_name}</strong><small>{phaseLabel(p.phase)} · {p.verification_status==='reviewed'?'تمت المراجعة':'مكتشف آليًا – يحتاج مراجعة'}</small></div><strong>{p.priceKnown?money(p.price_egp_kg)+'/كجم':'السعر غير منشور/غير واضح'}</strong></div>
      <div className="feed-brand-values">
       {Object.entries(p.guaranteed_values||{}).map(([key,value])=>{const requirement=activeRequirements.find(r=>r.key===key);return <span key={key}>{requirement?.label||key}: <b>{value}</b></span>;})}
       {!Object.keys(p.guaranteed_values||{}).length?<span>لم تُستخرج ضمانات غذائية واضحة من الصفحة.</span>:null}
      </div>
      {p.declared_ingredients?<p><b>المكونات المعلنة:</b> {p.declared_ingredients}</p>:null}
      {p.confidence!==null&&p.confidence<0.85?<p>استخراج أولي منخفض الثقة؛ لن يدخل ترتيب أفضل سعر قبل التحقق من البطاقة.</p>:null}
      <p>{p.correctPhase?(p.meets?'القيم المستخرجة تحقق القيود الغذائية المتاحة.':p.missing.length?'المقارنة غير مكتملة؛ بيانات ناقصة: '+p.missing.map(x=>x.label).join('، '):'لا يحقق القيود التالية: '+p.failed.map(x=>x.label).join('، ')):'منتج لمرحلة مختلفة عن العليقة الحالية.'}</p>
      <p>{p.priceKnown?'مصدر السعر: '+(p.seller_name||'غير محدد')+' · '+(p.price_governorate||'المحافظة غير محددة')+' · '+(p.price_observed_at?new Date(p.price_observed_at).toLocaleDateString('ar-EG'):'تاريخ الرصد غير محدد')+(p.fresh?'':' · السعر أقدم من '+FRESH_DAYS+' يوم ويحتاج تحديثًا'):'لا يوجد سعر منشور بوحدة قابلة للمقارنة. أضف مصدر موزع أو سعر طن واضح.'}</p>
      <p className="feed-reference-note"><a href={p.source_url} target="_blank" rel="noreferrer">مصدر بطاقة المنتج</a>{p.price_source_url&&p.price_source_url!==p.source_url?<> · <a href={p.price_source_url} target="_blank" rel="noreferrer">مصدر السعر</a></>:null}</p>
      {formulaCost!==null&&p.priceKnown?<small>{formulaCost>Number(p.price_egp_kg)?'عليقتك أغلى من المنتج التجاري بـ ':'عليقتك أقل من سعر المنتج التجاري بـ '}{Math.abs(formulaCost-Number(p.price_egp_kg)).toFixed(2)} ج.م/كجم؛ هذه مقارنة سعرية وليست حكمًا نهائيًا على الجودة.</small>:null}
     </div>)}
    </article>;
   })}
   {!companies.length?<div className="feed-source-notice"><strong>لا توجد شركات مسجلة بعد</strong><p>ابدأ بإضافة شركة من النموذج أعلاه. سيتم حفظ بياناتها مركزيًا وتظهر لكل مستخدمي الكتالوج.</p></div>:null}
  </div>
  <div className="feed-brand-gaps"><h3>نواقص العليقة الحالية</h3><div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العنصر</th><th>المطلوب</th><th>الموجود</th><th>الحالة</th><th>الخامات التي ينقصها التحليل</th></tr></thead><tbody>{formulaGaps.map(r=><tr key={r.key}><td>{r.label}</td><td>{r.target}{r.max!==undefined?'–'+r.max:''} {r.unit}</td><td>{r.actual===null?'غير محسوب':r.actual.toFixed(4)}</td><td>{r.status==='ok'?'محقق':r.status==='low'?'ناقص':r.status==='high'?'أعلى من الحد':'بيانات غير كافية'}</td><td>{r.missingIngredients.join('، ')||'—'}</td></tr>)}</tbody></table></div></div>
  <div className="feed-brand-optimization"><div><h3>تقليل التكلفة دون الإخلال بالاحتياجات</h3><p>يشغّل المحرك تحسين العليقة مع قيود المرحلة وحدود الإضافة والبيانات الموثقة. لن نعتمد منتجًا أو بديلًا عند غياب قيمة غذائية أساسية.</p></div><button className="feed-optimize-btn" onClick={onOptimize}>إعادة التحسين مع كل الاحتياجات</button></div>
  <p className="feed-reference-note">آخر تحميل للكتالوج: {lastLoaded?new Date(lastLoaded).toLocaleString('ar-EG'):'—'} · الأسعار الأقدم من {FRESH_DAYS} يومًا لا تدخل في اختيار أفضل سعر. المقارنة لا تستبدل تحليل العلف المعملي أو تقييم الأداء الفعلي (FCR).</p>
 </section>;
};
