import React,{useMemo,useState} from 'react';
import type {LivestockAnimal,LivestockEvent,LivestockEventType} from '../data/livestockData';
import {calculateExpectedDate,calculateExpensePerMilkUnit,calculateWeightChange,getUpcomingCalvingDates,getUpcomingHealthFollowUps,summarizeFinancials,summarizeMilkProduction} from '../utils/livestockOperationsEngine';

type OperationsTab='reproduction'|'health'|'production'|'economics';
type Props={tab:OperationsTab;animals:LivestockAnimal[];events:LivestockEvent[];speciesId:import('../data/livestockData').LivestockSpeciesId;onAddEvent:(event:LivestockEvent)=>void};
const panel:React.CSSProperties={border:'1px solid var(--border)',borderRadius:14,padding:16,background:'var(--bg-elevated)',marginBottom:16};
const field:React.CSSProperties={width:'100%',minWidth:0,padding:'9px 10px',border:'1px solid var(--border)',borderRadius:8,background:'var(--bg)',color:'var(--text)',fontFamily:'inherit'};
const primary:React.CSSProperties={border:0,borderRadius:8,padding:'9px 14px',background:'var(--primary)',color:'#fff',fontFamily:'inherit',fontWeight:700,cursor:'pointer'};
const today=()=>new Date().toISOString().slice(0,10);
const id=()=>globalThis.crypto?.randomUUID?.()??('op-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7));
const money=(value:number)=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2}).format(value);
const dateOffset=(days:number)=>{const d=new Date();d.setDate(d.getDate()-days);return d.toISOString().slice(0,10);};

export const LivestockOperationsPanel:React.FC<Props>=({tab,animals,events,speciesId,onAddEvent})=>{
 const [animalId,setAnimalId]=useState('');
 const [date,setDate]=useState(today());
 const [kind,setKind]=useState(tab==='reproduction'?'شبق':tab==='health'?'تحصين':tab==='production'?'milk':'expense');
 const [details,setDetails]=useState('');
 const [gestationDays,setGestationDays]=useState('');
 const [followUpDate,setFollowUpDate]=useState('');
 const [quantity,setQuantity]=useState('');
 const [amount,setAmount]=useState('');
 const [unit,setUnit]=useState(tab==='production'?'لتر':'');
 const [period,setPeriod]=useState('30');
 const animal=animals.find(a=>a.id===animalId);
 const fromDate=useMemo(()=>dateOffset(Number(period)),[period]);
 const milk=useMemo(()=>summarizeMilkProduction(events,fromDate),[events,fromDate]);
 const finance=useMemo(()=>summarizeFinancials(events,fromDate,today()),[events,fromDate]);
 const followUps=useMemo(()=>getUpcomingHealthFollowUps(events,today()),[events]);
 const calvingDates=useMemo(()=>getUpcomingCalvingDates(events,today()),[events]);
 const expensePerMilk=useMemo(()=>calculateExpensePerMilkUnit(events,fromDate,today()),[events,fromDate]);
 const weightRows=useMemo(()=>animals.map(a=>({animal:a,change:calculateWeightChange(events,a.id)})).filter(x=>x.change),[animals,events]);
 const expectedDate=tab==='reproduction'&&kind==='تلقيح'&&gestationDays!==''?calculateExpectedDate(date,Number(gestationDays)):null;
 const add=(type:LivestockEventType,title:string,extra:string,qty:number|null=null,unitValue='',amountValue:number|null=null)=>{
  onAddEvent({id:id(),animalId:animal?.id??'',animalTag:animal?.tag??'القطيع العام',speciesId:animal?.speciesId??speciesId,type,date,title,details:[details.trim(),extra].filter(Boolean).join('\n'),quantity:qty,unit:unitValue,amount:amountValue,createdAt:new Date().toISOString()});
  setDetails('');setQuantity('');setAmount('');setFollowUpDate('');
 };
 const submit=(e:React.FormEvent)=>{
  e.preventDefault();
  if(tab==='reproduction'){
   if(!kind||!date)return;
   const due=kind==='تلقيح'&&expectedDate?'موعد الولادة التقديري: '+expectedDate+(gestationDays?' (مدة حمل أدخلها المستخدم: '+gestationDays+' يوم)':''):'';
   add('reproduction',kind,due);
   return;
  }
  if(tab==='health'){
   if(!kind||!date)return;
   const follow=followUpDate?'موعد المتابعة: '+followUpDate:'';
   add('health',kind,follow);
   return;
  }
  if(tab==='production'){
   const value=Number(quantity);
   if(quantity===''||!Number.isFinite(value)||value<=0)return;
   const type=kind==='weight'?'weight':'milk';
   add(type,type==='weight'?'تسجيل وزن':'إنتاج لبن','',value,unit|| (type==='weight'?'كجم':'لتر'));
   return;
  }
  const value=Number(amount);
  if(amount===''||!Number.isFinite(value)||value<0)return;
  const type:LivestockEventType=kind==='sale'?'sale':'expense';
  add(type,details.trim()|| (type==='sale'?'إيراد / بيع':'مصروف'),'',quantity===''?null:Number(quantity),unit,value);
 };
 const headings={reproduction:'سجل تناسل منظم',health:'سجل الصحة والتحصين والمتابعة',production:'مؤشرات الإنتاج والأداء',economics:'ملخص الإيرادات والمصروفات'};
 return <article style={panel}>
  <h3>{headings[tab]}</h3>
  {tab==='reproduction'&&<>
   <p>سجّل الشبق والتلقيح وفحص الحمل والولادة والإجهاض والفطام لكل حيوان. تاريخ الولادة المتوقع لا يُحسب إلا بعد إدخال مدة الحمل التي تعتمدها أنت أو الطبيب البيطري؛ لا توجد مدة مفترضة داخل الأداة.</p>
   <form onSubmit={submit} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
    <label>الحيوان<select style={field} value={animalId} onChange={e=>setAnimalId(e.target.value)}><option value=''>القطيع العام</option>{animals.map(a=><option key={a.id} value={a.id}>{a.tag} · {a.speciesId==='buffalo'?'جاموس':'أبقار'}</option>)}</select></label>
    <label>نوع الحدث<select style={field} value={kind} onChange={e=>setKind(e.target.value)}>{['شبق','تلقيح','فحص حمل','ولادة','إجهاض','فطام'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label>تاريخ الحدث<input required type='date' style={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
    {kind==='تلقيح'&&<label>مدة الحمل المعتمدة بالأيام<input type='number' min='1' max='400' style={field} value={gestationDays} onChange={e=>setGestationDays(e.target.value)} placeholder='أدخلها من مرجعك'/></label>}
    <label style={{gridColumn:'1/-1'}}>ملاحظات / رقم التلقيح / نتيجة الفحص<textarea style={field} rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>
    <div style={{gridColumn:'1/-1'}}>{expectedDate?<p>موعد الولادة التقديري: <b>{expectedDate}</b> — تقدير حسابي مبني على المدة التي أدخلتها وليس تشخيصًا للحمل.</p>:null}<button style={primary}>حفظ الحدث التناسلي</button></div>
   </form>
   <div style={{marginTop:14}}><b>مواعيد الولادة التقديرية المسجلة</b>{calvingDates.length?<ul>{calvingDates.map(x=><li key={x.id}>{x.expectedDate} — {x.animalTag}</li>)}</ul>:<p>لا توجد مواعيد ولادة تقديرية مستقبلية. تظهر المواعيد عند تسجيل تلقيح وإدخال مدة الحمل.</p>}</div>
  </>}
  {tab==='health'&&<>
   <p>سجّل التحصين أو الفحص أو العلاج، وأدخل موعد المتابعة حسب تعليمات الطبيب والبرنامج البيطري المحلي. لا يفرض النظام جدول جرعات أو جرعات دوائية غير موثقة.</p>
   <form onSubmit={submit} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
    <label>الحيوان<select style={field} value={animalId} onChange={e=>setAnimalId(e.target.value)}><option value=''>القطيع العام</option>{animals.map(a=><option key={a.id} value={a.id}>{a.tag}</option>)}</select></label>
    <label>نوع الإجراء<select style={field} value={kind} onChange={e=>setKind(e.target.value)}>{['تحصين','فحص بيطري','علاج','اشتباه مرضي','متابعة بعد العلاج'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label>تاريخ الإجراء<input required type='date' style={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>موعد المتابعة / الجرعة التالية<input type='date' style={field} value={followUpDate} onChange={e=>setFollowUpDate(e.target.value)}/></label>
    <label style={{gridColumn:'1/-1'}}>اسم اللقاح / العلاج، رقم التشغيلة، الطبيب، التشخيص وملاحظات<textarea style={field} rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>
    <div style={{gridColumn:'1/-1'}}><button style={primary}>حفظ السجل الصحي</button></div>
   </form>
   <div style={{marginTop:16}}><b>مواعيد المتابعة المسجلة</b>{followUps.length?<ul>{followUps.map(x=><li key={x.id}>{x.followUpDate} — {x.animalTag}: {x.title}</li>)}</ul>:<p>لا توجد مواعيد متابعة مستقبلية مسجلة.</p>}</div>
   <small>المواعيد تُحفظ في بيانات المتصفح؛ لا ترسل إشعارات خارج الموقع. راجع الطبيب والجهة البيطرية المختصة لتحديد برنامج التحصين وفترات السحب.</small>
  </>}
  {tab==='production'&&<>
   <p>سجّل اللبن أو الوزن الدوري. تُحسب المؤشرات من السجلات المدخلة فقط؛ لا تُستنتج إنتاجية غير مسجلة.</p>
   <div style={{display:'flex',gap:10,alignItems:'end',flexWrap:'wrap',marginBottom:12}}><label>الفترة<select style={field} value={period} onChange={e=>setPeriod(e.target.value)}><option value='7'>آخر 7 أيام</option><option value='30'>آخر 30 يومًا</option><option value='90'>آخر 90 يومًا</option></select></label><div>إجمالي اللبن: <b>{milk.total===null?'وحدات مختلفة':money(milk.total)+' '+(milk.totalsByUnit[0]?.unit??'')}</b></div><div>عدد السجلات: <b>{milk.records}</b></div><div>متوسط السجل: <b>{milk.averagePerRecord===null?'—':money(milk.averagePerRecord)}</b></div></div>
   {milk.totalsByUnit.length>1&&<p>الإجماليات مفصولة حسب الوحدة حتى لا نجمع اللترات بالكيلوجرام: {milk.totalsByUnit.map(x=>x.unit+': '+money(x.total)).join(' · ')}</p>}
   <form onSubmit={submit} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
    <label>الحيوان<select style={field} value={animalId} onChange={e=>setAnimalId(e.target.value)}><option value=''>القطيع العام</option>{animals.map(a=><option key={a.id} value={a.id}>{a.tag}</option>)}</select></label>
    <label>نوع القياس<select style={field} value={kind} onChange={e=>{setKind(e.target.value);setUnit(e.target.value==='weight'?'كجم':'لتر');}}><option value='milk'>لبن</option><option value='weight'>وزن الجسم</option></select></label>
    <label>التاريخ<input type='date' required style={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>الكمية<input type='number' required min='0.01' step='0.01' style={field} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <label>الوحدة<input style={field} value={unit} onChange={e=>setUnit(e.target.value)}/></label>
    <label style={{gridColumn:'1/-1'}}>ملاحظات<textarea style={field} rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>
    <div style={{gridColumn:'1/-1'}}><button style={primary}>حفظ قياس الإنتاج</button></div>
   </form>
   {weightRows.length>0&&<div style={{marginTop:14}}><b>تغير الوزن بين آخر قياسين</b><ul>{weightRows.map(x=><li key={x.animal.id}>{x.animal.tag}: {money(x.change!.change)} كجم خلال {x.change!.days} يومًا ({money(x.change!.kgPerDay)} كجم/يوم).</li>)}</ul></div>}
  </>}
  {tab==='economics'&&<>
   <p>الملخص المالي يجمع السجلات المسجلة خلال الفترة المحددة. أدخل كل مصروف أو إيراد في يوم حدوثه، ولا تخلط الكميات بالأسعار.</p>
   <label>الفترة<select style={{...field,maxWidth:220}} value={period} onChange={e=>setPeriod(e.target.value)}><option value='30'>آخر 30 يومًا</option><option value='90'>آخر 90 يومًا</option><option value='365'>آخر سنة</option></select></label>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10,margin:'12px 0'}}>{[['الإيرادات',finance.incomeEgp],['المصروفات',finance.expensesEgp],['صافي النتيجة',finance.netEgp]].map(([label,value])=><div key={String(label)} style={{border:'1px solid var(--border)',borderRadius:10,padding:12}}><small>{label}</small><div style={{fontSize:21,fontWeight:800}}>{money(Number(value))} ج.م</div></div>)}</div>
   <p>عدد عمليات البيع: {finance.incomeCount} · عدد المصروفات: {finance.expenseCount}. صافي النتيجة هنا = الإيرادات المسجلة − المصروفات المسجلة، وليس صافي ربح محاسبي شاملًا ما لم تُسجّل جميع التكاليف.</p>
   <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12,marginTop:14}}>
    <section style={{border:'1px solid var(--border)',borderRadius:10,padding:12}}><b>النتيجة حسب الحيوان / القطيع</b>{finance.byAnimal.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:13,borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right'}}>الحيوان</th><th>إيراد</th><th>مصروف</th><th>صافي</th></tr></thead><tbody>{finance.byAnimal.map(row=><tr key={row.label}><td>{row.label}</td><td>{money(row.incomeEgp)}</td><td>{money(row.expensesEgp)}</td><td>{money(row.netEgp)}</td></tr>)}</tbody></table></div>:<p>لا توجد عمليات مالية.</p>}</section>
    <section style={{border:'1px solid var(--border)',borderRadius:10,padding:12}}><b>تفصيل المصروفات والإيرادات حسب البند</b>{finance.byCategory.length?<div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:13,borderCollapse:'collapse'}}><thead><tr><th style={{textAlign:'right'}}>البند</th><th>إيراد</th><th>مصروف</th><th>صافي</th></tr></thead><tbody>{finance.byCategory.map(row=><tr key={row.label}><td>{row.label}</td><td>{money(row.incomeEgp)}</td><td>{money(row.expensesEgp)}</td><td>{money(row.netEgp)}</td></tr>)}</tbody></table></div>:<p>لا توجد عمليات مالية.</p>}</section>
   </div>
   <small>التصنيف آلي من وصف السجل. لا يشمل التقرير الإهلاك أو تكلفة رأس المال أو المخزون أو المستحقات ما لم تُسجّل.</small>
   <p>المصروفات المسجلة لكل وحدة لبن: <b>{expensePerMilk===null?'غير متاح (سجّل اللبن بوحدة موحدة وجميع المصروفات)':money(expensePerMilk)+' ج.م / '+(milk.totalsByUnit[0]?.unit??'وحدة')}</b>. هذا مؤشر تشغيلي تقريبي وليس تكلفة إنتاج محاسبية كاملة.</p>
   <form onSubmit={submit} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
    <label>الحيوان (اختياري)<select style={field} value={animalId} onChange={e=>setAnimalId(e.target.value)}><option value=''>القطيع العام</option>{animals.map(a=><option key={a.id} value={a.id}>{a.tag}</option>)}</select></label>
    <label>نوع العملية<select style={field} value={kind} onChange={e=>setKind(e.target.value)}><option value='expense'>مصروف</option><option value='sale'>إيراد / بيع</option></select></label>
    <label>التاريخ<input type='date' required style={field} value={date} onChange={e=>setDate(e.target.value)}/></label>
    <label>القيمة بالجنيه<input type='number' required min='0' step='0.01' style={field} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    <label>الكمية (اختياري)<input type='number' min='0' step='0.01' style={field} value={quantity} onChange={e=>setQuantity(e.target.value)}/></label>
    <label>وحدة الكمية<input style={field} value={unit} onChange={e=>setUnit(e.target.value)}/></label>
    <label style={{gridColumn:'1/-1'}}>البند / الوصف<textarea required style={field} rows={2} value={details} onChange={e=>setDetails(e.target.value)} placeholder='مثال: شراء علف، بيع لبن، بيع حيوان'/></label>
    <div style={{gridColumn:'1/-1'}}><button style={primary}>حفظ العملية المالية</button></div>
   </form>
  </>}
 </article>;
};
