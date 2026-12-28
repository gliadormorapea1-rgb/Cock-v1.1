export type EnergyModel = 'kleiber' | 'scott_1976' | 'chick_linear';

export type BmrInput = {
  model: EnergyModel;
  bodyWeightKg: number;
  bodyWeightG: number;
  activityFactor: number;
  scottEfficiencyPct: number;
  chickCoefficient: number;
};

export type BmrResult = {
  model: EnergyModel;
  exponentWeight: number | null;
  netEnergyKcalDay: number | null;
  baseEnergyKcalDay: number;
  baseEnergyLabel: string;
  activityAdjustedKcalDay: number;
  activityFactor: number;
  formula: string;
};

export type GrowthEnergyInput = {
  dailyGainG: number;
  proteinFractionPct: number;
  fatFractionPct: number;
  depositionEfficiencyPct: number;
};

export type GrowthEnergyResult = {
  proteinDepositedGDay: number;
  fatDepositedGDay: number;
  proteinRetainedKcalDay: number;
  fatRetainedKcalDay: number;
  totalRetainedKcalDay: number;
  dietaryGrowthEnergyKcalDay: number;
};

export type EggEnergyInput = {
  eggWeightG: number;
  layingRatePct: number;
  referenceEggWeightG: number;
  netEnergyAtReferenceKcal: number;
  utilizationEfficiencyPct: number;
};

export type EggEnergyResult = {
  netEnergyPerEggKcal: number;
  netEnergyRetainedKcalDay: number;
  dietaryEnergyKcalDay: number;
};

export type GrowthProteinScope = 'whole_gain_including_feathers' | 'non_feather_tissue' | 'unknown';

export type ProteinInput = {
  bodyWeightKg: number;
  dailyGainG: number;
  maintenanceCoefficient: number;
  growthProteinFractionPct: number;
  growthEfficiencyPct: number;
  featherDepositionGDay: number | null;
  growthProteinScope?: GrowthProteinScope;
  featherProteinPct: number;
  featherEfficiencyPct: number;
  eggWeightG: number;
  layingRatePct: number;
  eggProteinPct: number;
  eggProteinEfficiencyPct: number;
};

export type ProteinResult = {
  maintenanceGDay: number;
  growthDepositedGDay: number;
  growthDietaryGDay: number;
  featherDepositedGDay: number;
  featherDietaryGDay: number;
  eggDepositedGDay: number;
  eggDietaryGDay: number;
  totalGDay: number | null;
};

export type DailyDensityResult = {
  energyKcalKg: number | null;
  crudeProteinPct: number | null;
};

const finitePositive = (value: number) => Number.isFinite(value) && value > 0;
const fraction = (pct: number) => pct / 100;
const validEfficiency = (pct: number) => Number.isFinite(pct) && pct > 0 && pct <= 100;

export function calculateBmr(input: BmrInput): BmrResult | null {
  if (!finitePositive(input.activityFactor)) return null;

  // No verified primary source and validity range are registered for the historical chick coefficient.
  // Never extrapolate Kleiber/Scott or substitute a guessed linear coefficient for day-old chicks.
  if (input.model === 'chick_linear') return null;

  if (!finitePositive(input.bodyWeightKg)) return null;
  const exponentWeight = Math.pow(input.bodyWeightKg, 0.75);

  if (input.model === 'kleiber') {
    const baseEnergyKcalDay = 70 * exponentWeight;
    return {
      model: input.model,
      exponentWeight,
      netEnergyKcalDay: null,
      baseEnergyKcalDay,
      baseEnergyLabel: 'BMR الأساسي – Kleiber',
      activityAdjustedKcalDay: baseEnergyKcalDay * input.activityFactor,
      activityFactor: input.activityFactor,
      formula: 'BMR = 70 × W^0.75؛ ثم × activity factor',
    };
  }

  if (!validEfficiency(input.scottEfficiencyPct)) return null;
  const netEnergyKcalDay = 83 * exponentWeight;
  const meBeforeActivity = netEnergyKcalDay / fraction(input.scottEfficiencyPct);
  return {
    model: input.model,
    exponentWeight,
    netEnergyKcalDay,
    baseEnergyKcalDay: meBeforeActivity,
    baseEnergyLabel: 'ME المقدرة من NE – Scott (1976)، قبل معامل النشاط',
    activityAdjustedKcalDay: meBeforeActivity * input.activityFactor,
    activityFactor: input.activityFactor,
    formula: 'NE = 83 × W^0.75؛ ME = NE ÷ efficiency؛ ثم × activity factor',
  };
}

export function calculateGrowthEnergy(input: GrowthEnergyInput): GrowthEnergyResult | null {
  if (!Number.isFinite(input.dailyGainG) || input.dailyGainG < 0) return null;
  if (!Number.isFinite(input.proteinFractionPct) || input.proteinFractionPct < 0 || input.proteinFractionPct > 100) return null;
  if (!Number.isFinite(input.fatFractionPct) || input.fatFractionPct < 0 || input.fatFractionPct > 100) return null;
  if (input.proteinFractionPct + input.fatFractionPct > 100) return null;
  if (!validEfficiency(input.depositionEfficiencyPct)) return null;

  const proteinDepositedGDay = input.dailyGainG * fraction(input.proteinFractionPct);
  const fatDepositedGDay = input.dailyGainG * fraction(input.fatFractionPct);
  const proteinRetainedKcalDay = proteinDepositedGDay * 4;
  const fatRetainedKcalDay = fatDepositedGDay * 9;
  const totalRetainedKcalDay = proteinRetainedKcalDay + fatRetainedKcalDay;
  return {
    proteinDepositedGDay,
    fatDepositedGDay,
    proteinRetainedKcalDay,
    fatRetainedKcalDay,
    totalRetainedKcalDay,
    dietaryGrowthEnergyKcalDay: totalRetainedKcalDay / fraction(input.depositionEfficiencyPct),
  };
}

export function calculateEggEnergy(input: EggEnergyInput): EggEnergyResult | null {
  if (!Number.isFinite(input.layingRatePct) || input.layingRatePct < 0 || input.layingRatePct > 100) return null;
  if (input.layingRatePct === 0) return { netEnergyPerEggKcal: 0, netEnergyRetainedKcalDay: 0, dietaryEnergyKcalDay: 0 };
  if (!finitePositive(input.eggWeightG) || !finitePositive(input.referenceEggWeightG)) return null;
  if (!Number.isFinite(input.netEnergyAtReferenceKcal) || input.netEnergyAtReferenceKcal < 0) return null;
  if (!validEfficiency(input.utilizationEfficiencyPct)) return null;

  // Linear egg-mass scaling is an explicit teaching assumption, not a universal egg-energy equation.
  const netEnergyPerEggKcal = input.netEnergyAtReferenceKcal * input.eggWeightG / input.referenceEggWeightG;
  const netEnergyRetainedKcalDay = netEnergyPerEggKcal * fraction(input.layingRatePct);
  return {
    netEnergyPerEggKcal,
    netEnergyRetainedKcalDay,
    dietaryEnergyKcalDay: netEnergyRetainedKcalDay / fraction(input.utilizationEfficiencyPct),
  };
}

export function calculateProteinRequirements(input: ProteinInput): ProteinResult | null {
  if (!finitePositive(input.bodyWeightKg)) return null;
  if (!Number.isFinite(input.dailyGainG) || input.dailyGainG < 0) return null;
  if (!Number.isFinite(input.maintenanceCoefficient) || input.maintenanceCoefficient < 0) return null;
  if (!Number.isFinite(input.growthProteinFractionPct) || input.growthProteinFractionPct < 0 || input.growthProteinFractionPct > 100) return null;
  if (!validEfficiency(input.growthEfficiencyPct)) return null;
  if (input.featherDepositionGDay !== null && (!Number.isFinite(input.featherDepositionGDay) || input.featherDepositionGDay < 0)) return null;
  if (!Number.isFinite(input.featherProteinPct) || input.featherProteinPct < 0 || input.featherProteinPct > 100) return null;
  if (!validEfficiency(input.featherEfficiencyPct)) return null;
  if (!Number.isFinite(input.layingRatePct) || input.layingRatePct < 0 || input.layingRatePct > 100) return null;
  if (input.layingRatePct > 0 && !finitePositive(input.eggWeightG)) return null;
  if (!Number.isFinite(input.eggProteinPct) || input.eggProteinPct < 0 || input.eggProteinPct > 100) return null;
  if (!validEfficiency(input.eggProteinEfficiencyPct)) return null;

  const maintenanceGDay = input.maintenanceCoefficient * Math.pow(input.bodyWeightKg, 0.75);
  const growthDepositedGDay = input.dailyGainG * fraction(input.growthProteinFractionPct);
  const growthDietaryGDay = growthDepositedGDay / fraction(input.growthEfficiencyPct);
  const scope = input.growthProteinScope ?? 'non_feather_tissue';
  const featherIncludedInGrowth = scope === 'whole_gain_including_feathers';
  const featherDepositedGDay = featherIncludedInGrowth ? 0 : input.featherDepositionGDay === null ? 0 : input.featherDepositionGDay * fraction(input.featherProteinPct);
  const featherDietaryGDay = featherIncludedInGrowth ? 0 : input.featherDepositionGDay === null ? 0 : featherDepositedGDay / fraction(input.featherEfficiencyPct);
  const eggDepositedGDay = input.layingRatePct > 0 ? input.eggWeightG * fraction(input.eggProteinPct) * fraction(input.layingRatePct) : 0;
  const eggDietaryGDay = eggDepositedGDay / fraction(input.eggProteinEfficiencyPct);
  return {
    maintenanceGDay,
    growthDepositedGDay,
    growthDietaryGDay,
    featherDepositedGDay,
    featherDietaryGDay,
    eggDepositedGDay,
    eggDietaryGDay,
    totalGDay: scope === 'unknown' || (!featherIncludedInGrowth && input.featherDepositionGDay === null)
      ? null
      : maintenanceGDay + growthDietaryGDay + featherDietaryGDay + eggDietaryGDay,
  };
}

export function convertDailyNeedsToDensity(energyKcalDay: number | null, crudeProteinGDay: number | null, feedIntakeGDay: number): DailyDensityResult {
  if (!finitePositive(feedIntakeGDay)) return { energyKcalKg: null, crudeProteinPct: null };
  const feedKgDay = feedIntakeGDay / 1000;
  return {
    energyKcalKg: energyKcalDay !== null && Number.isFinite(energyKcalDay) && energyKcalDay >= 0 ? energyKcalDay / feedKgDay : null,
    crudeProteinPct: crudeProteinGDay !== null && Number.isFinite(crudeProteinGDay) && crudeProteinGDay >= 0 ? crudeProteinGDay / feedIntakeGDay * 100 : null,
  };
}
