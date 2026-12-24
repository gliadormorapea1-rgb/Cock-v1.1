export type FlockDailyRecord = {
  id: string;
  date: string;
  ageDays: number;
  liveBirds: number;
  deadBirds: number;
  feedKg: number;
  averageWeightG: number | null;
};
export type FeedStockMovement = {
  id: string;
  date: string;
  kind: 'opening' | 'receipt' | 'issue';
  quantityKg: number;
  note: string;
};
export function calculateFeedStock(movements: FeedStockMovement[]): number {
  return movements.reduce((balance, movement) => {
    if (!Number.isFinite(movement.quantityKg) || movement.quantityKg < 0) return balance;
    return balance + (movement.kind === 'issue' ? -movement.quantityKg : movement.quantityKg);
  }, 0);
}
export function validateDailyRecord(record: Omit<FlockDailyRecord, 'id'>): string[] {
  const errors: string[] = [];
  if (!record.date || !/^\\d{4}-\\d{2}-\\d{2}$/.test(record.date)) errors.push('تاريخ التسجيل غير صالح.');
  if (!Number.isInteger(record.ageDays) || record.ageDays < 1 || record.ageDays > 70) errors.push('العمر يجب أن يكون بين 1 و70 يومًا.');
  if (!Number.isInteger(record.liveBirds) || record.liveBirds < 0) errors.push('عدد الطيور الحية غير صالح.');
  if (!Number.isInteger(record.deadBirds) || record.deadBirds < 0) errors.push('عدد النافق غير صالح.');
  if (!Number.isFinite(record.feedKg) || record.feedKg < 0) errors.push('كمية العلف يجب ألا تكون سالبة.');
  if (record.averageWeightG !== null && (!Number.isFinite(record.averageWeightG) || record.averageWeightG <= 0)) errors.push('متوسط الوزن يجب أن يكون أكبر من صفر أو يترك فارغًا.');
  return errors;
}
export function dailyFeedPerBirdGrams(feedKg: number, liveBirds: number): number | null {
  if (!Number.isFinite(feedKg) || feedKg < 0 || !Number.isInteger(liveBirds) || liveBirds <= 0) return null;
  return feedKg * 1000 / liveBirds;
}
export function cumulativeMortalityPct(placedBirds: number, liveBirds: number): number | null {
  if (!Number.isInteger(placedBirds) || placedBirds <= 0 || !Number.isInteger(liveBirds) || liveBirds < 0 || liveBirds > placedBirds) return null;
  return (placedBirds - liveBirds) / placedBirds * 100;
}
