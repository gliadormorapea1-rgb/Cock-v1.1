import React,{useState} from 'react';
import {calculateBuffaloDairyRequirements,type BuffaloDairyRequirementResponse} from '../utils/livestockRequirementsEngine';
const panel:React.CSSProperties={background:'var(--bg-elevated)',border:'1px solid var(--border)',borderRadius:16,padding:18,marginBottom:16};
const field:React.CSSProperties={width:'100%',padding:10,border:'1px solid var(--border)',borderRadius:8,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
export const BuffaloDairyCalculator:React.FC=()=>{
 const [weight,setWeight]=useState('');
 const [fcm,setFcm]=useState('');
 const [result,setResult]=useState<BuffaloDairyRequirementResponse|null>(null);
 const calculate=()=>setResult(calculateBuffaloDairyRequirements({bodyWeightKg:Number(weight),fatCorrectedMilk4PctKgDay:Number(fcm)}));
 return <article style={panel}>
  <h3>حاسبة احتياجات الجاموس الحلاب – مرجع ICAR-CCARI</h3>
  <p>تحسب متطلبات الصيانة حسب الوزن، ثم تضيف متطلبات إنتاج اللبن المصحح إلى 4% دهن (4% FCM). المرجع المنشور يغطي وزن 450–600 كجم فقط.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:10,margin:'12px 0'}}>
   <label>وزن الجاموسة الحي (كجم)<input type='number' min='450' max='600' step='0.1' style={field} value={weight} onChange={e=>setWeight(e.target.value)} placeholder='مثال: 500'/></label>
   <label>إنتاج 4% FCM (كجم/يوم)<input type='number' min='0' step='0.1' style={field} value={fcm} onChange={e=>setFcm(e.target.value)} placeholder='أدخل القيمة المصححة'/></label>
  </div>
  <button type='button' onClick={calculate} disabled={!weight.trim()||!fcm.trim()} style={{border:0,borderRadius:8,padding:'10px 14px',background:'var(--primary)',color:'#fff',fontFamily:'inherit',fontWeight:700,cursor:'pointer'}}>احسب احتياجات الجاموس</button>
  {result?.status==='unavailable'&&<p role='alert' style={{marginTop:12}}>{result.reason} نطاق الوزن المدعوم: {result.supportedBodyWeightKg[0]}–{result.supportedBodyWeightKg[1]} كجم.</p>}
  {result?.status==='calculated'&&<div role='status' style={{marginTop:14}}>
   <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right',padding:7}}>العنصر</th><th style={{padding:7}}>الصيانة</th><th style={{padding:7}}>إنتاج اللبن</th><th style={{padding:7}}>الإجمالي اليومي</th></tr></thead><tbody>
    {([['ME (Mcal/day)','meMcalDay'],['TDN (kg/day)','tdnKgDay'],['CP (g/day)','crudeProteinGDay'],['Ca (g/day)','calciumGDay'],['P (g/day)','phosphorusGDay']] as const).map(([label,key])=><tr key={key}><td style={{padding:7}}>{label}</td><td style={{padding:7,textAlign:'center'}}>{result.maintenance[key].toFixed(2)}</td><td style={{padding:7,textAlign:'center'}}>{result.milkProduction[key].toFixed(2)}</td><td style={{padding:7,textAlign:'center'}}><b>{result.total[key].toFixed(2)}</b></td></tr>)}
   </tbody></table></div>
   <p><b>الطريقة:</b> {result.method}</p><p><b>حدود التطبيق:</b> {result.limitations}</p><a href={result.sourceUrl} target='_blank' rel='noreferrer'>فتح مرجع ICAR-CCARI</a>
  </div>}
 </article>;
};
