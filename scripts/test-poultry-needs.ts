import assert from 'node:assert/strict';
import {
  calculateBmr,
  calculateEggEnergy,
  calculateGrowthEnergy,
  calculateProteinRequirements,
  convertDailyNeedsToDensity,
} from '../src/utils/poultryNeedsModels.ts';

const near = (actual: number, expected: number, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) < tolerance, `expected ${actual} to be near ${expected}`);

const wKg = 1.75;
const metabolicWeight = Math.pow(wKg, 0.75);
const kleiber = calculateBmr({
  model: 'kleiber', bodyWeightKg: wKg, bodyWeightG: 1750,
  activityFactor: 1.5, scottEfficiencyPct: 82, chickCoefficient: 0.0055,
})!;
assert.ok(Math.abs(kleiber.exponentWeight! - 1.52) < 0.01);
assert.ok(Math.abs(kleiber.baseEnergyKcalDay - 70 * metabolicWeight) < 1e-10);
assert.ok(Math.abs(kleiber.activityAdjustedKcalDay - 70 * metabolicWeight * 1.5) < 1e-10);
assert.equal(kleiber.netEnergyKcalDay, null);

const scott = calculateBmr({
  model: 'scott_1976', bodyWeightKg: wKg, bodyWeightG: 1750,
  activityFactor: 1.37, scottEfficiencyPct: 82, chickCoefficient: 0.0055,
})!;
assert.ok(Math.abs(scott.netEnergyKcalDay! - 83 * metabolicWeight) < 1e-10);
assert.ok(Math.abs(scott.baseEnergyKcalDay - 83 * metabolicWeight / 0.82) < 1e-10);
assert.ok(Math.abs(scott.activityAdjustedKcalDay - (83 * metabolicWeight / 0.82) * 1.37) < 1e-10);

const chick = calculateBmr({
  model: 'chick_linear', bodyWeightKg: 0.04, bodyWeightG: 40,
  activityFactor: 1.5, scottEfficiencyPct: 82, chickCoefficient: 0.0055,
})!;
near(chick.baseEnergyKcalDay, 5.28);
near(chick.activityAdjustedKcalDay, 7.92);
// The supplied lecture transcription's 9.9 kcal arithmetic does not follow 0.0055 × 40 × 24 × 1.5.
assert.notEqual(chick.activityAdjustedKcalDay, 9.9);

const broilerGrowth = calculateGrowthEnergy({
  dailyGainG: 20, proteinFractionPct: 18, fatFractionPct: 3, depositionEfficiencyPct: 60,
})!;
near(broilerGrowth.proteinDepositedGDay, 3.6);
near(broilerGrowth.fatDepositedGDay, 0.6);
near(broilerGrowth.totalRetainedKcalDay, 19.8);
near(broilerGrowth.dietaryGrowthEnergyKcalDay, 33);

const layerGrowth = calculateGrowthEnergy({
  dailyGainG: 8, proteinFractionPct: 18, fatFractionPct: 15, depositionEfficiencyPct: 60,
})!;
near(layerGrowth.totalRetainedKcalDay, 16.56);
near(layerGrowth.dietaryGrowthEnergyKcalDay, 27.6);
// The supplied 26.4 kcal/day example is inconsistent with its written inputs.
assert.notEqual(layerGrowth.dietaryGrowthEnergyKcalDay, 26.4);

const eggEnergy = calculateEggEnergy({
  eggWeightG: 56, layingRatePct: 100, referenceEggWeightG: 56,
  netEnergyAtReferenceKcal: 86, utilizationEfficiencyPct: 65,
})!;
near(eggEnergy.netEnergyPerEggKcal, 86);
near(eggEnergy.dietaryEnergyKcalDay, 86 / 0.65);

const noEggEnergy = calculateEggEnergy({
  eggWeightG: 0, layingRatePct: 0, referenceEggWeightG: 0,
  netEnergyAtReferenceKcal: 86, utilizationEfficiencyPct: 65,
})!;
assert.deepEqual(noEggEnergy, { netEnergyPerEggKcal: 0, netEnergyRetainedKcalDay: 0, dietaryEnergyKcalDay: 0 });

const protein = calculateProteinRequirements({
  bodyWeightKg: 1.75, dailyGainG: 20, maintenanceCoefficient: 3.216,
  growthProteinFractionPct: 18, growthEfficiencyPct: 60,
  featherDepositionGDay: 0, featherProteinPct: 82, featherEfficiencyPct: 100,
  eggWeightG: 56, layingRatePct: 100, eggProteinPct: 12, eggProteinEfficiencyPct: 50,
})!;
assert.ok(Math.abs(protein.maintenanceGDay - 3.216 * metabolicWeight) < 1e-10);
near(protein.growthDepositedGDay, 3.6);
near(protein.growthDietaryGDay, 6);
assert.equal(protein.featherDietaryGDay, 0);
near(protein.eggDepositedGDay, 6.72);
near(protein.eggDietaryGDay, 13.44);
assert.ok(Math.abs(protein.totalGDay - (3.216 * metabolicWeight + 6 + 13.44)) < 1e-10);

const noEggProtein = calculateProteinRequirements({
  bodyWeightKg: 1, dailyGainG: 0, maintenanceCoefficient: 3.216,
  growthProteinFractionPct: 18, growthEfficiencyPct: 60,
  featherDepositionGDay: 0, featherProteinPct: 82, featherEfficiencyPct: 100,
  eggWeightG: 0, layingRatePct: 0, eggProteinPct: 12, eggProteinEfficiencyPct: 50,
})!;
assert.equal(noEggProtein.eggDietaryGDay, 0);

const feather = calculateProteinRequirements({
  bodyWeightKg: 1, dailyGainG: 0, maintenanceCoefficient: 3.216,
  growthProteinFractionPct: 18, growthEfficiencyPct: 60,
  featherDepositionGDay: 1, featherProteinPct: 82, featherEfficiencyPct: 100,
  eggWeightG: 56, layingRatePct: 0, eggProteinPct: 12, eggProteinEfficiencyPct: 50,
})!;
near(feather.featherDepositedGDay, 0.82);
near(feather.featherDietaryGDay, 0.82);

const density = convertDailyNeedsToDensity(100, 20, 100);
near(density.energyKcalKg!, 1000);
near(density.crudeProteinPct!, 20);
assert.deepEqual(convertDailyNeedsToDensity(100, 20, 0), { energyKcalKg: null, crudeProteinPct: null });

assert.equal(calculateBmr({
  model: 'kleiber', bodyWeightKg: 0, bodyWeightG: 0,
  activityFactor: 1.5, scottEfficiencyPct: 82, chickCoefficient: 0.0055,
}), null);
assert.equal(calculateBmr({
  model: 'scott_1976', bodyWeightKg: 1, bodyWeightG: 1000,
  activityFactor: 1.5, scottEfficiencyPct: 0, chickCoefficient: 0.0055,
}), null);
assert.equal(calculateGrowthEnergy({
  dailyGainG: 10, proteinFractionPct: 70, fatFractionPct: 40, depositionEfficiencyPct: 60,
}), null);
assert.equal(calculateGrowthEnergy({
  dailyGainG: 10, proteinFractionPct: 18, fatFractionPct: 3, depositionEfficiencyPct: 0,
}), null);
assert.equal(calculateEggEnergy({
  eggWeightG: 56, layingRatePct: 120, referenceEggWeightG: 56,
  netEnergyAtReferenceKcal: 86, utilizationEfficiencyPct: 65,
}), null);

console.log('Poultry needs tests passed: Kleiber, Scott 1976, chick BMR units, growth energy, egg energy, protein components, density conversion, and invalid inputs.');
