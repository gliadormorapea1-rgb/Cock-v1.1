import { BEEF_GROWTH_REFERENCE } from '../data/livestockRequirementsData';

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

function bilinear(
  lowerWeight: number,
  upperWeight: number,
  lowerAdg: number,
  upperAdg: number,
  weightFraction: number,
  adgFraction: number,
): number {
  const atLowerAdg = lerp(lowerWeight, upperWeight, weightFraction);
  return lerp(atLowerAdg, atLowerAdg, adgFraction);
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
