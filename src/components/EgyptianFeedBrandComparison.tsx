import React,{useEffect,useMemo,useState} from 'react';
import type {FormulaAnalysis} from '../utils/feedFormulationEngine';
import type {Requirement,NutrientKey} from '../data/feedFormulationData';

type BrandProduct={id:string;company:string;product:string;phase:string;price:number;priceDate:string;source:string;ingredientsText:string;values:Partial<Record<NutrientKey,number>>};
const STORAGE_KEY='cock-egyptian-feed-brand-products-v1';
const BRAND_SOURCES=[
 {name:'أعلاف الوادي – Wadi Group',url:'https://www.wadigroup.com/'},
 {name:'الدقهلية للدواجن',url:'https://dakahliapoultry.com/ar'},
 {name:'Five Star Feed Mills',url:'https://www.fivestar.com.eg/feeds/products.php'},
 {name:'دلتا مصر للأعلاف',url:'https://deltamasrgroup.com/ar/home-ar/'},
 {name:'مجموعة سامي عايد',url:'https://samyayedgroup.com/'},
 {name:'القائد للأعلاف',url:'https://alqaed.net/whoWe'},
 {name:'الإيمان للأعلاف',url:'https://alemanfoundation.com/about'},
 {name:'الأهرام للدواجن / Cairo 3A',url:'https://pyramidpoultry.com/ar-about.html'},
 {name:'العادل للأعلاف',url:'https://aladel-feed.com/'},
 {name:'الدكتور سيد زكريا للأعلاف',url:'https://www.doctorsayedzakaria.com/ar/من-نحن/'},
];
const fields:{key:NutrientKey;label:string;unit:string}[]=[
 {key:'amen_kcal_kg',label:'AMEn',unit:'kcal/kg'},
 {key:'me_kcal_kg',label:'ME',unit:'kcal/kg'},
 {key:'cp_pct',label:'بروتين خام',unit:'%'},
 {key:'total_lysine_pct',label:'لايسين كلي',unit:'%'},
 {key:'total_methionine_pct',label:'ميثيونين كلي',unit:'%'},
 {key:'total_methionine_cystine_pct',label:'ميثيونين + سيستين كلي',unit:'%'},
 {key:'total_threonine_pct',label:'ثريونين كلي',unit:'%'},
 {key:'sid_lysine_pct',label:'لايسين SID',unit:'%'},
 {key:'digestible_lysine_pct',label:'لايسين مهضوم',unit:'%'},
 {key:'sid_methionine_cystine_pct',label:'ميثيونين + سيستين SID',unit:'%'},
 {key:'digestible_methionine_cystine_pct',label:'ميثيونين + سيستين مهضوم',unit:'%'},
 {key:'digestible_methionine_pct',label:'ميثيونين مهضوم',unit:'%'},
 {key:'sid_threonine_pct',label:'ثريونين SID',unit:'%'},
 {key:'digestible_threonine_pct',label:'ثريونين مهضوم',unit:'%'},
 {key:'digestible_valine_pct',label:'فالين مهضوم',unit:'%'},
 {key:'digestible_isoleucine_pct',label:'أيزوليوسين مهضوم',unit:'%'},
 {key:'digestible_arginine_pct',label:'أرجينين مهضوم',unit:'%'},
 {key:'digestible_tryptophan_pct',label:'تريبتوفان مهضوم',unit:'%'},
 {key:'digestible_leucine_pct',label:'ليوسين مهضوم',unit:'%'},
 {key:'ca_pct',label:'كالسيوم',unit:'%'},
 {key:'p_available_pct',label:'فوسفور متاح',unit:'%'},
 {key:'na_pct',label:'صوديوم',unit:'%'},
 {key:'cf_pct',label:'ألياف خام',unit:'%'},
 {key:'ee_pct',label:'دهن خام',unit:'%'},
 {key:'ash_pct',label:'رماد',unit:'%'},
 {key:'dm_pct',label:'مادة جافة',unit:'%'},
];
const blankValues=()=>Object.fromEntries(fields.map(x=>[x.key,''])) as Record<NutrientKey,string>;
const PUBLIC_PRODUCTS=[
 {company:'دلتا مصر للأعلاف – Delta Pro',product:'بادي دلتا برو',phase:'بادئ',cp:23,source:'https://deltamasrgroup.com/ar/home-ar/'},
 {company:'دلتا مصر للأعلاف – Delta Pro',product:'نامي دلتا برو',phase:'نامي',cp:21,source:'https://deltamasrgroup.com/ar/home-ar/'},
 {company:'دلتا مصر للأعلاف – Delta Pro',product:'ناهي دلتا برو',phase:'ناهي',cp:19,source:'https://deltamasrgroup.com/ar/home-ar/'},
 {company:'الدقهلية للدواجن',product:'بادئ سوبر محبب',phase:'بادئ',cp:24,source:'https://dakahliapoultry.com/ar'},
];
const phaseKey=(value:string)=>/starter|باد[ئىي]/i.test(value)?'starter':/grower|نام[ىي]/i.test(value)?'grower':/finisher|ناهي/i.test(value)?'finisher':value.toLowerCase();
export const EgyptianFeedBrandComparison:React.FC<{analysis:FormulaAnalysis;requirements:Requirement[];phaseLabel:string;formulaName:string;onOptimize:()=>void}> = ({analysis,requirements,phaseLabel,formulaName,onOptimize})=>{
 const [products,setProducts]=useState<BrandProduct[]>([]);
 const [company,setCompany]=useState('');
 const [product,setProduct]=useState('');
 const [phase,setPhase]=useState(phaseLabel);
 const [price,setPrice]=useState('');
 const [priceDate,setPriceDate]=useState(new Date().toISOString().slice(0,10));
 const [source,setSource]=useState('');
 const [ingredientsText,setIngredientsText]=useState('');
 const [values,setValues]=useState<Record<NutrientKey,string>>(blankValues);
 const [showForm,setShowForm]=useState(false);
 useEffect(()=>{try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))setProducts(parsed);}}catch{}},[]);
 useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(products));}catch{}},[products]);
 const currentDeficits=useMemo(()=>requirements.filter(r=>r.kind==='minimum'||r.kind==='range').map(r=>{const actual=analysis.nutrients[r.key]?.value??null;const short=actual===null?null:r.value-actual;const high=actual!==null&&r.max!==undefined?actual-r.max:null;return {...r,actual,short,high,status:actual===null?'missing':short!==null&&short>0.0001?'low':high!==null&&high>0.0001?'high':'ok'};}),[requirements,analysis]);
 const requiredForPhase=requirements.filter(r=>r.kind==='minimum'||r.kind==='range');
 const bestValueProduct=products.filter(p=>phaseKey(p.phase)===phaseKey(phaseLabel)&&requiredForPhase.every(r=>{const v=p.values[r.key];return v!==undefined&&v>=r.value-0.0001&&(r.max===undefined||v<=r.max+0.0001);})).sort((a,b)=>a.price-b.price)[0]??null;
 const add=()=>{
  const p=Number(price);if(!company.trim()||!product.trim()||!Number.isFinite(p)||p<=0||!source.trim()){return;}
  const numeric:Partial<Record<NutrientKey,number>>={};
  fields.forEach(f=>{const raw=values[f.key];if(raw!==''&&Number.isFinite(Number(raw)))numeric[f.key]=Number(raw);});
  setProducts(old=>[{id:globalThis.crypto?.randomUUID?.()||String(Date.now()),company:company.trim(),product:product.trim(),phase,price:p,priceDate,source:source.trim(),ingredientsText:ingredientsText.trim(),values:numeric},...old]);
  setCompany('');setProduct('');setPrice('');setSource('');setIngredientsText('');setValues(blankValues());setShowForm(false);
 };
 const remove=(id:string)=>setProducts(old=>old.filter(x=>x.id!==id));
 return <section className="feed-panel feed-brand-compare">
  <div className="feed-panel-heading"><div><h2>مقارنة عليقتك بالأعلاف التجارية المصرية</h2><p>أدخل بيانات بطاقة العلف أو شهادة التحليل وسعر الطن لنفس المرحلة؛ المقارنة لا تفترض تركيبات أو أسعارًا غير موثقة.</p></div><button className="feed-secondary-btn" onClick={()=>setShowForm(x=>!x)}>{showForm?'إغلاق':'إضافة منتج شركة'}</button></div>
  <div className="feed-brand-summary"><div><span>عليقتك الحالية</span><strong>{analysis.costPerKg===null?'التكلفة غير مكتملة':analysis.costPerKg.toFixed(2)+' ج.م/كجم'}</strong><small>{formulaName} · {phaseLabel}</small></div><div><span>نقاط النقص أو عدم اكتمال البيانات</span><strong>{currentDeficits.filter(x=>x.status!=='ok').length}</strong><small>من {currentDeficits.length} قيدًا غذائيًا</small></div><div><span>منتجات شركات مسجلة</span><strong>{products.length}</strong><small>بيانات مدخلة يدويًا وموثقة بالمصدر</small></div></div>
  <div className="feed-brand-best"><strong>أفضل قيمة بين المنتجات المسجلة المطابقة لكل الاحتياجات:</strong> {bestValueProduct?bestValueProduct.company+' — '+bestValueProduct.product+' · '+bestValueProduct.price.toLocaleString('en')+' ج.م/طن':'لا يمكن تحديد فائز بعد؛ أضف بيانات كاملة لمنتج من نفس المرحلة، ولن نعتبر البيانات الناقصة مطابقة.'}</div>
  {showForm?<div className="feed-brand-entry">
   <div className="feed-settings-grid">
    <label>اسم الشركة<input list="egypt-feed-brand-options" value={company} onChange={e=>setCompany(e.target.value)} placeholder="اختر أو اكتب اسم الشركة"/><datalist id="egypt-feed-brand-options">{BRAND_SOURCES.map(b=><option key={b.name} value={b.name}/>)}</datalist></label>
    <label>اسم المنتج / الكود<input value={product} onChange={e=>setProduct(e.target.value)} placeholder="مثال: بادئ 23%"/></label>
    <label>المرحلة<select value={phase} onChange={e=>setPhase(e.target.value)}><option>{phaseLabel}</option><option>بادئ</option><option>نامي</option><option>ناهي</option></select></label>
    <label>السعر ج.م/طن<input type="number" min="1" value={price} onChange={e=>setPrice(e.target.value)} placeholder="سعر عرض الشركة"/></label>
    <label>تاريخ السعر<input type="date" value={priceDate} onChange={e=>setPriceDate(e.target.value)}/></label>
    <label>مصدر البيانات / رابط البطاقة<input value={source} onChange={e=>setSource(e.target.value)} placeholder="رابط رسمي أو رقم شهادة التحليل / COA"/></label>
    <label className="feed-brand-ingredients-field">المكونات المعلنة على البطاقة (من غير نسب غير منشورة)<textarea rows={2} value={ingredientsText} onChange={e=>setIngredientsText(e.target.value)} placeholder="مثال: ذرة صفراء، كسب فول صويا، زيت نباتي..."/></label>
   </div>
   <h3>الضمانات الغذائية المنشورة على البطاقة</h3><div className="feed-settings-grid">{fields.map(f=><label key={f.key}>{f.label} ({f.unit})<input type="number" step="any" value={values[f.key]||''} onChange={e=>setValues(old=>({...old,[f.key]:e.target.value}))}/></label>)}</div>
   <p className="feed-warning">اكتب القيم بنفس أساس البطاقة (as-fed أو DM) وسجّل المصدر. لا تدخل الأحماض الأمينية الكلية في حقول SID، ولا تعتبر قيمة غير منشورة صفرًا. أسماء الشركات هنا دليل بحث فقط، وليست ترتيب جودة أو توصية شراء.</p>
   <button className="feed-primary-btn" onClick={add} disabled={!company.trim()||!product.trim()||!(Number(price)>0)||!source.trim()}>حفظ بيانات المنتج للمقارنة</button>
  </div>:null}
  <div className="feed-brand-directory"><h3>شركات ومصانع أعلاف مصرية للبحث والمقارنة</h3><p>قائمة تعريفية بمصادر الشركات التي تنشر نشاط تصنيع الأعلاف؛ لا تعني أنها مرتبة حسب الجودة. المنتجات أدناه أُضيفت فقط بالضمانات المنشورة رسميًا، والسعر وباقي العناصر غير المنشورة يظلان فارغين.</p><div>{BRAND_SOURCES.map(b=><a key={b.name} href={b.url} target="_blank" rel="noreferrer">{b.name}</a>)}</div><h4>منتجات منشورة يمكن بدء المقارنة منها</h4><div className="feed-brand-public-products">{PUBLIC_PRODUCTS.map(p=><button type="button" key={p.product} onClick={()=>{setCompany(p.company);setProduct(p.product);setPhase(p.phase);setValues({...blankValues(),cp_pct:String(p.cp)});setSource(p.source);setIngredientsText('');setPrice('');setShowForm(true);}}><strong>{p.company}</strong><span>{p.product} · {p.cp}% بروتين</span><small>أضف سعر العرض وباقي بيانات البطاقة</small></button>)}</div></div>
  {products.length===0?<div className="feed-source-notice"><strong>قاعدة الشركات جاهزة للإضافة</strong><p>لم تُدخل بعد بطاقات منتجات شركات الأعلاف. أضف اسم الشركة والمرحلة والسعر والضمانات من كيس العلف أو النشرة الفنية أو COA؛ بعدها ستظهر مقارنة فعلية بدل ترتيب شركات بناءً على بيانات تخمينية.</p></div>:<div className="feed-brand-products">{products.map(p=>{
   const priceKg=p.price/1000;const priceDiff=analysis.costPerKg===null?null:analysis.costPerKg-priceKg;
   const required=requirements.filter(r=>r.kind==='minimum'||r.kind==='range');
   const missing=required.filter(r=>p.values[r.key]===undefined);
   const failed=required.filter(r=>{const v=p.values[r.key];return v!==undefined&&(v<r.value-0.0001||(r.max!==undefined&&v>r.max+0.0001));});
   const meets=missing.length===0&&failed.length===0;
   return <article key={p.id}><div className="feed-brand-product-head"><div><strong>{p.company} — {p.product}</strong><small>{p.phase} · {p.price.toLocaleString('en')} ج.م/طن · {p.priceDate}</small></div><button className="feed-danger-text" onClick={()=>remove(p.id)}>حذف</button></div>
    <p className="feed-reference-note">المصدر: {p.source.startsWith('https://')||p.source.startsWith('http://')?<a href={p.source} target="_blank" rel="noreferrer">{p.source}</a>:p.source}</p>
    {p.ingredientsText?<p className="feed-brand-ingredient-list"><b>المكونات المعلنة:</b> {p.ingredientsText}</p>:null}
    <div className="feed-brand-values">{fields.filter(f=>p.values[f.key]!==undefined).map(f=>{const our=analysis.nutrients[f.key]?.value??null;const delta=our===null?null:(p.values[f.key] as number)-our;return <span key={f.key}>{f.label}: الشركة <b>{p.values[f.key]} {f.unit}</b> · عليقتك <b>{our===null?'غير محسوب':our+' '+f.unit}</b>{delta===null?'':' · الفرق '+(delta>0?'+':'')+delta.toFixed(3)}</span>;})}</div>
    <p><b>{meets?'محقق لكل القيود الغذائية المسجلة':missing.length?'المقارنة غير مكتملة: بيانات '+missing.length+' عنصر ناقصة':'لا يحقق '+failed.length+' من القيود المسجلة'}</b>{failed.length?' · العناصر غير المطابقة: '+failed.map(x=>x.label).join('، '):''}</p>
    <p>{priceDiff===null?'أدخل أسعار جميع خامات عليقتك لاستكمال مقارنة السعر.':priceDiff>0.001?'عليقتك أغلى بحوالي '+priceDiff.toFixed(2)+' ج.م/كجم من سعر هذا المنتج.':priceDiff< -0.001?'عليقتك أقل تكلفة بحوالي '+Math.abs(priceDiff).toFixed(2)+' ج.م/كجم.':'التكلفة متقاربة.'}</p>
    <small>تنبيه: سعر العلف التجاري يقارن بسعر الكيلو فقط؛ لا تحسم الأفضلية قبل مقارنة العناصر الغذائية المتاحة، التحويل الغذائي، جودة التصنيع، الضمانات وشروط التسليم.</small>
   </article>;
  })}</div>}
  <div className="feed-brand-gaps"><h3>إيه الناقص أو الزائد في عليقتك؟</h3><div className="feed-table-wrap"><table className="feed-table"><thead><tr><th>العنصر</th><th>المطلوب</th><th>الموجود</th><th>الحالة</th><th>البيانات الناقصة</th></tr></thead><tbody>{currentDeficits.map(r=><tr key={r.key}><td>{r.label}</td><td>{r.value}{r.max!==undefined?'–'+r.max:''} {r.unit}</td><td>{r.actual===null?'غير محسوب':r.actual.toFixed(4)}</td><td>{r.status==='ok'?'محقق':r.status==='low'?'ناقص':r.status==='high'?'أعلى من الحد':'بيانات غير كافية'}</td><td>{analysis.nutrients[r.key]?.missingIngredients.join('، ')||'—'}</td></tr>)}</tbody></table></div></div>
  <div className="feed-brand-optimization"><div><h3>تقليل التكلفة مع الحفاظ على الجودة</h3><p>سيعيد المحرك تركيب العليقة بأقل تكلفة مع فرض جميع الاحتياجات الغذائية المسجلة للمرحلة (وليس القيود المختارة فقط)، وحدود الإضافة، والأسعار، والبيانات الموثقة. إذا نقصت بيانات عنصر أساسي سيتوقف بدل خفض الجودة.</p></div><button className="feed-optimize-btn" onClick={onOptimize}>إعادة التحسين مع كل الاحتياجات</button></div>
  <p className="feed-reference-note">المقارنة العادلة تحتاج نفس السلالة والمرحلة ونفس أساس التحليل. لا نعلن منتجًا «أفضل قيمة» إلا إذا اكتملت بيانات القيود الغذائية المطلوبة وكان مطابقًا لها؛ ثم نقارن تكلفة الكيلو. بيانات بطاقة المنتج تحفظ في هذا المتصفح فقط حاليًا.</p>
 </section>;
};
