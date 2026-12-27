import { BEEF_GROWTH_REFERENCE, BUFFALO_DAIRY_REFERENCE } from '../data/livestockRequirementsData';

export interface BeefGrowthRequirementInput {
  bodyWeightKg: number;
  averageDailyGainKg: number;
}

export interface BeefGrowthRequirementResult {
  status: 'calculated';
  bodyWeightKg: number;
  averageDailyGainKg: number;
  netEnergyMaintenanceMcalDay: number;
  netEnergyGainMcalDay: number;
  metabolizableProteinKgDay: number;
  crudeProteinKgDay: number;
  sourceName: string;
  sourceUrl: string;
  method: string;
  limitations: string;
}

export interface BeefGrowthRequirementUnavailable {
  status: 'unavailable';
  reason: string;
  supportedBodyWeightKg: [number, number];
  supportedAverageDailyGainKg: [number, number];
}

export type BeefGrowthRequirementResponse =
  | BeefGrowthRequirementResult
  | BeefGrowthRequirementUnavailable;

const rows = BEEF_GROWTH_REFERENCE.rows;
const adgGrid = BEEF_GROWTH_REFERENCE.adgKgDay;
const weightGrid = rows.map((row) => row.bwKg);

function bracket(grid: readonly number[], value: number): { lower: number; upper: number; fraction: number } {
  if (value <= grid[0]) return { lower: 0, upper: 1, fraction: 0 };
  const last = grid.length - 1;
  if (value >= grid[last]) return { lower: last - 1, upper: last, fraction: 1 };
  for (let i = 0; i < last; i += 1) {
    if (value <= grid[i + 1]) {
      return {
        lower: i,
        upper: i + 1,
        fraction: (value - grid[i]) / (grid[i + 1] - grid[i]),
      };
    }
  }
  return { lower: 0, upper: 1, fraction: 0 };
}

function lerp(a: number, b: number, fraction: number): number {
  return a + (b - a) * fraction;
}

/**
 * Interpolates only within the published NASEM-derived reference grid.
 * It deliberately refuses extrapolation outside the table.
 */
export function calculateBeefGrowthRequirements(
  input: BeefGrowthRequirementInput,
): BeefGrowthRequirementResponse {
  const { bodyWeightKg, averageDailyGainKg } = input;
  const minWeight = weightGrid[0];
  const maxWeight = weightGrid[weightGrid.length - 1];
  const minAdg = adgGrid[0];
  const maxAdg = adgGrid[adgGrid.length - 1];

  if (!Number.isFinite(bodyWeightKg) || !Number.isFinite(averageDailyGainKg) || bodyWeightKg <= 0 || averageDailyGainKg < 0) {
    return {
      status: 'unavailable',
      reason: 'أدخل وزنًا موجبًا ومعدل زيادة يومية صفرًا أو أكبر.',
      supportedBodyWeightKg: [minWeight, maxWeight],
      supportedAverageDailyGainKg: [minAdg, maxAdg],
    };
  }

  if (bodyWeightKg < minWeight || bodyWeightKg > maxWeight || averageDailyGainKg < minAdg || averageDailyGainKg > maxAdg) {
    return {
      status: 'unavailable',
      reason: 'القيمة خارج نطاق جدول المرجع؛ لا يتم extrapolation أو تخمين الاحتياج خارج حدود البيانات المنشورة.',
      supportedBodyWeightKg: [minWeight, maxWeight],
      supportedAverageDailyGainKg: [minAdg, maxAdg],
    };
  }

  const w = bracket(weightGrid, bodyWeightKg);
  const g = bracket(adgGrid, averageDailyGainKg);
  const rowLow = rows[w.lower];
  const rowHigh = rows[w.upper];

  const interpolateColumn = (valuesLow: readonly number[], valuesHigh: readonly number[]): number => {
    const lowAtGain = lerp(valuesLow[g.lower], valuesLow[g.upper], g.fraction);
    const highAtGain = lerp(valuesHigh[g.lower], valuesHigh[g.upper], g.fraction);
    return lerp(lowAtGain, highAtGain, w.fraction);
  };

  return {
    status: 'calculated',
    bodyWeightKg,
    averageDailyGainKg,
    netEnergyMaintenanceMcalDay: lerp(rowLow.neMaintenance, rowHigh.neMaintenance, w.fraction),
    netEnergyGainMcalDay: interpolateColumn(rowLow.neGain, rowHigh.neGain),
    metabolizableProteinKgDay: interpolateColumn(rowLow.mpKgDay, rowHigh.mpKgDay),
    crudeProteinKgDay: interpolateColumn(rowLow.cpKgDay, rowHigh.cpKgDay),
    sourceName: BEEF_GROWTH_REFERENCE.sourceName,
    sourceUrl: BEEF_GROWTH_REFERENCE.sourceUrl,
    method: 'استيفاء خطي ثنائي الأبعاد بين أقرب صفّي وزن وأقرب عمودَي ADG في الجدول المنشور؛ لا توجد معادلة خارج نطاق الجدول.',
    limitations: BEEF_GROWTH_REFERENCE.limitations,
  };
}

import { LIVESTOCK_REQUIREMENT_PROFILES, type LivestockRequirementProfile } from '../data/livestockRequirementsData';

export interface DairyReferenceDailyMetric {
  key: string;
  labelAr: string;
  concentration: number;
  concentrationUnit: string;
  dailyAmount: number;
  dailyUnit: 'kg/day' | 'Mcal/day' | 'g/day';
}

export interface DairyReferenceCalculation {
  status: 'calculated';
  profile: LivestockRequirementProfile;
  dryMatterIntakeKgDay: number;
  dailyMetrics: DairyReferenceDailyMetric[];
  method: string;
}

export interface DairyReferenceUnavailable {
  status: 'unavailable';
  reason: string;
}

export type DairyReferenceResponse = DairyReferenceCalculation | DairyReferenceUnavailable;

/**
 * Converts NASEM 2021-derived reference dietary concentrations to daily
 * reference amounts using the DMI printed for that same reference animal.
 * This is intentionally a profile lookup, not a personalized cow model.
 */
export function calculateDairyReferenceDailyAmounts(profileId: string, actualDmiKgDay?: number): DairyReferenceResponse {
  const profile = LIVESTOCK_REQUIREMENT_PROFILES.find((item) => item.id === profileId);
  if (!profile || profile.speciesId !== 'cattle' || !profile.id.startsWith('dairy-') || profile.status !== 'reference_profile') {
    return { status: 'unavailable', reason: 'اختر ملفًا مرجعيًا للأبقار الحلاب من القائمة.' };
  }

  const dmiMetric = profile.metrics.find((metric) => metric.key === 'dmi');
  if (!dmiMetric || typeof dmiMetric.value !== 'number' || dmiMetric.value <= 0) {
    return { status: 'unavailable', reason: 'لا توجد قيمة DMI رقمية موثقة لهذا الملف؛ لن يتم تقديرها.' };
  }
  if (actualDmiKgDay !== undefined && (!Number.isFinite(actualDmiKgDay) || actualDmiKgDay <= 0)) {
    return { status: 'unavailable', reason: 'أدخل استهلاك مادة جافة فعليًا أكبر من صفر كجم/يوم.' };
  }
  const dmi = actualDmiKgDay ?? dmiMetric.value;
  const dailyMetrics: DairyReferenceDailyMetric[] = [];

  for (const key of ['cp', 'rdp', 'rup', 'mp'] as const) {
    const metric = profile.metrics.find((item) => item.key === key);
    if (metric && typeof metric.value === 'number') {
      dailyMetrics.push({
        key,
        labelAr: metric.labelAr,
        concentration: metric.value,
        concentrationUnit: '% DM',
        dailyAmount: dmi * metric.value / 100,
        dailyUnit: 'kg/day',
      });
    }
  }

  for (const key of ['nel', 'me'] as const) {
    const metric = profile.metrics.find((item) => item.key === key);
    if (metric && typeof metric.value === 'number') {
      dailyMetrics.push({
        key,
        labelAr: metric.labelAr,
        concentration: metric.value,
        concentrationUnit: 'Mcal/kg DM',
        dailyAmount: dmi * metric.value,
        dailyUnit: 'Mcal/day',
      });
    }
  }

  for (const key of ['ca', 'p', 'mg'] as const) {
    const metric = profile.metrics.find((item) => item.key === key);
    if (metric && typeof metric.value === 'number') {
      dailyMetrics.push({
        key,
        labelAr: metric.labelAr,
        concentration: metric.value,
        concentrationUnit: '% DM',
        dailyAmount: dmi * metric.value * 10,
        dailyUnit: 'g/day',
      });
    }
  }

  return {
    status: 'calculated',
    profile,
    dryMatterIntakeKgDay: dmi,
    dailyMetrics,
    method: actualDmiKgDay === undefined ? 'كمية العنصر اليومية المرجعية = DMI المنشور للحيوان المرجعي × تركيز العنصر في المادة الجافة. للطاقة: DMI × Mcal/kg DM. للمعادن: النسبة المئوية × DMI × 10 للتحويل إلى g/day.' : 'كمية يومية محسوبة باستخدام DMI الفعلي الذي أدخله المستخدم مضروبًا في تركيز المرجع المختار. هذا تقدير لكمية العناصر عند هذا الاستهلاك، وليس نموذج NASEM فرديًا يحسب الاحتياج من الوزن واللبن والحمل.',
  };
}

export interface SmallRuminantReferenceResponse {
  status: 'available';
  profile: LivestockRequirementProfile;
  note: string;
}
export interface SmallRuminantReferenceUnavailable {
  status: 'unavailable';
  reason: string;
}
export type SmallRuminantReferenceResult = SmallRuminantReferenceResponse | SmallRuminantReferenceUnavailable;

/**
 * Returns the published species-specific guidance profile as-is.
 * Does not invent daily requirements or infer values from body weight.
 */
export function getSmallRuminantReferenceProfile(profileId: string): SmallRuminantReferenceResult {
  const profile = LIVESTOCK_REQUIREMENT_PROFILES.find((item) => item.id === profileId);
  if (!profile || (profile.speciesId !== 'sheep' && profile.speciesId !== 'goat')) {
    return { status: 'unavailable', reason: 'اختر ملفًا مرجعيًا للأغنام أو الماعز.' };
  }
  if (profile.status === 'not_available') {
    return { status: 'unavailable', reason: 'لا توجد بيانات رقمية معتمدة لهذا الملف.' };
  }
  return {
    status: 'available',
    profile,
    note: 'يعرض هذا القسم التركيزات والإرشادات المنشورة كما وردت في المصدر. لا يحولها إلى كجم/يوم دون DMI موثق، ولا يستنتج ME أو MP من نسب CP أو TDN.',
  };
}

export interface BuffaloDairyRequirementInput { bodyWeightKg:number; fatCorrectedMilk4PctKgDay:number; }
export interface BuffaloDairyRequirementResult {
 status:'calculated';bodyWeightKg:number;fatCorrectedMilk4PctKgDay:number;
 maintenance:{meMcalDay:number;tdnKgDay:number;crudeProteinGDay:number;calciumGDay:number;phosphorusGDay:number};
 milkProduction:{meMcalDay:number;tdnKgDay:number;crudeProteinGDay:number;calciumGDay:number;phosphorusGDay:number};
 total:{meMcalDay:number;tdnKgDay:number;crudeProteinGDay:number;calciumGDay:number;phosphorusGDay:number};
 sourceName:string;sourceUrl:string;method:string;limitations:string;
}
export interface BuffaloDairyRequirementUnavailable {status:'unavailable';reason:string;supportedBodyWeightKg:[number,number];}
export type BuffaloDairyRequirementResponse=BuffaloDairyRequirementResult|BuffaloDairyRequirementUnavailable;

export function calculateBuffaloDairyRequirements(input:BuffaloDairyRequirementInput):BuffaloDairyRequirementResponse {
 const {bodyWeightKg,fatCorrectedMilk4PctKgDay}=input;
 const rows=BUFFALO_DAIRY_REFERENCE.rows;
 if(!Number.isFinite(bodyWeightKg)||!Number.isFinite(fatCorrectedMilk4PctKgDay)||fatCorrectedMilk4PctKgDay<0)
  return {status:'unavailable',reason:'أدخل وزنًا صحيحًا وإنتاج 4% FCM غير سالب.',supportedBodyWeightKg:[rows[0].bwKg,rows[rows.length-1].bwKg]};
 if(bodyWeightKg<rows[0].bwKg||bodyWeightKg>rows[rows.length-1].bwKg)
  return {status:'unavailable',reason:'الوزن خارج نطاق جدول ICAR-CCARI؛ لا نستخدم الاستقراء خارج الأوزان المنشورة.',supportedBodyWeightKg:[rows[0].bwKg,rows[rows.length-1].bwKg]};
 let lower=0;
 while(lower<rows.length-2&&bodyWeightKg>rows[lower+1].bwKg)lower++;
 const a=rows[lower],b=rows[lower+1];
 const fraction=(bodyWeightKg-a.bwKg)/(b.bwKg-a.bwKg);
 const interpolate=(x:number,y:number)=>x+(y-x)*fraction;
 const maintenance={
  meMcalDay:interpolate(a.meMcalDay,b.meMcalDay),
  tdnKgDay:interpolate(a.tdnKgDay,b.tdnKgDay),
  crudeProteinGDay:interpolate(a.cpGDay,b.cpGDay),
  calciumGDay:interpolate(a.caGDay,b.caGDay),
  phosphorusGDay:interpolate(a.pGDay,b.pGDay)
 };
 const fcm=fatCorrectedMilk4PctKgDay,milkProduction={
  meMcalDay:fcm*BUFFALO_DAIRY_REFERENCE.milkPerKgFcm.meMcal,
  tdnKgDay:fcm*BUFFALO_DAIRY_REFERENCE.milkPerKgFcm.tdnKg,
  crudeProteinGDay:fcm*BUFFALO_DAIRY_REFERENCE.milkPerKgFcm.cpG,
  calciumGDay:fcm*BUFFALO_DAIRY_REFERENCE.milkPerKgFcm.caG,
  phosphorusGDay:fcm*BUFFALO_DAIRY_REFERENCE.milkPerKgFcm.pG
 };
 const total={
  meMcalDay:maintenance.meMcalDay+milkProduction.meMcalDay,
  tdnKgDay:maintenance.tdnKgDay+milkProduction.tdnKgDay,
  crudeProteinGDay:maintenance.crudeProteinGDay+milkProduction.crudeProteinGDay,
  calciumGDay:maintenance.calciumGDay+milkProduction.calciumGDay,
  phosphorusGDay:maintenance.phosphorusGDay+milkProduction.phosphorusGDay
 };
 return {status:'calculated',bodyWeightKg,fatCorrectedMilk4PctKgDay,maintenance,milkProduction,total,
  sourceName:BUFFALO_DAIRY_REFERENCE.sourceName,sourceUrl:BUFFALO_DAIRY_REFERENCE.sourceUrl,
  method:'استيفاء خطي داخل جدول وزن الجسم للصيانة، ثم إضافة متطلبات كل كجم من اللبن المصحح إلى 4% دهن (FCM).',
  limitations:BUFFALO_DAIRY_REFERENCE.limitations};
}
