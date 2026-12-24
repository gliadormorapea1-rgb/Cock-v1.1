import React,{useMemo,useState} from 'react';
import {calculateLivestockRation} from '../utils/livestockEngine';
import {LIVESTOCK_REQUIREMENT_PROFILES} from '../data/livestockRequirementsData';
import type {LivestockSpeciesId} from '../data/livestockData';
type RationResult=ReturnType<typeof calculateLivestockRation>;
const panel:React.CSSProperties={border:'1px solid var(--border)',borderRadius:14,padding:16,marginTop:16,background:'var(--bg-subtle)'};
const field:React.CSSProperties={width:'100%',maxWidth:340,padding:9,border:'1px solid var(--border)',borderRadius:8,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
const range=(value:number|string|undefined):[number,number]|null=>{
 if(typeof value==='number'&&Number.isFinite(value))return [value,value];
 if(typeof value!=='string')return null;
 const parts=value.replace(/–|—/g,'-').split('-').map(x=>Number(x.trim()));
 return parts.length===2&&parts.every(Number.isFinite)?[parts[0],parts[1]]:null;
};
export const LivestockRationReferenceCheck:React.FC<{speciesId:LivestockSpeciesId;ration:RationResult}> = ({speciesId,ration})=>{
 const profiles=LIVESTOCK_REQUIREMENT_PROFILES.filter(p=>p.id.startsWith('dairy-'));
 const [profileId,setProfileId]=useState('dairy-early-lactation');
 const [dailyAsFed,setDailyAsFed]=useState('');
 const profile=profiles.find(p=>p.id===profileId)??profiles[0];
 const metrics=useMemo(()=>({
  dmi:profile.metrics.find(m=>m.key==='dmi')?.value,
  cp:profile.metrics.find(m=>m.key==='cp')?.value,
  ndf:profile.metrics.find(m=>m.key==='ndf')?.value,
  ca:profile.metrics.find(m=>m.key==='ca')?.value,
  p:profile.metrics.find(m=>m.key==='p')?.value,
 }),[profile]);
 const asFed=Number(dailyAsFed);
 const valid=ration.isComplete&&Number.isFinite(asFed)&&asFed>0&&typeof ration.dryMatterPct==='number';
 const dmIntake=valid?asFed*ration.dryMatterPct!/100:null;
 const dailyCp=dmIntake!==null&&ration.crudeProteinPct!==null?dmIntake*ration.crudeProteinPct/100:null;
 const rows=[['CP % من DM',ration.crudeProteinPct,metrics.cp],['NDF % من DM',ration.ndfPct,metrics.ndf],['Ca % من DM',ration.calciumPct,metrics.ca],['P % من DM',ration.phosphorusPct,metrics.p]] as const;
 return <article style={panel}>
  <h3>مقارنة الخلطة بمرجع الأبقار الحلاب</h3>
  {speciesId!=='cattle'?<p>المقارنة الرقمية المتاحة هنا خاصة بملفات الأبقار الحلاب. لا نستخدم قيم الأبقار كبديل لاحتياجات الجاموس.</p>:<>
   <p>اختر مرحلة مرجعية ثم أدخل كمية العليقة اليومية كما تُقدّم لكل بقرة. المقارنة تفحص العناصر المتاحة في بيانات الخلطة فقط، ولا تثبت اكتمال الاحتياجات أو سلامة العليقة.</p>
   <label>المرحلة المرجعية<select style={field} value={profileId} onChange={e=>setProfileId(e.target.value)}>{profiles.map(p=><option key={p.id} value={p.id}>{p.stage}</option>)}</select></label>
   <label style={{display:'block',marginTop:10}}>كمية العليقة اليومية As-fed (كجم/بقرة/يوم)<input type='number' min='0.01' step='0.1' style={field} value={dailyAsFed} onChange={e=>setDailyAsFed(e.target.value)} placeholder='مثال: 30'/></label>
   {!ration.isComplete?<p style={{marginTop:10}}>أكمل نسب الإدراج إلى 100% وأدخل بيانات المادة الجافة والعناصر لكل خامة أولًا. لا تُجرى مقارنة ببيانات ناقصة.</p>:<>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8,marginTop:12}}>
     <div><small>المادة الجافة المقدرة يوميًا</small><b style={{display:'block'}}>{dmIntake===null?'—':dmIntake.toFixed(2)+' كجم DM'}</b></div>
     <div><small>البروتين الخام المقدر يوميًا</small><b style={{display:'block'}}>{dailyCp===null?'—':dailyCp.toFixed(2)+' كجم CP'}</b></div>
     <div><small>DMI للحيوان المرجعي</small><b style={{display:'block'}}>{metrics.dmi} كجم/يوم</b></div>
    </div>
    <div style={{overflowX:'auto',marginTop:12}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right',padding:7}}>العنصر</th><th style={{padding:7}}>في الخلطة</th><th style={{padding:7}}>المرجع</th><th style={{padding:7}}>الفرق</th></tr></thead><tbody>{rows.map(([label,actual,target])=>{const r=range(target);const diff=typeof actual==='number'&&r?(actual<r[0]?'أقل من المرجع':actual>r[1]?'أعلى من المرجع':'داخل النطاق المرجعي'):'غير قابل للمقارنة';return <tr key={label}><td style={{padding:7}}>{label}</td><td style={{padding:7,textAlign:'center'}}>{typeof actual==='number'?actual.toFixed(2):'غير متاح'}</td><td style={{padding:7,textAlign:'center'}}>{target??'غير متاح'}</td><td style={{padding:7,textAlign:'center'}}>{diff}</td></tr>;})}</tbody></table></div>
    {dmIntake!==null&&typeof metrics.dmi==='number'&&<p>مقارنة DMI: {dmIntake.toFixed(2)} مقابل {metrics.dmi} كجم/يوم للحيوان المرجعي؛ الفرق { (dmIntake-metrics.dmi).toFixed(2)} كجم DM/يوم.</p>}
   </>}
   <p><b>حدود المقارنة:</b> مرجع المرحلة لحيوان محدد وليس احتياجًا فرديًا. لا تقارن ME مع NEₗ، ولا تعتبر CP بديلًا عن MP أو RDP/RUP. لم تُضف بعد قيود الألياف الفعالة، الأحماض الأمينية، الفيتامينات، جودة العلف، حالة الجسم أو تحليل المختبر.</p>
   <a href={profile.sourceUrl} target='_blank' rel='noreferrer'>فتح المصدر العلمي للمرحلة</a>
  </>}
 </article>;
};
