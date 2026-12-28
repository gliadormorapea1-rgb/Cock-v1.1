import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Calculator, ChevronDown, ChevronUp, Info, ArrowRight, Activity, Scale } from 'lucide-react';
import { REQUIREMENT_PROFILES, SOURCE_REFERENCES } from '../data/feedFormulationData';
import { calculateProteinBalance, type GrowthProteinScope } from '../utils/poultryProteinBalance';
import { FEED_CONSUMPTION_CURVES, getPhaseAgeBounds, type FeedCurveSex } from '../data/feedConsumptionData';
import {
  calculateBmr,
  calculateEggEnergy,
  calculateGrowthEnergy,
  calculateProteinRequirements,
  convertDailyNeedsToDensity,
  type EnergyModel,
} from '../utils/poultryNeedsModels';

type Props = {
  currentFormulaCostPerKg: number | null;
  currentFormulaCrudeProteinPct: number | null;
  onApplyCalculatedTargets: (energyKcalKg: number | null, crudeProteinPct: number | null, profileId: string, phaseId: string, dailyBatchKg: number | null) => void;
  savedModelState: Record<string, unknown>;
  modelStateReady: boolean;
  onModelStateChange: (state: Record<string, unknown>) => void;
  onApplyOfficialPhase: (profileId: string, phaseId: string, dailyBatchKg: number | null, destination?: 'formula' | 'requirements') => void;
};

type BirdType = 'broiler' | 'layer';
type GainBasis = 'target' | 'actual';
type HousingSystem = 'floor' | 'cage' | 'custom';

const numberValue = (value: string) => value.trim() === '' ? null : Number(value);
const fmt = (value: number | null | undefined, digits = 2) =>
  value === null || value === undefined || !Number.isFinite(value) ? '—' : value.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
const inputStyle: React.CSSProperties = { width: '100%', minWidth: 0, padding: '10px 11px', border: '1px solid var(--border)', borderRadius: 9, background: 'var(--bg)', color: 'var(--text)', font: 'inherit' };
const labelStyle: React.CSSProperties = { display: 'grid', gap: 6, color: 'var(--text)', fontSize: 13, fontWeight: 700 };
const sourceTitle = 'حساب احتياجات الطيور من الطاقة والبروتين · د. إبراهيم عبد التواب';

export const PoultryNeedsCalculator: React.FC<Props> = ({ currentFormulaCostPerKg, currentFormulaCrudeProteinPct, onApplyOfficialPhase, onApplyCalculatedTargets, savedModelState, modelStateReady, onModelStateChange }) => {
  const [birdType, setBirdType] = useState<BirdType>('broiler');
  const [profileId, setProfileId] = useState('ross_2_3_5kg');
  const [ageDays, setAgeDays] = useState('1');
  const [currentWeightG, setCurrentWeightG] = useState('40');
  const [targetWeightG, setTargetWeightG] = useState('3000');
  const [daysToTarget, setDaysToTarget] = useState('41');
  const [previousWeightG, setPreviousWeightG] = useState('');
  const [daysBetweenWeights, setDaysBetweenWeights] = useState('7');
  const [gainBasis, setGainBasis] = useState<GainBasis>('target');
  const [projectionDays, setProjectionDays] = useState('7');
  const [feedIntakeG, setFeedIntakeG] = useState('');
  const [feedCrudeProteinPct, setFeedCrudeProteinPct] = useState('20');
  const [proteinDigestibilityPct, setProteinDigestibilityPct] = useState('');
  const [proteinDigestibilitySource, setProteinDigestibilitySource] = useState('');
  const [measuredNitrogenExcretedG, setMeasuredNitrogenExcretedG] = useState('');
  const [nitrogenMeasurementSource, setNitrogenMeasurementSource] = useState('');
  const [nitrogenMeasurementDays, setNitrogenMeasurementDays] = useState('');
  const [nitrogenMeasurementBirdCount, setNitrogenMeasurementBirdCount] = useState('');
  const [curveSex, setCurveSex] = useState<FeedCurveSex>('as_hatched');
  const [birdCount, setBirdCount] = useState('1000');
  const [energyModel, setEnergyModel] = useState<EnergyModel>('kleiber');
  const [activityFactor, setActivityFactor] = useState('1.5');
  const [housingSystem, setHousingSystem] = useState<HousingSystem>('floor');
  const [scottEfficiencyPct, setScottEfficiencyPct] = useState('82');
  const [chickCoefficient, setChickCoefficient] = useState('0.0055');
  const [growthProteinPct, setGrowthProteinPct] = useState('18');
  const [growthFatPct, setGrowthFatPct] = useState('3');
  const [growthEfficiencyPct, setGrowthEfficiencyPct] = useState('60');
  const [eggWeightG, setEggWeightG] = useState('56');
  const [layingRatePct, setLayingRatePct] = useState('0');
  const [eggNetEnergyKcal, setEggNetEnergyKcal] = useState('86');
  const [eggReferenceWeightG, setEggReferenceWeightG] = useState('56');
  const [eggEnergyEfficiencyPct, setEggEnergyEfficiencyPct] = useState('65');
  const [maintenanceProteinCoefficient, setMaintenanceProteinCoefficient] = useState('3.216');
  const [growthProteinEfficiencyPct, setGrowthProteinEfficiencyPct] = useState('60');
  const [featherDepositionG, setFeatherDepositionG] = useState('');
  const [growthProteinScope, setGrowthProteinScope] = useState<GrowthProteinScope>('unknown');
  const [featherProteinPct, setFeatherProteinPct] = useState('82');
  const [featherEfficiencyPct, setFeatherEfficiencyPct] = useState('100');
  const [eggProteinPct, setEggProteinPct] = useState('12');
  const [eggProteinEfficiencyPct, setEggProteinEfficiencyPct] = useState('50');
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [showCalculations, setShowCalculations] = useState(true);
  const restoredModelState = useRef(false);
  const skipInitialSave = useRef(false);
  useEffect(() => {
    if (!modelStateReady || restoredModelState.current) return;
    const s = savedModelState;
    const restoreString = (key: string, setter: (value: string) => void) => { if (typeof s[key] === 'string') setter(s[key] as string); };
    restoreString('birdType', (v) => setBirdType(v as BirdType));
    restoreString('profileId', setProfileId); restoreString('ageDays', setAgeDays);
    restoreString('currentWeightG', setCurrentWeightG); restoreString('targetWeightG', setTargetWeightG);
    restoreString('daysToTarget', setDaysToTarget); restoreString('previousWeightG', setPreviousWeightG);
    restoreString('daysBetweenWeights', setDaysBetweenWeights); restoreString('gainBasis', (v) => setGainBasis(v as GainBasis));
    restoreString('projectionDays', setProjectionDays); restoreString('feedIntakeG', setFeedIntakeG);
    restoreString('feedCrudeProteinPct', setFeedCrudeProteinPct); restoreString('curveSex', (v) => setCurveSex(v as FeedCurveSex));
    restoreString('birdCount', setBirdCount); restoreString('energyModel', (v) => setEnergyModel(v as EnergyModel));
    restoreString('activityFactor', setActivityFactor); restoreString('housingSystem', (v) => setHousingSystem(v as HousingSystem)); restoreString('scottEfficiencyPct', setScottEfficiencyPct);
    restoreString('chickCoefficient', setChickCoefficient); restoreString('growthProteinPct', setGrowthProteinPct);
    restoreString('growthFatPct', setGrowthFatPct); restoreString('growthEfficiencyPct', setGrowthEfficiencyPct);
    restoreString('eggWeightG', setEggWeightG); restoreString('layingRatePct', setLayingRatePct);
    restoreString('eggNetEnergyKcal', setEggNetEnergyKcal); restoreString('eggReferenceWeightG', setEggReferenceWeightG);
    restoreString('eggEnergyEfficiencyPct', setEggEnergyEfficiencyPct); restoreString('maintenanceProteinCoefficient', setMaintenanceProteinCoefficient);
    restoreString('growthProteinEfficiencyPct', setGrowthProteinEfficiencyPct); restoreString('featherDepositionG', setFeatherDepositionG);
    restoreString('featherProteinPct', setFeatherProteinPct); restoreString('featherEfficiencyPct', setFeatherEfficiencyPct);
    restoreString('eggProteinPct', setEggProteinPct); restoreString('eggProteinEfficiencyPct', setEggProteinEfficiencyPct);
    restoreString('growthProteinScope', (v) => setGrowthProteinScope(v as GrowthProteinScope));
    restoreString('proteinDigestibilityPct', setProteinDigestibilityPct); restoreString('proteinDigestibilitySource', setProteinDigestibilitySource);
    restoreString('measuredNitrogenExcretedG', setMeasuredNitrogenExcretedG); restoreString('nitrogenMeasurementSource', setNitrogenMeasurementSource);
    restoreString('nitrogenMeasurementDays', setNitrogenMeasurementDays); restoreString('nitrogenMeasurementBirdCount', setNitrogenMeasurementBirdCount);
    restoredModelState.current = true;
    skipInitialSave.current = true;
  }, [modelStateReady]);
  useEffect(() => {
    if (!modelStateReady || !restoredModelState.current) return;
    if (skipInitialSave.current) { skipInitialSave.current = false; return; }
    onModelStateChange({
      birdType, profileId, ageDays, currentWeightG, targetWeightG, daysToTarget, previousWeightG,
      daysBetweenWeights, gainBasis, projectionDays, feedIntakeG, feedCrudeProteinPct, curveSex, birdCount,
      energyModel, activityFactor, housingSystem, scottEfficiencyPct, chickCoefficient, growthProteinPct, growthFatPct,
      growthEfficiencyPct, eggWeightG, layingRatePct, eggNetEnergyKcal, eggReferenceWeightG,
      eggEnergyEfficiencyPct, maintenanceProteinCoefficient, growthProteinEfficiencyPct, featherDepositionG,
      featherProteinPct, featherEfficiencyPct, eggProteinPct, eggProteinEfficiencyPct, growthProteinScope,
      proteinDigestibilityPct, proteinDigestibilitySource, measuredNitrogenExcretedG, nitrogenMeasurementSource, nitrogenMeasurementDays, nitrogenMeasurementBirdCount,
    });
  }, [modelStateReady, birdType, profileId, ageDays, currentWeightG, targetWeightG, daysToTarget, previousWeightG,
    daysBetweenWeights, gainBasis, projectionDays, feedIntakeG, feedCrudeProteinPct, curveSex, birdCount,
    energyModel, activityFactor, housingSystem, scottEfficiencyPct, chickCoefficient, growthProteinPct, growthFatPct,
    growthEfficiencyPct, eggWeightG, layingRatePct, eggNetEnergyKcal, eggReferenceWeightG,
    eggEnergyEfficiencyPct, maintenanceProteinCoefficient, growthProteinEfficiencyPct, featherDepositionG,
    featherProteinPct, featherEfficiencyPct, eggProteinPct, eggProteinEfficiencyPct, growthProteinScope,
    proteinDigestibilityPct, proteinDigestibilitySource, measuredNitrogenExcretedG, nitrogenMeasurementSource, nitrogenMeasurementDays, nitrogenMeasurementBirdCount]);


  const profile = REQUIREMENT_PROFILES.find((item) => item.id === profileId) ?? null;
  const age = numberValue(ageDays);
  const weightG = numberValue(currentWeightG);
  const targetG = numberValue(targetWeightG);
  const targetDays = numberValue(daysToTarget);
  const previousWeight = numberValue(previousWeightG);
  const daysBetween = numberValue(daysBetweenWeights);
  const actualGain = weightG !== null && previousWeight !== null && daysBetween !== null && daysBetween > 0
    ? (weightG - previousWeight) / daysBetween
    : null;
  const projection = numberValue(projectionDays);
  const intakeG = numberValue(feedIntakeG);
  const birds = numberValue(birdCount);
  const selectedGain = gainBasis === 'actual' ? actualGain : (
    weightG !== null && targetG !== null && targetDays !== null && targetDays > 0
      ? (targetG - weightG) / targetDays
      : null
  );

  const phaseInfo = useMemo(() => {
    if (!profile || age === null || !Number.isInteger(age) || age < 1) return null;
    return profile.phases.map((phase, index) => ({
      phase,
      bounds: getPhaseAgeBounds(phase.age, profile.phases[index + 1]?.age, 70),
    })).find((item) => item.bounds && age >= Math.max(1, item.bounds.startDay) && age <= item.bounds.endDay) ?? null;
  }, [profile, age]);

  const bmr = useMemo(() => {
    if (weightG === null || weightG <= 0 || age === 1) return null;
    return calculateBmr({
      model: energyModel,
      bodyWeightKg: weightG / 1000,
      bodyWeightG: weightG,
      activityFactor: Number(activityFactor),
      scottEfficiencyPct: Number(scottEfficiencyPct),
      chickCoefficient: Number(chickCoefficient),
    });
  }, [energyModel, weightG, age, activityFactor, scottEfficiencyPct, chickCoefficient]);

  const growthEnergy = useMemo(() => selectedGain === null ? null : calculateGrowthEnergy({
    dailyGainG: selectedGain,
    proteinFractionPct: Number(growthProteinPct),
    fatFractionPct: Number(growthFatPct),
    depositionEfficiencyPct: Number(growthEfficiencyPct),
  }), [selectedGain, growthProteinPct, growthFatPct, growthEfficiencyPct]);

  const eggEnergy = useMemo(() => calculateEggEnergy({
    eggWeightG: Number(eggWeightG),
    layingRatePct: birdType === 'layer' ? Number(layingRatePct) : 0,
    referenceEggWeightG: Number(eggReferenceWeightG),
    netEnergyAtReferenceKcal: Number(eggNetEnergyKcal),
    utilizationEfficiencyPct: Number(eggEnergyEfficiencyPct),
  }), [birdType, eggWeightG, layingRatePct, eggReferenceWeightG, eggNetEnergyKcal, eggEnergyEfficiencyPct]);

  const protein = useMemo(() => {
    if (weightG === null || weightG <= 0 || selectedGain === null) return null;
    return calculateProteinRequirements({
      bodyWeightKg: weightG / 1000,
      dailyGainG: selectedGain,
      maintenanceCoefficient: Number(maintenanceProteinCoefficient),
      growthProteinFractionPct: Number(growthProteinPct),
      growthEfficiencyPct: Number(growthProteinEfficiencyPct),
      featherDepositionGDay: numberValue(featherDepositionG),
      growthProteinScope,
      featherProteinPct: Number(featherProteinPct),
      featherEfficiencyPct: Number(featherEfficiencyPct),
      eggWeightG: Number(eggWeightG),
      layingRatePct: birdType === 'layer' ? Number(layingRatePct) : 0,
      eggProteinPct: Number(eggProteinPct),
      eggProteinEfficiencyPct: Number(eggProteinEfficiencyPct),
    });
  }, [weightG, selectedGain, maintenanceProteinCoefficient, growthProteinPct, growthProteinEfficiencyPct, featherDepositionG, growthProteinScope, featherProteinPct, featherEfficiencyPct, eggWeightG, birdType, layingRatePct, eggProteinPct, eggProteinEfficiencyPct]);

  const totalEnergyKcalDay = bmr && growthEnergy && eggEnergy
    ? bmr.activityAdjustedKcalDay + growthEnergy.dietaryGrowthEnergyKcalDay + eggEnergy.dietaryEnergyKcalDay
    : null;
  const density = convertDailyNeedsToDensity(totalEnergyKcalDay, protein?.totalGDay ?? null, intakeG ?? 0);
  const effectiveFeedCpPct = currentFormulaCrudeProteinPct !== null && Number.isFinite(currentFormulaCrudeProteinPct)
    ? currentFormulaCrudeProteinPct : numberValue(feedCrudeProteinPct);
  const proteinBalance = selectedGain !== null && intakeG !== null && effectiveFeedCpPct !== null
    ? calculateProteinBalance({
        feedIntakeGDay: intakeG, crudeProteinPct: effectiveFeedCpPct, dailyGainG: selectedGain,
        growthProteinPct: Number(growthProteinPct), growthScope: growthProteinScope,
        maintenanceDietaryProteinGDay: protein?.maintenanceGDay ?? null,
        growthEfficiencyPct: Number(growthProteinEfficiencyPct),
        featherDepositionGDay: numberValue(featherDepositionG), featherProteinPct: Number(featherProteinPct),
        featherEfficiencyPct: Number(featherEfficiencyPct),
        eggProteinDepositedGDay: birdType === 'layer' ? protein?.eggDepositedGDay ?? null : null,
        eggProteinEfficiencyPct: Number(eggProteinEfficiencyPct),
        proteinDigestibilityPct: proteinDigestibilitySource.trim() ? numberValue(proteinDigestibilityPct) : null,
        measuredNitrogenExcretedGDay: nitrogenMeasurementSource.trim() ? numberValue(measuredNitrogenExcretedG) : null,
        nitrogenMeasurementSource, nitrogenMeasurementDays: numberValue(nitrogenMeasurementDays),
        nitrogenMeasurementBirdCount: numberValue(nitrogenMeasurementBirdCount),
      }) : null;
  const targetGain = weightG !== null && targetG !== null && targetDays !== null && targetDays > 0
    ? (targetG - weightG) / targetDays
    : null;
  const nextWeight = weightG !== null && selectedGain !== null && selectedGain >= 0 ? weightG + selectedGain : null;
  const projectedWeight = weightG !== null && selectedGain !== null && projection !== null && projection >= 0
    ? weightG + selectedGain * projection
    : null;
  const dailyBatchKg = intakeG !== null && intakeG > 0 && birds !== null && birds > 0
    ? intakeG * birds / 1000
    : null;
  const feedCostPerBirdDay = intakeG !== null && intakeG > 0 && currentFormulaCostPerKg !== null && Number.isFinite(currentFormulaCostPerKg)
    ? currentFormulaCostPerKg * intakeG / 1000
    : null;
  const flockFeedCostDay = feedCostPerBirdDay !== null && birds !== null && birds > 0 ? feedCostPerBirdDay * birds : null;
  const rossFeedCurve = profile?.breed === 'Ross 308' && age !== null && Number.isInteger(age) && age >= 1 && age <= 56
    ? FEED_CONSUMPTION_CURVES.find((curve) => curve.sex === curveSex) ?? null
    : null;
  const officialCurveFeedG = rossFeedCurve && age !== null
    ? rossFeedCurve.cumulativeIntakeG[age] - rossFeedCurve.cumulativeIntakeG[age - 1]
    : null;

  const source = SOURCE_REFERENCES.find((item) => item.title.includes(sourceTitle));
  const officialRows = phaseInfo?.phase.requirements ?? [];
  const formatDaily = (value: number, unit: string) => {
    if (intakeG === null || intakeG <= 0) return 'أدخل استهلاك العلف لحساب الكمية اليومية';
    const feedKg = intakeG / 1000;
    if (unit === '%') return fmt(value * intakeG / 100, 3) + ' g/day';
    if (unit === 'kcal/kg') return fmt(value * feedKg, 1) + ' kcal/day';
    if (unit === 'mg/kg') return fmt(value * feedKg, 2) + ' mg/day';
    if (unit === 'IU/kg') return fmt(value * feedKg, 1) + ' IU/day';
    return '—';
  };

  return (
    <div className="feed-needs">
      <section className="feed-panel">
        <div className="feed-panel-heading">
          <div>
            <h2><Activity size={20} style={{ verticalAlign: 'middle', marginInlineEnd: 7 }} />حاسبة الاحتياجات الغذائية ومعدل النمو</h2>
            <p>من الوزن والعمر إلى الطاقة والبروتين اليومي، ثم تحويل الاحتياج إلى تركيز في العليقة ومقارنته بمواصفة السلالة.</p>
          </div>
        </div>
        <div className="feed-needs-grid">
          <label style={labelStyle}>نوع الطائر
            <select style={inputStyle} value={birdType} onChange={(event) => {
              const next = event.target.value as BirdType;
              setBirdType(next);
              setGrowthFatPct(next === 'layer' ? '15' : '3');
              setLayingRatePct(next === 'layer' ? '90' : '0');
            }}>
              <option value="broiler">بداري تسمين</option>
              <option value="layer">دجاج بياض</option>
            </select>
          </label>
          <label style={labelStyle}>السلالة / مرجع المتطلبات التجارية
            <select style={inputStyle} value={profileId} onChange={(event) => setProfileId(event.target.value)}>
              {REQUIREMENT_PROFILES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label style={labelStyle}>العمر الحالي (يوم)
            <input style={inputStyle} type="number" min="1" max="70" value={ageDays} onChange={(event) => setAgeDays(event.target.value)} />
          </label>
          <label style={labelStyle}>الوزن الحالي (جرام/طائر)
            <input style={inputStyle} type="number" min="0" step="any" value={currentWeightG} onChange={(event) => setCurrentWeightG(event.target.value)} />
          </label>
          <label style={labelStyle}>الوزن المستهدف (جرام)
            <input style={inputStyle} type="number" min="0" step="any" value={targetWeightG} onChange={(event) => setTargetWeightG(event.target.value)} />
          </label>
          <label style={labelStyle}>الأيام للوصول للوزن المستهدف
            <input style={inputStyle} type="number" min="1" step="1" value={daysToTarget} onChange={(event) => setDaysToTarget(event.target.value)} />
          </label>
          <label style={labelStyle}>الوزن السابق المسجل (جرام)
            <input style={inputStyle} type="number" min="0" step="any" value={previousWeightG} onChange={(event) => setPreviousWeightG(event.target.value)} placeholder="وزنة سابقة" />
          </label>
          <label style={labelStyle}>الفترة بين الوزنتين (يوم)
            <input style={inputStyle} type="number" min="1" step="1" value={daysBetweenWeights} onChange={(event) => setDaysBetweenWeights(event.target.value)} />
          </label>
          <label style={labelStyle}>أساس معدل النمو المستخدم
            <select style={inputStyle} value={gainBasis} onChange={(event) => setGainBasis(event.target.value as GainBasis)}>
              <option value="target">الزيادة المستهدفة من الوزن والمدة</option>
              <option value="actual">الزيادة الفعلية من الوزنتين</option>
            </select>
          </label>
          <label style={labelStyle}>مدة توقع الوزن (يوم)
            <input style={inputStyle} type="number" min="0" step="1" value={projectionDays} onChange={(event) => setProjectionDays(event.target.value)} />
          </label>
          <label style={labelStyle}>استهلاك العلف الفعلي/المخطط (جرام/طائر/يوم)
            <input style={inputStyle} type="number" min="0" step="any" value={feedIntakeG} onChange={(event) => setFeedIntakeG(event.target.value)} placeholder="أدخل الاستهلاك اليومي" />
          </label>
          {profile?.breed === 'Ross 308' && <label style={labelStyle}>نوع منحنى استهلاك Ross
            <select style={inputStyle} value={curveSex} onChange={(event) => setCurveSex(event.target.value as FeedCurveSex)}><option value="as_hatched">مختلط As-hatched</option><option value="male">ذكور</option><option value="female">إناث</option></select>
          </label>}
          <label style={labelStyle}>عدد الطيور لنقل كمية اليوم للمُركّب
            <input style={inputStyle} type="number" min="1" step="1" value={birdCount} onChange={(event) => setBirdCount(event.target.value)} />
          </label>
        </div>
        {officialCurveFeedG !== null && rossFeedCurve && <div className="feed-needs-note"><Info size={17}/><span>منحنى استهلاك العلف الرسمي {rossFeedCurve.source} · {rossFeedCurve.label}: اليوم {age} = {fmt(officialCurveFeedG, 1)} g/طائر/يوم. <button type="button" className="feed-secondary-btn" style={{ marginInlineStart: 8 }} onClick={() => setFeedIntakeG(String(officialCurveFeedG))}>استخدم قيمة المنحنى</button></span></div>}
        <div className="feed-needs-note">
          <Info size={17} />
          <span>الزيادة المستهدفة = (الوزن المستهدف − الوزن الحالي) ÷ الأيام. الزيادة الفعلية = (الوزن الحالي − الوزن السابق) ÷ الأيام بين الوزنتين. لا تُستنتج من منحنى وهمي. لا يوجد حاليًا منحنى وزن حي رسمي مدمج لهذه السلالات داخل المشروع.</span>
        </div>
        {age === 1 && <div className="feed-warning">عمر يوم: لا نطبق Kleiber أو Scott تلقائيًا. لم نعتمد معادلة بديلة للكتكوت حديث الفقس لعدم توثيق الدراسة الأصلية ومجال صلاحيتها.</div>}
        <p className="feed-reference-note">لا يُستخدم معامل تصحيح درجة الحرارة أو البيئة تلقائيًا؛ لا توجد حاليًا علاقة موثقة مرتبطة بالسلالة والعمر في قاعدة النظام. يمكن تسجيل الظروف للمراجعة دون اختراع تصحيح عددي.</p>
      </section>

      <section className="feed-panel">
        <div className="feed-panel-heading">
          <div><h2><Calculator size={19} style={{ verticalAlign: 'middle', marginInlineEnd: 7 }} />نماذج الطاقة التعليمية</h2><p>اختر نموذجًا واحدًا فقط. هذه النتائج تقديرية تعليمية وليست مواصفة تجارية أو احتياج صيانة معتمدًا.</p></div>
        </div>
        <div className="feed-needs-grid">
          <label style={labelStyle}>طريقة الحساب
            <select style={inputStyle} value={energyModel} onChange={(event) => setEnergyModel(event.target.value as EnergyModel)}>
              <option value="kleiber">Kleiber – BMR = 70 × W^0.75</option>
              <option value="scott_1976">Scott (1976) – NE ثم ME</option>
              <option value="chick_linear" disabled>نموذج الكتكوت حديث الفقس – غير متاح دون مرجع أولي متحقق</option>
            </select>
          </label>
          <label style={labelStyle}>نظام التربية في نموذج Scott
            <select style={inputStyle} value={housingSystem} onChange={(event) => { const next=event.target.value as HousingSystem; setHousingSystem(next); if(next==='floor')setActivityFactor('1.5'); else if(next==='cage')setActivityFactor('1.37'); }}>
              <option value="floor">أرضي – معامل المحاضرة 1.5</option><option value="cage">أقفاص / حركة محدودة – 1.37</option><option value="custom">نظام آخر – معامل يدوي</option>
            </select>
          </label>
          <label style={labelStyle}>معامل النشاط / الحركة
            <input style={inputStyle} type="number" min="0.1" max="5" step="0.01" value={activityFactor} onChange={(event) => {setActivityFactor(event.target.value);setHousingSystem('custom');}} />
          </label>
          {energyModel === 'scott_1976' && <label style={labelStyle}>كفاءة NE إلى ME (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={scottEfficiencyPct} onChange={(event) => setScottEfficiencyPct(event.target.value)} />
          </label>}
        </div>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>{energyModel === 'scott_1976' ? 'الطاقة الصافية NE' : 'الطاقة الأساسية قبل النشاط'}</span><strong>{energyModel === 'scott_1976' ? fmt(bmr?.netEnergyKcalDay) : fmt(bmr?.baseEnergyKcalDay)} kcal/day</strong><small>{energyModel === 'scott_1976' ? 'NE = 83 × W^0.75' : bmr?.baseEnergyLabel ?? 'أدخل وزنًا صحيحًا'}</small></article>
          <article className="feed-needs-result"><span>تقدير الطاقة بعد معامل النشاط</span><strong>{fmt(bmr?.activityAdjustedKcalDay)} kcal/day</strong><small>الناتج الأساسي × {fmt(Number(activityFactor), 2)}</small></article>
          {energyModel === 'scott_1976' && <article className="feed-needs-result"><span>ME قبل معامل النشاط</span><strong>{fmt(bmr?.baseEnergyKcalDay)} kcal/day</strong><small>NE ÷ {fmt(Number(scottEfficiencyPct) / 100, 3)}</small></article>}
          <article className="feed-needs-result"><span>الوزن التمثيلي W^0.75</span><strong>{fmt(bmr?.exponentWeight, 4)}</strong><small>قيمة حسابية وليست وزنًا حقيقيًا</small></article>
        </div>
        <p className="feed-reference-note">افتراضات المحاضرة لمعامل النشاط: 1.5 للطائر الحر الحركة و1.37 للطائر المحبوس أو محدود الحركة. عدّل المعامل حسب نظام التربية؛ ولا تسمِّ الطاقة بعد معامل النشاط BMR.</p>
        {energyModel === 'scott_1976' && <p className="feed-reference-note">Scott: NE = 83 × W^0.75، ثم ME = NE ÷ 0.82 (أو الكفاءة التي أدخلتها). لم نستخدم ناتج Kleiber داخل معادلة Scott أو العكس.</p>}
        {energyModel === 'chick_linear' && <p className="feed-reference-note">عند 40 g: BMR الأساسي = 5.28 kcal/day، وبعد معامل 1.5 = 7.92 kcal/day وفق المعادلة المكتوبة. إذا كان المثال التعليمي المقصود يعطي 9.9، فذلك يتطلب معاملًا مقداره 0.006875 وليس 0.0055؛ لذا نعرض الحساب الفعلي ولا نخفي فرق الوحدات/المعامل.</p>}
      </section>

      <section className="feed-panel">
        <div className="feed-panel-heading"><div><h2>طاقة النمو وإنتاج البيض</h2><p>افصل الطاقة المحتجزة في الأنسجة عن الطاقة الغذائية المطلوبة لتعويض كفاءة الترسيب.</p></div></div>
        <div className="feed-needs-grid">
          <label style={labelStyle}>البروتين في الزيادة الوزنية (%)
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={growthProteinPct} onChange={(event) => setGrowthProteinPct(event.target.value)} />
          </label>
          <label style={labelStyle}>الدهون في الزيادة الوزنية (%)
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={growthFatPct} onChange={(event) => setGrowthFatPct(event.target.value)} />
          </label>
          <label style={labelStyle}>كفاءة ترسيب الطاقة (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={growthEfficiencyPct} onChange={(event) => setGrowthEfficiencyPct(event.target.value)} />
          </label>
        </div>
        <p className="feed-reference-note">مراجعة الأمثلة الحسابية: عند زيادة 20 g تكون طاقة النمو 33 kcal/day. وعند زيادة 8 g مع بروتين 18% ودهون 15% وكفاءة 60% يكون الناتج 27.6 kcal/day، وليس 26.4؛ لأن الطاقة المحتجزة = 16.56 kcal ثم 16.56 ÷ 0.60 = 27.6.</p>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>معدل النمو المستخدم</span><strong>{fmt(selectedGain)} g/day</strong><small>{gainBasis === 'actual' ? 'محسوبة من وزنتين فعليتين' : 'زيادة مستهدفة محسوبة'}</small></article>
          <article className="feed-needs-result"><span>بروتين مترسب</span><strong>{fmt(growthEnergy?.proteinDepositedGDay)} g/day</strong><small>الزيادة اليومية × نسبة البروتين</small></article>
          <article className="feed-needs-result"><span>دهون مترسبة</span><strong>{fmt(growthEnergy?.fatDepositedGDay)} g/day</strong><small>الزيادة اليومية × نسبة الدهون</small></article>
          <article className="feed-needs-result"><span>الطاقة المحتجزة</span><strong>{fmt(growthEnergy?.totalRetainedKcalDay)} kcal/day</strong><small>طاقة البروتين + طاقة الدهون</small></article>
          <article className="feed-needs-result"><span>الطاقة الغذائية للنمو</span><strong>{fmt(growthEnergy?.dietaryGrowthEnergyKcalDay)} kcal/day</strong><small>الطاقة المحتجزة ÷ كفاءة الترسيب</small></article>
        </div>
        <div className="feed-needs-grid" style={{ marginTop: 14 }}>
          <label style={labelStyle}>وزن البيضة (جرام)
            <input style={inputStyle} type="number" min="0" step="any" value={eggWeightG} onChange={(event) => setEggWeightG(event.target.value)} />
          </label>
          <label style={labelStyle}>معدل إنتاج البيض (%)
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={layingRatePct} onChange={(event) => setLayingRatePct(event.target.value)} disabled={birdType !== 'layer'} />
          </label>
          <label style={labelStyle}>الطاقة الصافية عند وزن البيضة المرجعي (kcal/egg)
            <input style={inputStyle} type="number" min="0" step="any" value={eggNetEnergyKcal} onChange={(event) => setEggNetEnergyKcal(event.target.value)} />
          </label>
          <label style={labelStyle}>وزن البيضة المرجعي (جرام)
            <input style={inputStyle} type="number" min="0" step="any" value={eggReferenceWeightG} onChange={(event) => setEggReferenceWeightG(event.target.value)} />
          </label>
          <label style={labelStyle}>كفاءة استخدام طاقة البيض (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={eggEnergyEfficiencyPct} onChange={(event) => setEggEnergyEfficiencyPct(event.target.value)} />
          </label>
        </div>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>الطاقة الصافية للبيضة بعد ضبط الوزن</span><strong>{fmt(eggEnergy?.netEnergyPerEggKcal)} kcal/egg</strong><small>القيمة المرجعية × وزن البيضة ÷ الوزن المرجعي</small></article>
          <article className="feed-needs-result"><span>الطاقة المحتجزة يوميًا في البيض</span><strong>{fmt(eggEnergy?.netEnergyRetainedKcalDay)} kcal/day</strong><small>الطاقة الصافية × معدل الإنتاج</small></article>
          <article className="feed-needs-result"><span>الطاقة الغذائية لإنتاج البيض</span><strong>{fmt(eggEnergy?.dietaryEnergyKcalDay)} kcal/day</strong><small>الطاقة المحتجزة ÷ كفاءة الاستخدام</small></article>
        </div>
        <p className="feed-reference-note">قيمة 86 kcal هي افتراض المحاضرة لبيضة مرجعية وزنها 56 g، وليست قيمة ثابتة لكل البيض. تعديلها حسب وزن البيضة هنا يتم بالتناسب الخطي مع الكتلة، وهو افتراض تعليمي صريح وليس معادلة رسمية عامة. غيّر وزن البيضة والطاقة المرجعية ومعدل الإنتاج حسب بيانات القطيع والمصدر.</p>
      </section>

      <section className="feed-panel">
        <div className="feed-panel-heading"><div><h2>احتياج البروتين اليومي</h2><p>صيانة + نمو + ريش + إنتاج البيض. تُعرض كمية البروتين المترسبة منفصلة عن البروتين الغذائي بعد كفاءة الاستخدام.</p></div></div>
        <div className="feed-needs-grid">
          <label style={labelStyle}>معامل بروتين الصيانة
            <input style={inputStyle} type="number" min="0" step="any" value={maintenanceProteinCoefficient} onChange={(event) => setMaintenanceProteinCoefficient(event.target.value)} />
          </label>
          <label style={labelStyle}>نطاق البروتين في الزيادة الوزنية
            <select style={inputStyle} value={growthProteinScope} onChange={(event) => setGrowthProteinScope(event.target.value as GrowthProteinScope)}><option value="unknown">غير معروف – لا تعرض إجماليًا</option><option value="whole_gain_including_feathers">الزيادة الكلية شاملة الريش</option><option value="non_feather_tissue">الأنسجة غير الريش فقط</option></select>
          </label>
          <label style={labelStyle}>كفاءة استخدام بروتين النمو (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={growthProteinEfficiencyPct} onChange={(event) => setGrowthProteinEfficiencyPct(event.target.value)} />
          </label>
          <label style={labelStyle}>كمية الريش المتكون يوميًا (جرام) – مطلوبة فقط إذا كان النمو دون الريش
            <input style={inputStyle} type="number" min="0" step="any" value={featherDepositionG} onChange={(event) => setFeatherDepositionG(event.target.value)} placeholder="اتركها فارغة عند غياب القياس" />
          </label>
          <label style={labelStyle}>البروتين في الريش (%)
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={featherProteinPct} onChange={(event) => setFeatherProteinPct(event.target.value)} />
          </label>
          <label style={labelStyle}>كفاءة استخدام بروتين الريش (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={featherEfficiencyPct} onChange={(event) => setFeatherEfficiencyPct(event.target.value)} />
          </label>
          <label style={labelStyle}>بروتين البيضة (%)
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={eggProteinPct} onChange={(event) => setEggProteinPct(event.target.value)} disabled={birdType !== 'layer'} />
          </label>
          <label style={labelStyle}>كفاءة استخدام بروتين البيض (%)
            <input style={inputStyle} type="number" min="1" max="100" step="any" value={eggProteinEfficiencyPct} onChange={(event) => setEggProteinEfficiencyPct(event.target.value)} disabled={birdType !== 'layer'} />
          </label>
        </div>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>بروتين الصيانة</span><strong>{fmt(protein?.maintenanceGDay)} g/day</strong><small>3.216 × W^0.75 (أو المعامل المعدّل)</small></article>
          <article className="feed-needs-result"><span>بروتين النمو الغذائي</span><strong>{fmt(protein?.growthDietaryGDay)} g/day</strong><small>البروتين المترسب ÷ كفاءة الاستخدام</small></article>
          <article className="feed-needs-result"><span>بروتين الريش الغذائي</span><strong>{growthProteinScope === 'whole_gain_including_feathers' ? 'داخل النمو' : growthProteinScope === 'unknown' || numberValue(featherDepositionG) === null ? 'غير محسوب' : fmt(protein?.featherDietaryGDay)+' g/day'}</strong><small>{growthProteinScope === 'whole_gain_including_feathers' ? 'الريش داخل في نسبة البروتين للزيادة؛ لا يضاف مرة ثانية' : 'يحسب فقط عند توفر معدل تكوين الريش اليومي'}</small></article>
          <article className="feed-needs-result"><span>بروتين البيض الغذائي</span><strong>{fmt(protein?.eggDietaryGDay)} g/day</strong><small>وزن البيضة × نسبة البروتين × الإنتاج ÷ الكفاءة</small></article>
          <article className="feed-needs-result"><span>إجمالي البروتين اليومي</span><strong>{fmt(protein?.totalGDay)} g/day</strong><small>{growthProteinScope === 'unknown' ? 'غير مكتمل: حدد نطاق النمو' : growthProteinScope === 'non_feather_tissue' && numberValue(featherDepositionG) === null ? 'غير مكتمل: أدخل معدل تكوين الريش' : 'صيانة + نمو + مكونات إضافية دون ازدواج'}</small></article>
        </div>
        <p className="feed-needs-note"><Info size={17} /><span>لم نضرب نسبة 4% للطيور الصغيرة أو 7% للبالغة في الزيادة الوزنية؛ لأن مقام هذه النسبة غير محدد بوضوح في المادة المتاحة. أدخل كتلة الريش المتكونة يوميًا مباشرة. كفاءة الريش افتراضيًا 100% لتجنب اختراع معامل؛ غيّرها إذا توفر مرجع.</span></p>
      </section>

      <section className="feed-panel">
        <div className="feed-panel-heading"><div><h2><Scale size={19} style={{ verticalAlign: 'middle', marginInlineEnd: 7 }} />من الاحتياج اليومي إلى تركيز العليقة</h2><p>التحويل لا يصح إلا إذا أدخلت استهلاك العلف اليومي للطائر بنفس الفترة.</p></div></div>
        <div className="feed-actions-inline" style={{ marginBottom: 12 }}>
          <button type="button" className="feed-primary-btn" disabled={density.crudeProteinPct === null || !phaseInfo || birdType === 'layer'} onClick={() => phaseInfo && onApplyCalculatedTargets(energyModel === 'scott_1976' ? density.energyKcalKg : null, density.crudeProteinPct, profileId, phaseInfo.phase.id, dailyBatchKg)}>
            انقل تركيز البروتين والطاقة المتوافقة فقط إلى مُركّب العلائق
          </button>
        </div>
        <p className="feed-reference-note">سيتم تسجيل تركيز الطاقة والبروتين المحسوبين كقيود مخصصة تعليمية في المُركّب؛ ويمكن مراجعتها قبل تشغيل التحسين. لا يحلان محل أهداف SID والمعادن والفيتامينات الرسمية.</p>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>إجمالي الطاقة التعليمية</span><strong>{fmt(totalEnergyKcalDay)} kcal/day</strong><small>طاقة الصيانة التقديرية + النمو + البيض</small></article>
          <article className="feed-needs-result"><span>تركيز الطاقة المحسوب</span><strong>{fmt(density.energyKcalKg, 0)} kcal/kg</strong><small>إجمالي kcal/day ÷ kg علف/day</small></article>
          <article className="feed-needs-result"><span>إجمالي البروتين الخام المحسوب</span><strong>{fmt(protein?.totalGDay)} g/day</strong><small>صيانة + نمو + ريش + بيض</small></article>
          <article className="feed-needs-result"><span>تركيز البروتين الخام المحسوب</span><strong>{fmt(density.crudeProteinPct)}%</strong><small>جرام CP/day ÷ جرام العلف/day × 100</small></article>
          <article className="feed-needs-result"><span>كمية العلف اليومية للقطيع</span><strong>{fmt(dailyBatchKg, 2)} kg/day</strong><small>استهلاك الطائر × عدد الطيور</small></article>
          <article className="feed-needs-result"><span>تكلفة العلف للطائر يوميًا حسب الخلطة الحالية</span><strong>{feedCostPerBirdDay === null ? '—' : fmt(feedCostPerBirdDay, 3) + ' ج.م'}</strong><small>{currentFormulaCostPerKg === null ? 'أكمل أسعار وكميات الخامات في المُركّب' : 'تكلفة kg الحالية × استهلاك الطائر اليومي'}</small></article>
          <article className="feed-needs-result"><span>تكلفة علف القطيع يوميًا</span><strong>{flockFeedCostDay === null ? '—' : fmt(flockFeedCostDay, 2) + ' ج.م'}</strong><small>تكلفة الطائر يوميًا × عدد الطيور</small></article>
        </div>
        <div className="feed-needs-note"><Info size={17} /><span>التركيز الناتج من النموذج التعليمي ليس بديلًا عن مواصفة السلالة. لا تستخدمه لتجاوز أهداف AMEn أو SID أو المعادن والفيتامينات الرسمية.</span></div>
      </section>

            <section className="feed-panel">
        <div className="feed-panel-heading"><div><h2><Scale size={19} style={{ verticalAlign: 'middle', marginInlineEnd: 7 }} />ميزان البروتين ومصيره – Protein Balance</h2><p>فصل البروتين المتناول عن المترسب والاحتياجات والقياسات غير المتاحة.</p></div></div>
        <div className="feed-needs-grid">
          <label style={labelStyle}>معامل هضم البروتين الخام (%) – اختياري
            <input style={inputStyle} type="number" min="0" max="100" step="any" value={proteinDigestibilityPct} onChange={(event) => setProteinDigestibilityPct(event.target.value)} placeholder="لا تدخل قيمة دون مرجع" />
          </label>
          <label style={labelStyle}>مصدر معامل الهضم / رقم التحليل
            <input style={inputStyle} value={proteinDigestibilitySource} onChange={(event) => setProteinDigestibilitySource(event.target.value)} placeholder="المصدر أو رقم تقرير المعمل" />
          </label>
          <label style={labelStyle}>النيتروجين في إجمالي الفضلات المختلطة (g N/طائر/يوم)
            <input style={inputStyle} type="number" min="0" step="any" value={measuredNitrogenExcretedG} onChange={(event) => setMeasuredNitrogenExcretedG(event.target.value)} placeholder="قيمة تحليل/جمع فعلي فقط" />
          </label>
          <label style={labelStyle}>طريقة القياس / مصدر التحليل
            <input style={inputStyle} value={nitrogenMeasurementSource} onChange={(event) => setNitrogenMeasurementSource(event.target.value)} placeholder="طريقة جمع الزرق وتحليل N" />
          </label>
          <label style={labelStyle}>مدة جمع العينات (يوم)
            <input style={inputStyle} type="number" min="1" step="1" value={nitrogenMeasurementDays} onChange={(event) => setNitrogenMeasurementDays(event.target.value)} />
          </label>
          <label style={labelStyle}>عدد الطيور المقاسة
            <input style={inputStyle} type="number" min="1" step="1" value={nitrogenMeasurementBirdCount} onChange={(event) => setNitrogenMeasurementBirdCount(event.target.value)} />
          </label>
        </div>
        {currentFormulaCrudeProteinPct === null && <label style={labelStyle}>نسبة CP في العلف (%) – إدخال يدوي
          <input style={inputStyle} type="number" min="0" max="100" step="any" value={feedCrudeProteinPct} onChange={(event) => setFeedCrudeProteinPct(event.target.value)} />
        </label>}
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>CP الخام المتناول</span><strong>{fmt(proteinBalance?.cpIntakeGDay)} g/طائر/يوم</strong><small>{fmt(intakeG)} g علف × {fmt(effectiveFeedCpPct)}% CP {currentFormulaCrudeProteinPct !== null ? 'من العليقة الحالية' : 'من النسبة المدخلة'}</small></article>
          <article className="feed-needs-result"><span>البروتين المقدر المترسب في النمو</span><strong>{fmt(proteinBalance?.growthProteinRetainedGDay)} g/طائر/يوم</strong><small>G × {fmt(Number(growthProteinPct))}% · {growthProteinScope === 'whole_gain_including_feathers' ? 'شامل الريش' : growthProteinScope === 'non_feather_tissue' ? 'أنسجة غير الريش' : 'نطاق غير محدد'}</small></article>
          <article className="feed-needs-result"><span>الفرق الحسابي</span><strong>{fmt(proteinBalance?.arithmeticDifferenceGDay)} g/طائر/يوم</strong><small>CP المتناول − البروتين المقدر المترسب في النمو فقط</small></article>
          <article className="feed-needs-result"><span>النيتروجين المتناول</span><strong>{fmt(proteinBalance?.nitrogenIntakeGDay)} g N/طائر/يوم</strong><small>CP intake ÷ 6.25</small></article>
          <article className="feed-needs-result"><span>CP المتناول للقطيع</span><strong>{fmt((proteinBalance?.cpIntakeGDay??0)*(birds??0))} g/day</strong><small>لكل طائر × عدد الطيور</small></article>
          <article className="feed-needs-result"><span>البروتين المترسب المقدر للقطيع</span><strong>{fmt((proteinBalance?.growthProteinRetainedGDay??0)*(birds??0))} g/day</strong><small>لا يساوي البروتين الغذائي المطلوب</small></article>
          <article className="feed-needs-result"><span>الفرق الحسابي للقطيع</span><strong>{fmt((proteinBalance?.arithmeticDifferenceGDay??0)*(birds??0))} g/day</strong><small>ليس نيتروجينًا مطروحًا أو بروتين زرق</small></article>
          <article className="feed-needs-result"><span>البروتين المهضوم/الممتص تقديريًا</span><strong>{fmt(proteinBalance?.digestibleProteinGDay)} g/طائر/يوم</strong><small>لا يظهر إلا عند إدخال معامل هضم موثق</small></article>
          <article className="feed-needs-result"><span>بروتين البيض المترسب</span><strong>{fmt(proteinBalance?.eggProteinRetainedGDay)} g/طائر/يوم</strong><small>للطائر البياض فقط؛ وفق وزن البيضة ونسبة البروتين ومعدل الإنتاج</small></article>
          <article className="feed-needs-result"><span>احتياج بروتين الصيانة بالنموذج</span><strong>{fmt(proteinBalance?.maintenanceDietaryProteinGDay)} g/طائر/يوم</strong><small>3.216 × W^0.75 وفق النموذج التعليمي</small></article>
          <article className="feed-needs-result"><span>إجمالي البروتين الغذائي المطلوب بالنموذج</span><strong>{fmt(proteinBalance?.totalDietaryProteinNeedGDay)} g/طائر/يوم</strong><small>غير متاح عند نقص نطاق النمو أو بيانات الريش</small></article>
          <article className="feed-needs-result"><span>البروتين غير المهضوم</span><strong>{proteinBalance?.undigestedProteinGDay === null || proteinBalance?.undigestedProteinGDay === undefined ? 'غير متاح' : fmt(proteinBalance.undigestedProteinGDay)+' g/day'}</strong><small>لا يحسب إلا بمعامل هضم موثق.</small></article>
          <article className="feed-needs-result"><span>النيتروجين في الفضلات المقاس</span><strong>{fmt(proteinBalance?.nitrogenExcretedMeasuredGDay)} g N/طائر/يوم</strong><small>{proteinBalance?.nitrogenBalanceComplete ? 'قياس مدخل مع بيانات العينة' : 'غير متاح دون قياس موثق'}</small></article>
          <article className="feed-needs-result"><span>النيتروجين المحتجز ظاهريًا</span><strong>{fmt(proteinBalance?.nitrogenRetainedMeasuredGDay)} g N/طائر/يوم</strong><small>N المتناول − N في الفضلات؛ يشمل احتجاز الجسم والمنتجات</small></article>
        </div>
        <div className="feed-needs-note"><Info size={17}/><span><b>تنبيه:</b> الفرق الحسابي لا يمثل البروتين الخارج في الروث ولا البروتين المفقود. النيتروجين في فضلات الطيور يمثل الزرق المختلط (البرازي واليوريني)، ولا يُسمى بروتينًا غير مهضوم. لا يعتمد ميزان النيتروجين إلا مع مصدر وطريقة ومدة وعدد طيور للقياس.</span></div>
        {proteinBalance?.warnings.map((warning,index)=><p className="feed-reference-note" key={index}>{warning}</p>)}
        <p className="feed-reference-note">مثال تحقق: 60 g علف × 20% CP = 12 g CP متناول؛ وإذا كان النمو 5 g/day ونسبة البروتين 18% يصبح الترسيب 0.9 g والفرق الحسابي 11.1 g فقط، وليس فاقدًا في الزرق.</p>
      </section>

<section className="feed-panel">
        <div className="feed-panel-heading">
          <div><h2>Growth Rate Calculator ومواصفة السلالة</h2><p>الوزن المتوقع من معدل الزيادة الذي أدخلته، مع عرض الاحتياجات الرسمية حسب العمر عند توافر ملف السلالة.</p></div>
        </div>
        <div className="feed-needs-result-grid">
          <article className="feed-needs-result"><span>الزيادة المستهدفة</span><strong>{fmt(targetGain)} g/day</strong><small>(الوزن المستهدف − الحالي) ÷ المدة</small></article>
          <article className="feed-needs-result"><span>الوزن المتوقع في اليوم التالي</span><strong>{fmt(nextWeight, 1)} g</strong><small>الوزن الحالي + معدل النمو المستخدم</small></article>
          <article className="feed-needs-result"><span>الوزن المتوقع بعد {fmt(projection, 0)} يوم</span><strong>{fmt(projectedWeight, 1)} g</strong><small>توقع حسابي خطي، وليس منحنى سلالة</small></article>
        </div>
        {birdType === 'layer' ? (
          <div className="feed-warning">لم تُدمج بعد مواصفة تجارية رسمية لسلالة بياضة في قاعدة REQUIREMENT_PROFILES. الحسابات الفسيولوجية التعليمية متاحة، لكن لا تُستخدم وحدها لصياغة عليقة بياض تجارية.</div>
        ) : profile && phaseInfo ? (
          <>
            <div className="feed-source-notice">
              <strong>{profile.label} · {phaseInfo.phase.label} · {phaseInfo.phase.age}</strong>
              <p>المرجع: {profile.reference} · الإصدار: {profile.edition}. الأرقام التالية تركيزات رسمية/مرجعية كما سجلها ملف المتطلبات داخل الموقع؛ وليست ناتجة من نموذج BMR.</p>
              <div className="feed-actions-inline">
                <button type="button" className="feed-primary-btn" onClick={() => onApplyOfficialPhase(profile.id, phaseInfo.phase.id, dailyBatchKg, 'formula')}>
                  <ArrowRight size={16} /> انقل المرحلة إلى مُركّب العلائق
                </button>
                <button type="button" className="feed-secondary-btn" onClick={() => onApplyOfficialPhase(profile.id, phaseInfo.phase.id, dailyBatchKg, 'requirements')}>
                  قارن الاحتياجات بالتركيبة الحالية
                </button>
              </div>
            </div>
            <div className="feed-table-wrap">
              <table className="feed-table">
                <thead><tr><th>العنصر</th><th>التركيز الرسمي</th><th>الكمية اليومية عند الاستهلاك المدخل</th><th>التصنيف</th><th>المصدر وتاريخه</th></tr></thead>
                <tbody>{officialRows.map((row) => (
                  <tr key={row.key}>
                    <td>{row.label}<small>{row.labelEn}</small></td>
                    <td>{row.value}{row.max !== undefined ? ' – ' + row.max : ''} {row.unit}</td>
                    <td>{formatDaily(row.value, row.unit)}{row.max !== undefined ? ' إلى الحد الأعلى حسب النسبة' : ''}</td>
                    <td>{row.kind === 'guidance' ? 'إرشادي' : row.kind === 'added' ? 'إضافة غذائية' : row.kind === 'range' ? 'مدى مطلوب' : 'حد أدنى'}</td>
                    <td>{row.source || profile.reference}<small>{row.updatedAt || 'تاريخ تحديث القيمة غير مسجل'}</small>{row.sourceUrl ? <a href={row.sourceUrl} target="_blank" rel="noreferrer">فتح المرجع ↗</a> : null}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p className="feed-reference-note">قيمة CP في Ross معروضة كإرشادية، وليست قيدًا مستقلًا؛ التركيز الأساسي في المواصفة على توازن الأحماض الأمينية. متطلبات SID لا تُستبدل بنسبة البروتين الخام.</p>
          </>
        ) : (
          <div className="feed-warning">العمر المدخل لا يقع داخل مرحلة معرفة في الملف المختار، أو أن بيانات العمر غير صحيحة. راجع العمر أو اختر ملفًا آخر.</div>
        )}
        <div className="feed-needs-note"><Info size={17} /><span>المشروع يضم حاليًا منحنيات استهلاك العلف لـ Ross 308 2022، لكنه لا يضم منحنيات وزن حي يومية رسمية. لذلك لم نعرض وزنًا متوقعًا للسلالة من دون مصدر.</span></div>
      </section>

      <section className="feed-panel">
        <button type="button" className="feed-secondary-btn" onClick={() => setShowCalculations((value) => !value)}>
          {showCalculations ? <ChevronUp size={16} /> : <ChevronDown size={16} />} {showCalculations ? 'إخفاء' : 'عرض'} خطوات الحساب والمعادلات
        </button>
        {showCalculations && (
          <div className="feed-equations" dir="ltr" style={{ marginTop: 14 }}>
            <code>Metabolic weight = W(kg)^0.75</code>
            <code>Kleiber BMR = 70 × W^0.75 kcal/day</code>
            <code>Scott NE = 83 × W^0.75; ME = NE / 0.82</code>
            <code>Growth retained energy = (gain × protein% × 4) + (gain × fat% × 9)</code>
            <code>Dietary growth energy = retained energy / deposition efficiency</code>
            <code>Egg energy/day = (86 × egg weight / reference weight) × laying rate / efficiency</code>
            <code>CP maintenance = 3.216 × W^0.75</code>
            <code>CP growth = gain × protein fraction / protein-use efficiency</code>
            <code>CP feather = feather mass × feather protein fraction / feather efficiency</code>
            <code>CP egg = egg weight × egg protein fraction × laying rate / egg-protein efficiency</code>
            <code>CP% = daily CP (g) / feed intake (g) × 100</code>
            <code>Energy density (kcal/kg) = daily kcal / daily feed intake (kg)</code>
          </div>
        )}
        <button type="button" className="feed-secondary-btn" style={{ marginTop: 12 }} onClick={() => setShowAssumptions((value) => !value)}>
          <BookOpen size={16} /> {showAssumptions ? 'إخفاء' : 'عرض'} الافتراضات والمراجع وحدود الاستخدام
        </button>
        {showAssumptions && (
          <div className="feed-source-list" style={{ marginTop: 12 }}>
            <article><div><strong>النماذج التعليمية / التجريبية</strong><p>Kleiber وScott 1976 ومعادلة الكتكوت ومعاملات النشاط وتقسيم البروتين والدهون وكفاءة الترسيب ومعادلات البروتين مأخوذة كافتراضات من مادة المحاضرة، وليست مواصفة سلالة تجارية. لم يُسجل تاريخ نشر/تحديث للمذكرة في المصدر المتاح.</p><small>{source?.title || sourceTitle} · الصفحات 1–7</small></div></article>
            <article><div><strong>معاملات المحاضرة القابلة للتعديل</strong><p>نشاط 1.5 أو 1.37؛ بروتين الزيادة 18%؛ دهون الزيادة 3% للنامي و15% للبياض؛ كفاءة ترسيب الطاقة 60%؛ بروتين الريش 82%؛ بروتين البيضة 12%؛ كفاءة بروتين النمو 60% وكفاءة بروتين البيض 50%. كتلة الريش اليومية وكفاءة استخدامها تُدخل يدويًا ولا تُستنتج من 4% أو 7% لعدم وضوح المقام.</p></div></article>
            <article><div><strong>المتطلبات التجارية</strong><p>{profile?.reference || 'اختر ملف سلالة لاحمًا'} · {profile?.edition || ''}. تُستخدم المرحلة الرسمية المحددة للعمر في مقارنة العناصر وفي نقلها إلى مُركّب العلائق. القيم الغذائية للخامات يجب أن تكون على نفس الأساس والوحدة.</p>{profile?.phases[0]?.requirements[0]?.sourceUrl ? <a href={profile.phases[0].requirements[0].sourceUrl} target="_blank" rel="noreferrer">فتح مواصفة السلالة ↗</a> : null}</div></article>
            <article><div><strong>الطاقة والبروتين اليوميان</strong><p>الناتج التعليمي يجمع تقدير الصيانة المعدّل بالنشاط وطاقة النمو وطاقة البيض. لا يُسمى هذا BMR بعد تطبيق النشاط، ولا يُعد احتياج صيانة معتمدًا. نسبة CP الناتجة لا تحل محل أهداف SID Lysine وMet+Cys وThreonine وباقي الأحماض الأمينية.</p></div></article>
          </div>
        )}
      </section>
    </div>
  );
};
