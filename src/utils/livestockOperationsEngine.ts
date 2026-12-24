import type { LivestockEvent } from '../data/livestockData';

export interface FinancialSummary {
  incomeEgp:number;
  expensesEgp:number;
  netEgp:number;
  incomeCount:number;
  expenseCount:number;
}

export function calculateExpectedDate(serviceDate:string,gestationDays:number):string|null {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)||!Number.isInteger(gestationDays)||gestationDays<1||gestationDays>400)return null;
  const date=new Date(serviceDate+'T12:00:00Z');
  if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==serviceDate)return null;
  date.setUTCDate(date.getUTCDate()+gestationDays);
  return date.toISOString().slice(0,10);
}

export function summarizeMilkProduction(events:LivestockEvent[],fromDate:string):{total:number;records:number;animalCount:number;averagePerRecord:number} {
  const rows=events.filter(e=>e.type==='milk'&&e.date>=fromDate&&typeof e.quantity==='number'&&Number.isFinite(e.quantity)&&e.quantity>=0);
  const total=rows.reduce((sum,e)=>sum+(e.quantity??0),0);
  return {total,records:rows.length,animalCount:new Set(rows.filter(e=>e.animalId).map(e=>e.animalId)).size,averagePerRecord:rows.length?total/rows.length:0};
}

export function summarizeFinancials(events:LivestockEvent[],fromDate:string,toDate:string):FinancialSummary {
  const rows=events.filter(e=>e.date>=fromDate&&e.date<=toDate&&typeof e.amount==='number'&&Number.isFinite(e.amount)&&e.amount>=0);
  const income=rows.filter(e=>e.type==='sale');
  const expenses=rows.filter(e=>e.type==='expense');
  const incomeEgp=income.reduce((sum,e)=>sum+(e.amount??0),0);
  const expensesEgp=expenses.reduce((sum,e)=>sum+(e.amount??0),0);
  return {incomeEgp,expensesEgp,netEgp:incomeEgp-expensesEgp,incomeCount:income.length,expenseCount:expenses.length};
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
