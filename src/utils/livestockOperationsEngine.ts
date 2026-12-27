import type { LivestockEvent } from '../data/livestockData';

export interface FinancialGroup {label:string;incomeEgp:number;expensesEgp:number;netEgp:number;records:number}
export interface FinancialSummary {
  incomeEgp:number;
  expensesEgp:number;
  netEgp:number;
  incomeCount:number;
  expenseCount:number;
  byAnimal:FinancialGroup[];
  byCategory:FinancialGroup[];
}

export function calculateExpectedDate(serviceDate:string,gestationDays:number):string|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)||!Number.isInteger(gestationDays)||gestationDays<1||gestationDays>400)return null;
  const date=new Date(serviceDate+'T12:00:00Z');
  if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==serviceDate)return null;
  date.setUTCDate(date.getUTCDate()+gestationDays);
  return date.toISOString().slice(0,10);
}

export function summarizeMilkProduction(events:LivestockEvent[],fromDate:string):{total:number|null;records:number;animalCount:number;averagePerRecord:number|null;totalsByUnit:Array<{unit:string;total:number;records:number}>} {
  const rows=events.filter(e=>e.type==='milk'&&e.date>=fromDate&&typeof e.quantity==='number'&&Number.isFinite(e.quantity)&&e.quantity>=0);
  const byUnit=new Map<string,{unit:string;total:number;records:number}>();
  for(const event of rows){const unit=event.unit.trim()||'وحدة غير محددة';const current=byUnit.get(unit)??{unit,total:0,records:0};current.total+=event.quantity??0;current.records+=1;byUnit.set(unit,current);}
  const totalsByUnit=[...byUnit.values()].sort((a,b)=>a.unit.localeCompare(b.unit));
  const oneUnit=totalsByUnit.length===1?totalsByUnit[0]:null;
  return {total:oneUnit?.total??null,records:rows.length,animalCount:new Set(rows.filter(e=>e.animalId).map(e=>e.animalId)).size,averagePerRecord:oneUnit&&oneUnit.records?oneUnit.total/oneUnit.records:null,totalsByUnit};
}

function financialCategory(event:LivestockEvent):string {
  const text=(event.title+' '+event.details).toLocaleLowerCase();
  if(event.type==='sale')return /لبن|حليب|milk/.test(text)?'مبيعات اللبن':/حيوان|رأس|عجل|عجلة/.test(text)?'بيع الحيوانات':'إيرادات أخرى';
  if(/علف|تغذية|دريس|سيلاج|تبن|ردة|ذرة/.test(text))return 'الأعلاف والتغذية';
  if(/علاج|دواء|تحصين|لقاح|طبيب|بيطري|معمل|تحليل/.test(text))return 'الصحة والطب البيطري';
  if(/عمال|أجر|مرتبات|عمالة/.test(text))return 'العمالة';
  if(/تلقيح|سائل منوي|تناسل|ولادة/.test(text))return 'التناسل والتلقيح';
  if(/كهرب|مياه|وقود|ديزل|غاز/.test(text))return 'المرافق والطاقة';
  if(/نقل|شحن|مواصلات/.test(text))return 'النقل';
  return 'مصروفات أخرى';
}
export function summarizeFinancials(events:LivestockEvent[],fromDate:string,toDate:string):FinancialSummary {
  const rows=events.filter(e=>(e.type==='sale'||e.type==='expense')&&e.date>=fromDate&&e.date<=toDate&&typeof e.amount==='number'&&Number.isFinite(e.amount)&&e.amount>=0);
  const income=rows.filter(e=>e.type==='sale');
  const expenses=rows.filter(e=>e.type==='expense');
  const incomeEgp=income.reduce((sum,e)=>sum+(e.amount??0),0);
  const expensesEgp=expenses.reduce((sum,e)=>sum+(e.amount??0),0);
  const group=(label:string,items:LivestockEvent[]):FinancialGroup=>{
    const inc=items.filter(e=>e.type==='sale').reduce((sum,e)=>sum+(e.amount??0),0);
    const exp=items.filter(e=>e.type==='expense').reduce((sum,e)=>sum+(e.amount??0),0);
    return {label,incomeEgp:inc,expensesEgp:exp,netEgp:inc-exp,records:items.length};
  };
  const byAnimalMap=new Map<string,LivestockEvent[]>();
  const byCategoryMap=new Map<string,LivestockEvent[]>();
  for(const event of rows){
    const animal=event.animalTag||'القطيع العام';
    byAnimalMap.set(animal,[...(byAnimalMap.get(animal)??[]),event]);
    const category=financialCategory(event);
    byCategoryMap.set(category,[...(byCategoryMap.get(category)??[]),event]);
  }
  return {incomeEgp,expensesEgp,netEgp:incomeEgp-expensesEgp,incomeCount:income.length,expenseCount:expenses.length,
    byAnimal:[...byAnimalMap.entries()].map(([label,items])=>group(label,items)).sort((a,b)=>b.expensesEgp-a.expensesEgp),
    byCategory:[...byCategoryMap.entries()].map(([label,items])=>group(label,items)).sort((a,b)=>b.expensesEgp-a.expensesEgp)};
}

export function getUpcomingHealthFollowUps(events:LivestockEvent[],today:string):Array<LivestockEvent&{followUpDate:string}> {
  return events.flatMap(event=>{
    if(event.type!=='health')return [];
    const match=event.details.match(/(?:موعد المتابعة|الموعد القادم):\s*(\d{4}-\d{2}-\d{2})/);
    if(!match||match[1]<today)return [];
    return [{...event,followUpDate:match[1]}];
  }).sort((a,b)=>a.followUpDate.localeCompare(b.followUpDate));
}

export function calculateWeightChange(events:LivestockEvent[],animalId:string):{previous:number;latest:number;change:number;days:number;kgPerDay:number}|null {
  const rows=events.filter(e=>e.type==='weight'&&e.animalId===animalId&&typeof e.quantity==='number'&&Number.isFinite(e.quantity)&&e.quantity>0).sort((a,b)=>a.date.localeCompare(b.date));
  if(rows.length<2)return null;
  const previous=rows[rows.length-2],latest=rows[rows.length-1];
  const days=(Date.parse(latest.date+'T00:00:00Z')-Date.parse(previous.date+'T00:00:00Z'))/86400000;
  if(!Number.isFinite(days)||days<=0)return null;
  const change=(latest.quantity??0)-(previous.quantity??0);
  return {previous:previous.quantity??0,latest:latest.quantity??0,change,days,kgPerDay:change/days};
}

export function getUpcomingCalvingDates(events:LivestockEvent[],today:string):Array<LivestockEvent&{expectedDate:string}> {
  return events.flatMap(event=>{
    if(event.type!=='reproduction'||event.title!=='تلقيح')return [];
    const match=event.details.match(/موعد الولادة التقديري:\s*(\d{4}-\d{2}-\d{2})/);
    if(!match||match[1]<today)return [];
    return [{...event,expectedDate:match[1]}];
  }).sort((a,b)=>a.expectedDate.localeCompare(b.expectedDate));
}

export function calculateExpensePerMilkUnit(events:LivestockEvent[],fromDate:string,toDate:string):number|null {
  const expense=events.filter(e=>e.type==='expense'&&e.date>=fromDate&&e.date<=toDate&&typeof e.amount==='number'&&e.amount>=0).reduce((sum,e)=>sum+(e.amount??0),0);
  const milk=summarizeMilkProduction(events.filter(e=>e.date<=toDate),fromDate);
  if(!milk.total||milk.total<=0||milk.totalsByUnit.length!==1)return null;
  return expense/milk.total;
}
