export type LivestockSpeciesId = 'cattle' | 'buffalo' | 'sheep' | 'goat' | 'camel';
export type LivestockSex = 'female' | 'male' | 'castrated';
export type LivestockStatus = 'active' | 'sold' | 'deceased' | 'transferred';
export type LivestockEventType = 'health' | 'reproduction' | 'milk' | 'weight' | 'feeding' | 'sale' | 'expense';
export interface LivestockAnimal {
  id:string; tag:string; speciesId:LivestockSpeciesId; breed:string; sex:LivestockSex;
  birthDate:string; weightKg:number|null; status:LivestockStatus; purpose:string;
  source:string; notes:string; createdAt:string;
}
export interface LivestockEvent {
  id:string; animalId:string; animalTag:string; speciesId:LivestockSpeciesId;
  type:LivestockEventType; date:string; title:string; details:string;
  quantity:number|null; unit:string; amount:number|null; createdAt:string;
}
export type LivestockNutrientBasis = 'dry_matter' | 'as_fed' | 'unknown';
export type LivestockFeedSourceKind = 'lab' | 'reference' | 'estimate' | 'unknown';
export interface LivestockFeedIngredient {
  id:string; name:string; dryMatterPct:number|null; crudeProteinPct:number|null;
  meMcalKg:number|null; ndfPct:number|null; calciumPct:number|null; phosphorusPct:number|null;
  adfPct?:number|null; starchPct?:number|null; etherExtractPct?:number|null;
  /** Basis for CP, ME, NDF, Ca and P. DM itself is always % as-fed. */
  nutrientBasis:LivestockNutrientBasis;
  sourceKind:LivestockFeedSourceKind;
  priceEgpPerKg:number|null;
}
export interface LivestockRationLine { speciesId:LivestockSpeciesId; ingredientId:string; inclusionPct:number }
export interface LivestockStore {
  animals:LivestockAnimal[]; events:LivestockEvent[];
  ingredients:LivestockFeedIngredient[]; rationLines:LivestockRationLine[];
  updatedAt:string;
}
export const LIVESTOCK_SPECIES:{id:LivestockSpeciesId;name:string;english:string;production:string;unit:string;breeds:string[]}[]=[
 {id:'cattle',name:'الأبقار',english:'Cattle',production:'ألبان / تسمين / تربية',unit:'رأس',breeds:['هولشتاين فريزيان','سيمنتال','براون سويس','بلدي','خليط']},
 {id:'buffalo',name:'الجاموس',english:'Buffalo',production:'ألبان / تسمين / تربية',unit:'رأس',breeds:['مصري','إيطالي','هجين']},
 {id:'sheep',name:'الأغنام',english:'Sheep',production:'لحم / ألبان / صوف / تربية',unit:'رأس',breeds:['رحماني','برقي','أوسيمي','أخلاط','غير محدد']},
 {id:'goat',name:'الماعز',english:'Goats',production:'لحم / ألبان / تربية',unit:'رأس',breeds:['زرايبي','دمشقي','سانين','بلدي','أخلاط']},
 {id:'camel',name:'الإبل',english:'Camels',production:'لبن / لحم / تربية',unit:'رأس',breeds:['مغربي','سوداني','مجاهيم','مغاتير','غير محدد']}
];
export const LIVESTOCK_EVENT_TYPES:{id:LivestockEventType;name:string;description:string}[]=[
 {id:'health',name:'صحة وعلاج',description:'فحص، أعراض، تشخيص، علاج، تحصين ومتابعة الطبيب البيطري'},
 {id:'reproduction',name:'تناسل وولادة',description:'شبق، تلقيح، فحص حمل، ولادة وفطام'},
 {id:'milk',name:'إنتاج اللبن',description:'كمية اللبن اليومية ومكوناته عند توفر التحليل'},
 {id:'weight',name:'وزن ونمو',description:'وزن دوري ومعدل الزيادة الوزنية'},
 {id:'feeding',name:'تغذية',description:'تغيير عليقة أو استهلاك أو ملاحظة تغذوية'},
 {id:'sale',name:'بيع وإيراد',description:'بيع حيوان أو منتج وإيراداته'},
 {id:'expense',name:'مصروفات',description:'علف، علاج، عمالة، تلقيح أو مصروف آخر'}
];
export const EMPTY_LIVESTOCK_STORE:LivestockStore={animals:[],events:[],ingredients:[],rationLines:[],updatedAt:''};
export const LIVESTOCK_STORAGE_KEY='cock-livestock-v1';
