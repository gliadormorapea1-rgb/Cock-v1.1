import React,{useMemo,useState} from 'react';
import {calculateLivestockRation} from '../utils/livestockEngine';
import {LIVESTOCK_REQUIREMENT_PROFILES} from '../data/livestockRequirementsData';
import type {LivestockSpeciesId} from '../data/livestockData';
import {calculateBuffaloDairyRequirements,type BuffaloDairyRequirementResponse} from '../utils/livestockRequirementsEngine';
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
 const [buffaloWeight,setBuffaloWeight]=useState('500');
 const [buffaloFcm,setBuffaloFcm]=useState('');
 const [buffaloResult,setBuffaloResult]=useState<BuffaloDairyRequirementResponse|null>(null);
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
  <h3>مقارنة الخلطة بالاحتياجات المرجعية حسب النوع</h3>
  {speciesId==='buffalo'?<>
   <p>أدخل وزن الجاموس وإنتاج اللبن المصحح إلى 4% دهن (FCM)، وكمية العليقة اليومية كما تُقدّم. تُقارن الإمدادات الغذائية بمرجع ICAR-CCARI ضمن نطاق الوزن المنشور فقط.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:8}}>
    <label>وزن الجسم كجم<input type='number' style={field} value={buffaloWeight} onChange={e=>setBuffaloWeight(e.target.value)}/></label>
    <label>إنتاج 4% FCM كجم/يوم<input type='number' min='0' style={field} value={buffaloFcm} onChange={e=>setBuffaloFcm(e.target.value)}/></label>
   </div>
   <button type='button' style={{marginTop:8,padding:9}} onClick={()=>setBuffaloResult(calculateBuffaloDairyRequirements({bodyWeightKg:Number(buffaloWeight),fatCorrectedMilk4PctKgDay:Number(buffaloFcm)}))} disabled={!buffaloWeight.trim()||!buffaloFcm.trim()}>احسب احتياجات الجاموس المرجعية</button>
   <label style={{display:'block',marginTop:10}}>كمية العليقة اليومية As-fed كجم/رأس/يوم<input type='number' min='0.01' step='0.1' style={field} value={dailyAsFed} onChange={e=>setDailyAsFed(e.target.value)}/></label>
   {buffaloResult?.status==='unavailable'&&<p>{buffaloResult.reason}</p>}
   {buffaloResult?.status==='calculated'&&(!ration.isComplete||!valid)?<p>أكمل بيانات الخلطة، وأدخل كمية العليقة اليومية لحساب الإمداد الفعلي.</p>:null}
   {buffaloResult?.status==='calculated'&&valid&&dmIntake!==null&&<div style={{marginTop:12,overflowX:'auto'}}>
    <table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right',padding:7}}>العنصر</th><th style={{padding:7}}>الإمداد من العليقة</th><th style={{padding:7}}>الاحتياج المرجعي</th><th style={{padding:7}}>الفرق</th></tr></thead><tbody>
     {([['ME (Mcal/day)',typeof ration.meMcalKg==='number'?ration.meMcalKg*dmIntake:null,buffaloResult.total.meMcalDay],['CP (g/day)',typeof ration.crudeProteinPct==='number'?ration.crudeProteinPct*dmIntake*10:null,buffaloResult.total.crudeProteinGDay],['Ca (g/day)',typeof ration.calciumPct==='number'?ration.calciumPct*dmIntake*10:null,buffaloResult.total.calciumGDay],['P (g/day)',typeof ration.phosphorusPct==='number'?ration.phosphorusPct*dmIntake*10:null,buffaloResult.total.phosphorusGDay]] as const).map(([label,supply,need])=><tr key={label}><td style={{padding:7}}>{label}</td><td style={{padding:7,textAlign:'center'}}>{supply===null?'غير متاح':supply.toFixed(2)}</td><td style={{padding:7,textAlign:'center'}}>{need.toFixed(2)}</td><td style={{padding:7,textAlign:'center'}}>{supply===null?'—':(supply-need).toFixed(2)}</td></tr>)}
    </tbody></table>
    <p>المادة الجافة اليومية المحسوبة: {dmIntake.toFixed(2)} كجم. لا يوجد في قاعدة الخامات الحالية حقل TDN، لذلك لا تتم مقارنته.</p>
    <p><b>تنبيه:</b> هذا فحص إمداد أولي وليس صياغة عليقة متوازنة. مرجع ICAR-CCARI هندي وليس معيارًا مصريًا معتمدًا، ولا يغطي كل العناصر أو المراحل.</p>
    <a href='https://ccari.res.in/dss/buffalo.html' target='_blank' rel='noreferrer'>فتح مرجع ICAR-CCARI</a>
   </div>}
  </>:speciesId!=='cattle'?<p>لا توجد حاليًا قاعدة رقمية فردية موثقة لهذا النوع؛ لا ننقل إليه احتياجات الأبقار أو الجاموس.</p>:<>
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
