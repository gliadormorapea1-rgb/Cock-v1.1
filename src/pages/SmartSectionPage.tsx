import React, { lazy, Suspense, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowLeft, ArrowRightLeft, BrainCircuit, ClipboardList,
  Network, RotateCcw, Search, ShieldCheck, Stethoscope
} from 'lucide-react';
import {
  AGE_STAGES, CLINICAL_SIGNS, DISEASE_PROFILES, FLOCK_TYPES, MORTALITY_PATTERNS,
  SIGN_CATEGORIES, SIGN_MAP, type AgeStage, type FlockType, type MortalityPattern,
  type SignCategory
} from '../data/differentialDiagnosis';
import { runDifferentialDiagnosis } from '../utils/diagnosisEngine';
import { SmartKnowledgeWorkbench } from '../components/SmartKnowledgeWorkbench';
import { SmartSuiteWorkbench } from '../components/SmartSuiteWorkbench';

import { clinicalOnlySummary } from '../data/knowledgeGraph';

const GlobalPoultryKnowledge = lazy(() => import('../components/GlobalPoultryKnowledge').then((module) => ({ default: module.GlobalPoultryKnowledge })));

type MainTab = 'explore' | 'case' | 'compare';
type FindingState = 'present' | 'absent';

const CLINICAL_CATEGORIES = new Set<SignCategory>(['respiratory', 'digestive_droppings', 'nervous_locomotor']);
const GROSS_CATEGORIES = new Set<SignCategory>(['necropsy_respiratory_heart', 'necropsy_digestive_liver', 'necropsy_renal_immune_blood']);
const isGross = (category: SignCategory) => GROSS_CATEGORIES.has(category);
const isCoreFinding = (category: SignCategory) => CLINICAL_CATEGORIES.has(category) || GROSS_CATEGORIES.has(category);
const categoryLabel = (category: SignCategory) => SIGN_CATEGORIES.find((item) => item.key === category)?.shortLabel || 'علامة';
const panel: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 16, background: 'var(--bg-elevated)', padding: 16 };
const buttonStyle = (active = false): React.CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 12px', borderRadius: 10,
  border: '1px solid var(--border)', background: active ? 'var(--primary-soft)' : 'var(--bg)',
  color: active ? 'var(--primary)' : 'var(--text)', fontWeight: active ? 800 : 600,
  cursor: 'pointer', font: 'inherit', fontSize: 12
});

export const SmartSectionPage: React.FC = () => {
  const [tab, setTab] = useState<MainTab>('explore');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SignCategory | 'all'>('all');
  const [diseaseType, setDiseaseType] = useState('all');
  const [selectedDisease, setSelectedDisease] = useState<string | null>(null);
  const [findingStates, setFindingStates] = useState<Record<string, FindingState>>({});
  const [flockType, setFlockType] = useState<FlockType | ''>('');
  const [ageStage, setAgeStage] = useState<AgeStage | ''>('');
  const [mortality, setMortality] = useState<MortalityPattern | ''>('');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const coreSigns = useMemo(() => CLINICAL_SIGNS.filter((sign) => isCoreFinding(sign.category)), []);
  const positiveIds = useMemo(() => Object.entries(findingStates).filter(([, state]) => state === 'present').map(([id]) => id), [findingStates]);
  const absentIds = useMemo(() => Object.entries(findingStates).filter(([, state]) => state === 'absent').map(([id]) => id), [findingStates]);
  const analysis = useMemo(() => runDifferentialDiagnosis({
    flockType: flockType || null, ageStage: ageStage || null, mortality: mortality || null,
    selectedSigns: positiveIds, absentSigns: absentIds
  }), [flockType, ageStage, mortality, positiveIds, absentIds]);

  const filteredDiseases = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return DISEASE_PROFILES.filter((disease) => {
      const signs = Object.keys(disease.signs).map((id) => SIGN_MAP[id]).filter((sign) => sign && isCoreFinding(sign.category));
      return (diseaseType === 'all' || disease.type === diseaseType) &&
        (!term || [disease.name, disease.nameEn, disease.agent, disease.summary, ...signs.map((sign) => sign.label)].join(' ').toLocaleLowerCase().includes(term));
    });
  }, [query, diseaseType]);

  const filteredSigns = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return coreSigns.filter((sign) => (category === 'all' || sign.category === category) &&
      (!term || [sign.label, ...(sign.searchTerms || []), sign.hint || ''].join(' ').toLocaleLowerCase().includes(term)));
  }, [coreSigns, query, category]);

  const disease = DISEASE_PROFILES.find((item) => item.id === selectedDisease) || null;
  const relatedFindings = disease ? Object.entries(disease.signs)
    .filter(([id, weight]) => weight > 0 && SIGN_MAP[id] && isCoreFinding(SIGN_MAP[id].category))
    .sort((a, b) => b[1] - a[1])
    .map(([id, weight]) => ({ sign: SIGN_MAP[id], weight })) : [];
  const compareDiseases = DISEASE_PROFILES.filter((item) => compareIds.includes(item.id));

  const toggleFinding = (id: string) => setFindingStates((current) => {
    const next = { ...current };
    if (!next[id]) next[id] = 'present';
    else if (next[id] === 'present') next[id] = 'absent';
    else delete next[id];
    return next;
  });
  const resetCase = () => { setFindingStates({}); setFlockType(''); setAgeStage(''); setMortality(''); };
  const toggleCompare = (id: string) => setCompareIds((current) =>
    current.includes(id) ? current.filter((item) => item !== id) : current.length < 4 ? [...current, id] : current
  );
  const openDisease = (id: string) => { setSelectedDisease(id); setTab('explore'); setQuery(''); };

  const findingButton = (sign: typeof coreSigns[number]) => {
    const state = findingStates[sign.id];
    return <button key={sign.id} type="button" onClick={() => toggleFinding(sign.id)} aria-pressed={Boolean(state)}
      style={{ width: '100%', textAlign: 'right', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 11,
        border: '1px solid ' + (state ? 'var(--primary)' : 'var(--border)'), borderRadius: 10,
        background: state ? 'var(--primary-soft)' : 'var(--bg)', color: 'var(--text)', cursor: 'pointer', font: 'inherit' }}>
      <span><strong style={{ display: 'block', fontSize: 12, lineHeight: 1.6 }}>{sign.label}</strong><small style={{ color: 'var(--text-muted)' }}>{categoryLabel(sign.category)}</small></span>
      <strong style={{ flexShrink: 0, color: state ? 'var(--primary)' : 'var(--text-muted)', fontSize: 11 }}>{state === 'present' ? 'موجودة' : state === 'absent' ? 'غائبة بعد الفحص' : 'غير محددة'}</strong>
    </button>;
  };

  return <div className="page-container"><div style={{ maxWidth: 1180, margin: '0 auto', display: 'grid', gap: 17 }}>
    <header style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
      <div style={{ width: 54, height: 54, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'var(--primary-soft)', color: 'var(--primary)' }}><BrainCircuit size={29} /></div>
      <div><div style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 900 }}>POULTRY KNOWLEDGE SYSTEM</div>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.55rem, 3vw, 2rem)', fontWeight: 900 }}>القسم الذكي</h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>استكشاف الأمراض، ربط العلامات، تحليل الحالة، ومقارنة التشخيصات التفريقية.</p></div>
    </header>

    <section id="smart-suite" style={{ ...panel, display: 'grid', gap: 10, scrollMarginTop: 18 }}>
      <div>
        <strong style={{ fontSize: 16 }}>ابدأ من هنا — مساحة العمل الذكية</strong>
        <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 12 }}>تحليل الصور، تشخيص الحالات، وإدارة بيانات القطيع. أدوات العمل أصبحت في أول القسم لتصل إليها مباشرة.</p>
      </div>
      <SmartSuiteWorkbench />
    </section>

    <SmartKnowledgeWorkbench />

    <Suspense fallback={<section style={panel}>جاري تحميل قاعدة المعرفة العالمية...</section>}><GlobalPoultryKnowledge /></Suspense>

    <section style={{ ...panel, display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}><Network size={20} color="var(--primary)" /><div><strong>شبكة المعرفة المرضية</strong><p style={{ margin: '3px 0 0', color: 'var(--text-muted)', fontSize: 12 }}>العلاقات المعروضة مأخوذة من قاعدة الأمراض الحالية، ولا تُنشأ روابط طبية بالتخمين.</p></div></div>
      <div style={{ position: 'relative' }}><Search size={17} style={{ position: 'absolute', right: 14, top: 15, color: 'var(--text-muted)' }} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث باسم المرض أو المسبب أو العرض أو الآفة..." aria-label="البحث في شبكة المعرفة"
          style={{ width: '100%', height: 48, border: '1px solid var(--border-strong)', borderRadius: 12, background: 'var(--bg)', color: 'var(--text)', padding: '0 42px 0 14px', font: 'inherit' }} /></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" style={buttonStyle(tab === 'explore')} onClick={() => setTab('explore')}><Network size={15} /> مستكشف المعرفة</button>
        <button type="button" style={buttonStyle(tab === 'case')} onClick={() => setTab('case')}><Stethoscope size={15} /> تحليل حالة</button>
        <button type="button" style={buttonStyle(tab === 'compare')} onClick={() => setTab('compare')}><ArrowRightLeft size={15} /> مقارنة الأمراض ({compareIds.length}/4)</button>
      </div>
    </section>

    {tab === 'explore' && (disease ? <section style={{ ...panel, display: 'grid', gap: 13 }}>
      <div><button type="button" style={buttonStyle()} onClick={() => setSelectedDisease(null)}><ArrowLeft size={13} /> العودة لقائمة الأمراض</button>
        <h2 style={{ margin: '10px 0 0', fontSize: 21 }}>{disease.name}</h2><p dir="ltr" style={{ textAlign: 'right', color: 'var(--text-muted)', margin: '4px 0 0', fontSize: 12 }}>{disease.nameEn}</p></div>
      <p style={{ margin: 0, lineHeight: 1.85, color: 'var(--text-secondary)' }}>{clinicalOnlySummary(disease.summary)}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9 }}>
        <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}><strong>المسبب</strong><p style={{ margin: '5px 0 0', fontSize: 12 }}>{disease.agent || 'غير محدد'}</p></div>
        <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}><strong>الحضانة</strong><p style={{ margin: '5px 0 0', fontSize: 12 }}>{disease.incubation || 'غير محددة'}</p></div>
        <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}><strong>الأعمار</strong><p style={{ margin: '5px 0 0', fontSize: 12 }}>{disease.ages.map((age) => AGE_STAGES.find((item) => item.key === age)?.label).filter(Boolean).join('، ') || 'غير محدد'}</p></div>
      </div>
      <div><h3 style={{ margin: '0 0 9px', fontSize: 15 }}>العلامات السريرية والآفات التشريحية المسجلة</h3><div style={{ display: 'grid', gap: 7 }}>
        {relatedFindings.map(({ sign, weight }) => <div key={sign.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 9, padding: 10, border: '1px solid var(--border)', borderRadius: 10 }}>
          <div><strong style={{ fontSize: 12 }}>{sign.label}</strong><div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{isGross(sign.category) ? 'آفة تشريحية عيانية' : 'علامة سريرية'} · {categoryLabel(sign.category)}</div></div>
          <strong style={{ color: 'var(--primary)', fontSize: 12, whiteSpace: 'nowrap' }}>وزن {weight}/4</strong>
        </div>)}
        {relatedFindings.length === 0 && <p>لا توجد علامات من النطاق السريري/التشريحي مسجلة لهذا المرض.</p>}
      </div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 9 }}>
        {[['الصورة التنفسية', disease.matrix.respiratory], ['الزرق والهضم', disease.matrix.droppings], ['أهم الآفات', disease.matrix.keyLesions], ['المفاصل والبيض', disease.matrix.synovialOrEgg]].map(([title, value]) => <div key={title} style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}><strong style={{ fontSize: 12 }}>{title}</strong><p style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 0 }}>{value}</p></div>)}
      </div>
      {disease.warnings.length > 0 && <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}><strong><AlertCircle size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> تنبيهات التفريق</strong><ul style={{ margin: '7px 0 0', paddingRight: 20, fontSize: 12, lineHeight: 1.8 }}>{disease.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {disease.links.filter((link) => link.chapterSlug).map((link, index) => <a key={index} className="dx-ref-link" href={'#/chapter/' + link.chapterSlug}>{link.label}</a>)}
        <button type="button" style={buttonStyle()} onClick={() => toggleCompare(disease.id)}>{compareIds.includes(disease.id) ? 'إزالة من المقارنة' : 'أضف للمقارنة'}</button>
        <button type="button" style={buttonStyle()} onClick={() => { setTab('case'); setFindingStates({}); }}>ابدأ تحليل حالة جديدة</button>
      </div>
    </section> : <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 9 }}>
        {[
          ['الأمراض المسجلة', DISEASE_PROFILES.length, <Stethoscope size={18} />],
          ['العلامات السريرية والآفات', coreSigns.length, <Activity size={18} />],
          ['مجموعات العلامات', 6, <ClipboardList size={18} />],
          ['أمراض في المقارنة', compareIds.length, <ArrowRightLeft size={18} />]
        ].map(([label, value, icon]) => <div key={String(label)} style={{ ...panel, display: 'flex', alignItems: 'center', gap: 11 }}><span style={{ color: 'var(--primary)' }}>{icon}</span><div><strong style={{ fontSize: 20 }}>{value}</strong><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div></div></div>)}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <select aria-label="نوع المرض" value={diseaseType} onChange={(event) => setDiseaseType(event.target.value)} style={buttonStyle()}><option value="all">كل أنواع الأمراض</option>
          {Array.from(new Set(DISEASE_PROFILES.map((item) => item.type))).map((type) => <option key={type} value={type}>{DISEASE_PROFILES.find((item) => item.type === type)?.typeLabel || type}</option>)}</select>
        <button type="button" style={buttonStyle()} onClick={() => { setQuery(''); setDiseaseType('all'); setCategory('all'); }}>مسح الفلاتر</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(255px,1fr))', gap: 10 }}>
        {filteredDiseases.map((item) => <article key={item.id} style={{ ...panel, display: 'grid', gap: 7 }}>
          <strong>{item.name}</strong><small dir="ltr" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{item.nameEn}</small>
          <p style={{ color: 'var(--text-secondary)', fontSize: 12, lineHeight: 1.7, margin: 0 }}>{clinicalOnlySummary(item.summary)}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}><small style={{ color: 'var(--text-muted)' }}>{Object.keys(item.signs).filter((id) => SIGN_MAP[id] && isCoreFinding(SIGN_MAP[id].category) && item.signs[id] > 0).length} علامة مرتبطة</small>
            <button type="button" style={buttonStyle()} onClick={() => openDisease(item.id)}>التفاصيل <ArrowLeft size={13} /></button></div>
        </article>)}
      </div>
      {filteredDiseases.length === 0 && <div className="center-state">لا توجد أمراض مطابقة للبحث الحالي.</div>}
      <section style={panel}><h3 style={{ margin: '0 0 9px', fontSize: 15 }}>استكشاف حسب العرض أو الآفة</h3><div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {SIGN_CATEGORIES.filter((item) => isCoreFinding(item.key)).map((item) => <button key={item.key} type="button" style={buttonStyle(category === item.key)} onClick={() => { setCategory(item.key); setTab('case'); }}>{item.shortLabel}</button>)}
      </div><p style={{ color: 'var(--text-muted)', fontSize: 11, marginBottom: 0 }}>اختيار مجموعة ينقلك لقائمة العلامات لتسجيل الموجود أو الغائب بعد الفحص.</p></section>
    </>)}

    {tab === 'case' && <>
      <section style={{ ...panel, display: 'grid', gap: 11 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 9, alignItems: 'center' }}><div><h2 style={{ margin: 0, fontSize: 18 }}>تحليل الحالة المرضية</h2><p style={{ color: 'var(--text-muted)', fontSize: 12, margin: '4px 0 0' }}>سجّل ما شاهدته بالفعل، ولا تسجّل الغائب إلا بعد فحصه.</p></div><button type="button" style={buttonStyle()} onClick={resetCase}><RotateCcw size={13} /> إعادة ضبط</button></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(175px,1fr))', gap: 9 }}>
          <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>نوع القطيع<select value={flockType} onChange={(event) => setFlockType(event.target.value as FlockType | '')} style={buttonStyle()}><option value="">غير محدد</option>{FLOCK_TYPES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
          <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>العمر<select value={ageStage} onChange={(event) => setAgeStage(event.target.value as AgeStage | '')} style={buttonStyle()}><option value="">غير محدد</option>{AGE_STAGES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
          <label style={{ display: 'grid', gap: 5, fontSize: 12 }}>نمط النفوق<select value={mortality} onChange={(event) => setMortality(event.target.value as MortalityPattern | '')} style={buttonStyle()}><option value="">غير محدد</option>{MORTALITY_PATTERNS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
        </div>
      </section>
      <section style={panel}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><h3 style={{ margin: 0, fontSize: 15 }}>العلامات التي تم فحصها</h3><small style={{ color: 'var(--text-muted)' }}>موجودة: {positiveIds.length} · غائبة بعد الفحص: {absentIds.length}</small></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, margin: '12px 0' }}>{SIGN_CATEGORIES.filter((item) => isCoreFinding(item.key)).map((item) => <button key={item.key} type="button" style={buttonStyle(category === item.key)} onClick={() => setCategory(category === item.key ? 'all' : item.key)}>{item.shortLabel}</button>)}</div>
        <div style={{ display: 'grid', gap: 7 }}>{filteredSigns.map(findingButton)}</div>
        <p style={{ color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.7, marginBottom: 0 }}>اضغط على العلامة للتبديل: غير محددة ← موجودة ← غائبة بعد الفحص ← غير محددة.</p>
      </section>
      <section style={{ ...panel, display: 'grid', gap: 11 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>نتيجة المقارنة التفريقية</h3>
        {!analysis.hasEvidence ? <div className="center-state">ابدأ بإدخال علامة سريرية أو آفة تشريحية، أو بيانات القطيع الأساسية.</div> : <>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)', fontSize: 12, lineHeight: 1.7 }}><strong>كفاية البيانات:</strong> {analysis.quality.message}<div style={{ color: 'var(--text-muted)', marginTop: 5 }}>موجودة {analysis.quality.positiveFindings} · غائبة بعد الفحص {analysis.quality.negativeFindings} · فئات مفحوصة {analysis.quality.examinedCategories}</div></div>
          {analysis.mixedCandidates.length > 0 && <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10, display: 'grid', gap: 8 }}>
            <strong style={{ fontSize: 13 }}>احتمال وجود عدوى مصاحبة</strong>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.7 }}>ظهرت مجموعات من العلامات المستقلة قد تتوافق مع أكثر من مرض. هذا تنبيه للفحص وليس تشخيصاً مؤكداً لعدوى مختلطة.</p>
            {analysis.mixedCandidates.map((candidate, index) => <div key={candidate.firstDisease.id + ':' + candidate.secondDisease.id} style={{ padding: 9, background: 'var(--bg-subtle)', borderRadius: 8 }}>
              <strong style={{ fontSize: 12 }}>{index + 1}. {candidate.firstDisease.name} + {candidate.secondDisease.name}</strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 7, marginTop: 7 }}>
                <div><small style={{ color: 'var(--text-muted)' }}>علامات مستقلة للأول</small><div style={{ fontSize: 11 }}>{candidate.firstIndependentFindings.map((sign) => sign.label).join('، ')}</div></div>
                <div><small style={{ color: 'var(--text-muted)' }}>علامات مستقلة للثاني</small><div style={{ fontSize: 11 }}>{candidate.secondIndependentFindings.map((sign) => sign.label).join('، ')}</div></div>
              </div>
              <small style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>{candidate.note}</small>
            </div>)}
          </div>}
          {analysis.results.map((result, index) => <article key={result.disease.id} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 11, display: 'grid', gap: 7 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><div><strong>{index + 1}. {result.disease.name}</strong><div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{result.disease.typeLabel} · {result.tierLabel}</div></div><strong style={{ color: 'var(--primary)', fontSize: 17 }}>{result.matchPercent}%</strong></div>
            <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 8, overflow: 'hidden' }}><div style={{ width: String(result.matchPercent) + '%', height: '100%', background: 'var(--primary)' }} /></div>
            <small style={{ color: 'var(--text-muted)' }}>{result.evidenceSummary}</small>
            {result.matchedSigns.length > 0 && <div><strong style={{ fontSize: 11 }}>أدلة داعمة:</strong><div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>{result.matchedSigns.map(({ sign }) => <span key={sign.id} className="cat-badge badge-core">{sign.label}</span>)}</div></div>}
            {result.contradictions.length > 0 && <small style={{ color: 'var(--danger, #c33)' }}>علامات تستدعي إعادة النظر: {result.contradictions.map((sign) => sign.label).join('، ')}</small>}
            {result.missingKeySigns.length > 0 && <small style={{ color: 'var(--text-muted)' }}>علامات فارقة لم تُحسم: {result.missingKeySigns.map((sign) => sign.label).join('، ')}</small>}
            <div style={{ textAlign: 'left' }}><button type="button" style={buttonStyle()} onClick={() => openDisease(result.disease.id)}>افتح ملف المرض</button></div>
          </article>)}
          {analysis.suggestedQuestions.length > 0 && <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}><strong style={{ fontSize: 13 }}>علامات إضافية قد تفرق بين الاحتمالات</strong><div style={{ display: 'grid', gap: 7, marginTop: 9 }}>{analysis.suggestedQuestions.filter((sign) => isCoreFinding(sign.category)).map(findingButton)}</div></div>}
        </>}
      </section>
    </>}

    {tab === 'compare' && <>
      <section style={panel}><h2 style={{ margin: '0 0 6px', fontSize: 18 }}>مقارنة الأمراض جنباً إلى جنب</h2><p style={{ margin: '0 0 12px', color: 'var(--text-muted)', fontSize: 12 }}>اختر حتى أربعة أمراض لمقارنة العلامات والفروق السريرية والتشريحية المسجلة.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 7, maxHeight: 360, overflowY: 'auto' }}>
          {DISEASE_PROFILES.filter((item) => !query.trim() || (item.name + item.nameEn).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map((item) => <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 9, border: '1px solid var(--border)', borderRadius: 9, fontSize: 12, cursor: 'pointer' }}><input type="checkbox" checked={compareIds.includes(item.id)} disabled={!compareIds.includes(item.id) && compareIds.length >= 4} onChange={() => toggleCompare(item.id)} />{item.name}</label>)}
        </div><div style={{ textAlign: 'left', marginTop: 10 }}><button type="button" style={buttonStyle()} onClick={() => setCompareIds([])}>مسح الاختيارات</button></div>
      </section>
      {compareDiseases.length > 0 ? <section style={{ ...panel, overflowX: 'auto' }}><table style={{ width: '100%', minWidth: 620, borderCollapse: 'collapse', fontSize: 12 }}>
        <thead><tr><th style={{ textAlign: 'right', padding: 10, borderBottom: '1px solid var(--border)' }}>وجه المقارنة</th>{compareDiseases.map((item) => <th key={item.id} style={{ textAlign: 'right', padding: 10, borderBottom: '1px solid var(--border)' }}>{item.name}</th>)}</tr></thead>
        <tbody>{[
          { label: 'نوع المرض', value: (item: typeof compareDiseases[number]) => item.typeLabel },
          { label: 'المسبب', value: (item: typeof compareDiseases[number]) => item.agent },
          { label: 'العمر', value: (item: typeof compareDiseases[number]) => item.ages.map((age) => AGE_STAGES.find((option) => option.key === age)?.label).filter(Boolean).join('، ') },
          { label: 'الصورة التنفسية', value: (item: typeof compareDiseases[number]) => item.matrix.respiratory },
          { label: 'الزرق والهضم', value: (item: typeof compareDiseases[number]) => item.matrix.droppings },
          { label: 'أهم الآفات', value: (item: typeof compareDiseases[number]) => item.matrix.keyLesions },
          { label: 'المفاصل والبيض', value: (item: typeof compareDiseases[number]) => item.matrix.synovialOrEgg }
        ].map((row) => <tr key={row.label}><th style={{ textAlign: 'right', verticalAlign: 'top', padding: 10, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{row.label}</th>{compareDiseases.map((item) => <td key={item.id} style={{ verticalAlign: 'top', padding: 10, borderBottom: '1px solid var(--border)', lineHeight: 1.7 }}>{row.value(item)}</td>)}</tr>)}</tbody>
      </table></section> : <div className="center-state">اختر مرضين أو أكثر لعرض المقارنة.</div>}
    </>}

    <footer style={{ ...panel, display: 'flex', gap: 10, alignItems: 'flex-start' }}><ShieldCheck size={19} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ fontSize: 11, lineHeight: 1.8, color: 'var(--text-secondary)' }}><strong>حدود الاستخدام العلمي:</strong> هذا القسم أداة استكشاف وفرز تعليمي وليس تشخيصاً نهائياً. النسبة في تحليل الحالة مؤشر توافق حسابي وليست احتمالاً إحصائياً أو دقة سريرية مثبتة. يعتمد التحليل على الأعراض السريرية والآفات التشريحية العيانية وسياق القطيع فقط؛ لا تُستخدم نتائج PCR أو الزرع أو ELISA كعلامات إدخال أو أدلة ترتيب. العمر ونوع القطيع ونمط النفوق سياق مساعد وليست أدلة حاسمة.</div>
    </footer>
  </div></div>;
};
