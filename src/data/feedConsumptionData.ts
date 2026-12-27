export type FeedCurveSex='as_hatched'|'male'|'female';
export type FeedCurve={breed:string;edition:string;sex:FeedCurveSex;label:string;cumulativeIntakeG:number[];source:string;sourceUrl:string};
const SOURCE='Aviagen Ross 308/308 FF Broiler Performance Objectives 2022';
const URL='https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/RossxRoss308-BroilerPerformanceObjectives2022-EN.pdf';
export const FEED_CONSUMPTION_CURVES:FeedCurve[]=[
 {breed:'Ross 308',edition:'2022',sex:'as_hatched',label:'مختلط (As-hatched)',source:SOURCE,sourceUrl:URL,cumulativeIntakeG:[0,12,28,48,72,100,131,166,206,249,297,349,406,468,535,608,685,768,856,950,1050,1155,1266,1383,1505,1633,1767,1907,2051,2202,2357,2518,2684,2855,3031,3211,3396,3584,3777,3974,4175,4379,4586,4797,5010,5226,5445,5666,5890,6115,6342,6571,6801,7032,7265,7498,7733]},
 {breed:'Ross 308',edition:'2022',sex:'male',label:'ذكور',source:SOURCE,sourceUrl:URL,cumulativeIntakeG:[0,11,26,45,68,95,126,161,201,245,295,348,408,472,542,617,698,785,878,977,1082,1193,1310,1434,1564,1701,1843,1992,2147,2308,2475,2648,2826,3010,3200,3394,3594,3798,4007,4221,4439,4661,4886,5116,5348,5584,5823,6065,6309,6556,6805,7055,7308,7562,7817,8074,8332]},
 {breed:'Ross 308',edition:'2022',sex:'female',label:'إناث',source:SOURCE,sourceUrl:URL,cumulativeIntakeG:[0,13,31,52,76,104,136,171,210,253,299,350,405,465,529,598,672,751,835,924,1018,1117,1221,1331,1446,1566,1691,1821,1956,2095,2240,2389,2542,2700,2862,3028,3197,3371,3547,3728,3911,4097,4286,4478,4672,4869,5067,5268,5470,5674,5879,6086,6294,6503,6712,6923,7133]}
];
export type PhaseAgeBounds={startDay:number;endDay:number};
export function getPhaseAgeBounds(phaseAge:string,nextPhaseAge?:string,maxAge=56):PhaseAgeBounds|null{
 const parse=(label:string)=>{const match=label.match(/(\d+)\s*(?:[–-]\s*(\d+))?/);if(!match)return null;const first=Number(match[1]);const start=/^\s*>/.test(label)?first+1:first;const end=match[2]?Number(match[2]):null;return{start,end};};
 const current=parse(phaseAge);if(!current||!Number.isInteger(current.start)||current.start<0)return null;
 const next=nextPhaseAge?parse(nextPhaseAge):null;
 const end=current.end??(next?next.start-1:maxAge);
 if(!Number.isInteger(end)||end<current.start)return null;
 return{startDay:current.start,endDay:Math.min(end,maxAge)};
}
export type FlockFeedEstimateInput={profileId:string;sex:FeedCurveSex;currentAgeDays:number;daysToFeed:number;liveBirds:number;expectedMortalityPct:number;wastePct:number;phaseStartAgeDay?:number;phaseEndAgeDay?:number;cycleEndAgeDay?:number};
export type FlockFeedEstimate={curve:FeedCurve;dailyKg:number;totalKg:number;averageBirds:number;startAgeDays:number;endAgeDays:number;days:{ageDay:number;gramsPerBird:number;birds:number;feedKg:number}[]};
export function estimateFlockFeed(input:FlockFeedEstimateInput):FlockFeedEstimate|null{
 if(!input.profileId.startsWith('ross_')||!Number.isInteger(input.currentAgeDays)||!Number.isInteger(input.daysToFeed)||input.currentAgeDays<0||input.daysToFeed<1||input.currentAgeDays+input.daysToFeed>56||(input.phaseStartAgeDay!==undefined&&input.currentAgeDays+1<input.phaseStartAgeDay)||(input.phaseEndAgeDay!==undefined&&input.currentAgeDays+input.daysToFeed>input.phaseEndAgeDay)||!Number.isFinite(input.liveBirds)||input.liveBirds<=0||!Number.isFinite(input.expectedMortalityPct)||input.expectedMortalityPct<0||input.expectedMortalityPct>100||!Number.isFinite(input.wastePct)||input.wastePct<0||input.wastePct>100)return null;
 const cycleEndAgeDay=input.cycleEndAgeDay??(input.currentAgeDays+input.daysToFeed);\n if(!Number.isInteger(cycleEndAgeDay)||cycleEndAgeDay<input.currentAgeDays+input.daysToFeed||cycleEndAgeDay>56)return null;\n const curve=FEED_CONSUMPTION_CURVES.find(x=>x.sex===input.sex);
 if(!curve)return null;
 const days=Array.from({length:input.daysToFeed},(_,i)=>{
  const ageDay=input.currentAgeDays+i+1;
  const gramsPerBird=curve.cumulativeIntakeG[ageDay]-curve.cumulativeIntakeG[ageDay-1];
  // Spread expected cumulative mortality over the whole flock cycle, not separately within each requested phase.\n  const mortalityFraction=input.expectedMortalityPct/100*((ageDay-0.5)/cycleEndAgeDay);
  const birds=input.liveBirds*(1-mortalityFraction);
  return {ageDay,gramsPerBird,birds,feedKg:gramsPerBird*birds/1000};
 });
 const baseKg=days.reduce((sum,x)=>sum+x.feedKg,0);
 return {curve,dailyKg:days[0]?.feedKg??0,totalKg:baseKg*(1+input.wastePct/100),averageBirds:days.reduce((sum,x)=>sum+x.birds,0)/days.length,startAgeDays:input.currentAgeDays+1,endAgeDays:input.currentAgeDays+input.daysToFeed,days};
}
