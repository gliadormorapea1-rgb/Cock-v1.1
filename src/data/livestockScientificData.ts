export type ScientificFeedNutrient = 'dryMatterAsFed' | 'crudeProteinDM' | 'ndfDM' | 'calciumDM' | 'phosphorusDM';
export interface ScientificFeedReference {
  id:string;
  nameAr:string;
  nameEn:string;
  category:'energy'|'protein'|'roughage'|'byproduct';
  region:string;
  values:{
    dryMatterAsFed?:{mean:number;min:number;max:number;unit:'%'};
    crudeProteinDM?:{mean:number;min:number;max:number;unit:'%'};
    ndfDM?:{mean:number;min:number;max:number;unit:'%'};
    calciumDM?:{mean:number;min:number;max:number;unit:'g/kg'};
    phosphorusDM?:{mean:number;min:number;max:number;unit:'g/kg'};
  };
  sampleCounts:Partial<Record<ScientificFeedNutrient,number>>;
  caution:string;
  sourceId:string;
}
export interface ScientificSource {
  id:string;organization:string;title:string;year:string;scope:string;url:string;type:'standard'|'database'|'manual';
  limitation:string;
}
export const LIVESTOCK_SCIENTIFIC_SOURCES:ScientificSource[]=[
 {id:'nasem-dairy-2021',organization:'National Academies of Sciences, Engineering, and Medicine (NASEM)',title:'Nutrient Requirements of Dairy Cattle: Eighth Revised Edition',year:'2021',scope:'الأبقار الحلاب: الاحتياجات الغذائية، تقييم الخامات، الاستهلاك، الطاقة والبروتين والمعادن والفيتامينات.',url:'https://www.nationalacademies.org/publications/25806',type:'standard',limitation:'مرجع للأبقار الحلاب وليس للجاموس أو الأغنام أو الماعز أو الإبل.'},
 {id:'nasem-beef-2016',organization:'National Academies of Sciences, Engineering, and Medicine (NASEM)',title:'Nutrient Requirements of Beef Cattle: Eighth Revised Edition',year:'2016',scope:'أبقار اللحم ومراحل النمو والتسمين والأمهات ومتطلبات العناصر الغذائية.',url:'https://www.nationalacademies.org/publications/19014',type:'standard',limitation:'مرجع لأبقار اللحم؛ يجب تطبيقه على الحيوان وفق الوزن والأداء والبيئة.'},
 {id:'nrc-small-ruminants-2007',organization:'National Research Council (NRC)',title:'Nutrient Requirements of Small Ruminants: Sheep, Goats, Cervids, and New World Camelids',year:'2007',scope:'الأغنام والماعز ومراحل الحياة والحمل والرضاعة والنمو.',url:'https://www.nationalacademies.org/publications/11654',type:'standard',limitation:'لا يساوي بين الأغنام والماعز؛ وتختلف الاستجابة حسب السلالة والوزن والمرحلة.'},
 {id:'feedipedia',organization:'INRAE · CIRAD · AFZ · FAO',title:'Feedipedia: Animal Feed Resources Information System',year:'قاعدة بيانات مستمرة',scope:'التركيب الكيميائي والقيمة الغذائية والتباين والتحذيرات الخاصة بالخامات العلفية.',url:'https://www.feedipedia.org/',type:'database',limitation:'القيم تجميعية من مصادر وعينات متعددة؛ لا تمثل بالضرورة خامة السوق المحلي أو دفعتك.'},
 {id:'woah-terrestrial',organization:'World Organisation for Animal Health (WOAH)',title:'Terrestrial Animal Health Code and Manual',year:'إصدار 2026',scope:'معايير صحة الحيوان والرفق به والأمراض والإبلاغ والتشخيص البيطري.',url:'https://www.woah.org/en/what-we-do/standards/codes-and-manuals/',type:'manual',limitation:'المعايير الدولية لا تستبدل تعليمات الطبيب البيطري والسلطة البيطرية المحلية.'},
 {id:'merck-sheep-2025',organization:'Merck Veterinary Manual',title:'Nutritional Requirements of Sheep',year:'Reviewed 2025',scope:'احتياجات الأغنام من الطاقة والبروتين والمعادن حسب المرحلة الإنتاجية.',url:'https://www.merckvetmanual.com/management-and-nutrition/nutrition-sheep/nutritional-requirements-of-sheep',type:'manual',limitation:'إرشادات عامة وليست بديلًا عن جداول NRC/NASEM التفصيلية أو التقييم المحلي.'},
 {id:'merck-goat-2026',organization:'Merck Veterinary Manual',title:'Nutritional Requirements of Goats',year:'Updated 2026',scope:'احتياجات الماعز من الطاقة والبروتين والمعادن والماء حسب المرحلة الإنتاجية.',url:'https://www.merckvetmanual.com/management-and-nutrition/nutrition-goats/nutritional-requirements-of-goats',type:'manual',limitation:'إرشادات عامة؛ نمذجة الطاقة والمعادن التفصيلية تتطلب بيانات الحيوان والمرجع الكامل.'},
 {id:'merck-vet',organization:'Merck Veterinary Manual',title:'Management and Nutrition / Veterinary Clinical Reference',year:'محتوى إلكتروني محدث',scope:'مراجعات سريرية وإرشادات إدارة وتغذية وتشخيص الأنواع الحيوانية.',url:'https://www.merckvetmanual.com/',type:'manual',limitation:'مرجع تعليمي؛ التشخيص والعلاج والجرعات وفترات السحب تحتاج قرار الطبيب والملصق المعتمد.'},
 {id:'camel-farid-1995',organization:'Journal of Arid Environments',title:'Nutrient requirements of dromedary camels: protein and energy requirements for maintenance',year:'1995',scope:'تجارب اتزان غذائي لتقدير احتياجات صيانة الإبل العربية البالغة من الطاقة والنيتروجين المهضوم.',url:'https://doi.org/10.1016/S0140-1963(05)80072-2',type:'standard',limitation:'نتائج صيانة فقط ضمن نطاق الأوزان بالدراسة؛ لا تغطي النمو أو الحمل أو الإدرار ولا يجوز نقلها لأنواع أخرى.'}
];
export const SCIENTIFIC_FEED_REFERENCES:ScientificFeedReference[]=[
 {id:'maize-na-me',nameAr:'الذرة الصفراء',nameEn:'Maize grain (North Africa and Middle East)',category:'energy',region:'شمال أفريقيا والشرق الأوسط',values:{dryMatterAsFed:{mean:86.2,min:84.9,max:90.6,unit:'%'},crudeProteinDM:{mean:8.8,min:8.1,max:10.5,unit:'%'}},sampleCounts:{dryMatterAsFed:78,crudeProteinDM:78},caution:'هذه بيانات إقليمية منشورة وليست تحليلًا لعينة الذرة الموجودة في المخزن. لم نعرض الطاقة لأن القيمة الظاهرة في المصدر طاقة إجمالية وليست ME.',sourceId:'feedipedia'},
 {id:'wheat-bran',nameAr:'نخالة القمح (الردة)',nameEn:'Wheat bran',category:'byproduct',region:'تجميع عالمي لعينات متعددة',values:{dryMatterAsFed:{mean:87,min:83.6,max:90.3,unit:'%'},crudeProteinDM:{mean:17.3,min:14.1,max:20.5,unit:'%'},ndfDM:{mean:45.2,min:32.4,max:56.5,unit:'%'},calciumDM:{mean:1.4,min:0.2,max:2.9,unit:'g/kg'},phosphorusDM:{mean:11.1,min:7.8,max:14.6,unit:'g/kg'}},sampleCounts:{dryMatterAsFed:19914,crudeProteinDM:19450,ndfDM:743,calciumDM:684,phosphorusDM:890},caution:'تختلف الردة حسب نسبة النخالة والإندوسبرم وطريقة الطحن؛ الفوسفور مرتفع نسبيًا وكثير منه قد يكون مرتبطًا بالفيتات.',sourceId:'feedipedia'},
 {id:'rice-straw',nameAr:'قش الأرز',nameEn:'Rice straw',category:'roughage',region:'تجميع عالمي لعينات متعددة',values:{dryMatterAsFed:{mean:92.8,min:89.3,max:96.5,unit:'%'},crudeProteinDM:{mean:4.2,min:2.4,max:6.8,unit:'%'},ndfDM:{mean:69.1,min:61.7,max:78.6,unit:'%'},calciumDM:{mean:2.9,min:1.7,max:4.4,unit:'g/kg'},phosphorusDM:{mean:0.9,min:0.5,max:1.7,unit:'g/kg'}},sampleCounts:{dryMatterAsFed:206,crudeProteinDM:237,ndfDM:159,calciumDM:145,phosphorusDM:147},caution:'قش مرتفع الألياف ومنخفض البروتين والفوسفور؛ لا يُعامل كعلف كامل، وتؤثر المعاملة والتقطيع والجودة على الاستفادة.',sourceId:'feedipedia'},
 {id:'cottonseed-meal-high-fibre-low-oil',nameAr:'كسب بذرة القطن عالي الألياف منخفض الزيت',nameEn:'Cottonseed meal, high fibre, low oil',category:'protein',region:'تجميع عالمي؛ تصنيف حسب التصنيع',values:{dryMatterAsFed:{mean:90.2,min:88.4,max:93.1,unit:'%'},crudeProteinDM:{mean:40,min:34.8,max:46.5,unit:'%'},ndfDM:{mean:36.6,min:28.3,max:51,unit:'%'}},sampleCounts:{dryMatterAsFed:255,crudeProteinDM:274,ndfDM:43},caution:'لا تخلط بين أنواع كسب القطن المختلفة. يجب تقييم الجوسيبول الحر وطريقة التصنيع وحدود الاستخدام لكل نوع حيوان قبل إدخاله في العليقة.',sourceId:'feedipedia'}
];
