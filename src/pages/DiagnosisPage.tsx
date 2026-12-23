import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  BookOpenText,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  FlaskConical,
  GitCompare,
  History,
  Microscope,
  Printer,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AGE_STAGES,
  CLINICAL_SIGNS,
  DISEASE_PROFILES,
  FLOCK_TYPES,
  MORTALITY_PATTERNS,
  QUICK_REFERENCE_MATRICES,
  SIGN_CATEGORIES,
  SIGN_MAP,
  type AgeStage,
  type FlockType,
  type MortalityPattern,
  type SignCategory,
} from '../data/differentialDiagnosis';
import { runDifferentialDiagnosis } from '../utils/diagnosisEngine';
import { formatNumber, normalizeArabic } from '../utils/arabic';

type DiagnosisTab = 'analyzer' | 'compare' | 'matrices';

interface SavedCase {
  id: string;
  title: string;
  createdAt: string;
  flockType: FlockType | null;
  ageStage: AgeStage | null;
  mortality: MortalityPattern | null;
  selectedSigns: string[];
  absentSigns?: string[];
  topDiseaseName: string;
  topPercent: number;
}

const CASES_STORAGE_KEY = 'poultry_dx_saved_cases_v1';

const TYPE_BADGE_MAP: Record<string, string> = {
  viral: 'badge-viral',
  bacterial: 'badge-bacterial',
  parasitic: 'badge-parasitic',
  fungal: 'badge-fungal',
  toxic: 'badge-noninfectious',
  nutritional: 'badge-noninfectious',
  management: 'badge-core',
};

const QUICK_SCENARIOS: Array<{
  label: string;
  flockType: FlockType;
  ageStage: AgeStage;
  mortality: MortalityPattern;
  signs: string[];
}> = [
  {
    label: 'نيوكاسل vs IB vs ILT (تنفسي حاد)',
    flockType: 'broiler',
    ageStage: 'w2_4',
    mortality: 'high_gradual',
    signs: ['resp_rattling', 'drop_green_oily', 'neuro_torticollis', 'pm_provent_hem'],
  },
  {
    label: 'إسهال أبيض وتضخم كلى (IB كلوي vs جمبورو)',
    flockType: 'broiler',
    ageStage: 'w2_4',
    mortality: 'high_gradual',
    signs: ['drop_white_watery_wet', 'pm_kidney_urates', 'resp_rapid_sneeze', 'pm_trachea_caseous_plug'],
  },
  {
    label: 'نفوق مفاجئ مع كبد هش (أدينو IBH/HPS)',
    flockType: 'broiler',
    ageStage: 'w2_4',
    mortality: 'sudden_spike',
    signs: ['pm_liver_ibh', 'pm_hydropericardium', 'resp_eye_close'],
  },
  {
    label: 'تقزم وهليكوبتر وعرج (ريو vs بكتيريا مفصل)',
    flockType: 'broiler',
    ageStage: 'w2_4',
    mortality: 'low',
    signs: ['gen_stunting_helicopter', 'drop_orange_undigested', 'joint_green_skin', 'pm_pancreas_atrophy'],
  },
  {
    label: 'انخفاض بيض وتشوه قشرة (بياض)',
    flockType: 'layer',
    ageStage: 'adult',
    mortality: 'low',
    signs: ['prod_egg_drop_severe', 'prod_egg_shell_watery', 'prod_false_layer'],
  },
];

export const DiagnosisPage: React.FC = () => {
  const { showToast } = useApp();
  const [tab, setTab] = useState<DiagnosisTab>('analyzer');

  // Case inputs
  const [flockType, setFlockType] = useState<FlockType | null>(null);
  const [ageStage, setAgeStage] = useState<AgeStage | null>(null);
  const [mortality, setMortality] = useState<MortalityPattern | null>(null);
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [absentSigns, setAbsentSigns] = useState<string[]>([]);

  // Picker UI state
  const [activeSignCat, setActiveSignCat] = useState<'all' | SignCategory>('respiratory');
  const [signSearch, setSignSearch] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState(false);

  // Comparison state (up to 3 disease IDs)
  const [compareIds, setCompareIds] = useState<string[]>(['nd', 'ib', 'ilt']);

  // Saved case history (localStorage)
  const [savedCases, setSavedCases] = useState<SavedCase[]>(() => {
    try {
      const raw = localStorage.getItem(CASES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedCase[]) : [];
    } catch {
      return [];
    }
  });
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(savedCases));
    } catch {
      // ignore storage quota errors
    }
  }, [savedCases]);

  const analysis = useMemo(
    () =>
      runDifferentialDiagnosis({
        flockType,
        ageStage,
        mortality,
        selectedSigns,
        absentSigns,
      }),
    [flockType, ageStage, mortality, selectedSigns, absentSigns]
  );

  // Auto-expand the leading result when either present or absent findings are recorded.
  useEffect(() => {
    if (analysis.results.length > 0 && (selectedSigns.length > 0 || absentSigns.length > 0)) {
      const topId = analysis.results[0].disease.id;
      setExpandedCards((prev) => (prev[topId] !== undefined ? prev : { ...prev, [topId]: true }));
    }
  }, [analysis.results, selectedSigns.length, absentSigns.length]);

  const urgentIndicators = useMemo(() => {
    const flags: string[] = [];
    if (mortality === 'sudden_spike') flags.push('قفزة مفاجئة في النفوق');
    if (selectedSigns.includes('resp_blood_cough')) flags.push('سعال أو إفرازات تنفسية دموية');
    if (selectedSigns.includes('pm_trachea_blood_cast')) flags.push('تجلطات أو قوالب دموية داخل القصبة الهوائية');
    if (selectedSigns.includes('gen_cyanosis_comb')) flags.push('ازرقاق أو احتقان شديد في العرف والداليات');
    return flags;
  }, [mortality, selectedSigns]);

  const normSignSearch = useMemo(() => normalizeArabic(signSearch), [signSearch]);

  const visibleSigns = useMemo(() => {
    return CLINICAL_SIGNS.filter((sign) => {
      if (normSignSearch) {
        const searchableText = [sign.label, sign.hint || '', sign.id, ...(sign.searchTerms || [])]
          .map((value) => normalizeArabic(value))
          .join(' ');
        return searchableText.includes(normSignSearch);
      }
      if (activeSignCat !== 'all' && sign.category !== activeSignCat) return false;
      return true;
    });
  }, [activeSignCat, normSignSearch]);

  const toggleSign = (signId: string) => {
    setAbsentSigns((prev) => prev.filter((id) => id !== signId));
    setSelectedSigns((prev) =>
      prev.includes(signId) ? prev.filter((id) => id !== signId) : [...prev, signId]
    );
  };

  const markSignAbsent = (signId: string) => {
    setSelectedSigns((prev) => prev.filter((id) => id !== signId));
    setAbsentSigns((prev) => prev.includes(signId) ? prev : [...prev, signId]);
  };

  // Cycle directly from the finding card: not examined -> present -> absent -> not examined.
  const cycleSignStatus = (signId: string) => {
    if (selectedSigns.includes(signId)) {
      markSignAbsent(signId);
      return;
    }
    if (absentSigns.includes(signId)) {
      setAbsentSigns((prev) => prev.filter((id) => id !== signId));
      return;
    }
    toggleSign(signId);
  };

  const applyScenario = (sc: (typeof QUICK_SCENARIOS)[number]) => {
    setFlockType(sc.flockType);
    setAgeStage(sc.ageStage);
    setMortality(sc.mortality);
    setSelectedSigns(sc.signs);
    setAbsentSigns([]);
    setExpandedCards({});
    setTab('analyzer');
    showToast(`تم تحميل سيناريو: ${sc.label}`);
  };

  const resetCase = () => {
    setFlockType(null);
    setAgeStage(null);
    setMortality(null);
    setSelectedSigns([]);
    setAbsentSigns([]);
    setExpandedCards({});
    setSignSearch('');
  };

  const handleUseTopInCompare = () => {
    const topIds = analysis.results.slice(0, 3).map((r) => r.disease.id);
    if (topIds.length >= 2) {
      setCompareIds(topIds);
      setTab('compare');
    } else {
      setTab('compare');
    }
  };

  const toggleCompareDisease = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const buildReportText = () => {
    const flockLabel = FLOCK_TYPES.find((f) => f.key === flockType)?.label ?? 'غير محدد';
    const ageLabel = AGE_STAGES.find((a) => a.key === ageStage)?.label ?? 'غير محدد';
    const mortLabel = MORTALITY_PATTERNS.find((m) => m.key === mortality)?.label ?? 'غير محدد';
    const signLabels = selectedSigns.map((id) => SIGN_MAP[id]?.label).filter(Boolean);
    const absentLabels = absentSigns.map((id) => SIGN_MAP[id]?.label).filter(Boolean);

    const lines = [
      '=== تقرير التشخيص التفريقي — موسوعة أمراض الدواجن ===',
      `نوع القطيع: ${flockLabel} | العمر: ${ageLabel} | نمط النفوق: ${mortLabel}`,
      `الأعراض والآفات المختارة (${signLabels.length}):`,
      ...signLabels.map((s) => `- موجود: ${s}`),
      ...absentLabels.map((s) => `- تم الفحص ولم يُلاحظ: ${s}`),
      '',
      'أعلى التشخيصات التفريقية المحتملة:',
    ];
    if (urgentIndicators.length > 0) {
      lines.push('إنذار ميداني عاجل: ' + urgentIndicators.join(' • '));
      lines.push('الإجراء: تقليل حركة الطيور والأفراد والمعدات وطلب تقييم بيطري عاجل.');
    }

    analysis.results.slice(0, 5).forEach((r, i) => {
      lines.push(
        `${i + 1}. ${r.disease.name} (${r.matchPercent}% — ${r.tierLabel})`
      );
      lines.push(`   الفحص المخبري التأكيدي: ${r.disease.labTests[0] ?? ''}`);
      if (r.disease.warnings[0]) {
        lines.push(`   تحذير مهم: ${r.disease.warnings[0]}`);
      }
      lines.push(`   التطهير المقترح: ${r.disease.disinfection.protocol}`);
    });
    lines.push('');
    lines.push('ملاحظة: هذه الأداة للفرز الميداني فقط؛ الدرجة مؤشر توافق وليست احتمالاً أو تشخيصاً، ويجب تأكيد الحالة مخبرياً وتفسيرها بواسطة طبيب بيطري.');
    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    if (!analysis.hasEvidence) return;
    try {
      await navigator.clipboard.writeText(buildReportText());
      setCopiedId(true);
      showToast('تم نسخ تقرير الحالة التشخيصية للحافظة');
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      showToast('تعذّر النسخ التلقائي — جرّب زر الطباعة');
    }
  };

  const handleSaveCase = () => {
    if (!analysis.results.length) return;
    const top = analysis.results[0];
    const ageLabel = AGE_STAGES.find((a) => a.key === ageStage)?.label ?? '';
    const newCase: SavedCase = {
      id: `case-${Date.now()}`,
      title: `${top.disease.name}${ageLabel ? ` • ${ageLabel}` : ''}`,
      createdAt: new Date().toLocaleString('ar-EG', {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
      flockType,
      ageStage,
      mortality,
      selectedSigns,
      absentSigns,
      topDiseaseName: top.disease.name,
      topPercent: top.matchPercent,
    };
    setSavedCases((prev) => [newCase, ...prev].slice(0, 12));
    showToast('تم حفظ الحالة في السجل المحلي');
  };

  const loadSavedCase = (c: SavedCase) => {
    setFlockType(c.flockType);
    setAgeStage(c.ageStage);
    setMortality(c.mortality);
    setSelectedSigns(c.selectedSigns);
    setAbsentSigns(c.absentSigns || []);
    setExpandedCards({});
    setShowHistory(false);
    setTab('analyzer');
    showToast('تم استرجاع الحالة المحفوظة');
  };

  const deleteSavedCase = (id: string) => {
    setSavedCases((prev) => prev.filter((c) => c.id !== id));
  };

  const comparedDiseases = compareIds
    .map((id) => DISEASE_PROFILES.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <div className="page-container dx-page">
      <section className="hero-card dx-hero">
        <div className="hero-kicker">
          <Stethoscope size={15} />
          <span>محرك تشخيص تفريقي سريري وتشريحي • مستند لجميع فصول ومراجع الموقع</span>
        </div>

        <h1 className="hero-title">برنامج التشخيص التفريقي المتكامل لأمراض الدواجن</h1>
        <p className="hero-subtitle">
          أداة استرشادية تفاعلية مبنية على <strong>{formatNumber(51)} فصلاً علمياً</strong> و
          <strong>{formatNumber(10)} مراجع PDF مفرّغة</strong> — اختر بيانات القطيع والأعراض والآفات
          التشريحية لتحصل فوراً على ترتيب الاحتمالات، الأسئلة الفارقة، الفحص المخبري التأكيدي،
          الفحوص التأكيدية، والتحذيرات، ومعلومات التطهير المرجعية.
        </p>

        <div className="hero-stats-grid library-stats-grid">
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(DISEASE_PROFILES.length)}</div>
            <div className="hero-stat-label">مرضاً ومتلازمة مغطاة</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(CLINICAL_SIGNS.length)}</div>
            <div className="hero-stat-label">عرضاً وآفة تشريحية</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">
              {formatNumber(CLINICAL_SIGNS.filter((s) => s.hallmark).length)}
            </div>
            <div className="hero-stat-label">علامة فارقة عالية الوزن</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">{formatNumber(QUICK_REFERENCE_MATRICES.length)}</div>
            <div className="hero-stat-label">جداول مقارنة مرجعية</div>
          </div>
        </div>
      </section>

      <div className="archive-tabs-bar dx-tabs-bar" role="tablist" aria-label="أوضاع التشخيص التفريقي">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'analyzer'}
          className={`archive-tab-btn ${tab === 'analyzer' ? 'active' : ''}`}
          onClick={() => setTab('analyzer')}
        >
          <Stethoscope size={17} />
          <span>التشخيص التفريقي التفاعلي</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'compare'}
          className={`archive-tab-btn ${tab === 'compare' ? 'active' : ''}`}
          onClick={() => setTab('compare')}
        >
          <GitCompare size={17} />
          <span>المقارنة المباشرة ({formatNumber(comparedDiseases.length)})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'matrices'}
          className={`archive-tab-btn ${tab === 'matrices' ? 'active' : ''}`}
          onClick={() => setTab('matrices')}
        >
          <Table2 size={17} />
          <span>الجداول الفارقة المرجعية ({formatNumber(QUICK_REFERENCE_MATRICES.length)})</span>
        </button>
      </div>

      {/* TAB 1: Interactive Differential Diagnosis Analyzer */}
      {tab === 'analyzer' && (
        <div className="dx-analyzer-wrap">
          {/* Quick Scenarios Strip */}
          <div className="dx-scenarios-bar">
            <span className="dx-scenarios-label">
              <Sparkles size={14} />
              سيناريوهات حقلية سريعة:
            </span>
            <div className="dx-scenarios-list">
              {QUICK_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  className="archive-quick-chip"
                  onClick={() => applyScenario(sc)}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dx-grid">
            {/* RIGHT COLUMN: Case Profile + Sign Picker */}
            <div className="dx-input-col">
              {/* Step 1: Flock Profile */}
              <section className="dx-card">
                <div className="dx-card-head">
                  <div>
                    <span className="dx-step-kicker">الخطوة 1</span>
                    <h2 className="dx-card-title">بيانات القطيع الأساسية</h2>
                  </div>
                  <div className="dx-head-actions">
                    {savedCases.length > 0 && (
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={() => setShowHistory((v) => !v)}
                      >
                        <History size={14} />
                        <span>السجل ({formatNumber(savedCases.length)})</span>
                      </button>
                    )}
                    {(flockType || ageStage || mortality || selectedSigns.length > 0 || absentSigns.length > 0) && (
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={resetCase}
                      >
                        <RotateCcw size={14} />
                        <span>حالة جديدة</span>
                      </button>
                    )}
                  </div>
                </div>

                {showHistory && savedCases.length > 0 && (
                  <div className="dx-history-box">
                    <div className="dx-history-head">
                      <strong>آخر الحالات المحفوظة محلياً</strong>
                      <button type="button" className="icon-btn" onClick={() => setShowHistory(false)}>
                        <X size={15} />
                      </button>
                    </div>
                    <div className="dx-history-list">
                      {savedCases.map((c) => (
                        <div key={c.id} className="dx-history-item">
                          <button
                            type="button"
                            className="dx-history-load"
                            onClick={() => loadSavedCase(c)}
                          >
                            <strong>{c.title}</strong>
                            <span>
                              {c.createdAt} • {formatNumber(c.selectedSigns.length)} علامة • درجة توافق{' '}
                              {formatNumber(c.topPercent)}%
                            </span>
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label="حذف الحالة"
                            onClick={() => deleteSavedCase(c.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="dx-profile-group">
                  <label className="dx-profile-label">نوع القطيع</label>
                  <div className="dx-chip-row">
                    {FLOCK_TYPES.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        className={`filter-chip ${flockType === f.key ? 'active' : ''}`}
                        onClick={() => setFlockType((prev) => (prev === f.key ? null : f.key))}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dx-profile-group">
                  <label className="dx-profile-label">العمر</label>
                  <div className="dx-chip-row">
                    {AGE_STAGES.map((a) => (
                      <button
                        key={a.key}
                        type="button"
                        className={`filter-chip ${ageStage === a.key ? 'active' : ''}`}
                        onClick={() => setAgeStage((prev) => (prev === a.key ? null : a.key))}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dx-profile-group" style={{ marginBottom: 0 }}>
                  <label className="dx-profile-label">نمط النفوق</label>
                  <div className="dx-chip-row">
                    {MORTALITY_PATTERNS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        className={`filter-chip ${mortality === m.key ? 'active' : ''}`}
                        onClick={() => setMortality((prev) => (prev === m.key ? null : m.key))}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Step 2: Symptoms & Post-Mortem Picker */}
              <section className="dx-card">
                <div className="dx-card-head">
                  <div>
                    <span className="dx-step-kicker">الخطوة 2</span>
                    <h2 className="dx-card-title">اختر الأعراض السريرية والآفات التشريحية</h2>
                  </div>
                  <span className="part-count-pill">
                    {formatNumber(selectedSigns.length)} محددة
                  </span>
                </div>

                {(selectedSigns.length > 0 || absentSigns.length > 0) && (
                  <div className="dx-selected-bar">
                    {selectedSigns.map((id) => {
                      const sign = SIGN_MAP[id];
                      if (!sign) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`dx-selected-chip ${sign.hallmark ? 'hallmark' : ''}`}
                          onClick={() => toggleSign(id)}
                          title="إزالة العلامة الموجودة"
                        >
                          <span>موجود: {sign.label}</span>
                          <X size={13} />
                        </button>
                      );
                    })}
                    {absentSigns.map((id) => {
                      const sign = SIGN_MAP[id];
                      if (!sign) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="dx-selected-chip"
                          onClick={() => setAbsentSigns((prev) => prev.filter((x) => x !== id))}
                          title="إزالة تسجيل الغياب"
                        >
                          <span>غير موجود: {sign.label}</span>
                          <X size={13} />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="library-search-wrap" style={{ marginTop: 0, marginBottom: 12 }}>
                  <Search size={17} className="library-search-icon" />
                  <input
                    type="search"
                    className="library-search-input"
                    placeholder="ابحث داخل جميع الأعراض والآفات (مثل: أخضر، برسا، دم، سائل، قانصة، كلى)..."
                    value={signSearch}
                    onChange={(e) => setSignSearch(e.target.value)}
                  />
                  {signSearch && (
                    <button
                      type="button"
                      className="library-search-clear"
                      onClick={() => setSignSearch('')}
                      aria-label="مسح البحث"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {!normSignSearch && (
                  <div className="dx-sign-cats">
                    {SIGN_CATEGORIES.map((cat) => {
                      const countSelected = CLINICAL_SIGNS.filter(
                        (s) => s.category === cat.key && selectedSigns.includes(s.id)
                      ).length;
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          className={`dx-sign-cat-btn ${activeSignCat === cat.key ? 'active' : ''}`}
                          onClick={() => setActiveSignCat(cat.key)}
                        >
                          <span>{cat.shortLabel}</span>
                          {countSelected > 0 && (
                            <span className="dx-cat-count">{formatNumber(countSelected)}</span>
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={`dx-sign-cat-btn ${activeSignCat === 'all' ? 'active' : ''}`}
                      onClick={() => setActiveSignCat('all')}
                    >
                      <span>عرض الكل</span>
                    </button>
                  </div>
                )}

                <div className="dx-signs-grid">
                  {visibleSigns.map((sign) => {
                    const active = selectedSigns.includes(sign.id);
                    return (
                      <button
                        key={sign.id}
                        type="button"
                        className={`dx-sign-btn ${active ? 'selected' : ''} ${absentSigns.includes(sign.id) ? 'absent' : ''} ${sign.hallmark ? 'hallmark' : ''}`}
                        onClick={() => cycleSignStatus(sign.id)}
                        aria-label={`${sign.label}: ${active ? 'موجود' : absentSigns.includes(sign.id) ? 'غير موجود' : 'لم يُفحص'}. اضغط لتغيير الحالة`}
                        title={active ? 'موجود — اضغط لتسجيل غير موجود' : absentSigns.includes(sign.id) ? 'غير موجود — اضغط لإلغاء التسجيل' : 'لم يُفحص — اضغط لتسجيل موجود'}
                      >
                        <span className="dx-sign-check" aria-hidden="true">
                          {active ? <Check size={13} /> : absentSigns.includes(sign.id) ? <X size={13} /> : null}
                        </span>
                        <span className="dx-sign-text">
                          {sign.label}{absentSigns.includes(sign.id) && <em> (تم الفحص ولم تظهر)</em>}
                          {sign.hint && (
                            <small style={{ display: 'block', marginTop: 5, opacity: 0.82, lineHeight: 1.5, fontWeight: 400 }}>
                              {sign.hint}
                            </small>
                          )}
                          {sign.hallmark && (
                            <span className="dx-hallmark-tag">علامة فارقة</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* LEFT COLUMN: Live Ranked Differential Diagnosis Results */}
            <div className="dx-results-col">
              <section className="dx-card dx-results-panel">
                <div className="dx-card-head">
                  <div>
                    <span className="dx-step-kicker">النتائج الفورية</span>
                    <h2 className="dx-card-title">التشخيص التفريقي المرتب</h2>
                  </div>

                  {analysis.hasEvidence && (
                    <div className="dx-head-actions">
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={handleUseTopInCompare}
                        title="مقارنة أعلى 3 احتمالات جنباً إلى جنب"
                      >
                        <GitCompare size={14} />
                        <span>قارن أعلى 3</span>
                      </button>
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={handleSaveCase}
                      >
                        <Save size={14} />
                        <span>حفظ</span>
                      </button>
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={handleCopyReport}
                      >
                        {copiedId ? <Check size={14} /> : <ClipboardCopy size={14} />}
                        <span>{copiedId ? 'نُسخ' : 'نسخ'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-outline dx-sm-btn"
                        onClick={() => window.print()}
                      >
                        <Printer size={14} />
                        <span>طباعة</span>
                      </button>
                    </div>
                  )}
                </div>

                {!analysis.hasEvidence ? (
                  <div className="center-state dx-empty">
                    <Activity size={42} opacity={0.35} />
                    <strong>ابدأ بتحديد بيانات القطيع أو الأعراض</strong>
                    <span>
                      سجّل العلامات الموجودة، وحدّد أيضًا العلامات التي فُحصت ولم تظهر. غياب علامة فارقة
                      بعد فحصها قد يغيّر ترتيب الاحتمالات مثل وجودها تمامًا.
                    </span>
                  </div>
                ) : (
                  <>
                    {urgentIndicators.length > 0 && (
                      <div className="dx-warning-box" role="alert" style={{ marginBottom: 14 }}>
                        <AlertTriangle size={17} />
                        <div>
                          <strong>إنذار ميداني: الحالة تستلزم تقييماً بيطرياً عاجلاً</strong>
                          <ul>{urgentIndicators.map((flag) => <li key={flag}>{flag}</li>)}</ul>
                          <p>هذه علامات إنذار وليست تشخيصاً لمرض بعينه. قلّل حركة الطيور والأفراد والمعدات بين العنابر، واطلب تقييماً من طبيب بيطري فوراً. لا تبدأ علاجاً جماعياً اعتماداً على ترتيب الأداة وحده.</p>
                        </div>
                      </div>
                    )}

                    <div className={`dx-next-questions dx-data-quality quality-${analysis.quality.level}`}>
                      <div className="dx-next-q-title">
                        <Activity size={15} />
                        <strong>مدى اكتمال الفحص</strong>
                      </div>
                      <p>{analysis.quality.message}</p>
                      <div className="dx-q-chip">
                        <span>موجود: {formatNumber(analysis.quality.positiveFindings)}</span>
                        <span>تم فحصه ولم يظهر: {formatNumber(analysis.quality.negativeFindings)}</span>
                        <span>أجهزة/مجموعات مفحوصة: {formatNumber(analysis.quality.examinedCategories)}</span>
                        {analysis.quality.topGap !== null && (
                          <span>الفارق بين أول نتيجتين: {formatNumber(analysis.quality.topGap)}</span>
                        )}
                      </div>
                    </div>

                    {/* Smart Next Questions */}
                    {analysis.suggestedQuestions.length > 0 && (
                      <div className="dx-next-questions">
                        <div className="dx-next-q-title">
                          <Microscope size={15} />
                          <span>أسئلة اختيرت لأنها تفرّق بين الأمراض المتقاربة. حدّد النتيجة بعد الفحص:</span>
                        </div>
                        <div className="dx-next-q-list">
                          {analysis.suggestedQuestions.map((q) => (
                            <div key={q.id} className="dx-q-chip" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span>{q.label}</span>
                              <button type="button" className="btn-outline dx-sm-btn" onClick={() => toggleSign(q.id)} disabled={selectedSigns.includes(q.id)}>موجود</button>
                              <button type="button" className="btn-outline dx-sm-btn" onClick={() => markSignAbsent(q.id)} disabled={absentSigns.includes(q.id)}>غير موجود</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ranked Disease Cards */}
                    <div className="dx-results-list">
                      {analysis.results.map((res, idx) => {
                        const isOpen = !!expandedCards[res.disease.id];
                        const d = res.disease;
                        return (
                          <article
                            key={d.id}
                            className={`dx-result-card tier-${res.tier} ${idx === 0 ? 'is-top' : ''}`}
                          >
                            <button
                              type="button"
                              className="dx-result-head"
                              onClick={() =>
                                setExpandedCards((prev) => ({
                                  ...prev,
                                  [d.id]: !prev[d.id],
                                }))
                              }
                              aria-expanded={isOpen}
                            >
                              <div className="dx-result-rank">#{formatNumber(idx + 1)}</div>
                              <div className="dx-result-main">
                                <div className="dx-result-badges">
                                  <span className={`cat-badge ${TYPE_BADGE_MAP[d.type] ?? 'badge-core'}`}>
                                    {d.typeLabel}
                                  </span>
                                  <span className={`dx-tier-pill tier-${res.tier}`}>
                                    {res.tierLabel}
                                  </span>
                                  {res.hallmarkHits.length > 0 && (
                                    <span className="dx-hallmark-hit-pill">
                                      {formatNumber(res.hallmarkHits.length)} علامة فارقة مطابقة
                                    </span>
                                  )}
                                </div>
                                <h3 className="dx-result-name">{d.name}</h3>
                                <div className="dx-result-en" dir="ltr">
                                  {d.nameEn}
                                </div>
                                <div className="dx-meter-row">
                                  <div className="dx-meter-track">
                                    <div
                                      className={`dx-meter-fill tier-${res.tier}`}
                                      style={{ width: `${res.matchPercent}%` }}
                                    />
                                  </div>
                                  <strong className="dx-meter-pct">
                                    {formatNumber(res.matchPercent)}%
                                  </strong>
                                </div>
                              </div>
                              <div className="dx-expand-icon">
                                {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                              </div>
                            </button>

                            {isOpen && (
                              <div className="dx-result-body">
                                <p className="dx-result-summary">{d.summary}</p>
                                <div className="dx-agent-row">
                                  <span>
                                    <strong>المسبب:</strong> {d.agent}
                                  </span>
                                  <span>
                                    <strong>فترة الحضانة:</strong> {d.incubation}
                                  </span>
                                </div>
                                <div className="dx-contra-box" style={{ marginTop: 10 }}>
                                  <strong>تقييم الأدلة:</strong> {res.evidenceSummary} — أدلة داعمة: {formatNumber(res.evidenceFor)} / أدلة معارضة: {formatNumber(res.evidenceAgainst)}.
                                  <span> الدرجة المعروضة مؤشر توافق وليست احتمالًا إحصائيًا للإصابة.</span>
                                </div>

                                {(res.profileMatches.length > 0 || res.profileNotes.length > 0) && (
                                  <div className="dx-evidence-grid" style={{ marginTop: 10 }}>
                                    {res.profileMatches.length > 0 && (
                                      <div className="dx-ev-box matched">
                                        <h4>عوامل سياقية متوافقة</h4>
                                        <ul>{res.profileMatches.map((item) => <li key={item}>{item}</li>)}</ul>
                                      </div>
                                    )}
                                    {res.profileNotes.length > 0 && (
                                      <div className="dx-ev-box missing">
                                        <h4>عوامل تقلل التوافق</h4>
                                        <ul>{res.profileNotes.map((item) => <li key={item}>{item}</li>)}</ul>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Evidence Breakdown */}
                                <div className="dx-evidence-grid">
                                  {res.matchedSigns.length > 0 && (
                                    <div className="dx-ev-box matched">
                                      <h4>
                                        <CheckCircle2 size={14} />
                                        العلامات الداعمة المتطابقة ({formatNumber(res.matchedSigns.length)})
                                      </h4>
                                      <ul>
                                        {res.matchedSigns.map((m) => (
                                          <li key={m.sign.id}>
                                            {m.sign.label}{' '}
                                            {m.weight >= 4 && <em>(فارقة)</em>}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                  {res.missingKeySigns.length > 0 && (
                                    <div className="dx-ev-box missing">
                                      <h4>
                                        <Search size={14} />
                                        افحصها لتأكيد أو استبعاد المرض
                                      </h4>
                                      <ul>
                                        {res.missingKeySigns.map((ms) => (
                                          <li key={ms.id}>
                                            <button
                                              type="button"
                                              className="dx-inline-add-sign"
                                              onClick={() => toggleSign(ms.id)}
                                            >
                                              + {ms.label}
                                            </button>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>

                                {res.contradictions.length > 0 && (
                                  <div className="dx-contra-box">
                                    <ShieldAlert size={15} />
                                    <div>
                                      <strong>علامات غير معتادة على هذا المرض (ولا تستبعد وجود عدوى مختلطة):</strong>{' '}
                                      {res.contradictions.map((c) => c.label).join(' • ')}
                                    </div>
                                  </div>
                                )}

                                {/* Lab Confirmation */}
                                <div className="dx-detail-section">
                                  <h4>
                                    <FlaskConical size={15} />
                                    الفحوص المخبرية المقترحة لتأكيد أو استبعاد التشخيص
                                  </h4>
                                  <ul>
                                    {d.labTests.map((t, i) => (
                                      <li key={i}>{t}</li>
                                    ))}
                                  </ul>
                                </div>

                                {/* Action Plan */}
                                <div className="dx-detail-section">
                                  <h4>
                                    <Stethoscope size={15} />
                                    خطة التعامل السريعة والإجراءات الداعمة
                                  </h4>
                                  <ul>
                                    {d.actionPlan.map((a, i) => (
                                      <li key={i}>{a}</li>
                                    ))}
                                  </ul>
                                </div>

                                {/* Critical Drug / Management Warnings */}
                                {d.warnings.length > 0 && (
                                  <div className="dx-warning-box">
                                    <AlertTriangle size={15} />
                                    <div>
                                      <strong>تحذيرات ومحاذير حاسمة:</strong>
                                      <ul>
                                        {d.warnings.map((w, i) => (
                                          <li key={i}>{w}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                )}

                                {/* Recommended Disinfection */}
                                <div className="dx-disinfect-box">
                                  <strong>{d.disinfection.label}:</strong>{' '}
                                  <span>{d.disinfection.protocol}</span>
                                  <small>تحقق من ملصق المنتج وتركيزه ووقت التلامس والسطح المستهدف ومعدات الوقاية؛ لا تخلط المطهرات ولا تستخدمها على الطيور أو مع وجودها إلا إذا أجاز الملصق ذلك صراحةً.</small>
                                </div>

                                {/* Links to Site Chapters & Extracted Archive */}
                                <div className="dx-links-row">
                                  {d.links.map((lk, i) => {
                                    const to = lk.chapterSlug
                                      ? `/chapter/${lk.chapterSlug}`
                                      : `/archive/${lk.archiveDocId}${lk.archivePage ? `?page=${lk.archivePage}` : ''}`;
                                    return (
                                      <Link key={i} to={to} className="dx-ref-link">
                                        {lk.chapterSlug ? (
                                          <BookOpen size={14} />
                                        ) : (
                                          <BookOpenText size={14} />
                                        )}
                                        <span>{lk.label}</span>
                                      </Link>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>

                    <div className="dx-disclaimer-box">
                      <AlertTriangle size={16} />
                      <span>
                        <strong>ملاحظة مهنية مهمة:</strong> التشخيص التفريقي التفاعلي يعرض ترتيباً استرشادياً للأمراض وفق العلامات المدخلة، ولا يمثل احتمالاً إحصائياً أو تشخيصاً نهائياً، بينما{' '}
                        يُستكمل التقييم بالفحص المخبري المناسب للحالة (مثل PCR / ELISA / HI / العزل البكتيري واختبار الحساسية)، مع تفسير النتائج بواسطة طبيب بيطري مختص؛ فاختيار الاختبار وتوقيت أخذ العينة يؤثران في دقته.
                      </span>
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Head-to-Head Disease Comparison */}
      {tab === 'compare' && (
        <section className="dx-card">
          <div className="dx-card-head">
            <div>
              <span className="dx-step-kicker">مقارنة جنباً إلى جنب</span>
              <h2 className="dx-card-title">اختر مرضين أو 3 أمراض للمقارنة التفريقية المباشرة</h2>
            </div>
            <span className="part-count-pill">
              {formatNumber(comparedDiseases.length)} / {formatNumber(3)} مختارة
            </span>
          </div>

          <div className="dx-compare-picker">
            {DISEASE_PROFILES.map((d) => {
              const selected = compareIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`filter-chip ${selected ? 'active' : ''}`}
                  onClick={() => toggleCompareDisease(d.id)}
                >
                  {d.name}
                </button>
              );
            })}
          </div>

          <div className="dx-table-scroll">
            <table className="dx-compare-table">
              <thead>
                <tr>
                  <th>وجه المقارنة</th>
                  {comparedDiseases.map((d) => (
                    <th key={d.id}>
                      <div>{d.name}</div>
                      <small dir="ltr">{d.nameEn}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>التصنيف والمسبب</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>
                      <span className={`cat-badge ${TYPE_BADGE_MAP[d.type] ?? 'badge-core'}`}>
                        {d.typeLabel}
                      </span>
                      <div style={{ marginTop: 6 }}>{d.agent}</div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>فترة الحضانة</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.incubation}</td>
                  ))}
                </tr>
                <tr>
                  <th>الأعراض التنفسية والوجه</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.matrix.respiratory}</td>
                  ))}
                </tr>
                <tr>
                  <th>الزرق والإسهال</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.matrix.droppings}</td>
                  ))}
                </tr>
                <tr>
                  <th>الآفات التشريحية الفارقة</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.matrix.keyLesions}</td>
                  ))}
                </tr>
                <tr>
                  <th>المفاصل / البيض / الميزة الخاصة</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.matrix.synovialOrEgg}</td>
                  ))}
                </tr>
                <tr>
                  <th>الفحص المخبري التأكيدي</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.labTests[0]}</td>
                  ))}
                </tr>
                <tr>
                  <th>التحذيرات والمحاذير</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id} className="dx-td-warn">
                      {d.warnings[0] ?? 'لا يوجد تحذير خاص إضافي.'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>التطهير المقترح</th>
                  {comparedDiseases.map((d) => (
                    <td key={d.id}>{d.disinfection.protocol}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Quick Veterinary Reference Matrices */}
      {tab === 'matrices' && (
        <div className="dx-matrices-stack">
          {QUICK_REFERENCE_MATRICES.map((m) => (
            <section key={m.id} className="dx-card">
              <div className="dx-card-head">
                <div>
                  <span className="dx-step-kicker">{m.sourceRef}</span>
                  <h2 className="dx-card-title">{m.title}</h2>
                  <p className="dx-card-sub">{m.subtitle}</p>
                </div>
              </div>

              <div className="dx-table-scroll">
                <table className="dx-compare-table">
                  <thead>
                    <tr>
                      {m.headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) =>
                          cIdx === 0 ? (
                            <th key={cIdx}>{cell}</th>
                          ) : (
                            <td key={cIdx}>{cell}</td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
