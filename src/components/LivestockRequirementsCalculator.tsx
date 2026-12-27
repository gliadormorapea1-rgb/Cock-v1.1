import React, { useState } from 'react';
import { calculateBeefGrowthRequirements, calculateDairyReferenceDailyAmounts, getSmallRuminantReferenceProfile, type BeefGrowthRequirementResponse, type DairyReferenceResponse, type SmallRuminantReferenceResult } from '../utils/livestockRequirementsEngine';
import { LIVESTOCK_REQUIREMENT_PROFILES } from '../data/livestockRequirementsData';

const panel: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 16,
  padding: 18,
  marginBottom: 16,
};
const field: React.CSSProperties = {
  width: '100%',
  minWidth: 0,
  padding: '10px 11px',
  border: '1px solid var(--border)',
  borderRadius: 9,
  background: 'var(--bg)',
  color: 'var(--text)',
  fontFamily: 'inherit',
};

export const LivestockRequirementsCalculator: React.FC = () => {
  const [weight, setWeight] = useState('');
  const [adg, setAdg] = useState('');
  const [result, setResult] = useState<BeefGrowthRequirementResponse | null>(null);
  const [dairyProfileId, setDairyProfileId] = useState('dairy-early-lactation');
  const [actualDmi, setActualDmi] = useState('');
  const [dairyResult, setDairyResult] = useState<DairyReferenceResponse | null>(null);
  const [smallRuminantProfileId, setSmallRuminantProfileId] = useState('sheep-maintenance');
  const [smallRuminantResult, setSmallRuminantResult] = useState<SmallRuminantReferenceResult | null>(null);
  const smallRuminantProfiles = LIVESTOCK_REQUIREMENT_PROFILES.filter((profile) => profile.speciesId === 'sheep' || profile.speciesId === 'goat');
  const dairyProfiles = LIVESTOCK_REQUIREMENT_PROFILES.filter((profile) => profile.id.startsWith('dairy-'));

  const calculate = () => {
    setResult(calculateBeefGrowthRequirements({
      bodyWeightKg: Number(weight),
      averageDailyGainKg: Number(adg),
    }));
  };

  return (
    <article style={panel}>
      <h3>حاسبة احتياجات نمو أبقار اللحم – مرجع NASEM 2016</h3>
      <p>أدخل وزن الحيوان الحي ومعدل الزيادة الوزنية اليومية المستهدف. تحسب الأداة الطاقة الصافية للصيانة والنمو والبروتين وفق جدول المرجع، مع استيفاء بين القيم المنشورة فقط.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, margin: '14px 0' }}>
        <label>
          وزن الجسم (كجم)
          <input type="number" min="1" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="مثال: 350" style={field} />
        </label>
        <label>
          الزيادة الوزنية اليومية المستهدفة ADG (كجم/يوم)
          <input type="number" min="0" step="0.01" value={adg} onChange={(event) => setAdg(event.target.value)} placeholder="مثال: 0.9" style={field} />
        </label>
      </div>
      <button type="button" onClick={calculate} disabled={!weight.trim() || !adg.trim()} style={{ border: 0, borderRadius: 9, padding: '10px 16px', background: 'var(--primary)', color: '#fff', fontFamily: 'inherit', fontWeight: 800, cursor: 'pointer', opacity: !weight.trim() || !adg.trim() ? 0.55 : 1 }}>
        احسب الاحتياجات المرجعية
      </button>
      {result?.status === 'unavailable' && (
        <div role="status" style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>
          <b>لا يمكن حساب قيمة موثوقة لهذه المدخلات.</b>
          <p>{result.reason}</p>
          <p>نطاق الوزن في الجدول: {result.supportedBodyWeightKg[0]}–{result.supportedBodyWeightKg[1]} كجم. نطاق ADG: {result.supportedAverageDailyGainKg[0]}–{result.supportedAverageDailyGainKg[1]} كجم/يوم.</p>
        </div>
      )}
      {result?.status === 'calculated' && (
        <div role="status" style={{ marginTop: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(165px,1fr))', gap: 10 }}>
            {[
              ['صافي طاقة الصيانة NEₘ', result.netEnergyMaintenanceMcalDay, 'Mcal/يوم'],
              ['صافي طاقة النمو NEg', result.netEnergyGainMcalDay, 'Mcal/يوم'],
              ['البروتين الممثل MP', result.metabolizableProteinKgDay, 'كجم/يوم'],
              ['البروتين الخام CP', result.crudeProteinKgDay, 'كجم/يوم'],
            ].map(([label, value, unit]) => (
              <div key={String(label)} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                <small>{label}</small>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 5 }}>{Number(value).toFixed(3)}</div>
                <small>{unit}</small>
              </div>
            ))}
          </div>
          <p><b>طريقة الحساب:</b> {result.method}</p>
          <p><b>حدود علمية مهمة:</b> {result.limitations}</p>
          <p><a href={result.sourceUrl} target="_blank" rel="noreferrer">{result.sourceName} – فتح المصدر</a></p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>هذه قيم متطلبات مرجعية وليست تركيبة عليقة جاهزة. لا تُحوّل NE إلى ME أو MP إلى CP بمعامل ثابت، ولا تستخدم النتائج لأنواع أو مراحل إنتاج أخرى.</p>
        </div>
      )}
      <section style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
        <h3>حاسبة الكميات اليومية المرجعية للأبقار الحلاب – NASEM 2021</h3>
        <p>اختَر مرحلة الإنتاج الأقرب للحيوان المرجعي. يمكنك إدخال DMI الفعلي لتحويل تركيزات ذلك المرجع إلى كميات يومية عند استهلاكك؛ هذا لا يحسب الاحتياجات الفردية من معادلات الوزن واللبن والحمل.</p>
        <label style={{ display: 'block', maxWidth: 520 }}>
          مرحلة الإنتاج / الحيوان المرجعي
          <select value={dairyProfileId} onChange={(event) => { setDairyProfileId(event.target.value); setDairyResult(null); }} style={field}>
            {dairyProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.stage}</option>)}
          </select>
        </label>
        <label style={{ display: 'block', maxWidth: 520, marginTop: 12 }}>استهلاك المادة الجافة الفعلي DMI (كجم/يوم، اختياري)<input type="number" min="0.1" step="0.1" value={actualDmi} onChange={(event) => setActualDmi(event.target.value)} placeholder="اتركه فارغًا لاستخدام DMI المرجعي" style={field} /></label>
        <button type="button" onClick={() => setDairyResult(calculateDairyReferenceDailyAmounts(dairyProfileId, actualDmi.trim() ? Number(actualDmi) : undefined))} style={{ border: 0, borderRadius: 9, padding: '10px 16px', marginTop: 12, background: 'var(--primary)', color: '#fff', fontFamily: 'inherit', fontWeight: 800, cursor: 'pointer' }}>
          احسب الكميات اليومية المرجعية
        </button>
        {dairyResult?.status === 'unavailable' && <p role="status">{dairyResult.reason}</p>}
        {dairyResult?.status === 'calculated' && (
          <div role="status" style={{ marginTop: 14 }}>
            <p><b>الحيوان المرجعي:</b> {dairyResult.profile.referenceAnimal}</p>
            <p><b>الاستهلاك المرجعي للمادة الجافة DMI:</b> {dairyResult.dryMatterIntakeKgDay.toFixed(2)} كجم مادة جافة/يوم</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
              {dairyResult.dailyMetrics.map((metric) => (
                <div key={metric.key} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                  <small>{metric.labelAr}</small>
                  <div style={{ fontSize: 19, fontWeight: 800, marginTop: 5 }}>{metric.dailyAmount.toFixed(3)} {metric.dailyUnit}</div>
                  <small>تركيز المرجع: {metric.concentration} {metric.concentrationUnit}</small>
                </div>
              ))}
            </div>
            <p><b>طريقة التحويل:</b> {dairyResult.method}</p>
            <p><b>حدود الاستخدام:</b> {dairyResult.profile.applicability} {dairyResult.profile.limitations}</p>
            <p><a href={dairyResult.profile.sourceUrl} target="_blank" rel="noreferrer">{dairyResult.profile.sourceName} – فتح المصدر</a></p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>هذه كميات يومية محسوبة من تركيز المرجع وDMI المعروض. عند إدخال DMI فعلي فهي تقدير لكمية العناصر عند هذا الاستهلاك، وليست نموذج احتياجات فرديًا كاملًا ولا يجوز اعتبارها وصفة عليقة نهائية. قيم NDF والنشا التي تظهر كنطاقات تظل تركيزات مرجعية ولا نحولها إلى أرقام يومية مصطنعة.</p>
          </div>
        )}
      </section>

      <section style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
        <h3>مرجع احتياجات الأغنام والماعز – NRC 2007 ومراجعات Merck</h3>
        <p>اختر النوع لعرض الإرشادات المنشورة الخاصة به. لا نستخدم نفس أرقام الأغنام للماعز أو العكس، ولا نحوّل نسب التركيز إلى كميات يومية من غير استهلاك مادة جافة موثق.</p>
        <label style={{ display: 'block', maxWidth: 520 }}>
          النوع / الملف المرجعي
          <select value={smallRuminantProfileId} onChange={(event) => { setSmallRuminantProfileId(event.target.value); setSmallRuminantResult(null); }} style={field}>
            {smallRuminantProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.speciesNameAr} – {profile.stage}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setSmallRuminantResult(getSmallRuminantReferenceProfile(smallRuminantProfileId))} style={{ border: 0, borderRadius: 9, padding: '10px 16px', marginTop: 12, background: 'var(--primary)', color: '#fff', fontFamily: 'inherit', fontWeight: 800, cursor: 'pointer' }}>
          اعرض الاحتياجات المرجعية
        </button>
        {smallRuminantResult?.status === 'unavailable' && <p role="status">{smallRuminantResult.reason}</p>}
        {smallRuminantResult?.status === 'available' && (
          <div role="status" style={{ marginTop: 14 }}>
            <p><b>{smallRuminantResult.profile.speciesNameAr} – {smallRuminantResult.profile.stage}</b></p>
            <p>{smallRuminantResult.profile.applicability}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
              {smallRuminantResult.profile.metrics.map((metric) => (
                <div key={metric.key} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                  <small>{metric.labelAr}</small>
                  <div style={{ fontSize: 19, fontWeight: 800, marginTop: 5 }}>{metric.value} {metric.unit}</div>
                  <small>الأساس: {metric.basis}</small>
                  {metric.note && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{metric.note}</p>}
                </div>
              ))}
            </div>
            <p><b>حدود الاستخدام:</b> {smallRuminantResult.profile.limitations}</p>
            <p>{smallRuminantResult.note}</p>
            <p><a href={smallRuminantResult.profile.sourceUrl} target="_blank" rel="noreferrer">{smallRuminantResult.profile.sourceName} – فتح المصدر</a></p>
            <p><a href="https://www.nationalacademies.org/publications/11654" target="_blank" rel="noreferrer">NRC 2007 – Nutrient Requirements of Small Ruminants</a></p>
          </div>
        )}
      </section>
      </article>
  );
};
