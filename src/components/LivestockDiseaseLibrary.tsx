import React,{useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {LIVESTOCK_DISEASES,type LivestockDiseaseCategory} from '../data/livestockDiseasesData';
import {LIVESTOCK_SPECIES,type LivestockSpeciesId} from '../data/livestockData';
const ATLAS_ID_MAP:Record<string,string>={fmd:'foot-and-mouth',lsd:'lumpy-skin','mastitis-cattle':'mastitis','bovine-anaplasmosis':'anaplasmosis'};
const box:React.CSSProperties={border:'1px solid var(--border)',borderRadius:14,padding:16,background:'var(--bg-elevated)'};
const input:React.CSSProperties={width:'100%',minWidth:0,padding:'10px 11px',border:'1px solid var(--border)',borderRadius:9,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
const categories:{id:'all'|LivestockDiseaseCategory;label:string}[]=[{id:'all',label:'كل التصنيفات'},{id:'viral',label:'فيروسية'},{id:'bacterial_toxin',label:'بكتيرية/سموم'},{id:'metabolic',label:'أيضية'},{id:'parasitic',label:'طفيلية'},{id:'other',label:'أخرى'}];
const DISEASE_SPECIES=LIVESTOCK_SPECIES.filter(s=>s.id==='cattle'||s.id==='buffalo');
const urgencyLabel={emergency:'اشتباه طارئ',high:'يحتاج تدخلًا سريعًا',routine:'متابعة بيطرية'};
export const LivestockDiseaseLibrary:React.FC=()=>{
 const [species,setSpecies]=useState<'all'|LivestockSpeciesId>('all');
 const [category,setCategory]=useState<'all'|LivestockDiseaseCategory>('all');
 const [query,setQuery]=useState('');
 const [expanded,setExpanded]=useState<string|null>(null);
 const rows=useMemo(()=>LIVESTOCK_DISEASES.filter(d=>(species==='all'||d.speciesIds.includes(species))&&(category==='all'||d.category===category)&&((d.nameAr+' '+d.nameEn+' '+d.agent+' '+d.summary).toLowerCase().includes(query.toLowerCase()))),[species,category,query]);
 const speciesNames=(ids:LivestockSpeciesId[])=>ids.map(id=>LIVESTOCK_SPECIES.find(s=>s.id===id)?.name??id).join('، ');
 return <section style={{marginTop:22,paddingTop:20,borderTop:'1px solid var(--border)'}}>
  <div style={{marginBottom:14}}><h3>مكتبة الأمراض البيطرية</h3><p>مرجع تعليمي منظم حسب النوع والعامل المسبب والأعراض والتشخيص والوقاية. المحتوى لا يشخّص الحيوان ولا يستبدل الطبيب أو تعليمات الطب البيطري الرسمية.</p></div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10,marginBottom:14}}>
   <label>نوع الحيوان<select style={input} value={species} onChange={e=>{setSpecies(e.target.value as 'all'|LivestockSpeciesId);setExpanded(null);}}><option value="all">كل الأنواع</option>{DISEASE_SPECIES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>تصنيف المرض<select style={input} value={category} onChange={e=>{setCategory(e.target.value as 'all'|LivestockDiseaseCategory);setExpanded(null);}}>{categories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
   <label>ابحث عن مرض أو مسبب أو عرض<input style={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="مثال: حمى، إسهال، فيروس..."/></label>
  </div>
  <p style={{fontSize:13,color:'var(--text-muted)'}}>عدد النتائج: {rows.length} من {LIVESTOCK_DISEASES.length} مرض/اضطراب موثق في النسخة الحالية.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,330px),1fr))',gap:12}}>
   {rows.map(d=><article key={d.id} style={{...box,borderColor:d.urgency==='emergency'?'var(--warning,var(--border))':'var(--border)'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:8}}>
     <div><h4 style={{margin:'0 0 4px'}}>{d.nameAr}</h4><small>{d.nameEn}</small></div>
     <span style={{fontSize:11,padding:'5px 8px',borderRadius:20,background:'var(--bg-subtle)',whiteSpace:'nowrap'}}>{urgencyLabel[d.urgency]}</span>
    </div>
    <p style={{margin:'10px 0'}}>{d.summary}</p>
    <small><b>الأنواع:</b> {speciesNames(d.speciesIds)}</small>
    <p style={{margin:'8px 0',fontSize:13}}><b>المسبب:</b> {d.agent}</p>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
     <button type="button" style={{border:'1px solid var(--border)',borderRadius:9,padding:'8px 12px',background:'var(--bg-subtle)',color:'var(--text)',fontFamily:'inherit',fontWeight:700,cursor:'pointer'}} aria-expanded={expanded===d.id} onClick={()=>setExpanded(expanded===d.id?null:d.id)}>{expanded===d.id?'إخفاء التفاصيل':'عرض التفاصيل العلمية'}</button>
     <Link to={`/livestock/diseases/${ATLAS_ID_MAP[d.id]??d.id}`} style={{border:'1px solid var(--primary)',borderRadius:9,padding:'8px 12px',background:'var(--primary-soft)',color:'var(--primary)',textDecoration:'none',fontWeight:700,fontSize:13}}>عرض في الأطلس المصوّر</Link>
    </div>
    {expanded===d.id&&<div style={{marginTop:14,display:'grid',gap:12}}>
     {([
      ['العلامات الإكلينيكية',d.clinicalSigns],['الآفات والتغيرات التشريحية',d.lesions],['التشخيص والفحوص',d.diagnostics],['التشخيص التفريقي',d.differentials],['طرق الانتقال أو عوامل الحدوث',d.transmission],['الوقاية والسيطرة',d.prevention]
     ] as [string,string[]][]).map(([title,items])=><div key={title}><b>{title}</b><ul style={{margin:'6px 0',paddingRight:20}}>{items.map((item,i)=><li key={i}>{item}</li>)}</ul></div>)}
     <div><b>التحصين:</b><p>{d.vaccination}</p></div>
     <div><b>العدوى المشتركة مع الإنسان:</b><p>{d.zoonotic}</p></div>
     <div style={{padding:10,borderRadius:9,background:'var(--bg-subtle)'}}><b>حدود الاستخدام:</b><p>{d.limitations}</p></div>
     <div><b>المصادر العلمية:</b><ul style={{margin:'6px 0',paddingRight:20}}>{d.sourceLinks.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul></div>
    </div>}
   </article>)}
  </div>
  {!rows.length&&<p style={box}>لا توجد أمراض مطابقة للفلاتر الحالية.</p>}
  <aside style={{...box,marginTop:14}}>
   <b>تنبيه للحالات المشتبه بها:</b>
   <p>إذا ظهر نفوق مفاجئ، أو فقاعات بالفم/الأقدام، أو أعراض عصبية شديدة، أو انتشار سريع بين الحيوانات: اعزل الحيوان دون تعريض العاملين للخطر، أوقف نقل الحيوانات والأدوات، واتصل بالطبيب والوحدة البيطرية فورًا. لا تجمع عينات الأمراض شديدة العدوى بنفسك ولا تبدأ علاجًا عشوائيًا.</p>
  </aside>
 </section>;
};
