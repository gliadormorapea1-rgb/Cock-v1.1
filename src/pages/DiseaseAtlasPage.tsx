import React,{useMemo,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {Search,Image as ImageIcon,Microscope,ShieldCheck,Filter,ArrowRight,BookOpen,AlertTriangle} from 'lucide-react';

type Domain='poultry'|'livestock';
type Disease={id:string;name:string;en:string;group:string;species:string;summary:string;tags:string[];status:'seed'|'review'};
const poultry:Disease[]=[
{id:'newcastle',name:'مرض النيوكاسل',en:'Newcastle disease',group:'فيروسي',species:'الدجاج',summary:'مرض فيروسي قد تظهر معه علامات تنفسية وعصبية وهضمية بدرجات متفاوتة.',tags:['تنفسي','عصبي','إسهال'],status:'seed'},
{id:'avian-influenza',name:'إنفلونزا الطيور',en:'Avian influenza',group:'فيروسي',species:'الدجاج والطيور',summary:'مرض فيروسي مهم وبائيًا؛ لا يعتمد تأكيده على الصورة أو الأعراض وحدها.',tags:['تنفسي','نزف','وذمة','نفوق'],status:'seed'},
{id:'ib',name:'التهاب الشعب الهوائية المعدي',en:'Infectious bronchitis',group:'فيروسي',species:'الدجاج',summary:'عدوى تنفسية قد ترتبط بتغيرات كلوية أو تناسلية حسب العترة والعمر.',tags:['تنفسي','كلوي','تناسلي'],status:'seed'},
{id:'gumboro',name:'مرض الجمبورو',en:'Infectious bursal disease',group:'فيروسي',species:'الدجاج',summary:'يؤثر أساسًا في جراب فابريشيوس وقد يسبب تثبيطًا مناعيًا.',tags:['جراب فابريشيوس','مناعي','نزف عضلي'],status:'seed'},
{id:'coccidiosis',name:'الكوكسيديا',en:'Coccidiosis',group:'طفيلي',species:'الدجاج',summary:'تختلف الآفات باختلاف نوع الإيميريا وموقعها؛ قد تظهر آفات معوية أو أعورية.',tags:['أمعاء','أعور','دم'],status:'seed'},
{id:'mycoplasmosis',name:'الميكوبلازما التنفسية',en:'Mycoplasmosis',group:'بكتيري',species:'الدجاج',summary:'قد تسبب التهابًا تنفسيًا مزمنًا وتتداخل مع عدوى أخرى.',tags:['تنفسي','أكياس هوائية'],status:'seed'},
{id:'colibacillosis',name:'عدوى الإشريكية القولونية',en:'Colibacillosis',group:'بكتيري',species:'الدجاج',summary:'قد ترتبط بالتهاب الأكياس الهوائية والتهاب التامور أو محيط الكبد.',tags:['أكياس هوائية','فبرين','كبد','قلب'],status:'seed'},
{id:'clostridiosis',name:'التهاب الأمعاء النخري',en:'Necrotic enteritis',group:'بكتيري',species:'الدجاج',summary:'مرض معوي قد تظهر معه لويحات أو غشاء نخري على مخاطية الأمعاء.',tags:['أمعاء','نخر'],status:'seed'},
];
const livestock:Disease[]=[
{id:'mastitis',name:'التهاب الضرع',en:'Mastitis',group:'التهاب/عدوى',species:'الأبقار والجاموس',summary:'تقييم الضرع والحليب والحالة العامة مع ضرورة الفحص والاختبارات المناسبة.',tags:['ضرع','حليب','تورم'],status:'seed'},
{id:'ketosis',name:'الكيتوزيس',en:'Ketosis',group:'أيضي',species:'الأبقار والجاموس',summary:'اضطراب أيضي يرتبط غالبًا ببداية موسم الحليب ويحتاج تقييمًا أيضيًا.',tags:['أيضي','إنتاج اللبن','شهية'],status:'seed'},
{id:'milk-fever',name:'حمى اللبن',en:'Hypocalcemia',group:'أيضي',species:'الأبقار والجاموس',summary:'نقص كالسيوم الدم حول الولادة؛ التشخيص يعتمد على التاريخ والفحص وقياس الكالسيوم.',tags:['ولادة','كالسيوم','عصبي'],status:'seed'},
{id:'bloat',name:'النفاخ',en:'Rumen tympany',group:'هضمي',species:'الأبقار والجاموس',summary:'تمدّد الكرش بالغاز؛ حالة قد تكون طارئة وتتطلب تقييمًا سريعًا.',tags:['كرش','هضمي','طارئ'],status:'seed'},
{id:'pneumonia',name:'المعقّد التنفسي',en:'Bovine respiratory disease',group:'تنفسي',species:'الأبقار والجاموس',summary:'مجموعة أسباب وعوامل متداخلة؛ لا يصح اختزالها في مسبب واحد.',tags:['رئة','تنفسي','حمى'],status:'seed'},
{id:'lumpy-skin',name:'الجلد العقدي',en:'Lumpy skin disease',group:'فيروسي',species:'الأبقار',summary:'مرض فيروسي يتميز بعقيدات جلدية وقد تصاحبه علامات جهازية.',tags:['جلد','عقد','حمى'],status:'seed'},
];
const mixed=[
{ id:'respiratory-complex',title:'حالة متعددة العلامات: الجهاز التنفسي',domain:'poultry',tags:['احتقان','التهاب أكياس هوائية','إفرازات'],note:'تُعرض للمقارنة بين النيوكاسل والإنفلونزا والميكوبلازما والإشريكية القولونية؛ العلامات لا تثبت أيًا منها.'},
{ id:'fibrinous-polyserositis',title:'حالة متعددة العلامات: ترسبات فبرينية',domain:'poultry',tags:['فبرين على الكبد','التهاب التامور','أكياس هوائية'],note:'مجموعة آفات قد تتوافق مع عدوى بكتيرية جهازية، ويجب مراجعة العمر والتاريخ والاختبارات.'},
{ id:'enteric-bloody',title:'حالة متعددة العلامات: آفات معوية ونزف',domain:'poultry',tags:['نزف أعوري','محتوى دموي','تلف مخاطي'],note:'للمقارنة بين أنواع الكوكسيديا وأسباب النزف المعوي الأخرى.'},
{ id:'periparturient',title:'حالة حول الولادة',domain:'livestock',tags:['ضعف','رقود','انخفاض شهية'],note:'للمقارنة بين نقص الكالسيوم والكيتوزيس ومضاعفات ما بعد الولادة.'},
];
export const DiseaseAtlasPage:React.FC=()=>{
 const {domain:routeDomain}=useParams<{domain?:string}>();
 const domain:Domain=routeDomain==='livestock'?'livestock':'poultry';
 const [query,setQuery]=useState('');
 const [group,setGroup]=useState('الكل');
 const [tab,setTab]=useState<'diseases'|'cases'>('diseases');
 const records=domain==='poultry'?poultry:livestock;
 const groups=['الكل',...Array.from(new Set(records.map(x=>x.group)))];
 const filtered=useMemo(()=>records.filter(x=>(group==='الكل'||x.group===group)&&[x.name,x.en,x.summary,...x.tags].join(' ').toLowerCase().includes(query.toLowerCase())),[records,group,query]);
 const cases=mixed.filter(x=>x.domain===domain);
 return <main className="page-container" dir="rtl" style={{maxWidth:1220,margin:'0 auto',padding:'24px 18px'}}>
  <Link to={domain==='poultry'?'/poultry':'/livestock'} style={{display:'inline-flex',gap:7,alignItems:'center',color:'var(--accent)',fontWeight:800,textDecoration:'none'}}><ArrowRight size={17}/> الرجوع للقسم</Link>
  <header style={{padding:'28px 24px',marginTop:16,borderRadius:22,background:'linear-gradient(125deg,#123b32,#176b57)',color:'#fff'}}>
   <div style={{display:'flex',alignItems:'center',gap:9,fontWeight:800,opacity:.85}}><Microscope size={19}/> COCK · ATLAS</div>
   <h1 style={{fontSize:'clamp(1.7rem,4vw,2.5rem)',margin:'12px 0 8px'}}>{domain==='poultry'?'أطلس أمراض وصور الدواجن':'أطلس أمراض وصور الإنتاج الحيواني'}</h1>
   <p style={{maxWidth:760,lineHeight:1.9,margin:0}}>موسوعة منظمة حسب المرض والعضو والآفة، مع مساحة للحالات المركبة التي تحتوي على أكثر من علامة أو آفة، لتسهيل المقارنة والتعلم دون اعتبار الصورة تشخيصًا نهائيًا.</p>
   <div style={{display:'flex',gap:9,flexWrap:'wrap',marginTop:18}}><span style={pill}>ملفات مرضية مستقلة</span><span style={pill}>بحث بالآفات والأعضاء</span><span style={pill}>تشخيص تفريقي متعدد</span></div>
  </header>
  <div style={{display:'flex',gap:8,margin:'22px 0 14px',flexWrap:'wrap'}}>
   <button onClick={()=>setTab('diseases')} style={tabStyle(tab==='diseases')}>الأمراض حسب التصنيف</button>
   <button onClick={()=>setTab('cases')} style={tabStyle(tab==='cases')}>حالات تجمع أكثر من مرض/آفة</button>
  </div>
  {tab==='diseases'?<>
   <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:16}}>
    <label style={{flex:'1 1 260px',display:'flex',alignItems:'center',gap:9,padding:'11px 13px',border:'1px solid var(--border)',borderRadius:12,background:'var(--bg-elevated)'}}><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث باسم المرض أو العضو أو الآفة..." style={{border:0,outline:0,background:'transparent',color:'var(--text)',width:'100%',fontFamily:'inherit'}}/></label>
    <label style={{display:'flex',alignItems:'center',gap:8,padding:'9px 12px',border:'1px solid var(--border)',borderRadius:12}}><Filter size={17}/><select value={group} onChange={e=>setGroup(e.target.value)} style={{border:0,background:'transparent',color:'var(--text)',fontFamily:'inherit'}}>{groups.map(g=><option key={g}>{g}</option>)}</select></label>
   </div>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,270px),1fr))',gap:14}}>
    {filtered.map(d=><article key={d.id} style={card}><div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'center'}}><span style={pill}>{d.group}</span><span style={{fontSize:11,color:'var(--text-muted)'}}>ملف تأسيسي · قيد التوثيق</span></div><h2 style={{fontSize:'1.15rem',margin:'14px 0 3px'}}>{d.name}</h2><div style={{fontSize:12,color:'var(--text-muted)'}}>{d.en} · {d.species}</div><p style={{lineHeight:1.8,fontSize:'.92rem'}}>{d.summary}</p><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{d.tags.map(t=><span key={t} style={tag}>{t}</span>)}</div><div style={{marginTop:15,paddingTop:12,borderTop:'1px solid var(--border)',display:'flex',gap:7,alignItems:'center',fontSize:12,color:'var(--text-muted)'}}><BookOpen size={15}/> سيشمل الملف: العلامات، الآفات، الصور، التفريق، الفحوصات والمراجع.</div></article>)}
   </div>
   {!filtered.length&&<p>لا توجد نتائج مطابقة.</p>}
  </>:<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,290px),1fr))',gap:14}}>
   {cases.map(c=><article key={c.id} style={card}><div style={{height:150,borderRadius:13,background:'linear-gradient(135deg,#e7eee9,#cbd9d0)',display:'grid',placeItems:'center',color:'#315b4d'}}><ImageIcon size={42}/></div><h2 style={{fontSize:'1.12rem'}}>{c.title}</h2><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{c.tags.map(t=><span key={t} style={tag}>{t}</span>)}</div><p style={{fontSize:'.9rem',lineHeight:1.8}}>{c.note}</p><div style={{display:'flex',gap:7,alignItems:'flex-start',fontSize:12,color:'var(--text-muted)'}}><AlertTriangle size={16}/> سجل حالة وصفي مبدئي؛ الصورة المرجعية والتحقق العلمي مطلوبان قبل اعتمادها كحالة موثقة.</div></article>)}
  </div>}
  <section style={{marginTop:24,padding:18,border:'1px solid var(--border)',borderRadius:16,background:'var(--bg-elevated)'}}><div style={{display:'flex',gap:9,alignItems:'center',fontWeight:900}}><ShieldCheck size={20}/> معيار اعتماد الصور</div><p style={{lineHeight:1.9,marginBottom:0}}>لن تُوسم أي صورة بأنها مؤكدة إلا بعد تسجيل المصدر وحقوق الاستخدام، والنوع والعمر والعضو والآفة، ومراجعة الوصف. الصور التي تجمع عدة آفات ستُربط بكل آفة على حدة، مع قائمة تشخيصات تفريقية ودرجة توثيق واضحة. لا تُستخدم الصور وحدها لتأكيد الأمراض الوبائية أو المعدية.</p></section>
 </main>;
};
const pill:React.CSSProperties={display:'inline-flex',alignItems:'center',padding:'5px 10px',borderRadius:999,background:'rgba(255,255,255,.13)',fontSize:12,fontWeight:800};
const tag:React.CSSProperties={padding:'5px 9px',borderRadius:8,background:'var(--bg-subtle)',border:'1px solid var(--border)',fontSize:12};
const card:React.CSSProperties={padding:17,borderRadius:16,border:'1px solid var(--border)',background:'var(--bg-elevated)'};
const tabStyle=(active:boolean):React.CSSProperties=>({border:active?'1px solid var(--accent)':'1px solid var(--border)',background:active?'var(--accent-soft)':'var(--bg-elevated)',color:'var(--text)',borderRadius:10,padding:'10px 14px',fontFamily:'inherit',fontWeight:800,cursor:'pointer'});
