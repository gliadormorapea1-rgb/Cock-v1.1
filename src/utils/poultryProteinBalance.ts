export type GrowthProteinScope = 'whole_gain_including_feathers' | 'non_feather_tissue' | 'unknown';

export type ProteinBalanceInput = {
  feedIntakeGDay: number;
  crudeProteinPct: number;
  dailyGainG: number;
  growthProteinPct: number;
  growthScope: GrowthProteinScope;
  maintenanceDietaryProteinGDay?: number | null;
  growthEfficiencyPct?: number;
  featherDepositionGDay?: number | null;
  featherProteinPct?: number;
  featherEfficiencyPct?: number;
  eggProteinDepositedGDay?: number | null;
  eggProteinEfficiencyPct?: number;
  proteinDigestibilityPct?: number | null;
  measuredNitrogenExcretedGDay?: number | null;
  nitrogenMeasurementSource?: string;
  nitrogenMeasurementDays?: number | null;
  nitrogenMeasurementBirdCount?: number | null;
};

export type ProteinBalanceResult = {
  cpIntakeGDay: number;
  growthProteinRetainedGDay: number;
  featherProteinRetainedGDay: number | null;
  eggProteinRetainedGDay: number | null;
  maintenanceDietaryProteinGDay: number | null;
  growthDietaryProteinGDay: number | null;
  featherDietaryProteinGDay: number | null;
  eggDietaryProteinGDay: number | null;
  totalDietaryProteinNeedGDay: number | null;
  arithmeticDifferenceGDay: number;
  nitrogenIntakeGDay: number;
  digestibleProteinGDay: number | null;
  undigestedProteinGDay: number | null;
  nitrogenRetainedMeasuredGDay: number | null;
  nitrogenExcretedMeasuredGDay: number | null;
  nitrogenBalanceComplete: boolean;
  warnings: string[];
};

const validPct = (x: number) => Number.isFinite(x) && x >= 0 && x <= 100;
const positive = (x: number) => Number.isFinite(x) && x > 0;

export function calculateProteinBalance(input: ProteinBalanceInput): ProteinBalanceResult | null {
  if (!Number.isFinite(input.feedIntakeGDay) || input.feedIntakeGDay < 0 ||
      !validPct(input.crudeProteinPct) ||
      !Number.isFinite(input.dailyGainG) || input.dailyGainG < 0 ||
      !validPct(input.growthProteinPct)) return null;

  const cpIntakeGDay = input.feedIntakeGDay * input.crudeProteinPct / 100;
  const growthProteinRetainedGDay = input.dailyGainG * input.growthProteinPct / 100;
  const nitrogenIntakeGDay = cpIntakeGDay / 6.25;
  const warnings: string[] = [
    'الفرق الحسابي ليس بروتينًا مطروحًا في الزرق؛ فهو لا يفصل الصيانة والهضم والتمثيل الغذائي.',
  ];

  let featherProteinRetainedGDay: number | null = null;
  let featherDietaryProteinGDay: number | null = null;
  let growthDietaryProteinGDay: number | null = null;
  let totalDietaryProteinNeedGDay: number | null = null;
  const maintenance = input.maintenanceDietaryProteinGDay;
  const maintenanceKnown = maintenance !== null && maintenance !== undefined && Number.isFinite(maintenance) && maintenance >= 0;
  const growthEfficiency = input.growthEfficiencyPct ?? 60;
  const growthEfficiencyValid = positive(growthEfficiency) && growthEfficiency <= 100;
  const eggEfficiency = input.eggProteinEfficiencyPct ?? 50;
  const eggKnown = input.eggProteinDepositedGDay !== null && input.eggProteinDepositedGDay !== undefined &&
    Number.isFinite(input.eggProteinDepositedGDay) && input.eggProteinDepositedGDay >= 0;
  let eggDietaryProteinGDay: number | null = null;
  if (eggKnown && positive(eggEfficiency) && eggEfficiency <= 100) {
    eggDietaryProteinGDay = input.eggProteinDepositedGDay! / (eggEfficiency / 100);
  }

  if (growthEfficiencyValid) growthDietaryProteinGDay = growthProteinRetainedGDay / (growthEfficiency / 100);

  if (input.growthScope === 'whole_gain_including_feathers') {
    // Feather protein is already included in whole-body gain deposition. Never add it twice.
    if (maintenanceKnown && growthDietaryProteinGDay !== null && (input.eggProteinDepositedGDay == null || eggDietaryProteinGDay !== null)) {
      totalDietaryProteinNeedGDay = maintenance! + growthDietaryProteinGDay + (eggDietaryProteinGDay ?? 0);
    }
  } else if (input.growthScope === 'non_feather_tissue') {
    const featherMass = input.featherDepositionGDay;
    const featherPct = input.featherProteinPct ?? 82;
    const featherEfficiency = input.featherEfficiencyPct ?? 100;
    if (featherMass !== null && featherMass !== undefined && Number.isFinite(featherMass) && featherMass >= 0 &&
        validPct(featherPct) && positive(featherEfficiency) && featherEfficiency <= 100) {
      featherProteinRetainedGDay = featherMass * featherPct / 100;
      featherDietaryProteinGDay = featherProteinRetainedGDay / (featherEfficiency / 100);
      if (maintenanceKnown && growthDietaryProteinGDay !== null &&
          (input.eggProteinDepositedGDay == null || eggDietaryProteinGDay !== null)) {
        totalDietaryProteinNeedGDay = maintenance! + growthDietaryProteinGDay + featherDietaryProteinGDay + (eggDietaryProteinGDay ?? 0);
      }
    } else {
      warnings.push('نطاق النمو غير الريشي مختار، لكن معدل تكوين الريش اليومي غير متاح؛ لذلك لم يُحسب إجمالي الاحتياج الغذائي.');
    }
  } else {
    warnings.push('نطاق نسبة البروتين في الزيادة غير معروف؛ لا يمكن تحديد ما إذا كان الريش محسوبًا بالفعل، ولذلك لا يُعرض إجمالي احتياج البروتين.');
  }

  if (!maintenanceKnown) warnings.push('احتياج بروتين الصيانة غير متاح ضمن مدخلات ميزان البروتين.');
  if (!growthEfficiencyValid) warnings.push('كفاءة استخدام بروتين النمو غير صالحة.');
  if (input.eggProteinDepositedGDay != null && eggDietaryProteinGDay === null) warnings.push('بيانات كفاءة بروتين البيض غير صالحة أو غير مكتملة.');

  let digestibleProteinGDay: number | null = null;
  let undigestedProteinGDay: number | null = null;
  if (input.proteinDigestibilityPct !== null && input.proteinDigestibilityPct !== undefined && validPct(input.proteinDigestibilityPct)) {
    digestibleProteinGDay = cpIntakeGDay * input.proteinDigestibilityPct / 100;
    undigestedProteinGDay = cpIntakeGDay - digestibleProteinGDay;
  } else {
    warnings.push('البروتين غير المهضوم غير محسوب لعدم إدخال معامل هضم موثق مناسب للعليقة والعمر.');
  }

  const excretionKnown = input.measuredNitrogenExcretedGDay !== null && input.measuredNitrogenExcretedGDay !== undefined &&
    Number.isFinite(input.measuredNitrogenExcretedGDay) && input.measuredNitrogenExcretedGDay >= 0 &&
    !!input.nitrogenMeasurementSource?.trim() && Number.isInteger(input.nitrogenMeasurementDays) && (input.nitrogenMeasurementDays ?? 0) > 0 &&
    Number.isInteger(input.nitrogenMeasurementBirdCount) && (input.nitrogenMeasurementBirdCount ?? 0) > 0;
  const nitrogenExcretedMeasuredGDay = excretionKnown ? input.measuredNitrogenExcretedGDay! : null;
  const nitrogenRetainedMeasuredGDay = excretionKnown ? nitrogenIntakeGDay - nitrogenExcretedMeasuredGDay! : null;
  if (!excretionKnown) warnings.push('ميزان النيتروجين غير مكتمل: يلزم قياس N في الزرق/الفضلات المختلطة مع مصدر وطريقة ومدة القياس وعدد الطيور.');
  if (nitrogenRetainedMeasuredGDay !== null && nitrogenRetainedMeasuredGDay < 0) warnings.push('النيتروجين المقاس في الفضلات أكبر من المدخول المحسوب؛ راجع وحدات القياس وفترة جمع العينات ومطابقة العلف والطيور.');

  return {
    cpIntakeGDay,
    growthProteinRetainedGDay,
    featherProteinRetainedGDay,
    eggProteinRetainedGDay: eggKnown ? input.eggProteinDepositedGDay! : null,
    maintenanceDietaryProteinGDay: maintenanceKnown ? maintenance! : null,
    growthDietaryProteinGDay,
    featherDietaryProteinGDay,
    eggDietaryProteinGDay,
    totalDietaryProteinNeedGDay,
    arithmeticDifferenceGDay: cpIntakeGDay - growthProteinRetainedGDay,
    nitrogenIntakeGDay,
    digestibleProteinGDay,
    undigestedProteinGDay,
    nitrogenRetainedMeasuredGDay,
    nitrogenExcretedMeasuredGDay,
    nitrogenBalanceComplete: excretionKnown,
    warnings,
  };
}

export function calculateDailyGrowth(previousWeightG: number, currentWeightG: number, daysBetween: number) {
  if (![previousWeightG, currentWeightG, daysBetween].every(Number.isFinite) ||
      previousWeightG < 0 || currentWeightG < 0 || daysBetween <= 0 || currentWeightG < previousWeightG) return null;
  return (currentWeightG - previousWeightG) / daysBetween;
}
