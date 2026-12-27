import React,{useMemo,useState} from 'react';
import {estimateFlockFeed,getPhaseAgeBounds,type FeedCurveSex} from '../data/feedConsumptionData';

type FeedOption={id:string;name:string;category:string;source?:string;sourceUrl?:string;note?:string};
type Props={mode:'poultry'|'livestock';feeds:FeedOption[];onAdvanced:()=>void};
const box:React.CSSProperties={background:'var(--bg-elevated)',border:'1px solid var(--border)',borderRadius:16,padding:18,marginBottom:16};
const input:React.CSSProperties={width:'100%',padding:'10px',border:'1px solid var(--border)',borderRadius:9,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
export const FarmerFeedMode:React.FC<Props>=({mode,feeds,onAdvanced})=>{
 const [species,setSpecies]=useState(mode==='poultry'?'broiler':'cattle');
 const [breed,setBreed]=useState('ross_2_3_5kg');
 const [age,setAge]=useState('1');
 const [days,setDays]=useState('7');
 const [count,setCount]=useState('1000');
 const [weight,setWeight]=useState('250');
 const [goal,setGoal]=useState('fattening');
 const [sex,setSex]=useState<FeedCurveSex>('as_hatched');
 const [mortality,setMortality]=useState('0');
 const [waste,setWaste]=useState('3');
 const [selected,setSelected]=useState<string[]>([]);
 const [prices,setPrices]=useState<Record<string,string>>({});
 const [submitted,setSubmitted]=useState(false);
 const poultryBounds=useMemo(()=>mode==='poultry'?getPhaseAgeBounds(ageNumberToPhase(Number(age)),undefined,56):null,[mode,age]);
 const phase=Number(age)<=10?'starter':Number(age)<=24?'grower':'finisher';
 const phaseStart=phase==='starter'?0:phase==='grower'?10:24;
 const phaseEnd=phase==='starter'?10:phase==='grower'?24:56;
 const validPoultryAge=Number(age)>=phaseStart&&Number(age)<phaseEnd;
 const flock=mode==='poultry'&&validPoultryAge?estimateFlockFeed({profileId:breed,sex,currentAgeDays:Math.max(0,Number(age)-1),daysToFeed:Math.min(Math.max(1,Number(days)||1),phaseEnd-Number(age)+1),liveBirds:Math.max(0,Number(count)||0),expectedMortalityPct:Math.max(0,Math.min(100,Number(mortality)||0)),wastePct:Math.max(0,Math.min(100,Number(waste)||0)),phaseStartAgeDay:phaseStart,phaseEndAgeDay:phaseEnd}):null;
 const toggleFeed=(id:string)=>setSelected(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
 const submit=()=>setSubmitted(true);
 return <section style={box} dir="rtl">
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
   <div><span style={{fontSize:12,color:'var(--primary)',fontWeight:800}}>وضع المزارع البسيط</span><h2 style={{margin:'6px 0'}}>خلّينا نجهز بيانات العليقة</h2><p style={{margin:0,color:'var(--text-muted)'}}>اكتب المعلومات اللي تعرفها فقط. القيم الغذائية المرجعية يجيبها الموقع من مكتبته.</p></div>
   <button type="button" onClick={onAdvanced} style={{padding:'9px 13px',borderRadius:9,border:'1px solid var(--border)',background:'var(--bg-subtle)',color:'var(--text)',fontFamily:'inherit',fontWeight:700,cursor:'pointer'}}>الوضع المتقدم</button>
  </div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:12,marginTop:16}}>
   {mode==='poultry'?<>
    <label>نوع التربية<select style={input} value={species} onChange={e=>setSpecies(e.target.value)}><option value="broiler">بداري تسمين</option></select></label>
    <label>السلالة / دليل الاحتياجات<select style={input} value={breed} onChange={e=>setBreed(e.target.value)}><option value="ross_2_3_5kg">Ross 308</option><option value="indian_river_2_3_5kg">Indian River</option><option value="arbor_acres_2_3_5kg">Arbor Acres</option><option value="cobb500_medium_large">Cobb 500</option><option value="hubbard_efficiency_plus_2_2_3">Hubbard Efficiency Plus</option></select></label>
    <label>عمر الطيور الحالي (يوم)<input style={input} type="number" min="1" max="56" value={age} onChange={e=>setAge(e.target.value)}/></label>
    <label>عدد الطيور الحية<input style={input} type="number" min="1" value={count} onChange={e=>setCount(e.target.value)}/></label>
    <label>عدد أيام التغذية<input style={input} type="number" min="1" max="56" value={days} onChange={e=>setDays(e.target.value)}/></label>
    <label>نوع القطيع<select style={input} value={sex} onChange={e=>setSex(e.target.value as FeedCurveSex)}><option value="as_hatched">مختلط</option><option value="male">ذكور</option><option value="female">إناث</option></select></label>
    <label>نفوق متوقع %<input style={input} type="number" min="0" max="100" value={mortality} onChange={e=>setMortality(e.target.value)}/></label>
    <label>هدر العلف %<input style={input} type="number" min="0" max="30" value={waste} onChange={e=>setWaste(e.target.value)}/></label>
   </>:<>
    <label>نوع الحيوان<select style={input} value={species} onChange={e=>setSpecies(e.target.value)}><option value="cattle">أبقار</option><option value="buffalo">جاموس</option><option value="sheep">أغنام</option><option value="goat">ماعز</option></select></label>
    <label>الغرض الإنتاجي<select style={input} value={goal} onChange={e=>setGoal(e.target.value)}><option value="fattening">تسمين</option><option value="dairy">إنتاج لبن</option><option value="maintenance">حفظ وصيانة</option><option value="growth">نمو وتربية</option></select></label>
    <label>متوسط الوزن الحي (كجم)<input style={input} type="number" min="1" value={weight} onChange={e=>setWeight(e.target.value)}/></label>
    <label>عدد الحيوانات<input style={input} type="number" min="1" value={count} onChange={e=>setCount(e.target.value)}/></label>
    <label>العمر التقريبي (شهر)<input style={input} type="number" min="0" value={age} onChange={e=>setAge(e.target.value)}/></label>
   </>}
  </div>
  <div style={{marginTop:18}}>
   <h3 style={{marginBottom:6}}>الخامات الموجودة عندك</h3><p style={{marginTop:0,color:'var(--text-muted)',fontSize:13}}>اختار الاسم اللي تعرفه. فرّق بين الحبوب والنخالة والتبن والسيلاج؛ مش كلهم نفس الخامة.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:8}}>
    {feeds.map(f=><label key={f.id} style={{display:'flex',gap:9,alignItems:'flex-start',padding:10,border:'1px solid var(--border)',borderRadius:10,background:selected.includes(f.id)?'var(--bg-subtle)':'transparent'}}>
     <input type="checkbox" checked={selected.includes(f.id)} onChange={()=>toggleFeed(f.id)} style={{marginTop:4}}/>
     <span style={{flex:1}}><b>{f.name}</b><small style={{display:'block',color:'var(--text-muted)'}}>{f.category}</small></span>
     <input aria-label={'سعر '+f.name+' جنيه للكيلو'} type="number" min="0" step=".01" placeholder="السعر ج.م/كجم" value={prices[f.id]||''} onChange={e=>setPrices(old=>({...old,[f.id]:e.target.value}))} style={{...input,width:112,padding:7}}/>
    </label>)}
   </div>
  </div>
  <div style={{marginTop:16,display:'flex',gap:8,flexWrap:'wrap'}}>
   <button type="button" onClick={submit} style={{padding:'11px 16px',border:0,borderRadius:9,background:'var(--primary)',color:'#fff',fontFamily:'inherit',fontWeight:800,cursor:'pointer'}}>راجع بياناتي</button>
   <button type="button" onClick={()=>{setSelected([]);setPrices({});setSubmitted(false);}} style={{padding:'11px 16px',border:'1px solid var(--border)',borderRadius:9,background:'transparent',color:'var(--text)',fontFamily:'inherit',cursor:'pointer'}}>مسح الاختيارات</button>
  </div>
  {submitted&&<div style={{marginTop:16,padding:14,borderRadius:12,border:'1px solid var(--border)'}}>
   <h3 style={{marginTop:0}}>ملخص بيانات المزرعة</h3>
   {mode==='poultry'?<>
    {!validPoultryAge?<p style={{color:'var(--danger,#b45309)'}}>العمر لا يطابق مرحلة التغذية المختارة تلقائيًا أو خارج نطاق المنحنى؛ راجع العمر قبل الحساب.</p>:<><p>المرحلة حسب العمر: <b>{phase}</b>. عدد الطيور: <b>{Number(count)||0}</b>.</p>{flock&&<p>احتياج العلف التقديري للفترة المحددة: <b>{flock.totalKg.toFixed(1)} كجم</b> شامل الهدر، وفق منحنى الاستهلاك المرجعي. هذا تقدير لكمية العلف وليس تركيبة غذائية.</p>}</>}
   </>:<><p>النوع: <b>{species==='cattle'?'أبقار':species==='buffalo'?'جاموس':species==='sheep'?'أغنام':'ماعز'}</b> · الغرض: <b>{goal==='fattening'?'تسمين':goal==='dairy'?'إنتاج لبن':goal==='maintenance'?'صيانة':'نمو'}</b> · الوزن: <b>{Number(weight)||0} كجم</b>.</p><p>لم يتم تحويل الوزن وحده إلى كمية علف يومية؛ يلزم نموذج احتياج واستهلاك موثق لهذا النوع والمرحلة. سيعرض الموقع القيم المرجعية المتاحة فقط، ولن ينقل احتياجات الأبقار إلى الجاموس أو العكس.</p></>}
   <p>الخامات المختارة: <b>{selected.length?feeds.filter(f=>selected.includes(f.id)).map(f=>f.name).join('، '):'لم تختر خامات بعد'}</b>.</p>
   {selected.some(id=>!prices[id]||Number(prices[id])<=0)&&<p style={{color:'var(--text-muted)'}}>بعض الأسعار غير مدخلة؛ يمكن متابعة مراجعة الخامات، لكن التكلفة لن تكون مكتملة.</p>}
   <p style={{fontSize:12,color:'var(--text-muted)'}}>القيم الغذائية في المكتبة متوسطات منشورة وليست تحليلًا للدفعة الموجودة عندك. اختيار الخامات والأسعار وحده لا يكفي لإعلان عليقة متوازنة.</p>
   {feeds.filter(f=>selected.includes(f.id)).map(f=><div key={f.id} style={{padding:'8px 0',borderTop:'1px solid var(--border)'}}><b>{f.name}</b><small style={{display:'block',color:'var(--text-muted)'}}>{f.source||'المصدر غير محدد'} {f.sourceUrl?'· '+f.sourceUrl:''}</small>{f.note&&<small style={{display:'block'}}>{f.note}</small>}</div>)}
   <button type="button" onClick={onAdvanced} style={{marginTop:10,padding:'10px 14px',border:0,borderRadius:9,background:'var(--primary)',color:'#fff',fontFamily:'inherit',fontWeight:800,cursor:'pointer'}}>الانتقال للحساب التفصيلي</button>
  </div>}
 </section>;
};
function ageNumberToPhase(age:number):string{return age<=10?'starter':age<=24?'grower':'finisher';}
