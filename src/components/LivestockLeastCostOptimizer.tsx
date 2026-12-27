import React,{useState} from 'react';
import type {LivestockFeedIngredient,LivestockSpeciesId} from '../data/livestockData';
import {optimizeLivestockLeastCost,type LivestockLeastCostResult} from '../utils/livestockEngine';
const panel:React.CSSProperties={border:'1px solid var(--border)',borderRadius:14,padding:16,marginTop:16,background:'var(--bg-elevated)'};
const field:React.CSSProperties={width:'100%',minWidth:0,padding:8,border:'1px solid var(--border)',borderRadius:8,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
const number=(value:string):number|undefined=>value.trim()===''?undefined:Number(value);
export const LivestockLeastCostOptimizer:React.FC<{ingredients:LivestockFeedIngredient[];speciesId:LivestockSpeciesId}> = ({ingredients,speciesId})=>{
 const [batchKg,setBatchKg]=useState('1000');
 const [cp,setCp]=useState('');const [me,setMe]=useState('');const [ndfMin,setNdfMin]=useState('');const [ndfMax,setNdfMax]=useState('');const [ca,setCa]=useState('');const [p,setP]=useState('');
 const [adfMin,setAdfMin]=useState('');const [adfMax,setAdfMax]=useState('');const [starchMin,setStarchMin]=useState('');const [starchMax,setStarchMax]=useState('');const [eeMax,setEeMax]=useState('');
 const [bounds,setBounds]=useState<Record<string,{minPct:string;maxPct:string}>>({});
 const [result,setResult]=useState<LivestockLeastCostResult|null>(null);
 const run=()=>{
  const inclusionBounds=Object.fromEntries(ingredients.map(item=>[item.id,{minPct:number(bounds[item.id]?.minPct??'')??0,maxPct:number(bounds[item.id]?.maxPct??'')??100}]));
  setResult(optimizeLivestockLeastCost(ingredients,Number(batchKg),{
   minCrudeProteinPctDM:number(cp),minMeMcalKgDM:number(me),minNdfPctDM:number(ndfMin),maxNdfPctDM:number(ndfMax),
   minCalciumPctDM:number(ca),minPhosphorusPctDM:number(p),minAdfPctDM:number(adfMin),maxAdfPctDM:number(adfMax),minStarchPctDM:number(starchMin),maxStarchPctDM:number(starchMax),maxEtherExtractPctDM:number(eeMax),inclusionBounds
  },speciesId));
 };
 const updateBound=(id:string,key:'minPct'|'maxPct',value:string)=>setBounds(old=>({...old,[id]:{minPct:old[id]?.minPct??'',maxPct:old[id]?.maxPct??'', [key]:value}}));
 const name=speciesId==='buffalo'?'الجاموس':speciesId==='cattle'?'الأبقار':speciesId==='sheep'?'الأغنام':speciesId==='goat'?'الماعز':'الإبل';
 return <article style={panel}>
  <h3>محسّن أقل تكلفة لتركيب العليقة</h3>
  <p>يبحث عن أقل تكلفة رياضيًا للخلطة المختارة ({name}) مع احترام القيود التي تدخلها. لا يملأ الاحتياجات تلقائيًا ولا يخترع قيمًا؛ أدخل الحدود من مرجع مناسب لنوع الحيوان ومرحلته، وبنفس أساس المادة الجافة.</p>
  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:9}}>
   <label>حجم الخلطة كجم<input type='number' min='0.01' step='0.1' style={field} value={batchKg} onChange={e=>setBatchKg(e.target.value)}/></label>
   <label>أقل CP % من DM<input type='number' min='0' step='0.1' style={field} value={cp} onChange={e=>setCp(e.target.value)} placeholder='اختياري'/></label>
   <label>أقل ME Mcal/kg DM<input type='number' min='0' step='0.01' style={field} value={me} onChange={e=>setMe(e.target.value)} placeholder='مطلوب'/></label>
   <label>أقل NDF % من DM<input type='number' min='0' step='0.1' style={field} value={ndfMin} onChange={e=>setNdfMin(e.target.value)} placeholder='اختياري'/></label>
   <label>أعلى NDF % من DM<input type='number' min='0' step='0.1' style={field} value={ndfMax} onChange={e=>setNdfMax(e.target.value)} placeholder='اختياري'/></label>
   <label>أقل Ca % من DM<input type='number' min='0' step='0.01' style={field} value={ca} onChange={e=>setCa(e.target.value)} placeholder='اختياري'/></label>
   <label>أقل P % من DM<input type='number' min='0' step='0.01' style={field} value={p} onChange={e=>setP(e.target.value)} placeholder='اختياري'/></label>
   <label>أقل ADF % من DM<input type='number' min='0' step='0.1' style={field} value={adfMin} onChange={e=>setAdfMin(e.target.value)} placeholder='اختياري'/></label>
   <label>أعلى ADF % من DM<input type='number' min='0' step='0.1' style={field} value={adfMax} onChange={e=>setAdfMax(e.target.value)} placeholder='اختياري'/></label>
   <label>أقل النشا % من DM<input type='number' min='0' step='0.1' style={field} value={starchMin} onChange={e=>setStarchMin(e.target.value)} placeholder='اختياري'/></label>
   <label>أعلى النشا % من DM<input type='number' min='0' step='0.1' style={field} value={starchMax} onChange={e=>setStarchMax(e.target.value)} placeholder='اختياري'/></label>
   <label>أعلى الدهن الخام EE % من DM<input type='number' min='0' step='0.1' style={field} value={eeMax} onChange={e=>setEeMax(e.target.value)} placeholder='اختياري'/></label>
  </div>
  <h4 style={{marginTop:16}}>حدود استخدام الخامات</h4>
  {ingredients.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right',padding:7}}>الخامة</th><th style={{padding:7}}>السعر ج.م/كجم</th><th style={{padding:7}}>أقل إدراج %</th><th style={{padding:7}}>أعلى إدراج %</th></tr></thead><tbody>{ingredients.map(item=><tr key={item.id}><td style={{padding:7}}>{item.name}</td><td style={{padding:7,textAlign:'center'}}>{item.priceEgpPerKg??'غير مسعر'}</td><td style={{padding:7}}><input aria-label={'أقل إدراج '+item.name} type='number' min='0' max='100' step='0.1' style={field} value={bounds[item.id]?.minPct??''} onChange={e=>updateBound(item.id,'minPct',e.target.value)} placeholder='0'/></td><td style={{padding:7}}><input aria-label={'أعلى إدراج '+item.name} type='number' min='0' max='100' step='0.1' style={field} value={bounds[item.id]?.maxPct??''} onChange={e=>updateBound(item.id,'maxPct',e.target.value)} placeholder='100'/></td></tr>)}</tbody></table></div>:<p>أضف خامات إلى مكتبة التغذية أولًا.</p>}
  <button type='button' onClick={run} disabled={!ingredients.length||!me.trim()||!batchKg.trim()} style={{marginTop:12,border:0,borderRadius:8,padding:'10px 14px',background:'var(--primary)',color:'#fff',fontFamily:'inherit',fontWeight:700,cursor:'pointer'}}>احسب أقل تكلفة</button>
  {result&&<div role='status' style={{marginTop:14,borderTop:'1px solid var(--border)',paddingTop:12}}>
   <b>{result.status==='optimal'?'تم إيجاد حل أمثل رياضيًا':result.status==='infeasible'?'القيود غير قابلة للتحقيق':'لم يتم اعتماد تركيبة'}</b>
   <p>{result.message}</p>
   {result.status==='optimal'&&<><p>تكلفة الخلطة: <b>{result.costEgp?.toFixed(2)} ج.م</b> · تكلفة الكيلوجرام: <b>{result.costPerKg?.toFixed(4)} ج.م</b></p><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right',padding:7}}>الخامة</th><th style={{padding:7}}>كجم</th><th style={{padding:7}}>% من الخلطة</th></tr></thead><tbody>{result.lines.map(line=><tr key={line.ingredientId}><td style={{padding:7}}>{ingredients.find(x=>x.id===line.ingredientId)?.name??line.ingredientId}</td><td style={{padding:7,textAlign:'center'}}>{line.kg.toFixed(3)}</td><td style={{padding:7,textAlign:'center'}}>{line.inclusionPct.toFixed(3)}%</td></tr>)}</tbody></table></div></>}
   {result.details.length>0&&<ul>{result.details.map((detail,i)=><li key={i}>{detail}</li>)}</ul>}
  </div>}
  <p style={{fontSize:13,color:'var(--text-muted)',marginTop:12}}>يمكن الآن إضافة قيود CP وME وNDF وADF والنشا والدهن الخام EE والكالسيوم والفوسفور. لا تتوفر بيانات ADF/النشا/EE لكل خامة؛ عند تفعيل قيد دون تحليل لهذه العناصر ستُمنع الخامات الناقصة من الدخول في التحسين. المحسّن لا يضمن توازن SID/RDP/RUP أو الفيتامينات والعناصر النادرة والألياف الفعالة أو حدود السموم ومضادات التغذية. أي خامة لا تتوفر لها البيانات المطلوبة تمنع التحسين بدل افتراض قيمة لها. راجع التركيبة مع مختص قبل الاستخدام.</p>
 </article>;
};
