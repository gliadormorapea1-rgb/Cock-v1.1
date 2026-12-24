import type {LivestockSpeciesId} from './livestockData';

export type RequirementMetric = {key:string;labelAr:string;value:number|string;unit:string;basis:string;note?:string};
export interface LivestockRequirementProfile {
 id:string;speciesId:LivestockSpeciesId;speciesNameAr:string;productionClass:string;stage:string;
 referenceAnimal:string;metrics:RequirementMetric[];sourceName:string;sourceUrl:string;
 sourceId:string;status:'reference_profile'|'general_guidance'|'allometric_formula'|'not_available';
 applicability:string;limitations:string;
}
const merckDairy='https://www.merckvetmanual.com/management-and-nutrition/nutrition-dairy-cattle/nutritional-requirements-of-dairy-cattle';
const merckSheep='https://www.merckvetmanual.com/management-and-nutrition/nutrition-sheep/nutritional-requirements-of-sheep';
const merckGoat='https://www.merckvetmanual.com/management-and-nutrition/nutrition-goats/nutritional-requirements-of-goats';
const msdBeef='https://www.msdvetmanual.com/management-and-nutrition/nutrition-beef-cattle/nutrient-requirements-of-beef-cattle';
const camelStudy='https://doi.org/10.1016/S0140-1963(05)80072-2';

type DairyRow={id:string;stage:string;bw:number;dmi:number;milk:number|null;cp:number;rdp:number;rup:number;mp:number;nel:number|null;me:number|null;ca:number;p:number;mg:number};
const dairyRows:DairyRow[]=[
 {id:'far-off-dry',stage:'جافة بعيدة عن الولادة (Far-off dry)',bw:740,dmi:13.9,milk:null,cp:12,rdp:10,rup:1.9,mp:5.2,nel:1.28,me:null,ca:.31,p:.19,mg:.13},
 {id:'close-up-dry',stage:'جافة قريبة من الولادة (Close-up)',bw:740,dmi:12.3,milk:null,cp:14.3,rdp:10,rup:4.3,mp:6.7,nel:1.49,me:null,ca:.39,p:.21,mg:.14},
 {id:'fresh',stage:'بداية حديثة بعد الولادة (Fresh)',bw:700,dmi:20.8,milk:35,cp:17.5,rdp:10,rup:7.5,mp:10.9,nel:1.7,me:null,ca:.64,p:.39,mg:.18},
 {id:'early-lactation',stage:'إدرار مبكر (Early lactation)',bw:675,dmi:25.8,milk:55,cp:17.4,rdp:10,rup:7.4,mp:10.2,nel:1.8,me:null,ca:.64,p:.39,mg:.18},
 {id:'mid-lactation',stage:'إدرار متوسط (Mid lactation)',bw:725,dmi:29.4,milk:43,cp:15.2,rdp:10,rup:5.2,mp:10.2,nel:1.65,me:null,ca:.60,p:.37,mg:.18},
 {id:'late-lactation',stage:'إدرار متأخر (Late lactation)',bw:740,dmi:27.4,milk:35,cp:14.1,rdp:10,rup:4.1,mp:10.1,nel:1.36,me:null,ca:.58,p:.35,mg:.17},
 {id:'heifer-6m',stage:'عجلة عمر 6 أشهر',bw:200,dmi:5,milk:null,cp:15,rdp:10,rup:5,mp:8.1,nel:null,me:2.26,ca:.78,p:.32,mg:.14},
 {id:'heifer-12m',stage:'عجلة عمر 12 شهرًا',bw:300,dmi:7,milk:null,cp:12.6,rdp:10,rup:2.6,mp:7,nel:null,me:2.09,ca:.58,p:.23,mg:.12},
 {id:'heifer-18m',stage:'عجلة عمر 18 شهرًا',bw:450,dmi:9.8,milk:null,cp:12,rdp:10,rup:2,mp:6.1,nel:null,me:1.92,ca:.44,p:.21,mg:.12},
 {id:'heifer-24m-closeup',stage:'عجلة عمر 24 شهرًا قريبة من الولادة',bw:595,dmi:11,milk:null,cp:15,rdp:10,rup:5,mp:14,nel:null,me:2.12,ca:.39,p:.19,mg:.12}
];
const dairyProfiles:LivestockRequirementProfile[]=dairyRows.map(r=>({
 id:'dairy-'+r.id,speciesId:'cattle',speciesNameAr:'الأبقار',productionClass:'أبقار حلاب كبيرة الحجم / عجلات',stage:r.stage,
 referenceAnimal:`وزن مرجعي ${r.bw} كجم${r.milk===null?'':`؛ إنتاج لبن ${r.milk} كجم/يوم`}`,
 metrics:[
  {key:'bw',labelAr:'وزن الجسم',value:r.bw,unit:'كجم',basis:'حيوان مرجعي'},
  {key:'dmi',labelAr:'الاستهلاك اليومي للمادة الجافة DMI',value:r.dmi,unit:'كجم/يوم',basis:'DM intake'},
  ...(r.milk===null?[]:[{key:'milk',labelAr:'إنتاج اللبن',value:r.milk,unit:'كجم/يوم',basis:'مرجع الحالة'}]),
  {key:'cp',labelAr:'البروتين الخام CP',value:r.cp,unit:'%',basis:'من DM'},
  {key:'rdp',labelAr:'البروتين المتحلل بالكرش RDP',value:r.rdp,unit:'%',basis:'من DM'},
  {key:'rup',labelAr:'البروتين غير المتحلل بالكرش RUP',value:r.rup,unit:'%',basis:'من DM'},
  {key:'mp',labelAr:'البروتين الممثل MP',value:r.mp,unit:'%',basis:'من DM'},
  ...(r.nel===null?[]:[{key:'nel',labelAr:'صافي الطاقة للإدرار NEₗ',value:r.nel,unit:'Mcal/kg',basis:'DM'}]),
  ...(r.me===null?[]:[{key:'me',labelAr:'الطاقة الممثلة ME',value:r.me,unit:'Mcal/kg',basis:'DM'}]),
  {key:'ndf',labelAr:'الحد الإرشادي للألياف NDF',value:'25–33',unit:'%',basis:'من DM'},
  {key:'forage-ndf',labelAr:'NDF من الأعلاف الخشنة',value:'19–25',unit:'%',basis:'من DM'},
  {key:'starch',labelAr:'النشا الأقصى',value:r.milk===null?'15–20':'22–30',unit:'%',basis:'من DM'},
  {key:'ca',labelAr:'الكالسيوم Ca',value:r.ca,unit:'%',basis:'من DM'},
  {key:'p',labelAr:'الفوسفور P',value:r.p,unit:'%',basis:'من DM'},
  {key:'mg',labelAr:'الماغنسيوم Mg',value:r.mg,unit:'%',basis:'من DM'}
 ],
 sourceName:'Merck Veterinary Manual – Summary of Dairy Cattle Feeding Recommendations From NASEM 2021',
 sourceUrl:merckDairy,sourceId:'merck-vet',status:'reference_profile',
 applicability:'ملف مرجعي منشور لحيوان كبير الحجم محدد الوزن ومرحلة إنتاج محددة؛ ليس احتياجًا محسوبًا لحيوانك تلقائيًا.',
 limitations:'لا تنقل هذه القيم للجاموس أو الأبقار البلدية أو الخليط دون نموذج وبيانات مناسبة. جميع تركيزات العناصر على أساس المادة الجافة. قيم DMI والإنتاج هي مواصفات الحيوان المرجعي في الجدول.'
}));
export const BEEF_GROWTH_REFERENCE={
 sourceName:'MSD Veterinary Manual, adapted from NASEM Beef Cattle 2016',sourceUrl:msdBeef,sourceId:'nasem-beef-2016',
 adgKgDay:[0,.45,.91,1.36,1.81],
 rows:[
  {bwKg:91,neMaintenance:2.20,neGain:[0,.53,1.13,1.77,2.42],mpKgDay:[.11,.24,.37,.50,.63],cpKgDay:[.17,.38,.58,.78,.98]},
  {bwKg:181,neMaintenance:3.69,neGain:[0,.89,1.90,2.97,4.07],mpKgDay:[.18,.32,.44,.57,.69],cpKgDay:[.29,.49,.69,.89,1.08]},
  {bwKg:272,neMaintenance:5.00,neGain:[0,1.21,2.58,4.02,5.52],mpKgDay:[.24,.38,.51,.64,.75],cpKgDay:[.38,.59,.79,.99,1.17]},
  {bwKg:363,neMaintenance:6.21,neGain:[0,1.50,3.20,4.99,6.85],mpKgDay:[.31,.44,.57,.69,.82],cpKgDay:[.48,.69,.89,1.08,1.27]},
  {bwKg:454,neMaintenance:7.34,neGain:[0,1.77,3.78,5.90,8.09],mpKgDay:[.36,.51,.64,.76,.88],cpKgDay:[.57,.79,.99,1.18,1.37]},
  {bwKg:544,neMaintenance:8.42,neGain:[0,2.03,4.34,6.77,9.28],mpKgDay:[.42,.57,.70,.83,.94],cpKgDay:[.65,.89,1.10,1.29,1.47]},
  {bwKg:635,neMaintenance:9.45,neGain:[0,2.28,4.87,7.60,10.42],mpKgDay:[.47,.64,.78,.90,1.02],cpKgDay:[.73,1.00,1.22,1.41,1.60]}
 ] as const,
 limitations:'قيم الطاقة هي NE maintenance وNE gain منفصلتين؛ لا تجمعها أو تحولها إلى ME دون نموذج كفاءة الطاقة. MP ليس CP. جداول CP تفترض أن 64% من CP متاح كـMP وأن النيتروجين والطاقة لا يحدان تخليق بروتين الميكروبات. القيم محسوبة لأبقار لحم بوزن ناضج مرجعي 635 كجم.'
};
const profile=(p:Omit<LivestockRequirementProfile,'sourceId'> & {sourceId?:string}):LivestockRequirementProfile=>({...p,sourceId:p.sourceId??'merck-vet'});
export const LIVESTOCK_REQUIREMENT_PROFILES:LivestockRequirementProfile[]=[
 ...dairyProfiles,
 profile({id:'sheep-maintenance',sourceId:'merck-sheep-2025',speciesId:'sheep',speciesNameAr:'الأغنام',productionClass:'نعاج بالغة غير نامية وغير حلابة',stage:'صيانة',referenceAnimal:'إرشاد عام؛ لا يحدد وزنًا واحدًا',
 metrics:[
  {key:'cp',labelAr:'الحد الأدنى للبروتين الخام',value:7,unit:'%',basis:'من DM'},
  {key:'tdn',labelAr:'تركيز TDN يمكنه عادة تلبية الصيانة',value:50,unit:'%',basis:'من DM'},
  {key:'ca',labelAr:'الكالسيوم الغذائي العام',value:'0.2–0.4',unit:'%',basis:'من DM'},
  {key:'ca-p',labelAr:'نسبة الكالسيوم إلى الفوسفور',value:'1:1 إلى 2:1',unit:'نسبة',basis:'في العليقة'}
 ],sourceName:'Merck Veterinary Manual – Nutritional Requirements of Sheep',sourceUrl:merckSheep,status:'general_guidance',
 applicability:'إرشادات عامة للصيانة وليست جدولًا كاملًا لكل الأعمار والحمل والتوائم والرضاعة والتسمين.',
 limitations:'الاحتياج يتغير مع الوزن والحمل وعدد الأجنة والرضاعة والنمو والموسم والطفيليات وجودة العلف. لا تستخدم الحد الأدنى 7% لتكوين علائق الحمل أو الرضاعة أو النمو.'}),
 profile({id:'goat-general',sourceId:'merck-goat-2026',speciesId:'goat',speciesNameAr:'الماعز',productionClass:'ماعز؛ مراحل إنتاج متعددة',stage:'إرشادات حسب المرحلة',
 referenceAnimal:'نسب تركيز على أساس المادة الجافة وليست احتياجات يومية مطلقة',
 metrics:[
  {key:'cp-maint',labelAr:'CP للصيانة',value:7,unit:'%',basis:'من DM'},
  {key:'cp-kid-young',labelAr:'CP للجدي الصغير جدًا',value:16,unit:'%',basis:'من DM'},
  {key:'cp-kid-weaned',labelAr:'CP للجدي المفطوم النامي',value:10,unit:'%',basis:'من DM'},
  {key:'cp-late-preg',labelAr:'CP في أواخر الحمل',value:'12–16',unit:'%',basis:'من DM',note:'حسب عدد الأجنة والحالة الجسمية'},
  {key:'cp-early-lact',labelAr:'CP للماعز عالي الإنتاج في بداية الحليب',value:20,unit:'%',basis:'من DM'},
  {key:'cp-late-lact',labelAr:'CP في أواخر الحليب',value:12,unit:'%',basis:'من DM'},
  {key:'ca-maint',labelAr:'Ca للصيانة',value:.18,unit:'%',basis:'من DM'},
  {key:'ca-lact',labelAr:'Ca للرضاعة',value:.65,unit:'%',basis:'من DM'},
  {key:'p-maint',labelAr:'P للصيانة',value:.14,unit:'%',basis:'من DM'},
  {key:'p-lact',labelAr:'P للرضاعة',value:.35,unit:'%',basis:'من DM'},
  {key:'mg',labelAr:'Mg',value:'0.12–0.22',unit:'%',basis:'من DM'},
  {key:'rdp',labelAr:'الحد الأدنى للبروتين المتحلل RDP',value:'5–7',unit:'%',basis:'من DMI'}
 ],sourceName:'Merck Veterinary Manual – Nutritional Requirements of Goats',sourceUrl:merckGoat,status:'general_guidance',
 applicability:'إرشادات منشورة للماعز؛ تفصل الماعز عن الأغنام وتوضح اختلاف الاحتياجات حسب المرحلة والسلالة والإنتاج.',
 limitations:'لا تمثل وصفة يومية نهائية ولا تعوض حساب ME وMP والاستهلاك الفعلي. للماعز الحلاب عالي الإنتاج يلزم نموذج متخصص وبيانات اللبن ومكوناته والوزن والحالة الجسمية.'}),
 {id:'camel-maintenance',speciesId:'camel',speciesNameAr:'الإبل',productionClass:'الإبل العربية ذات السنام الواحد (Dromedary)',stage:'صيانة الحيوان البالغ',
 referenceAnimal:'دراسة تجارب اتزان غذائي لحيوانات وزنها 292–715 كجم',
 metrics:[
  {key:'me',labelAr:'ME للصيانة الموصى بها',value:104,unit:'kcal/kg BW^0.75/day',basis:'لكل كجم من الوزن الأيضي يوميًا'},
  {key:'dn',labelAr:'النيتروجين المهضوم DN للصيانة',value:368,unit:'mg/kg BW^0.75/day',basis:'لكل كجم من الوزن الأيضي يوميًا',note:'DN ليس CP ولا يجوز تحويله مباشرة إلى نسبة بروتين خام دون نموذج مناسب'}
 ],sourceName:'Farid et al. (1995), Nutrient requirements of dromedary camels: protein and energy requirements for maintenance',sourceUrl:camelStudy,sourceId:'camel-farid-1995',status:'allometric_formula',
 applicability:'نتائج صيانة فقط للإبل العربية البالغة ضمن نطاق أوزان الدراسة.',
 limitations:'لا تغطي النمو أو الحمل أو إنتاج اللبن أو العمل، ولا يجوز نقلها للجاموس أو الأبقار أو اللاما والألباكا. يلزم تحديد الوزن الفعلي وتقييم البيئة والحالة الإنتاجية.'},
 {id:'buffalo-research-needed',speciesId:'buffalo',speciesNameAr:'الجاموس',productionClass:'جاموس مصري / جاموس لبن ولحم',stage:'جميع المراحل',
 referenceAnimal:'لا توجد في هذه النسخة مجموعة أرقام متحققة ومحددة السلالة والمرحلة',
 metrics:[],
 sourceName:'لا يوجد مرجع جاموس رقمي معتمد في المكتبة حتى الآن',sourceUrl:'',sourceId:'',status:'not_available',
 applicability:'لا تستخدم جداول الأبقار الحلاب أو اللحم كبديل تلقائي للجاموس.',
 limitations:'يجب إضافة مراجع جاموس موثوقة تراعي السلالة والوزن واللبن ومكوناته والحمل والظروف الحرارية ونظام التربية قبل تفعيل حساب الاحتياجات.'}
];

export const BUFFALO_DAIRY_REFERENCE={
 sourceName:'ICAR–CCARI, Nutrient requirements for buffaloes',
 sourceUrl:'https://ccari.res.in/dss/buffalo.html',
 sourceId:'icar-ccari-buffalo',
 basis:'Maintenance by live weight plus milk production per kg of 4% fat-corrected milk (FCM).',
 rows:[
  {bwKg:450,meMcalDay:13.0,tdnKgDay:3.4,cpGDay:341,caGDay:18,pGDay:13},
  {bwKg:500,meMcalDay:14.2,tdnKgDay:3.7,cpGDay:364,caGDay:20,pGDay:14},
  {bwKg:550,meMcalDay:15.3,tdnKgDay:4.0,cpGDay:386,caGDay:22,pGDay:16},
  {bwKg:600,meMcalDay:16.3,tdnKgDay:4.2,cpGDay:406,caGDay:24,pGDay:17}
 ] as const,
 milkPerKgFcm:{meMcal:1.24,tdnKg:.32,cpG:90,caG:2.73,pG:1.68},
 limitations:'مرجع ICAR-CCARI هندي وليس معيارًا محليًا مثبتًا للجاموس المصري. الاستيفاء مسموح فقط داخل 450–600 كجم. يتطلب إنتاج اللبن إدخال قيمة 4% FCM وليس حجم اللبن الخام إذا لم يُصحح للدهن. لا يتضمن هذا الجدول كل المعادن أو الألياف أو الفيتامينات أو الحمل أو النمو.'
};
