import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import { REQUIREMENT_PROFILES, type Ingredient, type NutrientKey } from '../data/feedFormulationData';
import { estimateFlockFeed, getPhaseAgeBounds, type FeedCurveSex } from '../data/feedConsumptionData';
import { calculateFormula, optimizeLeastCost, type OptimizationResult } from '../utils/feedFormulationEngine';

type MarketPrice = {
  commodity_code: string;
  market_name: string;
  price_egp_ton: number | string;
  price_egp_kg: number | string;
  source_name: string;
  source_url: string;
  market_date: string;
  fetched_at: string;
  source_note?: string;
};
type MarketHistoryRow = { commodity_code: string; market_name: string; price_egp_ton: number | string; market_date: string; fetched_at: string; source_name: string; };
type Props = {
  ingredients: Ingredient[];
  onUpdateIngredient: (id: string, patch: Partial<Ingredient>) => void;
  onOpenAdvanced: () => void;
};
type PhaseResult = { id: string; label: string; age: string; feedKg: number; result: OptimizationResult };

const marketIngredientMap: Record<string, string> = {
  yellow_maize: 'yellow-maize',
  soybean_meal_44: 'soybean-meal-44-46',
  wheat_bran: 'wheat-bran-market',
  sunflower_meal_36: 'sunflower-meal-36-market',
};
const panel: React.CSSProperties = { background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 16, padding: 18, marginBottom: 16 };
const field: React.CSSProperties = { width: '100%', padding: '11px 12px', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg)', color: 'var(--text)', fontFamily: 'inherit' };
const muted: React.CSSProperties = { color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.7 };

export const AutomaticBroilerMode: React.FC<Props> = ({ ingredients, onUpdateIngredient, onOpenAdvanced }) => {
  const [birdCount, setBirdCount] = useState('');
  const [cycleDays, setCycleDays] = useState(42);
  const [profileId, setProfileId] = useState('ross_2_3_5kg');
  const [sex, setSex] = useState<FeedCurveSex>('as_hatched');
  const [mortalityPct, setMortalityPct] = useState(0);
  const [wastePct, setWastePct] = useState(3);
  const [showSettings, setShowSettings] = useState(false);
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [marketHistory, setMarketHistory] = useState<MarketHistoryRow[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [premixProductName, setPremixProductName] = useState('');
  const [premixSource, setPremixSource] = useState('');
  const [premixSourceUrl, setPremixSourceUrl] = useState('');
  const [premixUpdatedAt, setPremixUpdatedAt] = useState(new Date().toISOString().slice(0, 10));
  const [premixPrice, setPremixPrice] = useState('');
  const [premixValues, setPremixValues] = useState<Record<string, string>>({});
  const [premixRates, setPremixRates] = useState<Record<string, string>>({});
  const [phaseResults, setPhaseResults] = useState<PhaseResult[]>([]);
  const [hasCalculated, setHasCalculated] = useState(false);
  const [notice, setNotice] = useState('');
  const appliedMarketDates = useRef<Record<string, string>>({});

  const profile = REQUIREMENT_PROFILES.find((item) => item.id === profileId) ?? REQUIREMENT_PROFILES.find((item) => item.id === 'ross_2_3_5kg')!;
  const premixIngredient = ingredients.find((item) => item.id === 'vitamin-mineral-premix');
  const premixRequirements = profile.phases[0].requirements.filter((requirement) => requirement.kind === 'minimum' || requirement.kind === 'range' || requirement.kind === 'added' || requirement.kind === 'added');
  const count = Number(birdCount);
  const validCount = Number.isSafeInteger(count) && count > 0 && count <= 10000000;

  useEffect(() => {
    let active = true;
    (async () => {
      const client = getSupabaseClient();
      if (!client) {
        if (active) { setMarketError('خدمة الأسعار غير متصلة حاليًا.'); setMarketLoading(false); }
        return;
      }
      const [{ data, error }, { data: historyData }] = await Promise.all([
        client.from('feed_market_prices')
          .select('commodity_code,market_name,price_egp_ton,price_egp_kg,source_name,source_url,market_date,fetched_at,source_note')
          .order('market_name'),
        client.from('feed_market_price_history')
          .select('commodity_code,market_name,price_egp_ton,market_date,fetched_at,source_name')
          .order('fetched_at', { ascending: false }).limit(24),
      ]);
      if (!active) return;
      if (error) {
        setMarketError('تعذر تحميل أسعار السوق: ' + error.message);
        setMarketLoading(false);
        return;
      }
      setMarketPrices((data ?? []) as MarketPrice[]);
      setMarketHistory((historyData ?? []) as MarketHistoryRow[]);
      setMarketLoading(false);
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    marketPrices.forEach((row) => {
      const ingredientId = marketIngredientMap[row.commodity_code];
      if (!ingredientId || appliedMarketDates.current[ingredientId] === row.fetched_at) return;
      const current = ingredients.find((item) => item.id === ingredientId);
      if (!current) return;
      const incomingDate = row.market_date || '';
      if ((current.priceSource || '').includes('يدوي')) {
        appliedMarketDates.current[ingredientId] = row.fetched_at;
        return;
      }
      // Compare fetch versions rather than bulletin dates: a newly fetched bulletin may retain the same publication date.
      appliedMarketDates.current[ingredientId] = row.fetched_at;
      onUpdateIngredient(ingredientId, {
        priceEgpKg: Number(row.price_egp_kg),
        priceSource: row.source_name,
        priceSourceUrl: row.source_url,
        priceUpdatedAt: incomingDate,
      });
    });
  }, [marketPrices, ingredients]);

  const phases = useMemo(() => profile.phases.map((phase, index) => {
    const bounds = getPhaseAgeBounds(phase.age, profile.phases[index + 1]?.age, cycleDays);
    if (!bounds || bounds.startDay > cycleDays) return null;
    const startDay = Math.max(1, bounds.startDay);
    const endDay = Math.min(bounds.endDay, cycleDays);
    if (endDay < startDay) return null;
    const estimate = estimateFlockFeed({
      profileId,
      sex,
      currentAgeDays: startDay - 1,
      daysToFeed: endDay - startDay + 1,
      liveBirds: validCount ? count : 0,
      expectedMortalityPct: mortalityPct,
      wastePct,
      phaseStartAgeDay: startDay,
      phaseEndAgeDay: endDay,
      cycleEndAgeDay: cycleDays,
    });
    return estimate ? { phase, startDay, endDay, estimate } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null), [profile, cycleDays, profileId, sex, validCount, count, mortalityPct, wastePct]);

  const totalFeedKg = phases.reduce((sum, item) => sum + item.estimate.totalKg, 0);
  const marketUpdatedAt = marketPrices.reduce((latest, item) => item.fetched_at > latest ? item.fetched_at : latest, '');

  const runAutomaticFormulation = () => {
    if (!validCount) { setNotice('اكتب عدد طيور صحيحًا أكبر من صفر.'); return; }
    const results: PhaseResult[] = phases.map(({ phase, startDay, endDay, estimate }) => {
      // Every numeric minimum/range in the strain specification is mandatory.
      // Guidance rows remain informational and are not silently promoted to constraints.
      const requiredConstraints = phase.requirements.filter(
        (requirement) => requirement.kind === 'minimum' || requirement.kind === 'range'
      );
      const requiredKeys = requiredConstraints.map((requirement) => requirement.key);
      const eligibleIngredients = ingredients.filter((item) => {
        const phaseMax = item.phaseMaxInclusionPct?.[phase.id] !== undefined
          ? (item.phaseMaxInclusionPct[phase.id] ?? 0)
          : item.maxInclusionPct;
        return phaseMax > 0 && Number.isFinite(item.priceEgpKg) && item.priceEgpKg! >= 0;
      });
      // Never solve a reduced problem by dropping nutrients or assigning artificial prices.
      // A candidate is eligible only when its full matrix covers every active requirement.
      const candidates = eligibleIngredients.filter((item) =>
        requiredKeys.every((key) => Number.isFinite(item.nutrients[key]))
      );
      const missingMatrix = requiredConstraints
        .filter((requirement) => !eligibleIngredients.some((item) => Number.isFinite(item.nutrients[requirement.key])))
        .map((requirement) => requirement.label);
      const optimized = optimizeLeastCost(
        candidates,
        estimate.totalKg,
        phase.requirements,
        requiredKeys,
        phase.id,
        false
      );
      const result: OptimizationResult = missingMatrix.length
        ? {
            ...optimized,
            status: 'blocked',
            lines: [],
            costEgp: null,
            message: 'لا يمكن تكوين عليقة مكتملة: لا توجد بيانات غذائية موثقة لبعض الاحتياجات الإلزامية.',
            details: [
              ...missingMatrix.map((label) => 'لا توجد خامة مسعّرة ذات قيمة موثقة للقيد: ' + label),
              'القيود الإلزامية التي لم تدخل بياناتها: ' + missingMatrix.join('، '),
              'أكمل تحليل الخامات أو أدخل بطاقة تركيب البريمكس/الإضافات ومعدل استخدامها؛ لن يتم تخمين القيم.'
            ]
          }
        : candidates.length < 2
          ? {
              ...optimized,
              status: 'blocked',
              lines: [],
              costEgp: null,
              message: 'لا توجد خامتان مسعّرتان على الأقل ببيانات مكتملة لكل احتياجات هذه المرحلة.',
              details: [
                'عدد الخامات المؤهلة ذات المصفوفة الغذائية الكاملة: ' + candidates.length,
                'الخامات ذات البيانات الناقصة أو السعر غير المحدد لا تدخل التحسين.',
                'أكمل التحاليل والأسعار، ثم أعد المحاولة.'
              ]
            }
          : optimized;
      return {
        id: phase.id,
        label: phase.label,
        age: startDay === endDay ? 'يوم ' + startDay : 'من ' + startDay + ' إلى ' + endDay,
        feedKg: estimate.totalKg,
        result,
      };
    });
    setPhaseResults(results);
    setHasCalculated(true);
    setNotice(results.every((item) => item.result.status === 'optimal')
      ? 'اجتازت كل المراحل القيود الغذائية الرقمية المفعّلة وفحوص الوزن والتكلفة. راجع تنبيهات الجودة قبل التصنيع.'
      : 'لم تُنتج عليقة نهائية: توجد احتياجات إلزامية لا تغطيها بيانات الخامات المتاحة. لن يعرض النظام تركيبة جزئية على أنها عليقة مكتملة.');
  };


  const savePremixMatrix = () => {
    if (!premixIngredient) { setNotice('لم يتم العثور على خانة البريمكس في قاعدة الخامات.'); return; }
    const productName = premixProductName.trim() || (premixIngredient.name !== 'بريمكس فيتامينات ومعادن' ? premixIngredient.name : '');
    const sourceName = premixSource.trim() || (premixIngredient.source !== 'Supplier certificate required' ? premixIngredient.source : '');
    const sourceUrl = premixSourceUrl.trim() || premixIngredient.sourceUrl;
    if (!productName || !sourceName || !sourceUrl) { setNotice('أدخل اسم المنتج ومصدر بيانات الشركة ورابط بطاقة المواصفات أو شهادة التحليل.'); return; }
    const price = Number(premixPrice || premixIngredient.priceEgpKg);
    if (!Number.isFinite(price) || price <= 0) { setNotice('أدخل سعرًا صحيحًا للبريمكس بالجنيه لكل كجم.'); return; }
    const nutrients: Partial<Record<NutrientKey, number>> = {};
    const missing: string[] = [];
    premixRequirements.forEach((requirement) => {
      const raw = premixValues[requirement.key] ?? (premixIngredient.nutrients[requirement.key] !== undefined ? String(premixIngredient.nutrients[requirement.key]) : '');
      const value = raw.trim() === '' ? NaN : Number(raw);
      if (!Number.isFinite(value) || value < 0) missing.push(requirement.label);
      else nutrients[requirement.key] = value;
    });
    if (missing.length) { setNotice('أكمل كل قيمة من بطاقة المنتج، واكتب صفرًا فقط إذا كانت الشركة تؤكد عدم وجوده: ' + missing.join('، ')); return; }
    const phaseMinInclusionPct: Record<string, number> = {};
    const phaseMaxInclusionPct: Record<string, number> = {};
    const missingRates: string[] = [];
    profile.phases.forEach((phase) => {
      const raw = premixRates[phase.id] ?? (premixIngredient.phaseMinInclusionPct?.[phase.id] !== undefined ? String((premixIngredient.phaseMinInclusionPct[phase.id] ?? 0) * 10) : '');
      const kgPerTon = raw.trim() === '' ? NaN : Number(raw);
      if (!Number.isFinite(kgPerTon) || kgPerTon <= 0 || kgPerTon > 1000) missingRates.push(phase.label);
      else { phaseMinInclusionPct[phase.id] = kgPerTon / 10; phaseMaxInclusionPct[phase.id] = kgPerTon / 10; }
    });
    if (missingRates.length) { setNotice('أدخل معدل الإضافة المكتوب من الشركة لكل مرحلة (كجم/طن): ' + missingRates.join('، ')); return; }
    const sourceMeta = Object.fromEntries(premixRequirements.map((requirement) => [requirement.key, {source:sourceName,sourceUrl,updatedAt:premixUpdatedAt,basis:'لكل كجم من المنتج كما ورد في بطاقة الشركة؛ الوحدة موضحة بجوار الحقل.'}])) as NonNullable<Ingredient['nutrientMeta']>;
    onUpdateIngredient('vitamin-mineral-premix', {
      name:productName,nameEn:productName,category:'بريمكس',
      priceEgpKg:price,priceSource:'سعر مورد أدخله المستخدم',priceSourceUrl:sourceUrl,priceUpdatedAt:premixUpdatedAt,
      minInclusionPct:0,maxInclusionPct:100,phaseMinInclusionPct,phaseMaxInclusionPct,
      nutrients,nutrientMeta:sourceMeta,source:sourceName,sourceUrl,
      sourceBasis:'مصفوفة المنتج ومعدلات الإضافة مدخلة طبقًا لبطاقة الشركة/TDS/COA؛ القيم لكل كجم منتج والسعر ج.م/كجم.',
      notes:'منتج محدد؛ الإضافة مثبتة لكل مرحلة حسب معدل الشركة بالكجم/طن. لا تغيّر الجرعة دون الرجوع إلى البطاقة الفنية ومختص التغذية.',
      isReference:false,editedNutrients:premixRequirements.map((requirement)=>requirement.key)
    });
    setHasCalculated(false);
    setNotice('تم حفظ مصفوفة البريمكس ومعدلاته لكل مرحلة. أعد حساب العليقة؛ سيُثبت المحسّن جرعة الشركة بدل اختراع جرعة.');
  };

  const applyMarketPrices = () => {
    let applied = 0;
    marketPrices.forEach((row) => {
      const ingredientId = marketIngredientMap[row.commodity_code];
      if (!ingredientId) return;
      onUpdateIngredient(ingredientId, {
        priceEgpKg: Number(row.price_egp_kg),
        priceSource: row.source_name,
        priceSourceUrl: row.source_url,
        priceUpdatedAt: row.market_date,
      });
      applied += 1;
    });
    setHasCalculated(false);
    setNotice(applied ? 'تم تطبيق أسعار السوق على ' + applied + ' خامات مطابقة.' : 'لا توجد خامات مطابقة لأسعار السوق الحالية.');
  };

  const saveManualPrices = () => {
    let saved = 0;
    Object.entries(priceDrafts).forEach(([id, raw]) => {
      if (!raw.trim()) return;
      const value = Number(raw);
      if (!Number.isFinite(value) || value <= 0) return;
      onUpdateIngredient(id, {
        priceEgpKg: value,
        priceSource: 'سعر يدوي أدخله المربي',
        priceSourceUrl: '',
        priceUpdatedAt: new Date().toISOString().slice(0, 10),
      });
      saved += 1;
    });
    setPriceDrafts({});
    setHasCalculated(false);
    setNotice(saved ? 'تم حفظ ' + saved + ' سعر يدوي. أعد التحسين لتحديث تكلفة العلائق.' : 'لم يتم حفظ أي سعر؛ راجع القيم المدخلة.');
  };

  const editableIngredients = ingredients.filter((item) =>
    !['بريمكس', 'إضافات أعلاف'].includes(item.category)
  );

  return <section style={panel} dir="rtl">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
      <div>
        <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: 12 }}>النظام التلقائي</span>
        <h2 style={{ margin: '6px 0' }}>جهّز دورة التسمين بالكامل</h2>
        <p style={{ ...muted, margin: 0 }}>اكتب عدد الطيور فقط. النظام يستخدم برنامجًا افتراضيًا واضحًا، ويمكنك تعديل تفاصيله عند الحاجة.</p>
      </div>
      <button type="button" onClick={onOpenAdvanced} style={{ ...field, width: 'auto', cursor: 'pointer', fontWeight: 700 }}>الوضع المتقدم</button>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px,1fr) minmax(180px,1fr)', gap: 12, marginTop: 18 }}>
      <label style={{ fontWeight: 700 }}>عدد الطيور
        <input style={{ ...field, marginTop: 7, fontSize: 22, fontWeight: 800 }} type="number" min="1" step="1" value={birdCount} placeholder="مثلاً 10000" onChange={(event) => { setBirdCount(event.target.value); setHasCalculated(false); }} />
      </label>
      <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
        <div style={muted}>برنامج التغذية الافتراضي</div>
        <strong>{profile.label} · دورة {cycleDays} يومًا</strong>
        <div style={muted}>قطيع مختلط · يتغير من الإعدادات</div>
      </div>
    </div>

    <button type="button" onClick={() => setShowSettings((value) => !value)} style={{ marginTop: 12, padding: '8px 0', border: 0, background: 'transparent', color: 'var(--primary)', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
      {showSettings ? 'إخفاء الإعدادات الإضافية' : 'تعديل برنامج التربية والافتراضات'}
    </button>
    {showSettings && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12, marginTop: 10 }}>
      <label>السلالة / ملف الاحتياجات
        <select style={field} value={profileId} onChange={(event) => { setProfileId(event.target.value); setHasCalculated(false); }}>
          {REQUIREMENT_PROFILES.filter((item) => item.breed === 'Ross 308').map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label>عمر التسويق
        <select style={field} value={cycleDays} onChange={(event) => { setCycleDays(Number(event.target.value)); setHasCalculated(false); }}>
          {[35, 42, 49, 56].map((days) => <option key={days} value={days}>{days} يومًا</option>)}
        </select>
      </label>
      <label>نوع القطيع
        <select style={field} value={sex} onChange={(event) => { setSex(event.target.value as FeedCurveSex); setHasCalculated(false); }}>
          <option value="as_hatched">مختلط</option><option value="male">ذكور</option><option value="female">إناث</option>
        </select>
      </label>
      <label>نفوق متوقع %
        <input style={field} type="number" min="0" max="100" step="0.1" value={mortalityPct} onChange={(event) => { setMortalityPct(Math.max(0, Math.min(100, Number(event.target.value) || 0))); setHasCalculated(false); }} />
      </label>
      <label>هدر العلف %
        <input style={field} type="number" min="0" max="30" step="0.1" value={wastePct} onChange={(event) => { setWastePct(Math.max(0, Math.min(30, Number(event.target.value) || 0))); setHasCalculated(false); }} />
      </label>
    </div>}

    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
      <button type="button" disabled={!validCount || marketLoading} onClick={runAutomaticFormulation} style={{ ...field, width: 'auto', background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)', fontWeight: 800, cursor: validCount && !marketLoading ? 'pointer' : 'not-allowed' }}>{marketLoading ? 'جارٍ تحميل الأسعار…' : 'احسب خطة الدورة والعليقة تلقائيًا'}</button>
      <span style={{ ...muted, alignSelf: 'center' }}>مصدر منحنى الاستهلاك: <a href="https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/RossxRoss308-BroilerPerformanceObjectives2022-EN.pdf" target="_blank" rel="noreferrer">Aviagen Ross 308 Performance Objectives 2022</a>.</span>
    </div>

    {notice && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}>{notice}</div>}

    <div style={{ marginTop: 20 }}>
      <h3 style={{ marginBottom: 8 }}>خطة استهلاك العلف المتوقعة</h3>
      <div style={muted}>هذه كمية تقديرية مبنية على منحنى استهلاك Ross 308، وعدد الطيور، والهالك الذي تحدده. ليست كمية شراء مضمونة؛ راجع الاستهلاك الفعلي في العنبر.</div>
      <div style={{ overflowX: 'auto', marginTop: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
          <thead><tr><th style={{ textAlign: 'right', padding: 9 }}>المرحلة</th><th style={{ textAlign: 'right', padding: 9 }}>العمر</th><th style={{ textAlign: 'right', padding: 9 }}>كمية العلف (كجم)</th></tr></thead>
          <tbody>{validCount ? phases.map((item) => <tr key={item.phase.id} style={{ borderTop: '1px solid var(--border)' }}>
            <td style={{ padding: 9 }}>{item.phase.label}</td><td style={{ padding: 9 }}>{item.startDay}–{item.endDay}</td><td style={{ padding: 9, fontWeight: 700 }}>{item.estimate.totalKg.toLocaleString('en', { maximumFractionDigits: 1 })}</td>
          </tr>) : <tr><td colSpan={3} style={{ padding: 10, color: 'var(--text-muted)' }}>أدخل عدد الطيور لعرض كميات العلف المتوقعة.</td></tr>}</tbody>
          <tfoot><tr style={{ borderTop: '2px solid var(--border)' }}><td colSpan={2} style={{ padding: 9, fontWeight: 800 }}>إجمالي الدورة</td><td style={{ padding: 9, fontWeight: 800 }}>{totalFeedKg.toLocaleString('en', { maximumFractionDigits: 1 })} كجم</td></tr></tfoot>
        </table>
      </div>
    </div>

    <div style={{ marginTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h3 style={{ margin: 0 }}>أسعار خامات الأعلاف في السوق المصري</h3>
        <span style={muted}>{marketLoading ? 'جارٍ تحميل الأسعار…' : marketUpdatedAt ? 'آخر جلب: ' + new Date(marketUpdatedAt).toLocaleString('ar-EG') : 'لم تصل أسعار محدثة بعد'}</span>
      </div>
      <p style={muted}>المصدر التلقائي الحالي: نشرة علف برو اليومية، وهي مؤشر سوق خاص وليست تسعيرة حكومية. البورصة السلعية المصرية الرسمية تعرض بيانات تداول لبعض الخامات، لكن تعذر سحب صفحتها آليًا بسبب مشكلة في شهادة الأمان؛ لذلك لن نخلط أسعارها غير المتحققة مع الأسعار اليومية. لا يتم تحويل سعر كسب الصويا 44% إلى سعر كسب 48%.</p>
      {marketError && <p role="alert" style={{ color: 'var(--danger, #b42318)' }}>{marketError}</p>}
      {marketPrices.length > 0 ? <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 540 }}>
          <thead><tr><th style={{ textAlign: 'right', padding: 8 }}>الخامة</th><th style={{ textAlign: 'right', padding: 8 }}>جنيه/طن</th><th style={{ textAlign: 'right', padding: 8 }}>جنيه/كجم</th><th style={{ textAlign: 'right', padding: 8 }}>تاريخ النشرة</th></tr></thead>
          <tbody>{marketPrices.map((row) => <tr key={row.commodity_code} style={{ borderTop: '1px solid var(--border)' }}>
            <td style={{ padding: 8 }}>{row.market_name}</td><td style={{ padding: 8 }}>{Number(row.price_egp_ton).toLocaleString('en')}</td><td style={{ padding: 8 }}>{Number(row.price_egp_kg).toFixed(2)}</td><td style={{ padding: 8 }}>{row.market_date}</td>
          </tr>)}</tbody>
        </table>
      </div> : !marketLoading && <p style={muted}>جدول الأسعار فارغ حتى الآن. سيظهر السعر بعد نجاح أول تحديث من المصدر.</p>}
      <p style={muted}><a href="https://alafpro.com/prices/" target="_blank" rel="noreferrer">فتح نشرة الأسعار اليومية</a> · <a href="https://www.emx.com.eg/MarketData.aspx" target="_blank" rel="noreferrer">بيانات البورصة السلعية المصرية الرسمية</a></p>
      <button type="button" onClick={applyMarketPrices} disabled={!marketPrices.length} style={{ ...field, width: 'auto', marginTop: 8, cursor: marketPrices.length ? 'pointer' : 'not-allowed' }}>إعادة تطبيق أسعار السوق على الخامات المطابقة</button>
      <details style={{ marginTop: 10 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>سجل تغير الأسعار</summary>
        {marketHistory.length ? <div style={{ overflowX: 'auto', marginTop: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 480 }}>
            <thead><tr><th style={{ textAlign: 'right', padding: 8 }}>الخامة</th><th style={{ textAlign: 'right', padding: 8 }}>جنيه/طن</th><th style={{ textAlign: 'right', padding: 8 }}>تاريخ النشرة</th></tr></thead>
            <tbody>{marketHistory.map((row, index) => <tr key={row.commodity_code + row.market_date + index} style={{ borderTop: '1px solid var(--border)' }}>
              <td style={{ padding: 8 }}>{row.market_name}</td><td style={{ padding: 8 }}>{Number(row.price_egp_ton).toLocaleString('en')}</td><td style={{ padding: 8 }}>{row.market_date}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p style={muted}>سيظهر سجل الأسعار بعد أول تحديث يومي مكتمل.</p>}
      </details>
    </div>

  
  <details style={{ marginTop: 18, border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
    <summary style={{ cursor: 'pointer', fontWeight: 800 }}>إدخال بريمكس الشركة (ضروري لاكتمال الفيتامينات والعناصر النادرة)</summary>
    <p style={muted}>انقل القيم من بطاقة المنتج/TDS أو شهادة التحليل كما هي، لكل كجم من المنتج. اكتب صفرًا فقط إذا كانت البطاقة تؤكد عدم وجود العنصر. سيُثبت النظام معدل الشركة لكل مرحلة بدل تخمين الجرعة.</p>
    <p style={{ ...muted, color: 'var(--warning, #9a6700)' }}>تنبيه فني: دليل Aviagen 2025 يوصي باستبعاد كلوريد الكولين والعناصر النادرة والملح من بريمكس الفيتامينات. لا تستخدم منتجًا مركبًا إلا إذا كانت الشركة توضح صراحةً توافقه وطريقة استخدامه. دعم عدة منتجات منفصلة سيُستكمل قبل اعتبار النظام جاهزًا لكل أنواع البريمكس.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 10, marginTop: 10 }}>
      <label>اسم المنتج<input style={field} value={premixProductName || (premixIngredient?.name !== 'بريمكس فيتامينات ومعادن' ? premixIngredient?.name ?? '' : '')} onChange={(event) => setPremixProductName(event.target.value)} placeholder="اسم البريمكس التجاري" /></label>
      <label>السعر (ج.م/كجم)<input style={field} type="number" min="0.01" step="0.01" value={premixPrice || (premixIngredient?.priceEgpKg != null ? String(premixIngredient.priceEgpKg) : '')} onChange={(event) => setPremixPrice(event.target.value)} placeholder="سعر المورد" /></label>
      <label>الشركة / مصدر البطاقة<input style={field} value={premixSource || (premixIngredient?.source !== 'Supplier certificate required' ? premixIngredient?.source ?? '' : '')} onChange={(event) => setPremixSource(event.target.value)} placeholder="اسم الشركة المصنعة" /></label>
      <label>رابط TDS / COA<input style={field} type="url" value={premixSourceUrl || premixIngredient?.sourceUrl || ''} onChange={(event) => setPremixSourceUrl(event.target.value)} placeholder="https://..." /></label>
      <label>تاريخ البطاقة / التحليل<input style={field} type="date" value={premixUpdatedAt} onChange={(event) => setPremixUpdatedAt(event.target.value)} /></label>
    </div>
    <h4 style={{ marginBottom: 6 }}>معدل الإضافة من الشركة</h4>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 10 }}>
      {profile.phases.map((phase) => <label key={phase.id}>{phase.label} · كجم/طن علف
        <input style={field} type="number" min="0.01" step="0.01" value={premixRates[phase.id] ?? (premixIngredient?.phaseMinInclusionPct?.[phase.id] !== undefined ? String((premixIngredient.phaseMinInclusionPct[phase.id] ?? 0) * 10) : '')} onChange={(event) => setPremixRates((old) => ({ ...old, [phase.id]: event.target.value }))} placeholder="حسب بطاقة المنتج" />
      </label>)}
    </div>
    <h4 style={{ marginBottom: 6 }}>التحليل الغذائي للمنتج</h4>
    <p style={muted}>هذه تركيزات العناصر في كجم واحد من البريمكس، وليست كمية الإضافة إلى طن العلف.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 9 }}>
      {premixRequirements.map((requirement) => <label key={requirement.key} style={{ fontSize: 13 }}>
        {requirement.label} ({requirement.unit})
        <input style={field} type="number" min="0" step="any" value={premixValues[requirement.key] ?? (premixIngredient?.nutrients[requirement.key] !== undefined ? String(premixIngredient.nutrients[requirement.key]) : '')} onChange={(event) => setPremixValues((old) => ({ ...old, [requirement.key]: event.target.value }))} placeholder="من بطاقة الشركة" />
      </label>)}
    </div>
    <button type="button" onClick={savePremixMatrix} style={{ ...field, width: 'auto', marginTop: 12, fontWeight: 800, cursor: 'pointer' }}>حفظ بطاقة البريمكس ومعدلات الإضافة</button>
  </details>

  <details style={{ marginTop: 20 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 800 }}>تعديل أسعار الخامات يدويًا</summary>
      <p style={muted}>التعديل اليدوي لا يغيّر التحليل الغذائي للخامة. الأسعار تُحفظ في مساحة العمل الحالية عند حفظها.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
          <thead><tr><th style={{ textAlign: 'right', padding: 8 }}>الخامة</th><th style={{ textAlign: 'right', padding: 8 }}>السعر الحالي ج.م/كجم</th><th style={{ textAlign: 'right', padding: 8 }}>السعر الجديد</th></tr></thead>
          <tbody>{editableIngredients.map((item) => <tr key={item.id} style={{ borderTop: '1px solid var(--border)' }}>
            <td style={{ padding: 8 }}>{item.name}</td><td style={{ padding: 8 }}>{item.priceEgpKg ?? '—'}</td>
            <td style={{ padding: 8 }}><input aria-label={'سعر ' + item.name} style={{ ...field, minWidth: 120 }} type="number" min="0.01" step="0.01" value={priceDrafts[item.id] ?? ''} onChange={(event) => setPriceDrafts((old) => ({ ...old, [item.id]: event.target.value }))} placeholder="ج.م/كجم" /></td>
          </tr>)}</tbody>
        </table>
      </div>
      <button type="button" onClick={saveManualPrices} style={{ ...field, width: 'auto', marginTop: 10, fontWeight: 800, cursor: 'pointer' }}>حفظ الأسعار اليدوية</button>
    </details>

    {hasCalculated && <div style={{ marginTop: 22 }}>
      <h3>نتائج تركيب العلائق</h3>
      {phaseResults.map((item) => {
        const formulaAnalysis = calculateFormula(item.result.lines, ingredients);
        const nutrientValue = (key: string, digits = 3) => {
          const value = formulaAnalysis.nutrients[key]?.value;
          return value === null || value === undefined ? 'غير متاح' : value.toFixed(digits);
        };
        return <article key={item.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, marginTop: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <strong>{item.label} · {item.age}</strong>
          <strong>{item.feedKg.toLocaleString('en', { maximumFractionDigits: 1 })} كجم علف</strong>
        </div>
        <p style={muted}>{item.result.message}</p>
        {item.result.status === 'optimal' ? <>
          <p>تكلفة المرحلة: {item.result.costEgp===null?'غير مكتملة — توجد خامات أو قيود لم تدخل الحساب':item.result.costEgp.toLocaleString('en', { maximumFractionDigits: 2 })+' ج.م'}</p>
          {item.result.costEgp!==null && <p>تكلفة الكيلو: {(item.result.costEgp/item.feedKg).toFixed(3)} ج.م/كجم</p>}
          <p style={muted}>تحليل التركيبة الأولي: AMEn {nutrientValue('amen_kcal_kg',0)} kcal/kg · البروتين الخام {nutrientValue('cp_pct',2)}% · SID Lys {nutrientValue('sid_lysine_pct',3)}% · SID Met+Cys {nutrientValue('sid_methionine_cystine_pct',3)}% · SID Thr {nutrientValue('sid_threonine_pct',3)}%.</p>
          <p style={muted}>المعادن الكبرى التي دخلت التحسين: Ca {nutrientValue('ca_pct',3)}% · الفوسفور المتاح {nutrientValue('p_available_pct',3)}% · Na {nutrientValue('na_pct',3)}% · Cl {nutrientValue('cl_pct',3)}% · K {nutrientValue('k_pct',3)}% · Mg {nutrientValue('magnesium_pct',3)}%.</p><p style={muted}>الكولين {nutrientValue('choline_mg_kg',0)} mg/kg · حمض اللينوليك {nutrientValue('linoleic_acid_pct',3)}%. الفيتامينات والعناصر النادرة المضافة دخلت التحسين والتحقق في هذه النتيجة.</p>
          {item.result.details.length>0 && <ul style={{ color: 'var(--danger, #b45309)' }}>{item.result.details.map((detail,index)=><li key={index}>{detail}</li>)}</ul>}
          <ul>{item.result.lines.map((line) => {
            const ingredient = ingredients.find((candidate) => candidate.id === line.ingredientId);
            const inclusionPct = item.feedKg > 0 ? line.kg / item.feedKg * 100 : 0;
            return <li key={line.ingredientId}>{ingredient?.name ?? line.ingredientId}: {line.kg.toFixed(2)} كجم ({inclusionPct.toFixed(3)}%)</li>;
          })}</ul>
        </> : item.result.details.length > 0 && <ul>{item.result.details.slice(0, 16).map((detail) => <li key={detail}>{detail}</li>)}</ul>}
      </article>;
      })}
      {phaseResults.some((item) => item.result.status !== 'optimal') && <p style={{ ...muted, marginTop: 12 }}>لم يتم اعتماد تركيبة نهائية لبعض المراحل. أكمل مصفوفات الخامات، خصوصًا الفيتامينات والعناصر النادرة والبريمكس، وأدخل الأسعار ومعدلات الإضافة الموثقة، ثم أعد التحسين.</p>}
    </div>}
  </section>;
};
