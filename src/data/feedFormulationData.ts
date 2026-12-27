export type NutrientKey = 'me_kcal_kg'|'amen_kcal_kg'|'digestible_lysine_pct'|'digestible_methionine_cystine_pct'|'digestible_methionine_pct'|'digestible_threonine_pct'|'digestible_valine_pct'|'digestible_isoleucine_pct'|'digestible_arginine_pct'|'digestible_tryptophan_pct'|'digestible_leucine_pct'|'moisture_pct'|'cp_pct'|'ee_pct'|'cf_pct'|'dm_pct'|'ca_pct'|'p_total_pct'|'p_available_pct'|'na_pct'|'k_pct'|'cl_pct'|'sid_lysine_pct'|'sid_methionine_pct'|'sid_methionine_cystine_pct'|'sid_threonine_pct'|'sid_valine_pct'|'sid_isoleucine_pct'|'sid_arginine_pct'|'sid_tryptophan_pct'|'sid_leucine_pct'|'total_lysine_pct'|'total_methionine_pct'|'total_cystine_pct'|'total_methionine_cystine_pct'|'total_threonine_pct'|'total_valine_pct'|'total_isoleucine_pct'|'total_arginine_pct'|'total_tryptophan_pct'|'total_leucine_pct'|'product_digestibility_pct'|'magnesium_pct'|'choline_mg_kg'|'linoleic_acid_pct'|'vitamin_a_iu_kg'|'vitamin_d3_iu_kg'|'vitamin_e_iu_kg'|'vitamin_k_mg_kg'|'thiamin_mg_kg'|'riboflavin_mg_kg'|'niacin_mg_kg'|'pantothenic_acid_mg_kg'|'pyridoxine_mg_kg'|'biotin_mg_kg'|'folic_acid_mg_kg'|'vitamin_b12_mg_kg'|'copper_mg_kg'|'iodine_mg_kg'|'iron_mg_kg'|'manganese_mg_kg'|'selenium_mg_kg'|'zinc_mg_kg';
export type Ingredient = {id:string;name:string;nameEn:string;category:string;priceEgpKg:number|null;priceSource?:string;priceSourceUrl?:string;priceUpdatedAt?:string;phaseMaxInclusionPct?:Record<string,number|null>;recommendedPhaseMaxInclusionPct?:Record<string,number|null>;inclusionSource?:string;inclusionSourceUrl?:string;inclusionBasis?:string;minInclusionPct:number;maxInclusionPct:number;nutrients:Partial<Record<NutrientKey,number|null>>;nutrientMeta?:Partial<Record<NutrientKey,{source:string;sourceUrl:string;updatedAt:string;basis:string}>>;source:string;sourceUrl:string;sidSource?:string;sidSourceUrl?:string;sourceBasis:string;notes:string;isReference:boolean;editedNutrients?:NutrientKey[]};
export type Requirement = {key:NutrientKey;label:string;labelEn:string;unit:string;value:number;max?:number;kind:'minimum'|'range'|'guidance'|'added';note?:string;source?:string;sourceUrl?:string;updatedAt?:string;basis?:string};
export type FeedPhase = {id:string;label:string;age:string;requirements:Requirement[]};
export type RequirementProfile = {id:string;label:string;breed:string;weightLabel:string;reference:string;edition:string;phases:FeedPhase[]};
const ROSS='Aviagen Ross Broiler Nutrition Specifications 2022';
const ROSS_URL='https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/Ross-BroilerNutritionSpecifications2022-EN.pdf';
const req=(key:NutrientKey,label:string,labelEn:string,unit:string,value:number,kind:Requirement['kind'],max?:number,note?:string):Requirement=>({key,label,labelEn,unit,value,kind,max,note,source:ROSS,sourceUrl:ROSS_URL,updatedAt:'2026-12-24',basis:'مواصفة Ross Broiler Nutrition Specifications 2022؛ القيمة لكل kg علف جاهز كما وردت في جدول المرحلة.'});
function phase(id:string,label:string,age:string,energy:number,aa:number[],cp:number,ca:number,avp:number,choline:number,vit:number[]):FeedPhase{
 const [lys,mc,met,thr,val,ile,arg,trp,leu]=aa; const [a,d,e,k,b1,b2,ni,pant,b6,bio,fol,b12]=vit;
 return {id,label,age,requirements:[
 ({...req('amen_kcal_kg','طاقة AMEn حسب Ross','AMEn per kg (Ross)','kcal/kg',energy,'minimum'),source:'Aviagen Ross Broiler Nutrition Specifications 2022 + Ross Broiler Handbook',sourceUrl:'https://eseu.aviagen.com/assets/Tech_Center/Ross_Broiler/Aviagen-ROSS-Broiler-Handbook-EN.pdf',basis:'قيم الطاقة في مواصفة Ross مبنية على قياسات ME المنشورة بواسطة WPSA؛ يوضح Ross Broiler Handbook أن طاقة العلف تُعبّر عنها AMEn المصححة للاحتفاظ الصفري بالنيتروجين.'}),
 req('sid_lysine_pct','لايسين مهضوم SID','SID Lysine','%',lys,'minimum'),
 req('sid_methionine_cystine_pct','ميثيونين + سيستين SID','SID Met+Cys','%',mc,'minimum'),
 req('sid_methionine_pct','ميثيونين SID','SID Methionine','%',met,'minimum'),
 req('sid_threonine_pct','ثريونين SID','SID Threonine','%',thr,'minimum'),
 req('sid_valine_pct','فالين SID','SID Valine','%',val,'minimum'),
 req('sid_isoleucine_pct','أيزوليوسين SID','SID Isoleucine','%',ile,'minimum'),
 req('sid_arginine_pct','أرجينين SID','SID Arginine','%',arg,'minimum'),
 req('sid_tryptophan_pct','تريبتوفان SID','SID Tryptophan','%',trp,'minimum'),
 req('sid_leucine_pct','ليوسين SID','SID Leucine','%',leu,'minimum'),
 req('cp_pct','البروتين الخام (إرشادي)','Crude Protein','%',cp,'guidance',undefined,'Ross يوضح أن CP ليس قيدًا مستقلًا؛ الأهم توازن الأحماض الأمينية.'),
 req('ca_pct','الكالسيوم الكلي','Total Calcium','%',ca,'minimum'),
 req('p_available_pct','الفوسفور المتاح','Available Phosphorus','%',avp,'minimum'),
 req('magnesium_pct','الماغنسيوم','Magnesium','%',0.05,'range',0.30),
 req('na_pct','الصوديوم','Sodium','%',0.18,'range',0.23),
 req('cl_pct','الكلوريد','Chloride','%',0.18,'range',0.23),
 req('k_pct','البوتاسيوم','Potassium','%',0.60,'range',0.90),
 req('copper_mg_kg','النحاس المضاف','Added Copper','mg/kg',16,'minimum'),
 req('iodine_mg_kg','اليود المضاف','Added Iodine','mg/kg',1.25,'minimum'),
 req('iron_mg_kg','الحديد المضاف','Added Iron','mg/kg',20,'minimum'),
 req('manganese_mg_kg','المنجنيز المضاف','Added Manganese','mg/kg',120,'minimum'),
 req('selenium_mg_kg','السيلينيوم المضاف','Added Selenium','mg/kg',0.30,'minimum'),
 req('zinc_mg_kg','الزنك المضاف','Added Zinc','mg/kg',120,'minimum'),
 req('vitamin_a_iu_kg','فيتامين A','Vitamin A','IU/kg',a,'minimum'),
 req('vitamin_d3_iu_kg','فيتامين D3','Vitamin D3','IU/kg',d,'minimum'),
 req('vitamin_e_iu_kg','فيتامين E','Vitamin E','IU/kg',e,'minimum'),
 req('vitamin_k_mg_kg','فيتامين K','Vitamin K','mg/kg',k,'minimum'),
 req('thiamin_mg_kg','ثيامين B1','Thiamin B1','mg/kg',b1,'minimum'),
 req('riboflavin_mg_kg','ريبوفلافين B2','Riboflavin B2','mg/kg',b2,'minimum'),
 req('niacin_mg_kg','نياسين','Niacin','mg/kg',ni,'minimum'),
 req('pantothenic_acid_mg_kg','حمض البانتوثينيك','Pantothenic Acid','mg/kg',pant,'minimum'),
 req('pyridoxine_mg_kg','بيريدوكسين B6','Pyridoxine B6','mg/kg',b6,'minimum'),
 req('biotin_mg_kg','بيوتين','Biotin','mg/kg',bio,'minimum'),
 req('folic_acid_mg_kg','حمض الفوليك','Folic Acid','mg/kg',fol,'minimum'),
 req('vitamin_b12_mg_kg','فيتامين B12','Vitamin B12','mg/kg',b12,'minimum'),
 req('choline_mg_kg','كولين','Choline','mg/kg',choline,'minimum'),
 req('linoleic_acid_pct','حمض اللينوليك','Linoleic Acid','%',id==='starter'?1.25:id==='grower'?1.20:1.00,'minimum')
 ]};
}
const V0=[13000,5000,80,4,5,9,70,25,5,0.35,2.5,0.02];
const V1=[11000,4500,65,3.6,4,8,65,20,4,0.28,2,0.018];
const V2=[10000,4000,55,3.2,3,7,50,15,3,0.22,1.8,0.016];
const AA0=[1.32,1.00,0.55,0.88,1.00,0.88,1.40,0.21,1.45], AA1=[1.18,0.92,0.51,0.79,0.91,0.80,1.27,0.19,1.30], AA2=[1.08,0.86,0.48,0.72,0.84,0.75,1.17,0.17,1.19], AA3=[1.02,0.82,0.45,0.68,0.80,0.70,1.12,0.16,1.12], AA4=[0.96,0.77,0.42,0.64,0.77,0.67,1.08,0.15,1.06];
export const REQUIREMENT_PROFILES:RequirementProfile[]=[
 {id:'ross_le_2kg',label:'Ross 308 – ≤ 2.0 kg',breed:'Ross 308',weightLabel:'≤ 2.0 kg',reference:ROSS,edition:'2022 · 0822-AVNR-035',phases:[phase('starter','Starter','0–10 أيام',2975,AA0,23,0.95,0.50,1700,V0),phase('grower','Grower','11–24 يومًا',3050,AA1,21.5,0.75,0.42,1600,V1),phase('finisher','Finisher','25 يومًا–التسويق',3100,AA2,19.5,0.65,0.36,1500,V2)]},
 {id:'ross_2_3_5kg',label:'Ross 308 – 2.0 إلى 3.5 kg',breed:'Ross 308',weightLabel:'2.0–3.5 kg',reference:ROSS,edition:'2022 · 0822-AVNR-035',phases:[phase('starter','Starter','0–10 أيام',2975,AA0,23,0.95,0.50,1700,V0),phase('grower','Grower','11–24 يومًا',3050,AA1,21.5,0.75,0.42,1600,V1),phase('finisher1','Finisher 1','25–39 يومًا',3100,AA2,19.5,0.65,0.36,1500,V2),phase('finisher2','Finisher 2','40 يومًا–التسويق',3125,AA3,18,0.60,0.34,1450,V2)]},
 {id:'ross_gt_3_5kg',label:'Ross 308 – > 3.5 kg',breed:'Ross 308',weightLabel:'> 3.5 kg',reference:ROSS,edition:'2022 · 0822-AVNR-035',phases:[phase('starter','Starter','0–10 أيام',2975,AA0,23,0.95,0.50,1700,V0),phase('grower','Grower','11–24 يومًا',3050,AA1,21.5,0.75,0.42,1600,V1),phase('finisher1','Finisher 1','25–39 يومًا',3100,AA2,19.5,0.65,0.36,1500,V2),phase('finisher2','Finisher 2','40–51 يومًا',3125,AA3,18,0.60,0.34,1450,V2),phase('finisher3','Finisher 3','52 يومًا–التسويق',3150,AA4,17,0.55,0.32,1450,V2)]}
];;
const INDIAN_RIVER='Aviagen Indian River Broiler Nutrition Specifications 2022';
const INDIAN_RIVER_URL='https://aviagen.com/assets/Tech_Center/LIR_Broiler/IR-BroilerNutritionSpecifications2022-EN.pdf';
// The three 2022 Indian River as-hatched tables were checked against the corresponding Ross 2022 tables.
// Their listed values match; each profile below carries Indian River's own source and identity.
REQUIREMENT_PROFILES.push(...REQUIREMENT_PROFILES.filter((p)=>p.breed==='Ross 308').map((p):RequirementProfile=>({
 ...p,
 id:p.id.replace('ross_','indian_river_'),
 label:p.label.replace('Ross 308','Indian River'),
 breed:'Indian River',
 reference:INDIAN_RIVER,
 edition:'2022 · 0822-AVNIR-012',
 phases:p.phases.map((ph)=>({
  ...ph,
  requirements:ph.requirements.map((r)=>({
   ...r,
   label:r.key==='amen_kcal_kg'?'طاقة AMEn حسب Indian River':r.label,
   labelEn:r.key==='amen_kcal_kg'?'AMEn per kg (Indian River)':r.labelEn,
   note:r.key==='cp_pct'?'Indian River يوضح أن CP مستوى إرشادي وليس احتياجًا مستقلًا؛ التركيز على توازن الأحماض الأمينية.':r.note,
   source:INDIAN_RIVER,
   sourceUrl:INDIAN_RIVER_URL,
   basis:'Indian River Broiler Nutrition Specifications 2022؛ جدول as-hatched المطابق لفئة وزن التسويق؛ القيم لكل kg علف كما وردت في المصدر.'
  }))
 }))
})));


const AA_SOURCE='Aviagen Arbor Acres Broiler Nutrition Specifications 2022';
const AA_URL='https://aa-intl.aviagen.com/assets/Tech_Center/AA_Broiler/AA-BroilerNutritionSpecifications2022-EN.pdf';
REQUIREMENT_PROFILES.push(...REQUIREMENT_PROFILES.filter(p=>p.breed==='Ross 308').map((p):RequirementProfile=>({...p,id:p.id.replace('ross_','arbor_acres_'),label:p.label.replace('Ross 308','Arbor Acres'),breed:'Arbor Acres',reference:AA_SOURCE,edition:'2022',phases:p.phases.map(ph=>({...ph,requirements:ph.requirements.map(r=>({...r,source:AA_SOURCE,sourceUrl:AA_URL,basis:'Arbor Acres Broiler Nutrition Specifications 2022; as-hatched table for target market weight.'}))}))})));
const COBB_SOURCE='Cobb500 Broiler Performance & Nutrition Supplement 2022';
const COBB_URL='https://www.cobbgenetics.com/assets/Cobb-Files/2022-Cobb500-Broiler-Performance-Nutrition-Supplement.pdf';
type CP={id:string;label:string;age:string;e:number;a:number[];cp:[number,number];ca:number;p:number};
const cm:CP[]=[
{id:'starter',label:'Starter',age:'0–12 days',e:2900,a:[1.26,.94,.48,.86,.96,.81,1.36,.21,1.39],cp:[21,22],ca:.96,p:.58},
{id:'grower1',label:'Grower 1',age:'13–28 days',e:2950,a:[1.16,.88,.47,.78,.88,.75,1.25,.18,1.28],cp:[19,20],ca:.80,p:.40},
{id:'grower2',label:'Grower 2',age:'29–39 days',e:3050,a:[1.06,.82,.44,.70,.81,.69,1.16,.19,1.17],cp:[18,19],ca:.74,p:.37},
{id:'finisher1',label:'Finisher 1',age:'40–49 days',e:3100,a:[.96,.74,.40,.62,.74,.63,1.05,.17,1.06],cp:[17,18],ca:.72,p:.36},
{id:'finisher2',label:'Finisher 2',age:'>50 days',e:3150,a:[.86,.66,.35,.56,.67,.57,.95,.15,.95],cp:[17,18],ca:.68,p:.34}];
const cs:CP[]=[{...cm[0],age:'0–8 days'},{...cm[1],age:'9–18 days'},{...cm[2],id:'grower2',age:'19–28 days',e:3020,a:[1.08,.83,.44,.71,.82,.70,1.18,.19,1.19]},{...cm[3],id:'finisher',label:'Finisher',age:'>29 days',e:3100,a:[1.04,.80,.43,.67,.80,.69,1.13,.18,1.14]}];
function cobbProfile(id:string,label:string,weightLabel:string,ds:CP[]):RequirementProfile{
 const base=REQUIREMENT_PROFILES.find(p=>p.breed==='Ross 308'&&p.weightLabel==='> 3.5 kg')!;
 return {id,label,breed:'Cobb 500',weightLabel,reference:COBB_SOURCE,edition:'2022',phases:ds.map((d,i)=>({id:d.id,label:d.label,age:d.age,requirements:base.phases[Math.min(i,4)].requirements.map((r):Requirement=>{
 let q={...r,source:COBB_SOURCE,sourceUrl:COBB_URL,updatedAt:'2026-12-24',basis:'Cobb500 2022; recommended nutrient levels. AMEn and digestible amino acids as stated by Cobb.'};
 const sourceAk:NutrientKey[]=['sid_lysine_pct','sid_methionine_cystine_pct','sid_methionine_pct','sid_threonine_pct','sid_valine_pct','sid_isoleucine_pct','sid_arginine_pct','sid_tryptophan_pct','sid_leucine_pct'];
 const ak:NutrientKey[]=['digestible_lysine_pct','digestible_methionine_cystine_pct','digestible_methionine_pct','digestible_threonine_pct','digestible_valine_pct','digestible_isoleucine_pct','digestible_arginine_pct','digestible_tryptophan_pct','digestible_leucine_pct'];
 const ai=sourceAk.indexOf(r.key);
 if(r.key==='amen_kcal_kg'){q.value=d.e;q.label='طاقة AMEn حسب Cobb';q.labelEn='AMEn (Cobb)';}
 else if(ai>=0){q.key=ak[ai];q.value=d.a[ai];q.label='Digestible '+r.label;q.labelEn='Digestible '+r.labelEn;q.note='قيمة الأحماض الأمينية القابلة للهضم حسب Cobb؛ ليست SID. يلزم توفر نفس الأساس في مصفوفة الخامات قبل إدخالها في التحسين.';}
 else if(r.key==='cp_pct'){q.value=d.cp[0];q.max=d.cp[1];q.kind='range';q.note='مدى البروتين الخام الإرشادي من جدول Cobb؛ الأولوية لتوازن الأحماض الأمينية.';}
 else if(r.key==='ca_pct')q.value=d.ca;
 else if(r.key==='p_available_pct')q.value=d.p;
 else if(r.key==='na_pct'){q.value=.16;q.max=.23;q.kind='range';}
 else if(r.key==='cl_pct'){q.value=.16;q.max=.30;q.kind='range';}
 else if(r.key==='k_pct'){q.value=.60;q.max=.95;q.kind='range';}
 else if(r.key==='magnesium_pct'){q.value=0;q.kind='guidance';q.note='غير محدد في جدول Cobb 2022 المستخدم.';}
 else if(r.key==='vitamin_a_iu_kg')q.value=i===0?12000:10000;
 else if(r.key==='vitamin_d3_iu_kg')q.value=5000;
 else if(r.key==='vitamin_e_iu_kg')q.value=i===0?80:50;
 else if(r.key==='vitamin_k_mg_kg')q.value=3;
 else if(r.key==='thiamin_mg_kg')q.value=i===0?3:2;
 else if(r.key==='riboflavin_mg_kg')q.value=i===0?9:i<3?8:6;
 else if(r.key==='niacin_mg_kg')q.value=i===0?60:50;
 else if(r.key==='pantothenic_acid_mg_kg')q.value=i===0?15:i===1?12:10;
 else if(r.key==='pyridoxine_mg_kg')q.value=i===0?4:3;
 else if(r.key==='biotin_mg_kg'){q.value=i===0?.15:.12;q.note='قيمة الذرة؛ Cobb يذكر قيمة مختلفة للعلائق القائمة على القمح.';}
 else if(r.key==='folic_acid_mg_kg')q.value=i<2?2:1.5;
 else if(r.key==='vitamin_b12_mg_kg')q.value=i===0?.020:.015;
 else if(r.key==='choline_mg_kg')q.value=i===0?500:i===1?400:350;
 else if(r.key==='copper_mg_kg')q.value=15;
 else if(r.key==='iodine_mg_kg')q.value=1;
 else if(r.key==='iron_mg_kg')q.value=40;
 else if(r.key==='manganese_mg_kg'||r.key==='zinc_mg_kg')q.value=100;
 else if(r.key==='selenium_mg_kg')q.value=.35;
 else if(r.key==='linoleic_acid_pct')q.value=i<2?1.2:1;
 else {q.value=0;q.kind='guidance';q.note='غير محدد في جدول Cobb 2022 المستخدم.';}
 return q;
 })}))};
}
REQUIREMENT_PROFILES.push(cobbProfile('cobb500_medium_large','Cobb 500 – Medium & Large','Medium and large market',cm),cobbProfile('cobb500_small','Cobb 500 – Small','Small market',cs));


const HUBBARD='Hubbard Efficiency Plus Broiler Guide and Nutrient Specifications';
const HUBBARD_URL='https://www.hubbardbreeders.com/medias/3262/broiler-guide-efficiency-plus-en.pdf';
type HP={id:string;label:string;age:string;energy:number;aa:number[][];cp:[number,number];ca:[number,number];p:[number,number];na:[number,number];cl:[number,number]};
const h1:HP[]=[
{id:'starter',label:'Starter',age:'0–10 days',energy:3000,aa:[[1.41,1.27],[.56,.51],[1.07,.95],[1.10,.96],[.94,.83],[1.51,1.33],[.24,.20],[.95,.83]],cp:[22.5,23.1],ca:[.98,1.03],p:[.48,.50],na:[.16,.23],cl:[.16,.24]},
{id:'grower',label:'Grower',age:'10–22 days',energy:3100,aa:[[1.29,1.15],[.53,.47],[.99,.87],[1.01,.88],[.87,.76],[1.40,1.21],[.21,.18],[.87,.76]],cp:[20.5,21.1],ca:[.88,.95],p:[.45,.47],na:[.16,.20],cl:[.16,.22]},
{id:'finisher',label:'Finisher',age:'22 days–market',energy:3200,aa:[[1.15,1.03],[.48,.43],[.90,.79],[.92,.80],[.79,.69],[1.26,1.10],[.20,.18],[.79,.69]],cp:[19.04,20],ca:[.80,.85],p:[.39,.42],na:[.15,.18],cl:[.16,.22]}];
const h2:HP[]=[h1[0],h1[1],
{id:'finisher1',label:'Finisher 1',age:'22–38 days',energy:3150,aa:[[1.13,1.01],[.48,.42],[.89,.78],[.91,.79],[.78,.68],[1.24,1.08],[.20,.17],[.78,.68]],cp:[18.74,19.69],ca:[.78,.84],p:[.39,.41],na:[.15,.18],cl:[.16,.22]},
{id:'finisher2',label:'Finisher 2',age:'38 days–market',energy:3200,aa:[[1.09,.96],[.47,.41],[.85,.75],[.87,.76],[.75,.65],[1.19,1.04],[.19,.16],[.75,.65]],cp:[18.4,19.2],ca:[.73,.79],p:[.36,.39],na:[.15,.18],cl:[.16,.22]}];
function hProfile(id:string,label:string,weightLabel:string,ds:HP[]):RequirementProfile{
const base=REQUIREMENT_PROFILES.find(p=>p.breed==='Ross 308'&&p.weightLabel==='> 3.5 kg')!;
return {id,label,breed:'Hubbard Efficiency Plus',weightLabel,reference:HUBBARD,edition:'V-2026-09',phases:ds.map((d,i)=>({id:d.id,label:d.label,age:d.age,requirements:base.phases[Math.min(i,4)].requirements.map((r):Requirement=>{
const q={...r,source:HUBBARD,sourceUrl:HUBBARD_URL,updatedAt:'2026-12-24',basis:'Hubbard Efficiency Plus Broiler Guide V-2026-09, Appendix 3; example diet specifications.'};
const tk:NutrientKey[]=['total_lysine_pct','total_methionine_pct','total_methionine_cystine_pct','total_threonine_pct','total_valine_pct','total_isoleucine_pct','total_arginine_pct','total_tryptophan_pct'];
const sk:NutrientKey[]=['sid_lysine_pct','sid_methionine_pct','sid_methionine_cystine_pct','sid_threonine_pct','sid_valine_pct','sid_isoleucine_pct','sid_arginine_pct','sid_tryptophan_pct'];
const ti=tk.indexOf(r.key),si=sk.indexOf(r.key);
if(r.key==='amen_kcal_kg'){q.key='me_kcal_kg';q.label='طاقة ME حسب Hubbard';q.labelEn='ME (Hubbard)';q.value=d.energy;}
else if(ti>=0){q.value=d.aa[ti][0];q.kind='guidance';q.label='Total '+r.label;q.note='قيمة الأحماض الكلية الواردة في دليل Hubbard؛ للعرض المرجعي وليست القيد الأساسي المقترح للتحسين.';}
else if(si>=0){q.value=d.aa[si][1];q.kind='guidance';q.label='Digestible '+r.label;q.labelEn='Digestible amino acid (Hubbard; not explicitly SID)';q.note='Hubbard يسمي هذه القيمة Dig. ولا يصرح في هذا الجدول بأنها SID؛ لذلك تُعرض للمراجعة ولا تُستخدم كقيد SID في التحسين.';}
else if(r.key==='cp_pct'){q.value=d.cp[0];q.max=d.cp[1];q.kind='range';}
else if(r.key==='ca_pct'){q.value=d.ca[0];q.max=d.ca[1];q.kind='range';}
else if(r.key==='p_available_pct'){q.value=d.p[0];q.max=d.p[1];q.kind='range';}
else if(r.key==='na_pct'){q.value=d.na[0];q.max=d.na[1];q.kind='range';}
else if(r.key==='cl_pct'){q.value=d.cl[0];q.max=d.cl[1];q.kind='range';}
else {q.value=0;q.kind='guidance';q.note='غير وارد في جدول المثال المنشور؛ لا يستخدم كقيد تحسين.';}
return q;
})}))};
}
REQUIREMENT_PROFILES.push(hProfile('hubbard_efficiency_plus_1_8_2_2','Hubbard Efficiency Plus – 1.8 to 2.2 kg','1.8–2.2 kg',h1),hProfile('hubbard_efficiency_plus_2_2_3','Hubbard Efficiency Plus – 2.2 to 3.0 kg','2.2–3.0 kg',h2));

const af=(v:number,dm:number)=>v*dm/100, aa=(v:number,cp:number,dm:number)=>cp*v/100*dm/100, gkg=(v:number,dm:number)=>v*0.1*dm/100, energy=(v:number,dm:number)=>v*dm/100*239.005736;
function ref(id:string,name:string,en:string,cat:string,dm:number,cp:number|null,cf:number|null,ee:number|null,me:number|null,minerals:Record<string,number>,amino:Record<string,number>,url:string,notes:string,sid:Partial<Record<NutrientKey,number>>={},sidSource?:string,sidSourceUrl?:string):Ingredient{
 const n:Partial<Record<NutrientKey,number|null>>={dm_pct:dm,moisture_pct:100-dm,cp_pct:cp===null?null:af(cp,dm),cf_pct:cf===null?null:af(cf,dm),ee_pct:ee===null?null:af(ee,dm),amen_kcal_kg:me===null?null:energy(me,dm)};
 const mm:Record<string,NutrientKey>={ca:'ca_pct',p:'p_total_pct',k:'k_pct',na:'na_pct',cl:'cl_pct',mg:'magnesium_pct'};
 Object.entries(minerals).forEach(([k,v])=>n[mm[k]]=gkg(v,dm));
 const am:Record<string,NutrientKey>={lys:'total_lysine_pct',met:'total_methionine_pct',cys:'total_cystine_pct',thr:'total_threonine_pct',val:'total_valine_pct',ile:'total_isoleucine_pct',arg:'total_arginine_pct',trp:'total_tryptophan_pct',leu:'total_leucine_pct'};
 Object.entries(amino).forEach(([k,v])=>n[am[k]]=aa(v,cp||0,dm));
 Object.entries(sid).forEach(([k,v])=>n[k as NutrientKey]=v);
 if(n.total_methionine_pct!==undefined&&n.total_cystine_pct!==undefined)n.total_methionine_cystine_pct=(n.total_methionine_pct as number)+(n.total_cystine_pct as number);
 return {id,name,nameEn:en,category:cat,priceEgpKg:null,minInclusionPct:0,maxInclusionPct:100,nutrients:n,source:'Feedipedia – INRAE/CIRAD/AFZ/FAO',sourceUrl:url,sidSource,sidSourceUrl,sourceBasis:'Average composition; DM-basis values converted to as-fed with published DM. Poultry energy is AMEn, stored separately from Ross ME. Total AA are not SID; SID fields, when present, are separate Feedtables as-fed values (g/kg divided by 10 to %) and are not re-derived from total AA.',notes,isReference:true};
}

const marketOnly=(id:string,name:string,nameEn:string,category:string,priceEgpKg:number|null,priceSource:string,priceSourceUrl:string,notes:string,phaseMaxInclusionPct?:Record<string,number|null>,inclusionBasis?:string):Ingredient=>({
 id,name,nameEn,category,priceEgpKg,priceSource,priceSourceUrl,priceUpdatedAt:priceSource.includes('21-12-2026')?'2026-12-21':'2026-12-24',minInclusionPct:0,maxInclusionPct:0,
 recommendedPhaseMaxInclusionPct:phaseMaxInclusionPct,inclusionSource:phaseMaxInclusionPct?'Aviagen – Alternative Feed Ingredients (2017)':undefined,
 inclusionSourceUrl:phaseMaxInclusionPct?'https://aviagen.com/assets/Tech_Center/Ross_Tech_Articles/RossTechNote-AltFeedIngredients-2017-EN.pdf':undefined,
 inclusionBasis,nutrients:{},source:'Market listing only – nutrient matrix not verified for this exact product',sourceUrl:priceSourceUrl,
 sourceBasis:'سعر سوق منشور فقط؛ لا توجد مصفوفة غذائية مؤكدة مطابقة لهذا المنتج/التركيز. لا يدخل التحسين حتى إدخال تحليل موثق.',
 notes,isReference:true
});

export const REFERENCE_INGREDIENTS:Ingredient[]=[
 ({...ref('yellow-maize','ذرة صفراء','Yellow maize grain','حبوب طاقة',85.8,10.5,2.4,4.4,14.9,{ca:0.2,p:3.2,k:3.7,na:0,mg:1.3},{arg:4.6,ile:3.5,leu:12.1,lys:3,met:1.9,cys:1.4,thr:3.4,trp:0.7,val:4.9},'https://www.feedipedia.org/node/11668','AMEn للّاحم منشور على DM. القيم الأساسية متوسط Feedipedia؛ قيم SID منفصلة ومتوسط Feedtables للذرة، وليست تحليلًا لدفعة الذرة المحلية.',{sid_lysine_pct:0.21,sid_methionine_pct:0.15,sid_methionine_cystine_pct:0.32,sid_threonine_pct:0.24,sid_valine_pct:0.35,sid_isoleucine_pct:0.26,sid_arginine_pct:0.34,sid_tryptophan_pct:0.04,sid_leucine_pct:0.87,p_available_pct:0.06},'Feedtables – standardized ileal digestibility (poultry), maize','https://www.feedtables.com/content/maize'),priceEgpKg:14.7,priceSource:'علف برو – بورصة أسعار خامات الأعلاف في مصر',priceSourceUrl:'https://alafpro.com/prices/',priceUpdatedAt:'2026-12-24',inclusionSource:'Aviagen Ross Nutrition Specifications 2022',inclusionSourceUrl:'https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/Ross-BroilerNutritionSpecifications2022-EN.pdf',inclusionBasis:'لا يحدد المرجع حدًا أقصى ثابتًا للذرة؛ الحد يخرج من موازنة الطاقة والأحماض الأمينية وبقية القيود الغذائية. السعر المنشور 14,700 ج.م/طن = 14.70 ج.م/كجم بتاريخ 24-12-2026.'}),
 ref('soybean-meal-48','كسب فول الصويا 48%','Soybean meal type 48','بروتين نباتي',88,52.6,6.8,1.8,10.7,{ca:3.8,p:7.1,k:23.8,na:0.16,cl:0.3,mg:3.1},{arg:7.3,ile:4.6,leu:7.6,lys:6.2,met:1.4,cys:1.6,thr:3.8,trp:1.4,val:4.8},'https://www.feedipedia.org/node/674','Type 48 وليس Type 50؛ راقب المعالجة الحرارية ومثبطات التربسين.',{sid_lysine_pct:2.53,sid_methionine_pct:0.59,sid_methionine_cystine_pct:1.14,sid_threonine_pct:1.47,sid_valine_pct:1.92,sid_isoleucine_pct:1.84,sid_arginine_pct:3.04,sid_tryptophan_pct:0.57,sid_leucine_pct:3.07,p_available_pct:0.14},'Feedtables – soybean meal 48% protein + oil; poultry SID and available P','https://www.feedtables.com/content/soybean-meal-oil-5-48-protein-oil'),
 ({...ref('wheat-grain','قمح طري','Wheat grain (soft wheat SID profile)','حبوب طاقة',87,12.6,2.6,1.7,13.8,{ca:0.7,p:3.6,k:4.6,na:0,mg:1.2},{arg:4.7,ile:3.4,leu:6.5,lys:2.9,met:1.6,cys:2.2,thr:2.9,trp:1.2,val:4.3},'https://www.feedipedia.org/node/12754','التحليل الأساسي متوسط قمح Feedipedia؛ قيم SID من جدول Feedtables للقمح الطري فقط، تحقق من صنف القمح قبل الاعتماد.',{sid_lysine_pct:0.26,sid_methionine_pct:0.16,sid_methionine_cystine_pct:0.39,sid_threonine_pct:0.27,sid_valine_pct:0.42},'Feedtables SID soft wheat; verify wheat class','https://www.feedtables.com/content/lysine-ileal-standardized-poultry'),phaseMaxInclusionPct:{starter:50,grower:50,grower1:50,grower2:50,finisher:70,finisher1:70,finisher2:70,finisher3:70},inclusionSource:'Aviagen – Alternative Feed Ingredients (2017)',inclusionSourceUrl:'https://aviagen.com/assets/Tech_Center/Ross_Tech_Articles/RossTechNote-AltFeedIngredients-2017-EN.pdf',inclusionBasis:'حدود القمح المنشورة مشروطة باستخدام الإنزيمات: حتى 50% قبل 3 أسابيع و70% بعد 3 أسابيع. مرحلة Grower 11–24 يومًا أخذت الحد المحافظ 50% لأنها تعبر عمر 3 أسابيع.'}),
 ref('sorghum-grain','سورجم / ذرة رفيعة','Sorghum grain (all types)','حبوب طاقة',87.4,10.8,2.8,3.4,15.7,{ca:0.3,p:3.3,k:4.3,na:0.2,mg:1.8},{arg:4,ile:4,leu:13.3,lys:2.2,met:1.7,cys:1.9,thr:3.3,trp:1.0,val:4.9},'https://www.feedipedia.org/node/11655','متوسط كل الأنواع؛ التانينات قد تؤثر في الاستفادة.',{sid_lysine_pct:0.19,sid_methionine_pct:0.14,sid_methionine_cystine_pct:0.30,sid_threonine_pct:0.25,sid_valine_pct:0.44},'Feedtables SID sorghum grain','https://www.feedtables.com/content/lysine-ileal-standardized-poultry'),
 ref('fish-meal','مسحوق سمك 40–50% بروتين','Fish meal 40–50% protein','بروتين حيواني',90.8,49.4,2,12.3,11.1,{ca:90.2,p:44.3,k:4.8,na:9.47,cl:16.7,mg:2.8},{arg:3.8,ile:3.6,leu:7.1,lys:7.2,met:2.2,cys:1.0,thr:4.1,trp:0.7,val:5},'https://www.feedipedia.org/node/208','متغير بشدة؛ يلزم تحليل CP والرماد والدهون والأكسدة والهيستامين.'),
 ({...ref('sunflower-meal','كسب عباد الشمس (نوع غير محدد)','Sunflower meal','بروتين نباتي',89,32.4,27.9,2.2,null,{ca:4.4,p:11.6,k:16.9,na:0.1,mg:5.6},{arg:8.1,ile:4.1,leu:6.2,lys:3.5,met:2.3,cys:1.7,thr:3.6,trp:1.3,val:4.9},'https://www.feedipedia.org/node/732','AMEn غير مدخل؛ يلزم تحديد التقشير والاستخلاص وتحليل الدفعة.'),maxInclusionPct:10,phaseMaxInclusionPct:{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},inclusionSource:'Aviagen – Alternative Feed Ingredients (2017)',inclusionSourceUrl:'https://aviagen.com/assets/Tech_Center/Ross_Tech_Articles/RossTechNote-AltFeedIngredients-2017-EN.pdf',inclusionBasis:'الحد الأقصى الإرشادي لكسب عباد الشمس: 5% قبل 3 أسابيع و10% بعد 3 أسابيع. المنتج الحالي غير محدد التقشير/الألياف؛ يلزم تحليل الدفعة قبل الاعتماد.'}),
 {id:'vegetable-oil',name:'زيت نباتي غير محدد',nameEn:'Unspecified vegetable oil',category:'دهون',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{},source:'Feedipedia – general category',sourceUrl:'https://www.feedipedia.org/',sourceBasis:'No generic matrix entered because oil type and fatty acid profile are unspecified.',notes:'خامة عامة غير محددة النوع؛ لا يوجد سعر أو مصفوفة غذائية عامة. استخدم صف الزيت المحدد (صويا/نخيل/عباد/ذرة) وأدخل تحليل المورد قبل التحسين.',isReference:true},
 {id:'limestone',name:'حجر جيري كلسي (متوسط Feedtables)',nameEn:'Calcitic limestone – Feedtables average',category:'معادن',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:100,nutrients:{amen_kcal_kg:0,cp_pct:0,ca_pct:35,p_total_pct:0,p_available_pct:0,k_pct:0,na_pct:0,cl_pct:0,magnesium_pct:0,sid_lysine_pct:0,sid_methionine_pct:0,sid_methionine_cystine_pct:0,sid_threonine_pct:0,sid_valine_pct:0,sid_isoleucine_pct:0,sid_arginine_pct:0,sid_tryptophan_pct:0,sid_leucine_pct:0},source:'Feedtables – Limestone',sourceUrl:'https://www.feedtables.com/content/limestone',sourceBasis:'متوسط Feedtables as-fed: كالسيوم 350 g/kg = 35%. لا يمثل شهادة تحليل الشحنة؛ يجب مطابقة نعومة الطحن ومصدر الحجر الجيري.',notes:'متوسط مرجعي فقط. أدخل سعر المورد وتحليل الدفعة إن توفر؛ لا تستخدم الدولومايت بدل الحجر الجيري الكلسي.',isReference:true},
 {id:'dicalcium-phosphate-anhydrous',name:'فوسفات ثنائي الكالسيوم اللامائي (متوسط Feedtables)',nameEn:'Dicalcium phosphate anhydrous – Feedtables average',category:'معادن',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:100,nutrients:{amen_kcal_kg:0,cp_pct:0,ca_pct:27.2,p_total_pct:20.4,p_available_pct:11.2,k_pct:0,na_pct:0,cl_pct:0,magnesium_pct:0,sid_lysine_pct:0,sid_methionine_pct:0,sid_methionine_cystine_pct:0,sid_threonine_pct:0,sid_valine_pct:0,sid_isoleucine_pct:0,sid_arginine_pct:0,sid_tryptophan_pct:0,sid_leucine_pct:0},source:'Feedtables – Dicalcium phosphate anhydrous; available P broiler',sourceUrl:'https://www.feedtables.com/content/dicalcium-phosphate-anhydrous',sourceBasis:'متوسط Feedtables as-fed: Ca 272 g/kg، P 204 g/kg، available P broiler 112 g/kg. هذا شكل لا مائي محدد وليس كل منتجات DCP التجارية.',notes:'أدخل سعر المورد وتأكد من أن المنتج لا مائي فعلًا ومطابق لتحليل Ca/P؛ لا تطبق هذه القيم على DCP ثنائي الماء أو منتج تجاري مجهول.',isReference:true},
 {id:'dicalcium-phosphate',name:'فوسفات ثنائي الكالسيوم (منتج غير محدد)',nameEn:'Dicalcium phosphate – unspecified grade',category:'معادن',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{},source:'Supplier technical specification required',sourceUrl:'https://www.chemborg.com/dcp.html',sourceBasis:'لا توجد مصفوفة عامة؛ المنتج غير محدد من حيث حالة الماء/التركيز.',notes:'موقوف عن التحسين حتى إدخال شهادة تحليل المنتج ومعدل استخدامه.',isReference:true},
 {id:'monocalcium-phosphate',name:'فوسفات أحادي الكالسيوم',nameEn:'Monocalcium phosphate',category:'معادن',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:5,nutrients:{},source:'Supplier technical specification required',sourceUrl:'https://www.chemborg.com/',sourceBasis:'لا تُستخدم قيم عامة؛ أدخل شهادة تحليل المنتج لكل تشغيلة.',notes:'لا يوجد سعر معلن؛ اطلب عرض سعر حسب الكمية ومكان التسليم. أدخل Ca وP الكلي والمتاح والفلور والمعادن الثقيلة من TDS/COA.',isReference:true},
 {id:'common-salt',name:'ملح طعام (NaCl نقي نظريًا)',nameEn:'Sodium chloride (NaCl)',category:'مصدر صوديوم وكلوريد',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:100,nutrients:{amen_kcal_kg:0,cp_pct:0,ca_pct:0,p_total_pct:0,p_available_pct:0,k_pct:0,na_pct:39.34,cl_pct:60.66,magnesium_pct:0,sid_lysine_pct:0,sid_methionine_pct:0,sid_methionine_cystine_pct:0,sid_threonine_pct:0,sid_valine_pct:0,sid_isoleucine_pct:0,sid_arginine_pct:0,sid_tryptophan_pct:0,sid_leucine_pct:0},source:'PubChem / US FDA chemical reference',sourceUrl:'https://pubchem.ncbi.nlm.nih.gov/compound/Sodium-Chloride',sourceBasis:'نسب كتلية نظرية من الصيغة الكيميائية NaCl والكتلة الجزيئية 58.44؛ ليست تحليلًا لملح تجاري.',notes:'الملح التجاري قد يحتوي رطوبة أو مواد مانعة للتكتل أو يود؛ أدخل شهادة المورد عند توفرها.',isReference:true},
 {id:'vitamin-mineral-premix',name:'بريمكس فيتامينات ومعادن',nameEn:'Vitamin-mineral premix',category:'بريمكس',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{},source:'Supplier certificate required',sourceUrl:'',sourceBasis:'No generic matrix assumed; premix formulas differ by manufacturer and inclusion rate.',notes:'موقوف من التحسين افتراضيًا (الحد الأقصى 0%) حتى إدخال TDS/COA ومعدل الإضافة الخاص بهذا المنتج؛ لا يوجد معدل عام صالح لكل Premix.',isReference:true},
 {id:'l-lysine-hcl',name:'لايسين HCl صناعي',nameEn:'L-Lysine HCl feed grade',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{cp_pct:94.4,total_lysine_pct:78.8},source:'ADM feed-grade specification (2006)',sourceUrl:'https://robinsonbioproducts.com/wp-content/uploads/2015/01/adm/Lysine%20SPEC.pdf',sourceBasis:'Manufacturer specification: lysine minimum 78.8%, crude protein 94.4%.',notes:'قيمة اللايسين الكلي الفعال؛ لا توجد قيمة SID في هذه المواصفة.',isReference:true},
 {id:'dl-methionine',name:'دي إل ميثيونين',nameEn:'DL-Methionine feed grade 99%',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{cp_pct:58.1,total_methionine_pct:99,product_digestibility_pct:100},source:'Evonik MetAMINO product information, Oct 2024',sourceUrl:'https://products.evonik.com/assets/22/24/PI_MetAMINO_October_2024_EN_FINAL_EN_Asset_3142224.pdf',sourceBasis:'Assay methionine 99%; manufacturer digestibility matrix 100%; CP 58.1%. Digestibility is not an SID coefficient.',notes:'لم نضع ME poultry estimate في حقل AMEn لأنه منشور كـ ME estimated وليس AMEn. لا تساوي digestibility المعلنة SID.',isReference:true},
 {id:'l-threonine',name:'إل ثريونين',nameEn:'L-Threonine feed grade 98.5%',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{cp_pct:72.4,total_threonine_pct:98.5,product_digestibility_pct:100},source:'Evonik ThreAMINO product information, Oct 2024',sourceUrl:'https://products.evonik.com/assets/22/29/PI_ThreAMINO_October_2024_EN_FINAL_EN_Asset_3142229.pdf',sourceBasis:'Assay threonine 98.5%; manufacturer digestibility matrix 100%; CP 72.4%. Digestibility is not SID.',notes:'ME poultry listed as ME, not AMEn; left out of the AMEn field. Digestibility is not SID.',isReference:true},
 {id:'l-valine',name:'إل فالين',nameEn:'L-Valine feed grade',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{dm_pct:98.5,moisture_pct:1.5,cp_pct:72.1,total_valine_pct:96.5,sid_valine_pct:96.5 ,product_digestibility_pct:100},source:'Feedtables – L-Valine',sourceUrl:'https://www.feedtables.com/content/l-valine',sidSource:'Feedtables – standardized ileal digestibility (poultry)',sidSourceUrl:'https://www.feedtables.com/content/valine-ileal-standardized-poultry',sourceBasis:'Valine 96.5% as fed, DM 98.5%, CP 72.1%, SID Val 965 g/kg as-fed; no ME/AMEn value assumed.',notes:'لا توجد قيمة ME أو AMEn مدخلة؛ SID مأخوذ من Feedtables ويجب مطابقته مع شهادة المورد.',isReference:true},
 {id:'l-tryptophan',name:'إل تريبتوفان',nameEn:'L-Tryptophan feed grade',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{},source:'No verified manufacturer matrix yet',sourceUrl:'',sourceBasis:'No numeric values seeded.',notes:'الحد الأقصى 0% افتراضيًا حتى إدخال معدل المورد/حد استخدام موثق؛ أدخل النقاوة والمادة الفعالة ومعامل الهضم من شهادة مصنع موثقة.',isReference:true},
 {id:'l-lysine-hcl-feedtables',name:'لايسين HCl (متوسط Feedtables)',nameEn:'L-Lysine HCl – Feedtables matrix',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{dm_pct:99.5,moisture_pct:0.5,cp_pct:95.4,amen_kcal_kg:3350,total_lysine_pct:79.8,sid_lysine_pct:79.8,product_digestibility_pct:100},source:'Feedtables – L-Lysine HCl',sourceUrl:'https://www.feedtables.com/content/l-lysine-hcl',sidSource:'Feedtables – standardized ileal digestibility (poultry)',sidSourceUrl:'https://www.feedtables.com/content/lysine-ileal-standardized-poultry',sourceBasis:'Feedtables matrix as-fed: DM 99.5%, CP 95.4%, AMEn broiler 3350 kcal/kg, SID Lys 798 g/kg.',notes:'متوسط قاعدة Feedtables وليس ضمان منتج ADM؛ لا تخلطه مع مواصفة ADM 78.8% دون مطابقة شهادة المورد.',isReference:true},
 {id:'dl-methionine-feedtables',name:'دي إل ميثيونين (متوسط Feedtables)',nameEn:'DL-Methionine – Feedtables matrix',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:1,nutrients:{dm_pct:99.5,moisture_pct:0.5,cp_pct:58.4,amen_kcal_kg:4630,total_methionine_pct:99,total_methionine_cystine_pct:99,sid_lysine_pct:0,sid_methionine_pct:99,sid_methionine_cystine_pct:99,sid_threonine_pct:0,sid_valine_pct:0,sid_isoleucine_pct:0,sid_arginine_pct:0,sid_tryptophan_pct:0,sid_leucine_pct:0,ca_pct:0,p_available_pct:0,product_digestibility_pct:100},source:'Feedtables – DL-Methionine',sourceUrl:'https://www.feedtables.com/content/dl-methionine',sidSource:'Feedtables – standardized ileal digestibility (poultry)',sidSourceUrl:'https://www.feedtables.com/content/methionine-ileal-standardized-poultry',sourceBasis:'Feedtables as-fed matrix: DM 99.5%, CP 58.4%, AMEn broiler 4630 kcal/kg, SID Met 990 g/kg and SID Met+Cys 990 g/kg; zero contribution assigned to other amino acids and minerals for pure DL-methionine.',notes:'السعر غير متاح ويجب إدخاله من المورد. حد 1% سقف حسابي احترازي للمحسّن وليس توصية إضافة أو حدًا رسميًا؛ شهادة المورد واحتياج المرحلة هما المرجع.',isReference:true},
 {id:'l-threonine-feedtables',name:'إل ثريونين (متوسط Feedtables)',nameEn:'L-Threonine – Feedtables matrix',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:0,nutrients:{dm_pct:99.5,moisture_pct:0.5,cp_pct:73.1,amen_kcal_kg:3000,total_threonine_pct:99,sid_threonine_pct:99,product_digestibility_pct:100},source:'Feedtables – L-Threonine',sourceUrl:'https://www.feedtables.com/content/l-threonine',sidSource:'Feedtables – standardized ileal digestibility (poultry)',sidSourceUrl:'https://feedtables.com/content/threonine-ileal-standardized-poultry',sourceBasis:'Feedtables as-fed matrix: DM 99.5%, CP 73.1%, AMEn broiler 3000 kcal/kg, SID Thr 990 g/kg.',notes:'متوسط قاعدة بيانات؛ طابقه مع شهادة المورد. معامل الهضم المعلن 100% لا يعني أن جميع منتجات الثريونين متطابقة.',isReference:true},
 {id:'l-tryptophan-feedtables',name:'إل تريبتوفان (متوسط Feedtables)',nameEn:'L-Tryptophan – Feedtables matrix',category:'أحماض أمينية صناعية',priceEgpKg:null,minInclusionPct:0,maxInclusionPct:2,nutrients:{dm_pct:99.7,moisture_pct:0.3,cp_pct:84,amen_kcal_kg:5850,total_tryptophan_pct:97.7,sid_tryptophan_pct:97.7,product_digestibility_pct:100},source:'Feedtables – L-Tryptophan',sourceUrl:'https://www.feedtables.com/content/l-tryptophan',sidSource:'Feedtables – standardized ileal digestibility (poultry)',sidSourceUrl:'https://www.feedtables.com/content/tryptophan-ileal-standardized-poultry',sourceBasis:'Feedtables as-fed matrix: DM 99.7%, CP 84%, AMEn broiler 5850 kcal/kg, SID Trp 977 g/kg.',notes:'متوسط قاعدة بيانات؛ طابق النقاوة والتحليل مع شهادة المورد.',isReference:true},

 ({...ref('soybean-meal-44-46','كسب فول الصويا 44–46% (مصفوفة مرجعية)','Soybean meal low protein type 44–46 (reference matrix)','بروتين نباتي',87.7,49.5,7.2,1.9,10.6,{ca:3.9,p:7.1,k:24.5,na:0.09,cl:0.5,mg:3.3},{arg:7.3,ile:4.6,leu:7.6,lys:6.2,met:1.4,cys:1.5,thr:3.9,trp:1.4,val:4.8},'https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil','مصفوفة Feedtables لوجبة صويا 46% protein + oil: CP 43.5% as-fed، قريبة من وصف سوق 44% CP وليست شهادة تحليل للدفعة. طاقة AMEn broiler وSID وP المتاح من Feedtables؛ يجب مطابقتها مع تحليل المورد.',{sid_lysine_pct:2.38,sid_methionine_pct:0.56,sid_methionine_cystine_pct:1.06,sid_threonine_pct:1.39,sid_valine_pct:1.8,sid_isoleucine_pct:1.73,sid_arginine_pct:2.86,sid_tryptophan_pct:0.53,sid_leucine_pct:2.88,p_available_pct:0.14},'Feedtables – soybean meal 46% protein + oil; poultry SID/AMEn/available P','https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil'),nutrients:{...ref('soybean-meal-44-46','كسب فول الصويا 44–46%','Soybean meal low protein type 44–46','بروتين نباتي',87.7,49.5,7.2,1.9,10.6,{ca:3.9,p:7.1,k:24.5,na:0.09,cl:0.5,mg:3.3},{arg:7.3,ile:4.6,leu:7.6,lys:6.2,met:1.4,cys:1.5,thr:3.9,trp:1.4,val:4.8},'https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil','Feedtables reference matrix').nutrients,amen_kcal_kg:2220,cp_pct:43.5,ee_pct:1.7,cf_pct:6.3,ca_pct:0.34,p_total_pct:0.62,p_available_pct:0.14,k_pct:2.15,na_pct:0.008,cl_pct:0.04,magnesium_pct:0.29,sid_lysine_pct:2.38,sid_methionine_pct:0.56,sid_methionine_cystine_pct:1.06,sid_threonine_pct:1.39,sid_valine_pct:1.8,sid_isoleucine_pct:1.73,sid_arginine_pct:2.86,sid_tryptophan_pct:0.53,sid_leucine_pct:2.88},sidSource:'Feedtables – soybean meal 46% protein + oil, poultry SID',sidSourceUrl:'https://www.feedtables.com/content/soybean-meal-oil-5-46-protein-oil',priceEgpKg:26.5,priceSource:'علف برو – بورصة خامات الأعلاف 24-12-2026 (كسب 44%)',priceSourceUrl:'https://alafpro.com/prices/',priceUpdatedAt:'2026-12-24',maxInclusionPct:100,inclusionBasis:'مصفوفة مرجعية قريبة من وصف سوق 44% CP؛ ليست تحليل الدفعة. يظل حد الاستخدام ناتجًا عن القيود الغذائية وخصائص الخامة الفعلية.'}),
 marketOnly('soybean-meal-46-market','كسب فول الصويا 46% (سعر سوق)','Soybean meal 46%','بروتين نباتي',27.4,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','27,400 ج.م/طن. لا تستخدم مصفوفة 48% بدلًا منه.'),
 marketOnly('sunflower-meal-36-market','كسب عباد الشمس 36% (سعر سوق)','Sunflower meal 36%','بروتين نباتي',20,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','20,000 ج.م/طن. موقوف حتى تحليل الألياف ونوع الاستخلاص.',{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: 5% قبل 3 أسابيع و10% بعد 3 أسابيع؛ إرشادي ويتطلب مطابقة جودة الخامة.'),
 marketOnly('wheat-bran-market','ردة قمح / نخالة خشنة','Wheat bran','حبوب ومخلفات',14.25,'علف برو – بورصة خامات الأعلاف 24-12-2026','https://alafpro.com/prices/','14,250 ج.م/طن. غير موصى بها قبل 3 أسابيع وحتى 5% بعد 3 أسابيع.',{starter:0,grower:0,grower1:0,grower2:0,finisher:5,finisher1:5,finisher2:5,finisher3:5},'Aviagen: غير موصى بها قبل 3 أسابيع؛ حتى 5% بعد 3 أسابيع.'),
 marketOnly('corn-gluten-feed-market','جلوتوفيد / Corn Gluten Feed','Corn gluten feed','بروتين ومخلفات نباتية',15.2,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','15,200 ج.م/طن. يلزم تحليل البروتين والألياف والسموم الفطرية.',{starter:3,grower:3,grower1:3,grower2:3,finisher:5,finisher1:5,finisher2:5,finisher3:5},'Aviagen: 3% قبل 3 أسابيع و5% بعد 3 أسابيع.'),
 marketOnly('corn-gluten-meal-60-market','جلوتين ذرة 60%','Corn gluten meal 60%','بروتين نباتي مركز',42.5,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','42,500 ج.م/طن. يلزم تحليل مطابق وتوازن الليسين.',{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: 5% قبل 3 أسابيع و10% بعد 3 أسابيع.'),
 marketOnly('peanut-meal-market','كسب فول سوداني','Peanut meal','بروتين نباتي',14.5,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','14,500 ج.م/طن. لا يستخدم قبل تحليل الأفلاتوكسين ومصفوفة الخامة.'),
 marketOnly('cottonseed-meal-market','كسب بذرة القطن منخفض الجوسيبول','Cottonseed meal low gossypol','بروتين نباتي',25,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','25,000 ج.م/طن. الحد مشروط بانخفاض الجوسيبول؛ يلزم تحليل.',{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: 5% قبل 3 أسابيع و10% بعد 3 أسابيع للمنتج منخفض الجوسيبول.'),
 marketOnly('linseed-meal-market','كسب الكتان','Linseed meal','بروتين نباتي',25,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','25,000 ج.م/طن. يلزم تحديد طريقة الاستخلاص وتحليل الخامة.'),
 marketOnly('full-fat-soy-local-market','فول صويا كامل الدهن محلي','Full-fat soybeans local','حبوب زيتية',28.5,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','28,500 ج.م/طن. لا تستخدم مصفوفة كسب الصويا لهذا المنتج.'),
 marketOnly('corn-flakes-market','كورن فليك ذرة','Corn flakes','حبوب معالجة',16.7,'Filcatalog – أسعار خامات الأعلاف 24-12-2026','https://filcatalog.com/أسعار-الأعلاف-اليوم/','16,700 ج.م/طن. يلزم تحليل المنتج المعالج.'),
 marketOnly('soybean-hulls-market','قشر فول الصويا','Soybean hulls','ألياف ومخلفات نباتية',null,'السوق المصري – نطاق منشور 15,000–16,000 ج.م/طن','https://filcatalog.com/أسعار-الأعلاف-اليوم/','لا توجد قيمة سعر مفردة موثوقة؛ أدخل عرض المورد ومصفوفة الخامة.'),
 marketOnly('ddgs-market','DDGS ذرة','Distillers dried grains with solubles','بروتين ومخلفات تخمير',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','يلزم تحليل الزيت والألياف والسموم الفطرية والسعر الفعلي.',{starter:6,grower:6,grower1:6,grower2:6,finisher:15,finisher1:15,finisher2:15,finisher3:15},'Aviagen: 6% قبل 3 أسابيع و15% بعد 3 أسابيع.'),
 marketOnly('barley-market','شعير مع إنزيمات','Barley with enzymes','حبوب طاقة',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','حد الاستخدام مشروط بالإنزيمات المناسبة.',{starter:3,grower:3,grower1:3,grower2:3,finisher:15,finisher1:15,finisher2:15,finisher3:15},'Aviagen: 3% قبل 3 أسابيع و15% بعد 3 أسابيع مع الإنزيمات.'),
 marketOnly('oats-market','شوفان مع إنزيمات','Oats with enzymes','حبوب طاقة',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','حد الاستخدام مشروط بالإنزيمات المناسبة.',{starter:5,grower:5,grower1:5,grower2:5,finisher:15,finisher1:15,finisher2:15,finisher3:15},'Aviagen: 5% قبل 3 أسابيع و15% بعد 3 أسابيع مع الإنزيمات.'),
 marketOnly('rice-bran-market','نخالة أرز','Rice bran','حبوب ومخلفات',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','يلزم تحديد درجة النخالة ومحتوى الزيت والتزنخ.',{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: 5% قبل 3 أسابيع و10% بعد 3 أسابيع.'),
 marketOnly('canola-meal-market','كسب كانولا','Canola meal','بروتين نباتي',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','يلزم تحليل الألياف والجلوكوسينولات.',{starter:5,grower:5,grower1:5,grower2:5,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: 5% قبل 3 أسابيع و10% بعد 3 أسابيع.'),
 marketOnly('rapeseed-meal-market','كسب بذور اللفت','Rapeseed meal','بروتين نباتي',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','يلزم تحليل الجلوكوسينولات.',{starter:5,grower:5,grower1:5,grower2:5,finisher:5,finisher1:5,finisher2:5,finisher3:5},'Aviagen: 5% في المرحلتين.'),
 marketOnly('cassava-meal-market','كسافا منخفضة HCN','Low-HCN cassava meal','مصدر نشا وطاقة',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','لا تستخدم قبل تحليل HCN.',{starter:20,grower:20,grower1:20,grower2:20,finisher:30,finisher1:30,finisher2:30,finisher3:30},'Aviagen: 20% قبل 3 أسابيع و30% بعد 3 أسابيع للكسافا منخفضة HCN فقط.'),
 marketOnly('palm-kernel-meal-market','كسب نواة النخيل مع إنزيمات','Palm kernel meal with enzymes','بروتين ومخلفات نباتية',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','غير موصى به قبل 3 أسابيع؛ يلزم الإنزيم المناسب.',{starter:0,grower:0,grower1:0,grower2:0,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: غير موصى به قبل 3 أسابيع وحتى 10% بعد 3 أسابيع مع الإنزيمات.'),
 marketOnly('copra-meal-market','كسب جوز الهند مع إنزيمات','Copra meal with enzymes','بروتين ومخلفات نباتية',null,'لا يوجد سعر سوق موثق في نشرة اليوم','','غير موصى به قبل 3 أسابيع؛ يلزم الإنزيم المناسب.',{starter:0,grower:0,grower1:0,grower2:0,finisher:10,finisher1:10,finisher2:10,finisher3:10},'Aviagen: غير موصى به قبل 3 أسابيع وحتى 10% بعد 3 أسابيع مع الإنزيمات.'),
 marketOnly('palm-olein-oil-market','زيت أولين النخيل المكرر','Refined palm olein','دهون',68.5,'أسعار الزيوت في مصر – 21-12-2026','https://www.zyotwdhon.com/egypt-oil-prices','68,500 ج.م/طن. لا يدخل التحسين قبل إدخال AMEn/ME ومصفوفة الأحماض الدهنية.'),
 ({id:'soybean-oil-market',name:'زيت صويا مكرر (متوسط Feedtables)',nameEn:'Refined soybean oil – Feedtables average',category:'دهون',priceEgpKg:79,priceSource:'أسعار الزيوت في مصر – 26-12-2026 (سعر استرشادي بالجملة)',priceSourceUrl:'https://www.zyotwdhon.com/egypt-oil-prices',priceUpdatedAt:'2026-12-26',minInclusionPct:0,maxInclusionPct:100,nutrients:{dm_pct:100,moisture_pct:0,amen_kcal_kg:8980,cp_pct:0,ee_pct:99.9,cf_pct:0,ca_pct:0,p_total_pct:0,p_available_pct:0,k_pct:0,na_pct:0,cl_pct:0,magnesium_pct:0,sid_lysine_pct:0,sid_methionine_pct:0,sid_methionine_cystine_pct:0,sid_threonine_pct:0,sid_valine_pct:0,sid_isoleucine_pct:0,sid_arginine_pct:0,sid_tryptophan_pct:0,sid_leucine_pct:0},source:'Feedtables – Soybean oil',sourceUrl:'https://www.feedtables.com/content/soybean-oil',sourceBasis:'AMEn broiler 8,980 kcal/kg as-fed من Feedtables؛ الزيت لا يمد العليقة ببروتين أو أحماض أمينية SID. السعر 79,000 ج.م/طن من نشرة سوق زيوت مصر 26-12-2026، وهو استرشادي وليس عرض توريد.',notes:'سعر استرشادي للزيت المكرر؛ تحقق من نوع الزيت وجودته وسعر التسليم. الحد الأعلى غير محدد من الشركة؛ لا تعتبر كمية الزيت الناتجة توصية قبل مراجعة العليقة الكاملة.',isReference:true}),
 marketOnly('sunflower-oil-market','زيت عباد الشمس المكرر','Refined sunflower oil','دهون',90,'أسعار الزيوت في مصر – 21-12-2026','https://www.zyotwdhon.com/egypt-oil-prices','90,000 ج.م/طن. لا يدخل التحسين قبل إدخال مصفوفة طاقة وأحماض دهنية.'),
 marketOnly('corn-oil-market','زيت ذرة مكرر','Refined corn oil','دهون',90,'أسعار الزيوت في مصر – 21-12-2026','https://www.zyotwdhon.com/egypt-oil-prices','90,000 ج.م/طن. لا يدخل التحسين قبل إدخال مصفوفة طاقة وأحماض دهنية.')

];
export const NUTRIENT_FIELDS:{key:NutrientKey;label:string;unit:string}[]=[
 {key:'dm_pct',label:'DM المادة الجافة',unit:'%'},{key:'moisture_pct',label:'Moisture الرطوبة (100-DM)',unit:'%'},{key:'product_digestibility_pct',label:'Digestibility coefficient (not SID)',unit:'%'},{key:'digestible_lysine_pct',label:'Lysine digestible (Cobb)',unit:'%'},{key:'digestible_methionine_cystine_pct',label:'Met+Cys digestible (Cobb)',unit:'%'},{key:'digestible_methionine_pct',label:'Methionine digestible (Cobb)',unit:'%'},{key:'digestible_threonine_pct',label:'Threonine digestible (Cobb)',unit:'%'},{key:'digestible_valine_pct',label:'Valine digestible (Cobb)',unit:'%'},{key:'digestible_isoleucine_pct',label:'Isoleucine digestible (Cobb)',unit:'%'},{key:'digestible_arginine_pct',label:'Arginine digestible (Cobb)',unit:'%'},{key:'digestible_tryptophan_pct',label:'Tryptophan digestible (Cobb)',unit:'%'},{key:'digestible_leucine_pct',label:'Leucine digestible (Cobb)',unit:'%'},{key:'me_kcal_kg',label:'ME الطاقة حسب Ross',unit:'kcal/kg'},{key:'amen_kcal_kg',label:'AMEn الطاقة من Feedipedia',unit:'kcal/kg'},{key:'cp_pct',label:'CP البروتين الخام',unit:'%'},{key:'ee_pct',label:'EE الدهون',unit:'%'},{key:'cf_pct',label:'CF الألياف الخام',unit:'%'},
 {key:'ca_pct',label:'Ca الكالسيوم',unit:'%'},{key:'p_total_pct',label:'P الفوسفور الكلي',unit:'%'},{key:'p_available_pct',label:'P الفوسفور المتاح',unit:'%'},{key:'na_pct',label:'Na الصوديوم',unit:'%'},{key:'k_pct',label:'K البوتاسيوم',unit:'%'},{key:'cl_pct',label:'Cl الكلوريد',unit:'%'},{key:'magnesium_pct',label:'Mg الماغنسيوم',unit:'%'},
 {key:'total_lysine_pct',label:'Lysine كلي',unit:'%'},{key:'total_methionine_pct',label:'Methionine كلي',unit:'%'},{key:'total_cystine_pct',label:'Cystine كلي',unit:'%'},{key:'total_methionine_cystine_pct',label:'Met+Cys كلي',unit:'%'},{key:'total_threonine_pct',label:'Threonine كلي',unit:'%'},{key:'total_valine_pct',label:'Valine كلي',unit:'%'},{key:'total_isoleucine_pct',label:'Isoleucine كلي',unit:'%'},{key:'total_arginine_pct',label:'Arginine كلي',unit:'%'},{key:'total_tryptophan_pct',label:'Tryptophan كلي',unit:'%'},{key:'total_leucine_pct',label:'Leucine كلي',unit:'%'},
 {key:'sid_lysine_pct',label:'Lysine SID',unit:'%'},{key:'sid_methionine_pct',label:'Methionine SID',unit:'%'},{key:'sid_methionine_cystine_pct',label:'Met+Cys SID',unit:'%'},{key:'sid_threonine_pct',label:'Threonine SID',unit:'%'},{key:'sid_valine_pct',label:'Valine SID',unit:'%'},{key:'sid_isoleucine_pct',label:'Isoleucine SID',unit:'%'},{key:'sid_arginine_pct',label:'Arginine SID',unit:'%'},{key:'sid_tryptophan_pct',label:'Tryptophan SID',unit:'%'},{key:'sid_leucine_pct',label:'Leucine SID',unit:'%'},
 {key:'choline_mg_kg',label:'Choline كولين',unit:'mg/kg'},{key:'linoleic_acid_pct',label:'Linoleic acid حمض اللينوليك',unit:'%'},
 {key:'vitamin_a_iu_kg',label:'Vitamin A',unit:'IU/kg'},{key:'vitamin_d3_iu_kg',label:'Vitamin D3',unit:'IU/kg'},{key:'vitamin_e_iu_kg',label:'Vitamin E',unit:'IU/kg'},{key:'vitamin_k_mg_kg',label:'Vitamin K',unit:'mg/kg'},
 {key:'thiamin_mg_kg',label:'Thiamin B1',unit:'mg/kg'},{key:'riboflavin_mg_kg',label:'Riboflavin B2',unit:'mg/kg'},{key:'niacin_mg_kg',label:'Niacin',unit:'mg/kg'},{key:'pantothenic_acid_mg_kg',label:'Pantothenic acid',unit:'mg/kg'},{key:'pyridoxine_mg_kg',label:'Pyridoxine B6',unit:'mg/kg'},{key:'biotin_mg_kg',label:'Biotin',unit:'mg/kg'},{key:'folic_acid_mg_kg',label:'Folic acid',unit:'mg/kg'},{key:'vitamin_b12_mg_kg',label:'Vitamin B12',unit:'mg/kg'},
 {key:'copper_mg_kg',label:'Copper نحاس',unit:'mg/kg'},{key:'iodine_mg_kg',label:'Iodine يود',unit:'mg/kg'},{key:'iron_mg_kg',label:'Iron حديد',unit:'mg/kg'},{key:'manganese_mg_kg',label:'Manganese منجنيز',unit:'mg/kg'},{key:'selenium_mg_kg',label:'Selenium سيلينيوم',unit:'mg/kg'},{key:'zinc_mg_kg',label:'Zinc زنك',unit:'mg/kg'}
];
export const SOURCE_REFERENCES=[
 {title:'Aviagen – Ross Technical Note: Alternative Feed Ingredients (2017)',url:'https://aviagen.com/assets/Tech_Center/Ross_Tech_Articles/RossTechNote-AltFeedIngredients-2017-EN.pdf',details:'جدول الحدود القصوى الموصى بها لبعض الخامات البديلة في بداري التسمين حسب العمر؛ بعض الحدود مشروطة بالإنزيمات وجودة الخامة.'},
 {title:'علف برو – بورصة أسعار خامات الأعلاف في مصر (24-12-2026)',url:'https://alafpro.com/prices/',details:'سعر استرشادي يومي للذرة الصفراء 14,700 جنيه/طن؛ لا يُستخدم بدل عرض سعر المورد أو سعر التسليم الفعلي.'},
 {title:'Filcatalog – أسعار خامات الأعلاف في مصر (24-12-2026)',url:'https://filcatalog.com/أسعار-الأعلاف-اليوم/',details:'أسعار منشورة لكسب الصويا 46%، كسب عباد الشمس، الجلوتوفيد، جلوتين الذرة، الردة، كسب الفول السوداني، بذور القطن، فول الصويا كامل الدهن والكورن فليك.'},
 {title:'Feedipedia – Soybean meal low protein type 44–46',url:'https://www.feedipedia.org/node/11682',details:'متوسط التحليل للنوع 44–46: DM 87.7%، CP 49.5% DM، AMEn broiler 10.6 MJ/kg DM، والأحماض الأمينية الكلية. لا يمثل ضمان دفعة المورد.'},
 {title:'أسعار الزيوت في مصر (21-12-2026)',url:'https://www.zyotwdhon.com/egypt-oil-prices',details:'أسعار استرشادية بالجملة: زيت أولين النخيل 68,500، زيت الصويا 79,000، زيت عباد الشمس والذرة 90,000 ج.م/طن.'},
 {title:'كيم برج – مواصفات DCP وMCP لدرجة الأعلاف',url:'https://www.chemborg.com/dcp.html',details:'مصدر مصري لمواصفات فوسفات الأعلاف وشهادات التحليل؛ لا ينشر سعرًا عامًا ويحدد السعر بعرض حسب الكمية والتسليم.'},
 {title:'Ross Broiler Nutrition Specifications 2022',url:ROSS_URL,details:'جداول الاحتياجات الثلاثة حسب وزن التسويق والمراحل العمرية وملحق نسب توازن البروتين.'},
 {title:'Indian River Broiler Nutrition Specifications 2022',url:INDIAN_RIVER_URL,details:'مواصفات Indian River للطيور as-hatched حسب ثلاث فئات لوزن التسويق؛ تم إدخالها كملفات مستقلة مع مصدرها الأصلي.'},
 {title:'Arbor Acres Broiler Nutrition Specifications 2022',url:AA_URL,details:'المواصفات الرسمية لفئات وزن التسويق الثلاث.'},
 {title:'Cobb500 Broiler Performance & Nutrition Supplement 2022',url:COBB_URL,details:'جداول الطيور الصغيرة والمتوسطة والكبيرة؛ الطاقة AMEn والأحماض الأمينية القابلة للهضم.'},
 {title:'Hubbard Efficiency Plus Broiler Guide and Nutrient Specifications (V-2026-09)',url:HUBBARD_URL,details:'أمثلة مواصفات غذائية لوزني تسويق 1.8–2.2 kg و2.2–3.0 kg، تشمل total وdigestible amino acids ونطاقات CP وCa وavailable P وNa وCl.'},
 {title:'Feedipedia – Yellow maize',url:'https://www.feedipedia.org/node/11668',details:'تحليل الذرة الصفراء وAMEn والأحماض الأمينية الكلية.'},
 {title:'Feedipedia – Soybean meal type 48',url:'https://www.feedipedia.org/node/674',details:'تحليل كسب الصويا Type 48 والمعادن والأحماض الأمينية الكلية.'},
 {title:'Feedipedia – Wheat',url:'https://www.feedipedia.org/node/12754',details:'التحليل التقريبي والمعادن وAMEn للدجاج اللاحم.'},
 {title:'Feedipedia – Sorghum',url:'https://www.feedipedia.org/node/11655',details:'التحليل التقريبي والمعادن وAMEn للدجاج اللاحم.'},
 {title:'Feedipedia – Fish meal',url:'https://www.feedipedia.org/node/208',details:'التباين في التركيب ومخاطر الجودة.'},
 {title:'Feedipedia – Sunflower meal',url:'https://www.feedipedia.org/node/732',details:'تأثير التقشير والاستخلاص والألياف.'},
 {title:'ADM L-Lysine HCl specification',url:'https://robinsonbioproducts.com/wp-content/uploads/2015/01/adm/Lysine%20SPEC.pdf',details:'لايسين 78.8% وبروتين خام 94.4% حسب مواصفة المنتج.'},
 {title:'Evonik MetAMINO – DL-Methionine feed grade 99%',url:'https://products.evonik.com/assets/22/24/PI_MetAMINO_October_2024_EN_FINAL_EN_Asset_3142224.pdf',details:'مواصفة المصنع: ميثيونين 99%، هضم معلن 100%، CP 58.1%. معامل الهضم لا يساوي SID.'},
 {title:'Evonik ThreAMINO – L-Threonine feed grade 98.5%',url:'https://products.evonik.com/assets/22/29/PI_ThreAMINO_October_2024_EN_FINAL_EN_Asset_3142229.pdf',details:'مواصفة المصنع: ثريونين 98.5%، هضم معلن 100%، CP 72.4%.'},
 {title:'Feedtables – L-Valine',url:'https://www.feedtables.com/content/l-valine',details:'بيانات L-Valine: AMEn broiler 5260 kcal/kg، Valine 96.5% as-fed، ومادة جافة 98.5%.'},
 {title:'PubChem – Sodium chloride',url:'https://pubchem.ncbi.nlm.nih.gov/compound/Sodium-Chloride',details:'التركيب الكيميائي ووزن NaCl الجزيئي؛ تم حساب الكسور الوزنية النظرية للصوديوم والكلوريد.'},
 {title:'Adedokun et al. 2008 – Standardized ileal amino acid digestibility of plant feedstuffs in broiler chickens and turkey poults',url:'https://pubmed.ncbi.nlm.nih.gov/19038810/',details:'دراسة قياس SID لمكونات نباتية في كتاكيت اللحم؛ تُظهر أهمية العمر وطريقة تصحيح الفقد الداخلي.'},
 {title:'Ravindran & Bryden 1999 – Amino acid availability in poultry',url:'https://doi.org/10.1071/AR98174',details:'مراجعة منهجيات تقدير إتاحة الأحماض الأمينية وتفضيل قياسات الهضم اللفائفي على تحليل الزرق.'},
 {title:'Pesti et al. 2024 – Teaching the principles of least-cost poultry feed formulation utilizing Solver',url:'https://pubmed.ncbi.nlm.nih.gov/38547672/',details:'Poultry Science 103:103636. يشرح استخدام الروتينات الخطية في Excel Solver لتعليم تركيب علائق الدواجن الأقل تكلفة.'},
 {title:'Khulel 2020 – Using Microsoft Excel in formulating poultry rations by linear programming',url:'https://epsj.journals.ekb.eg/article_95720_79a1ffd9748c6785eaa6b18f67966cf5.pdf',details:'تطبيق برمجة خطية لتركيب علائق دواجن باستخدام خامات شائعة وSolver.'},
 {title:'Microsoft Support – Define and solve a problem by using Solver',url:'https://support.microsoft.com/en-us/excel/define-and-solve-a-problem-by-using-solver',details:'التوثيق الرسمي يحدد الخلايا المتغيرة ودالة الهدف والقيود، ويشرح اختيار Simplex LP للمسائل الخطية.'},
 {title:'Feedtables – SID lysine in poultry feed ingredients',url:'https://www.feedtables.com/content/lysine-ileal-standardized-poultry',details:'قيم SID lysine في الدواجن بوحدة g/kg as-fed؛ منفصلة عن إجمالي اللايسين.'},
 {title:'Feedtables – SID methionine in poultry feed ingredients',url:'https://www.feedtables.com/content/methionine-ileal-standardized-poultry',details:'قيم SID methionine في الدواجن بوحدة g/kg as-fed.'},
 {title:'Feedtables – SID methionine + cystine in poultry feed ingredients',url:'https://www.feedtables.com/content/methionine-cystine-ileal-standardized-poultry',details:'قيم SID Met+Cys في الدواجن بوحدة g/kg as-fed.'},
 {title:'Feedtables – SID threonine in poultry feed ingredients',url:'https://feedtables.com/content/threonine-ileal-standardized-poultry',details:'قيم SID threonine في الدواجن بوحدة g/kg as-fed.'},
 {title:'Feedtables – SID valine in poultry feed ingredients',url:'https://www.feedtables.com/content/valine-ileal-standardized-poultry',details:'قيم SID valine في الدواجن بوحدة g/kg as-fed.'},
 {title:'Feedtables – SID tryptophan in poultry feed ingredients',url:'https://www.feedtables.com/content/tryptophan-ileal-standardized-poultry',details:'قيم SID tryptophan في الدواجن بوحدة g/kg as-fed.'},
 {title:'Feedtables – L-Lysine HCl',url:'https://www.feedtables.com/content/l-lysine-hcl',details:'تحليل منتج L-Lysine HCl، AMEn، والـ SID lysine بوحدة g/kg as-fed.'},
 {title:'Feedtables – DL-Methionine',url:'https://www.feedtables.com/content/dl-methionine',details:'تحليل DL-Methionine، AMEn، وSID methionine وMet+Cys.'},
 {title:'Feedtables – L-Threonine',url:'https://www.feedtables.com/content/l-threonine',details:'تحليل L-Threonine، AMEn، وSID threonine.'},
 {title:'Feedtables – L-Tryptophan',url:'https://www.feedtables.com/content/l-tryptophan',details:'تحليل L-Tryptophan، AMEn، وSID tryptophan.'}
];

export const ROSS_AA_RATIOS = [
 {age:'0–10 أيام',metCys:76,met:42,thr:67,val:76,ile:67,arg:106,trp:16,leu:110},
 {age:'11–24 يومًا',metCys:78,met:43,thr:67,val:77,ile:68,arg:108,trp:16,leu:110},
 {age:'25–39 يومًا',metCys:80,met:44,thr:67,val:78,ile:69,arg:108,trp:16,leu:110},
 {age:'40–51 يومًا',metCys:80,met:44,thr:67,val:78,ile:69,arg:110,trp:16,leu:110},
 {age:'أكثر من 52 يومًا',metCys:80,met:44,thr:67,val:80,ile:70,arg:112,trp:16,leu:110},
];
