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
  if (!record.date || !/^\d{4}-\d{2}-\d{2}$/.test(record.date)) errors.push('تاريخ التسجيل غير صالح.');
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

export type LiveweightFcrResult = {
  fcr: number | null;
  feedKg: number | null;
  gainKg: number | null;
  averageWeightG: number | null;
  measurementDate: string | null;
  reason: string | null;
};
export function calculateLiveweightFcr(records: FlockDailyRecord[], placedBirds: number, placementWeightG: number): LiveweightFcrResult {
  const unavailable = (reason: string): LiveweightFcrResult => ({ fcr: null, feedKg: null, gainKg: null, averageWeightG: null, measurementDate: null, reason });
  if (!Number.isInteger(placedBirds) || placedBirds <= 0) return unavailable('أدخل عدد الطيور عند التسكين لحساب FCR.');
  if (!Number.isFinite(placementWeightG) || placementWeightG <= 0) return unavailable('أدخل متوسط وزن الكتكوت عند التسكين (جم) أكبر من صفر.');
  const measured = records.filter(r => r.averageWeightG !== null && Number.isFinite(r.averageWeightG) && r.averageWeightG > 0).sort((a,b) => a.date.localeCompare(b.date));
  const latest = measured[measured.length - 1];
  if (!latest) return unavailable('سجّل متوسط وزن الطيور في سجل يومي أولًا.');
  const relevant = records.filter(r => r.date <= latest.date);
  if (relevant.some(r => !Number.isFinite(r.feedKg) || r.feedKg < 0)) return unavailable('توجد كمية علف غير صالحة في السجلات.');
  const feedKg = relevant.reduce((sum,r) => sum + r.feedKg, 0);
  if (feedKg <= 0) return unavailable('لا توجد كمية علف مستهلك موجبة مسجلة حتى تاريخ الوزن.');
  const gainKg = (latest.liveBirds * (latest.averageWeightG as number) - placedBirds * placementWeightG) / 1000;
  if (!Number.isFinite(gainKg) || gainKg <= 0) return unavailable('الزيادة في الوزن الحي غير موجبة؛ راجع عدد الطيور وأوزان البداية والنهاية.');
  return { fcr: feedKg / gainKg, feedKg, gainKg, averageWeightG: latest.averageWeightG, measurementDate: latest.date, reason: null };
}
