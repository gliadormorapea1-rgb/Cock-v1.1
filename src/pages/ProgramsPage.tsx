import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  BookOpenText,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Droplets,
  Flame,
  FlaskConical,
  HelpCircle,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  Syringe,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DISINFECTION_INCOMPATIBILITIES,
  DISINFECTANT_PRODUCTS,
  DISINFECTION_STEPS,
  EMERGENCY_CONTRAINDICATIONS,
  EMERGENCY_FIRST_6_HOURS,
  EMERGENCY_GLOSSARY,
  EMERGENCY_SCENARIOS,
  VACCINE_METHODS,
  VACCINE_MIXING_RULES,
  VACCINE_PROFILES,
  type DisinfectantCalcType,
  type EmergencyGlossaryCategory,
  type ProgramFlockProfileId,
  type SourceRef,
} from '../data/farmPrograms';
import { formatNumber } from '../utils/arabic';

type MainTab = 'vaccination' | 'disinfection' | 'emergency';

interface ProgramsPersistState {
  checkedVaccines: string[];
  checkedDisinfection: string[];
  checkedEmergency: string[];
  cycleStartDate: string;
  selectedProfile: ProgramFlockProfileId;
}

const STORAGE_KEY = 'poultry_programs_state_v1';

const DEFAULT_PERSIST: ProgramsPersistState = {
  checkedVaccines: [],
  checkedDisinfection: [],
  checkedEmergency: [],
  cycleStartDate: '',
  selectedProfile: 'broiler_high',
};

function addDaysToIso(dateStr: string, days: number): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + Math.max(0, days - 1));
  return d.toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function addExactDaysIso(dateStr: string, days: number): Date | null {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d;
}

const SourceChip: React.FC<{ source: SourceRef }> = ({ source }) => {
  if (source.chapterSlug) {
    return (
      <Link to={`/chapter/${source.chapterSlug}`} className="prg-source-link">
        <BookOpen size={13} />
        <span>{source.label}</span>
      </Link>
    );
  }
  if (source.archiveDocId) {
    return (
      <Link to={`/archive/${source.archiveDocId}`} className="prg-source-link">
        <BookOpenText size={13} />
        <span>{source.label}</span>
      </Link>
    );
  }
  return <span className="prg-source-link">{source.label}</span>;
};

export const ProgramsPage: React.FC = () => {
  const { showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as MainTab) || 'vaccination';
  const [tab, setTab] = useState<MainTab>(
    initialTab === 'disinfection' || initialTab === 'emergency' ? initialTab : 'vaccination',
  );

  // Persisted checklists & profile
  const [saved, setSaved] = useState<ProgramsPersistState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProgramsPersistState>;
        return { ...DEFAULT_PERSIST, ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PERSIST;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore storage errors
    }
  }, [saved]);

  const handleTabChange = (next: MainTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  // Vaccination calculator state
  const [flockSize, setFlockSize] = useState(10000);
  const [vacMethod, setVacMethod] = useState<'water' | 'spray_hatchery' | 'spray_farm' | 'eyedrop' | 'injection'>('water');
  const [vacAgeBucket, setVacAgeBucket] = useState<'w1_2' | 'w3_4' | 'adult'>('w1_2');
  const [season, setSeason] = useState<'summer' | 'winter'>('summer');

  // Disinfection calculator state
  const [barnArea, setBarnArea] = useState(500);
  const [barnHeight, setBarnHeight] = useState(3.2);
  const [tankLiters, setTankLiters] = useState(500);
  const [selectedDisinfectantId, setSelectedDisinfectantId] = useState<DisinfectantCalcType>('virkon_barn');

  // Emergency scenario state
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('nd');
  const [activeTermId, setActiveTermId] = useState<string | null>(null);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState<'الكل' | EmergencyGlossaryCategory>('الكل');

  // Withdrawal calculator state
  const [lastDoseDate, setLastDoseDate] = useState('');
  const [withdrawalDays, setWithdrawalDays] = useState(5);

  const activeProfile = useMemo(
    () => VACCINE_PROFILES.find((p) => p.id === saved.selectedProfile) ?? VACCINE_PROFILES[0],
    [saved.selectedProfile],
  );

  const activeScenario = useMemo(
    () => EMERGENCY_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? EMERGENCY_SCENARIOS[0],
    [selectedScenarioId],
  );

  const scenarioTerms = useMemo(
    () => EMERGENCY_GLOSSARY.filter((t) => t.scenarios.includes(activeScenario.id)),
    [activeScenario.id],
  );

  const activeScenarioTerm = useMemo(
    () => scenarioTerms.find((t) => t.id === activeTermId) ?? null,
    [scenarioTerms, activeTermId],
  );

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return EMERGENCY_GLOSSARY.filter((item) => {
      if (glossaryCategory !== 'الكل' && item.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.simpleMeaning.toLowerCase().includes(q) ||
        item.whyItMatters.toLowerCase().includes(q)
      );
    });
  }, [glossaryQuery, glossaryCategory]);

  const selectedProduct = useMemo(
    () => DISINFECTANT_PRODUCTS.find((p) => p.id === selectedDisinfectantId) ?? DISINFECTANT_PRODUCTS[0],
    [selectedDisinfectantId],
  );

  const disinfectantCalcResult = useMemo(
    () =>
      selectedProduct.compute({
        areaSqm: Math.max(1, barnArea || 0),
        heightM: Math.max(1, barnHeight || 0),
        tankLiters: Math.max(10, tankLiters || 0),
      }),
    [selectedProduct, barnArea, barnHeight, tankLiters],
  );

  const vacCalcResult = useMemo(() => {
    const safeFlock = Math.max(100, flockSize || 0);
    const units = safeFlock / 1000;
    const vials1000 = Math.ceil(units);
    const needles = Math.max(1, Math.ceil(safeFlock / 750));

    if (vacMethod === 'water') {
      const per1000Min = vacAgeBucket === 'w1_2' ? 10 : vacAgeBucket === 'w3_4' ? 20 : 35;
      const per1000Max = vacAgeBucket === 'w1_2' ? 15 : vacAgeBucket === 'w3_4' ? 30 : 40;
      const wMin = Math.round(units * per1000Min);
      const wMax = Math.round(units * per1000Max);
      const milkMin = Math.round(wMin * 2.5);
      const milkMax = Math.round(wMax * 2.5);
      return {
        waterLabel: `${formatNumber(wMin)} – ${formatNumber(wMax)} لتر (يُشرب خلال 1.5–2 ساعة)`,
        stabilizerLabel: `${formatNumber(milkMin)} – ${formatNumber(milkMax)} جم حليب خالي الدسم (2.5 جم/لتر)`,
        timingLabel: season === 'summer' ? 'تعطيش 1 – 2 ساعة (لا تتجاوز ساعتين صيفاً!)' : 'تعطيش 2 – 4 ساعات شتاءً',
        vialsLabel: `${formatNumber(vials1000)} عبوة × 1000 جرعة`,
        extraLabel: 'فحص الصبغة الزرقاء بعد 30 دقيقة في 50–100 طائر عشوائي (المستهدف > 95%)',
      };
    }

    if (vacMethod === 'spray_hatchery') {
      const wMin = (units * 0.5).toFixed(1);
      const wMax = (units * 1).toFixed(1);
      const milkMin = Math.round(units * 0.5 * 2.5);
      const milkMax = Math.round(units * 1 * 2.5);
      return {
        waterLabel: `${wMin} – ${wMax} لتر ماء مقطر خالٍ من الكلور`,
        stabilizerLabel: `${formatNumber(milkMin)} – ${formatNumber(milkMax)} جم حليب خالي الدسم (اختياري/مثبت)`,
        timingLabel: 'إيقاف المراوح والشفاطات أثناء الرش ولمدة 15–20 دقيقة بعده',
        vialsLabel: `${formatNumber(vials1000)} عبوة × 1000 جرعة`,
        extraLabel: 'ارتفاع الرشاشة 30–50 سم فوق الكتاكيت — قطرات خشنة كالمطر الخفيف',
      };
    }

    if (vacMethod === 'spray_farm') {
      const wMin = Math.round(units * 1);
      const wMax = Math.round(units * 2);
      const milkMin = Math.round(wMin * 2.5);
      const milkMax = Math.round(wMax * 2.5);
      return {
        waterLabel: `${formatNumber(wMin)} – ${formatNumber(wMax)} لتر ماء مقطر خالٍ من الكلور`,
        stabilizerLabel: `${formatNumber(milkMin)} – ${formatNumber(milkMax)} جم حليب خالي الدسم`,
        timingLabel: 'إيقاف المراوح والشفاطات 15–20 دقيقة ثم تشغيل تدريجي',
        vialsLabel: `${formatNumber(vials1000)} عبوة × 1000 جرعة`,
        extraLabel: 'تجميع الطيور بحواجز وخفض الإضاءة — غسل الرشاشة بماء مقطر فقط بلا صابون',
      };
    }

    if (vacMethod === 'eyedrop') {
      const dilMin = Math.round(units * 30);
      const dilMax = Math.round(units * 50);
      return {
        waterLabel: `${formatNumber(dilMin)} – ${formatNumber(dilMax)} مل مذيب معقم قياسي (30–50 مل/1000 جرعة)`,
        stabilizerLabel: 'لا يُضاف حليب — استخدم المذيب القياسي المرفق (+ صبغة غذائية اختيارية)',
        timingLabel: 'الانتهاء من التقطير خلال 1–2 ساعة كحد أقصى بعد الفك',
        vialsLabel: `${formatNumber(vials1000)} عبوة × 1000 جرعة`,
        extraLabel: 'فحص 50–100 طائر بالصبغة — حفظ اللقاح والمذيب بدرجة 2–8°م',
      };
    }

    // injection
    const doseMin = vacAgeBucket === 'w1_2' ? 0.2 : 0.3;
    const doseMax = vacAgeBucket === 'w1_2' ? 0.25 : 0.5;
    return {
      waterLabel: `${Math.round(safeFlock * doseMin)} – ${Math.round(safeFlock * doseMax)} مل إجمالي (${doseMin}–${doseMax} مل/طائر)`,
      stabilizerLabel: 'تدفئة اللقاح الزيتي 4–6 ساعات بدرجة 20–25°م ورجّه جيداً قبل وأثناء الحقن',
      timingLabel: 'تغيير الإبرة كل 500–1000 طائر أو عند تلوثها/انحنائها',
      vialsLabel: `${formatNumber(vials1000)} عبوة × 1000 جرعة | حوالي ${formatNumber(needles)} إبرة معقمة`,
      extraLabel: vacAgeBucket === 'w1_2' ? 'مقاس إبرة 20–22G (1/4–3/8 بوصة) تحت الجلد بالرقبة' : 'مقاس إبرة 18–19G (1/2 بوصة) بالصدر زاوية 45°',
    };
  }, [flockSize, vacMethod, vacAgeBucket, season]);

  const withdrawalInfo = useMemo(() => {
    const safeDate = addExactDaysIso(lastDoseDate, Math.max(0, withdrawalDays || 0));
    if (!safeDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffMs = safeDate.getTime() - today.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return {
      formatted: safeDate.toLocaleDateString('ar-EG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      daysLeft,
      isSafe: daysLeft <= 0,
    };
  }, [lastDoseDate, withdrawalDays]);

  // Toggle helpers
  const toggleCheck = (
    key: 'checkedVaccines' | 'checkedDisinfection' | 'checkedEmergency',
    id: string,
  ) => {
    setSaved((prev) => {
      const list = prev[key];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...prev, [key]: next };
    });
  };

  const resetChecklist = (
    key: 'checkedVaccines' | 'checkedDisinfection' | 'checkedEmergency',
    label: string,
  ) => {
    setSaved((prev) => ({ ...prev, [key]: [] }));
    showToast(`تم تصفير قائمة ${label}.`);
  };

  const vacProgress = useMemo(() => {
    const total = activeProfile.steps.length;
    const done = activeProfile.steps.filter((s) => saved.checkedVaccines.includes(s.id)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [activeProfile, saved.checkedVaccines]);

  const disProgress = useMemo(() => {
    const total = DISINFECTION_STEPS.length;
    const done = DISINFECTION_STEPS.filter((s) => saved.checkedDisinfection.includes(s.id)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [saved.checkedDisinfection]);

  const emProgress = useMemo(() => {
    const total = EMERGENCY_FIRST_6_HOURS.length;
    const done = EMERGENCY_FIRST_6_HOURS.filter((s) => saved.checkedEmergency.includes(s.id)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }, [saved.checkedEmergency]);

  const handleCopySummary = async () => {
    let text = '';
    if (tab === 'vaccination') {
      text = [
        `برنامج التحصين المتكامل — ${activeProfile.title}`,
        saved.cycleStartDate ? `تاريخ بداية الدورة: ${saved.cycleStartDate}` : '',
        '',
        ...activeProfile.steps.map(
          (s, i) =>
            `${i + 1}. ${s.ageLabel}${saved.cycleStartDate ? ` (${addDaysToIso(saved.cycleStartDate, s.dayMin)})` : ''} — ${s.disease} | ${s.strain} | ${s.route}`,
        ),
        '',
        'ملاحظة: راجع نشرة المنتج والمناعة الأمية (ELISA/HI) والطبيب البيطري المسؤول دائماً.',
      ]
        .filter(Boolean)
        .join('\n');
    } else if (tab === 'disinfection') {
      text = [
        'برنامج التطهير الشامل بين الدورات (10 مراحل)',
        '',
        ...DISINFECTION_STEPS.map(
          (s) => `${s.order}. ${s.title} (${s.timing}): ${s.details[0]}`,
        ),
        '',
        `حاسبة المطهر المختار (${selectedProduct.name}): ${disinfectantCalcResult.productAmount} + ${disinfectantCalcResult.waterAmount}`,
      ].join('\n');
    } else {
      const lines: string[] = [
        `بروتوكول طوارئ: ${activeScenario.disease}`,
        `التحصين الاضطراري: ${activeScenario.emergencyVacLabel}`,
      ];
      if (activeScenario.durationNote) {
        lines.push(`المدة والمتابعة: ${activeScenario.durationNote}`);
      }
      if (activeScenario.keyRedFlags.length) {
        lines.push('', 'علامات الإنذار الحاسمة:', ...activeScenario.keyRedFlags.map((x) => `- ${x}`));
      }
      lines.push('', 'البروتوكول الفوري المطلوب:', ...activeScenario.immediateProtocol.map((x, i) => `${i + 1}. ${x}`));
      if (activeScenario.schedule24h?.length) {
        lines.push(
          '',
          'جدول مياه الشرب اليومي (24 ساعة):',
          ...activeScenario.schedule24h.map((r) => `- ${r.slot}: ${r.medication} (${r.goal})`),
        );
      }
      if (activeScenario.envAndSupport?.length) {
        lines.push('', 'الدعم البيئي والتغذوي المصاحب:', ...activeScenario.envAndSupport.map((x) => `- ${x}`));
      }
      if (activeScenario.recoveryAndBiosecurity?.length) {
        lines.push(
          '',
          'التطهير وما بعد الأزمة والوقاية المستقبلية:',
          ...activeScenario.recoveryAndBiosecurity.map((x) => `- ${x}`),
        );
      }
      lines.push(
        '',
        'محظورات قاتلة:',
        ...activeScenario.forbiddenActions.map((x) => `- ${x}`),
        '',
        `التأكيد المخبري: ${activeScenario.labConfirm}`,
      );
      text = lines.join('\n');
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ ملخص البرنامج بنجاح.');
    } catch {
      showToast('تعذّر النسخ التلقائي — يمكنك الطباعة أو التحديد اليدوي.');
    }
  };

  return (
    <div className="page-container prg-page">
      {/* Hero Banner */}
      <section className="prg-hero">
        <div className="prg-hero-top">
          <div>
            <div className="prg-kicker">
              <Sparkles size={14} />
              <span>موثّق مباشرةً من 51 فصلاً و14 مرجعاً بصيغة PDF داخل الموقع</span>
            </div>
            <h1 className="prg-title">برامج التحصين والتطهير والطوارئ المتكاملة</h1>
            <p className="prg-subtitle">
              ثلاث خطط تشغيلية متكاملة قابلة للمتابعة اليومية والحساب الفوري والطباعة: جدول تحصين مخصص بتاريخ دورتك،
              وبرنامج تطهير وأمن حيوي من 10 مراحل مع حاسبة الـ 25 مطهراً ومبيداً، وخطة طوارئ فورية لأول 6 ساعات
              و10 سيناريوهات وبائية حرجة.
            </p>
          </div>
          <div className="prg-hero-actions no-print">
            <button type="button" className="btn-outline" onClick={handleCopySummary}>
              <ClipboardCopy size={16} />
              <span>نسخ الملخص</span>
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer size={16} />
              <span>طباعة البرنامج</span>
            </button>
          </div>
        </div>

        <div className="prg-accuracy-banner">
          <ShieldCheck size={19} className="prg-accuracy-icon" />
          <div>
            <strong>ضمان الدقة والشفافية العلمية:</strong> كل سلالة وعمر ونسبة تخفيف وزمن تلامس وتحذير دوائي هنا
            مستخرَج نصياً من مراجع الموقع مع رابط مباشر للمصدر. ولتحقيق دقة <strong>100% ميدانياً</strong> في
            مزرعتك، طابق التوقيت دائماً مع عيارات المناعة الأمية (ELISA/HI) والنشرة الداخلية لكل مستحضر وتقييم الطبيب البيطري المسؤول.
          </div>
        </div>

        {/* Main 3 Tabs */}
        <div className="prg-tabs no-print" role="tablist" aria-label="البرامج المتكاملة">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'vaccination'}
            className={`prg-tab ${tab === 'vaccination' ? 'active' : ''}`}
            onClick={() => handleTabChange('vaccination')}
          >
            <Syringe size={18} />
            <span>برنامج التحصين المتكامل</span>
            <span className="prg-tab-meta">{formatNumber(vacProgress.pct)}%</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'disinfection'}
            className={`prg-tab ${tab === 'disinfection' ? 'active' : ''}`}
            onClick={() => handleTabChange('disinfection')}
          >
            <Droplets size={18} />
            <span>التطهير والأمن الحيوي</span>
            <span className="prg-tab-meta">{formatNumber(disProgress.pct)}%</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'emergency'}
            className={`prg-tab prg-tab-emergency ${tab === 'emergency' ? 'active' : ''}`}
            onClick={() => handleTabChange('emergency')}
          >
            <Siren size={18} />
            <span>برنامج الطوارئ المفاجئة</span>
            <span className="prg-tab-meta">{formatNumber(emProgress.pct)}%</span>
          </button>
        </div>
      </section>

      {/* ==================== TAB 1: VACCINATION ==================== */}
      {tab === 'vaccination' && (
        <div className="prg-section-stack">
          {/* Profile Selector + Cycle Start Date */}
          <section className="prg-card">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">1. اختر نوع القطيع وتاريخ بداية الدورة</h2>
                <p className="prg-card-desc">يتحدث جدول التحصين والتواريخ الفعلية ونسبة الإنجاز تلقائياً ويُحفظ محلياً في جهازك.</p>
              </div>
              <button
                type="button"
                className="prg-reset-btn no-print"
                onClick={() => resetChecklist('checkedVaccines', 'التحصين')}
              >
                <RotateCcw size={14} />
                <span>تصفير العلامات</span>
              </button>
            </div>

            <div className="prg-profile-grid no-print">
              {VACCINE_PROFILES.map((p) => {
                const active = p.id === saved.selectedProfile;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`prg-profile-card ${active ? 'active' : ''}`}
                    onClick={() => setSaved((prev) => ({ ...prev, selectedProfile: p.id }))}
                  >
                    <div className="prg-profile-top">
                      <span className="prg-profile-badge">{p.badge}</span>
                      <span className="prg-profile-dur">{p.durationLabel}</span>
                    </div>
                    <strong>{p.title}</strong>
                    <span className="prg-profile-summary">{p.summary}</span>
                  </button>
                );
              })}
            </div>

            <div className="prg-toolbar-row">
              <label className="prg-field">
                <span className="prg-field-label">
                  <Calendar size={14} />
                  تاريخ استلام الكتاكيت (اليوم 1):
                </span>
                <input
                  type="date"
                  value={saved.cycleStartDate}
                  onChange={(e) => setSaved((prev) => ({ ...prev, cycleStartDate: e.target.value }))}
                  className="prg-input"
                />
              </label>

              <div className="prg-progress-box">
                <div className="prg-progress-top">
                  <span>تقدم تنفيذ البرنامج</span>
                  <strong>
                    {formatNumber(vacProgress.done)} / {formatNumber(vacProgress.total)} ({formatNumber(vacProgress.pct)}%)
                  </strong>
                </div>
                <div className="prg-progress-track">
                  <div className="prg-progress-fill" style={{ width: `${vacProgress.pct}%` }} />
                </div>
              </div>
            </div>

            <div className="prg-callout-amber">
              <AlertTriangle size={18} />
              <ul>
                {activeProfile.criticalNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Interactive Vaccine Timeline Table/Cards */}
          <section className="prg-card">
            <h2 className="prg-card-title">2. الجدول الزمني الكامل — {activeProfile.title}</h2>
            <div className="prg-vac-list">
              {activeProfile.steps.map((step) => {
                const checked = saved.checkedVaccines.includes(step.id);
                const startDateText = addDaysToIso(saved.cycleStartDate, step.dayMin);
                const endDateText =
                  step.dayMax !== step.dayMin ? addDaysToIso(saved.cycleStartDate, step.dayMax) : '';
                return (
                  <article
                    key={step.id}
                    className={`prg-step-card ${checked ? 'done' : ''} ${step.optional ? 'optional' : ''}`}
                  >
                    <label className="prg-step-check no-print" aria-label={`تم تنفيذ ${step.disease}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCheck('checkedVaccines', step.id)}
                      />
                      <span className="prg-check-visual">
                        <CheckCircle2 size={20} />
                      </span>
                    </label>

                    <div className="prg-step-body">
                      <div className="prg-step-head">
                        <div className="prg-step-badges">
                          <span className="prg-age-badge">{step.ageLabel}</span>
                          {startDateText && (
                            <span className="prg-date-badge">
                              <Calendar size={12} />
                              {endDateText ? `${startDateText} – ${endDateText}` : startDateText}
                            </span>
                          )}
                          <span className={`prg-type-badge type-${step.vaccineType}`}>
                            {step.vaccineTypeLabel}
                          </span>
                          {step.optional && <span className="prg-opt-badge">اختياري / حسب المنطقة</span>}
                        </div>
                        <SourceChip source={step.source} />
                      </div>

                      <h3 className="prg-step-title">{step.disease}</h3>

                      <div className="prg-meta-grid">
                        <div>
                          <span className="prg-meta-label">العترة / التركيب</span>
                          <strong>{step.strain}</strong>
                        </div>
                        <div>
                          <span className="prg-meta-label">طريقة الإعطاء</span>
                          <strong>{step.route}</strong>
                        </div>
                        <div>
                          <span className="prg-meta-label">الهدف المناعي</span>
                          <span>{step.goal}</span>
                        </div>
                        <div>
                          <span className="prg-meta-label">أمثلة تجارية بالموقع</span>
                          <span>{step.tradeExamples.join(' • ')}</span>
                        </div>
                      </div>

                      {step.notes && <p className="prg-step-note">{step.notes}</p>}
                      {step.warning && (
                        <p className="prg-step-warning">
                          <AlertTriangle size={14} />
                          <span>{step.warning}</span>
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {activeProfile.maintenance && (
              <div className="prg-sub-panel">
                <h3 className="prg-sub-title">{activeProfile.maintenance.title}</h3>
                <div className="prg-table-wrap">
                  <table className="prg-table">
                    <thead>
                      <tr>
                        <th>التوقيت</th>
                        <th>الإجراء / اللقاح</th>
                        <th>الطريقة</th>
                        <th>الهدف</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeProfile.maintenance.items.map((it, idx) => (
                        <tr key={idx}>
                          <td><strong>{it.period}</strong></td>
                          <td>{it.action}</td>
                          <td>{it.route}</td>
                          <td>{it.goal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Vaccination Prep Calculator */}
          <section className="prg-card">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">
                  <Calculator size={19} />
                  <span>3. حاسبة تحضير محلول اللقاح والكميات</span>
                </h2>
                <p className="prg-card-desc">تحسب كمية الماء ومثبت الحليب خالي الدسم ومدة التعطيش وعدد العبوات والإبر من معادلات الدليل العملي.</p>
              </div>
            </div>

            <div className="prg-calc-inputs">
              <label className="prg-field">
                <span className="prg-field-label">عدد طيور القطيع:</span>
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={flockSize}
                  onChange={(e) => setFlockSize(Number(e.target.value))}
                  className="prg-input"
                />
              </label>

              <label className="prg-field">
                <span className="prg-field-label">طريقة التحصين:</span>
                <select
                  value={vacMethod}
                  onChange={(e) => setVacMethod(e.target.value as typeof vacMethod)}
                  className="prg-input"
                >
                  <option value="water">ماء الشرب</option>
                  <option value="spray_hatchery">الرش الخشن بالفقاسة (عمر يوم)</option>
                  <option value="spray_farm">الرش الخشن بالمزرعة (2–4 أسابيع+)</option>
                  <option value="eyedrop">التقطير بالعين</option>
                  <option value="injection">الحقن (زيتي / حي تحت الجلد أو العضل)</option>
                </select>
              </label>

              <label className="prg-field">
                <span className="prg-field-label">الفئة العمرية:</span>
                <select
                  value={vacAgeBucket}
                  onChange={(e) => setVacAgeBucket(e.target.value as typeof vacAgeBucket)}
                  className="prg-input"
                >
                  <option value="w1_2">كتاكيت (1 – 14 يوماً)</option>
                  <option value="w3_4">نامي (15 – 30 يوماً)</option>
                  <option value="adult">بالغ / بياض / أمهات</option>
                </select>
              </label>

              <label className="prg-field">
                <span className="prg-field-label">حالة الطقس:</span>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value as typeof season)}
                  className="prg-input"
                >
                  <option value="summer">صيف / حار</option>
                  <option value="winter">شتاء / بارد</option>
                </select>
              </label>
            </div>

            <div className="prg-calc-results">
              <div className="prg-res-box primary">
                <span className="prg-res-label">حجم الماء / المذيب / اللقاح المطلوب</span>
                <strong>{vacCalcResult.waterLabel}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">مثبت اللقاح / التجهيز</span>
                <strong>{vacCalcResult.stabilizerLabel}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">التوقيت والتعطيش</span>
                <strong>{vacCalcResult.timingLabel}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">عدد العبوات والإبر</span>
                <strong>{vacCalcResult.vialsLabel}</strong>
              </div>
              <div className="prg-res-box span-2">
                <span className="prg-res-label">فحص الجودة بعد التطبيق (Audit)</span>
                <strong>{vacCalcResult.extraLabel}</strong>
              </div>
            </div>
          </section>

          {/* 4 Application Methods */}
          <section className="prg-card">
            <h2 className="prg-card-title">4. الدليل العملي لطرق التحصين الأربع</h2>
            <div className="prg-methods-grid">
              {VACCINE_METHODS.map((m) => (
                <article key={m.id} className="prg-method-card">
                  <div className="prg-step-head">
                    <h3>{m.title}</h3>
                    <SourceChip source={m.source} />
                  </div>
                  <div className="prg-method-stats">
                    <span><strong>الدقة:</strong> {m.accuracy}</span>
                    <span><strong>الإجهاد:</strong> {m.stress}</span>
                    <span><strong>المناعة الموضعية:</strong> {m.localImmunity}</span>
                    <span><strong>المعادلة:</strong> {m.waterRule}</span>
                  </div>
                  <div className="prg-method-block">
                    <h4>خطوات التنفيذ</h4>
                    <ol>
                      {m.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                  <p className="prg-audit-note"><strong>التحقق (Audit):</strong> {m.audit}</p>
                  <div className="prg-pitfalls">
                    <strong>أخطاء تسبب فشل التحصين:</strong>
                    <ul>
                      {m.pitfalls.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Mixing & Compatibility Rules */}
          <section className="prg-card">
            <h2 className="prg-card-title">5. قواعد الخلط والتوافق وفترة السحب</h2>
            <div className="prg-rules-grid">
              {VACCINE_MIXING_RULES.map((r, idx) => (
                <div key={idx} className="prg-rule-card">
                  <ShieldAlert size={17} />
                  <div>
                    <strong>{r.title}</strong>
                    <p>{r.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: DISINFECTION ==================== */}
      {tab === 'disinfection' && (
        <div className="prg-section-stack">
          {/* Interactive 10-step checklist */}
          <section className="prg-card">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">1. خطة التطهير الشامل بين الدورات (10 مراحل إلزامية)</h2>
                <p className="prg-card-desc">رتّبت بالتسلسل الدقيق من كتاب «برنامج التطهير الشامل» ودليل الأمن الحيوي. علّم على كل مرحلة أثناء التنفيذ.</p>
              </div>
              <button
                type="button"
                className="prg-reset-btn no-print"
                onClick={() => resetChecklist('checkedDisinfection', 'التطهير')}
              >
                <RotateCcw size={14} />
                <span>تصفير العلامات</span>
              </button>
            </div>

            <div className="prg-progress-box wide">
              <div className="prg-progress-top">
                <span>نسبة إتمام تجهيز وتطهير العنبر</span>
                <strong>
                  {formatNumber(disProgress.done)} / {formatNumber(disProgress.total)} ({formatNumber(disProgress.pct)}%)
                </strong>
              </div>
              <div className="prg-progress-track">
                <div className="prg-progress-fill" style={{ width: `${disProgress.pct}%` }} />
              </div>
            </div>

            <div className="prg-vac-list">
              {DISINFECTION_STEPS.map((step) => {
                const checked = saved.checkedDisinfection.includes(step.id);
                return (
                  <article key={step.id} className={`prg-step-card ${checked ? 'done' : ''}`}>
                    <label className="prg-step-check no-print" aria-label={`إتمام ${step.title}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCheck('checkedDisinfection', step.id)}
                      />
                      <span className="prg-check-visual">
                        <CheckCircle2 size={20} />
                      </span>
                    </label>

                    <div className="prg-step-body">
                      <div className="prg-step-head">
                        <div className="prg-step-badges">
                          <span className="prg-order-badge">المرحلة {formatNumber(step.order)}</span>
                          <span className="prg-age-badge">{step.phase}</span>
                          <span className="prg-date-badge">
                            <Clock size={12} />
                            {step.timing}
                          </span>
                        </div>
                        <SourceChip source={step.source} />
                      </div>

                      <h3 className="prg-step-title">{step.title}</h3>
                      <ul className="prg-detail-list">
                        {step.details.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                      <div className="prg-products-row">
                        <span className="prg-meta-label">المواد المقترحة:</span>
                        <span>{step.recommendedProducts.join(' • ')}</span>
                      </div>
                      {step.criticalWarning && (
                        <p className="prg-step-warning">
                          <AlertTriangle size={14} />
                          <span>{step.criticalWarning}</span>
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Disinfectant Dilution Calculator */}
          <section className="prg-card">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">
                  <Calculator size={19} />
                  <span>2. حاسبة كميات المطهرات والمنظفات والمبيدات (25 منتجاً)</span>
                </h2>
                <p className="prg-card-desc">أدخل أبعاد عنبرك وسعة خزان المياه لتحصل على الكمية المحسوبة بدقة من نسب التخفيف المذكورة في المرجع.</p>
              </div>
            </div>

            <div className="prg-calc-inputs">
              <label className="prg-field span-2-md">
                <span className="prg-field-label">اختر المادة / المطهر:</span>
                <select
                  value={selectedDisinfectantId}
                  onChange={(e) => setSelectedDisinfectantId(e.target.value as DisinfectantCalcType)}
                  className="prg-input"
                >
                  {DISINFECTANT_PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.category}] {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="prg-field">
                <span className="prg-field-label">مساحة العنبر (م²):</span>
                <input
                  type="number"
                  min={10}
                  step={50}
                  value={barnArea}
                  onChange={(e) => setBarnArea(Number(e.target.value))}
                  className="prg-input"
                />
              </label>

              <label className="prg-field">
                <span className="prg-field-label">الارتفاع (م) — للتبخير:</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  step={0.2}
                  value={barnHeight}
                  onChange={(e) => setBarnHeight(Number(e.target.value))}
                  className="prg-input"
                />
              </label>

              <label className="prg-field">
                <span className="prg-field-label">سعة الخزان / المغطس (لتر):</span>
                <input
                  type="number"
                  min={20}
                  step={50}
                  value={tankLiters}
                  onChange={(e) => setTankLiters(Number(e.target.value))}
                  className="prg-input"
                />
              </label>
            </div>

            <div className="prg-calc-results">
              <div className="prg-res-box primary">
                <span className="prg-res-label">كمية المادة المطلوبة</span>
                <strong>{disinfectantCalcResult.productAmount}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">كمية الماء المطلوبة</span>
                <strong>{disinfectantCalcResult.waterAmount}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">نسبة التخفيف المرجعية</span>
                <strong>{selectedProduct.dilutionLabel}</strong>
              </div>
              <div className="prg-res-box">
                <span className="prg-res-label">المادة الفعالة والمستهدف</span>
                <span>{selectedProduct.active} — {selectedProduct.target}</span>
              </div>
            </div>

            {disinfectantCalcResult.extra && (
              <p className="prg-step-note" style={{ marginTop: 12 }}>
                {disinfectantCalcResult.extra}
              </p>
            )}
            {selectedProduct.warning && (
              <p className="prg-step-warning" style={{ marginTop: 10 }}>
                <AlertTriangle size={14} />
                <span>{selectedProduct.warning}</span>
              </p>
            )}
          </section>

          {/* Complete Disinfectants Reference Table */}
          <section className="prg-card">
            <h2 className="prg-card-title">3. جدول مرجعي سريع لجميع المطهرات والمنظفات والمبيدات</h2>
            <div className="prg-table-wrap">
              <table className="prg-table">
                <thead>
                  <tr>
                    <th>الفئة</th>
                    <th>المنتج</th>
                    <th>معدل التخفيف المرجعي</th>
                    <th>الاستخدام الرئيسي</th>
                  </tr>
                </thead>
                <tbody>
                  {DISINFECTANT_PRODUCTS.map((p) => (
                    <tr key={p.id}>
                      <td><span className="prg-age-badge">{p.category}</span></td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.dilutionLabel}</td>
                      <td>{p.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Chemical Incompatibilities */}
          <section className="prg-card">
            <h2 className="prg-card-title">4. محظورات التفاعل الكيميائي بين المطهرات</h2>
            <div className="prg-rules-grid">
              {DISINFECTION_INCOMPATIBILITIES.map((item, i) => (
                <div key={i} className="prg-rule-card danger">
                  <XCircle size={17} />
                  <div>
                    <strong>{item.rule}</strong>
                    <p>{item.effect}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: EMERGENCY ==================== */}
      {tab === 'emergency' && (
        <div className="prg-section-stack">
          {/* First 6 Hours Checklist */}
          <section className="prg-card prg-card-alert">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">
                  <Siren size={20} />
                  <span>1. خطة الاستجابة السريعة — أول 6 ساعات عند أي نفوق مفاجئ</span>
                </h2>
                <p className="prg-card-desc">اتبع هذه الخطوات الست بالترتيب فور ملاحظة قفزة في النفوق أو هبوط حاد في العلف والماء.</p>
              </div>
              <button
                type="button"
                className="prg-reset-btn no-print"
                onClick={() => resetChecklist('checkedEmergency', 'الطوارئ')}
              >
                <RotateCcw size={14} />
                <span>تصفير العلامات</span>
              </button>
            </div>

            <div className="prg-progress-box wide">
              <div className="prg-progress-top">
                <span>إتمام إجراءات الاحتواء الأولي</span>
                <strong>
                  {formatNumber(emProgress.done)} / {formatNumber(emProgress.total)} ({formatNumber(emProgress.pct)}%)
                </strong>
              </div>
              <div className="prg-progress-track">
                <div className="prg-progress-fill danger" style={{ width: `${emProgress.pct}%` }} />
              </div>
            </div>

            <div className="prg-vac-list">
              {EMERGENCY_FIRST_6_HOURS.map((step) => {
                const checked = saved.checkedEmergency.includes(step.id);
                return (
                  <article
                    key={step.id}
                    className={`prg-step-card ${checked ? 'done' : ''} ${step.critical ? 'critical-border' : ''}`}
                  >
                    <label className="prg-step-check no-print" aria-label={`إتمام ${step.title}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCheck('checkedEmergency', step.id)}
                      />
                      <span className="prg-check-visual">
                        <CheckCircle2 size={20} />
                      </span>
                    </label>
                    <div className="prg-step-body">
                      <div className="prg-step-badges">
                        <span className="prg-order-badge danger">خطوة {formatNumber(step.order)}</span>
                        <span className="prg-date-badge">
                          <Clock size={12} />
                          {step.window}
                        </span>
                      </div>
                      <h3 className="prg-step-title">{step.title}</h3>
                      <ul className="prg-detail-list">
                        {step.actions.map((a, idx) => (
                          <li key={idx}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Disease-Specific Emergency Protocol Selector */}
          <section className="prg-card">
            <h2 className="prg-card-title">
              <Flame size={19} />
              <span>2. بروتوكولات الطوارئ التفصيلية لكل مرض مفاجئ (10 سيناريوهات)</span>
            </h2>

            <div className="prg-scenario-pills no-print">
              {EMERGENCY_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`prg-scenario-btn urgency-${sc.urgency} ${sc.id === selectedScenarioId ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedScenarioId(sc.id);
                    setActiveTermId(null);
                  }}
                >
                  <span>{sc.disease}</span>
                </button>
              ))}
            </div>

            <div className={`prg-scenario-panel urgency-${activeScenario.urgency}`}>
              <div className="prg-step-head">
                <div>
                  <div className="prg-step-badges">
                    <span className={`prg-urgency-badge urgency-${activeScenario.urgency}`}>
                      {activeScenario.urgency === 'critical'
                        ? 'طوارئ قصوى'
                        : activeScenario.urgency === 'high'
                        ? 'خطورة مرتفعة'
                        : 'متوسطة'}
                    </span>
                    <span className={`prg-emvac-badge status-${activeScenario.emergencyVacStatus}`}>
                      التحصين الاضطراري: {activeScenario.emergencyVacLabel}
                    </span>
                    {activeScenario.durationNote && (
                      <span className="prg-duration-badge">
                        <Clock size={12} />
                        {activeScenario.durationNote}
                      </span>
                    )}
                  </div>
                  <h3 className="prg-scenario-title">{activeScenario.disease}</h3>
                </div>
                <SourceChip source={activeScenario.source} />
              </div>

              <div className="prg-sub-box flags full">
                <div className="prg-sub-box-head">
                  <h4>
                    <AlertTriangle size={16} />
                    <span>علامات الإنذار الحاسمة</span>
                  </h4>
                  <span className="prg-count-chip">
                    {formatNumber(activeScenario.keyRedFlags.length)} علامات
                  </span>
                </div>
                <ul className="prg-flags-grid">
                  {activeScenario.keyRedFlags.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="prg-sub-box ok full">
                <div className="prg-sub-box-head">
                  <h4>
                    <CheckCircle2 size={16} />
                    <span>البروتوكول الفوري المطلوب (الجرعات والتدخلات التفصيلية)</span>
                  </h4>
                  <span className="prg-count-chip ok">
                    {formatNumber(activeScenario.immediateProtocol.length)} بنود تنفيذية
                  </span>
                </div>
                <ol className="prg-protocol-steps">
                  {activeScenario.immediateProtocol.map((p, i) => (
                    <li key={i} className="prg-protocol-step">
                      <span className="prg-protocol-num">{formatNumber(i + 1)}</span>
                      <span className="prg-protocol-text">{p}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {activeScenario.schedule24h && (
                <div className="prg-sub-panel">
                  <h4 className="prg-sub-title">جدول مياه الشرب اليومي (24 ساعة)</h4>
                  <div className="prg-table-wrap">
                    <table className="prg-table">
                      <thead>
                        <tr>
                          <th>الفترة الزمنية</th>
                          <th>المواد والجرعات المذكورة بالمرجع</th>
                          <th>الهدف العلاجي / الداعم</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeScenario.schedule24h.map((row, idx) => (
                          <tr key={idx}>
                            <td><strong>{row.slot}</strong></td>
                            <td>{row.medication}</td>
                            <td>{row.goal}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {((activeScenario.envAndSupport?.length ?? 0) > 0 ||
                (activeScenario.recoveryAndBiosecurity?.length ?? 0) > 0) && (
                <div
                  className={`prg-scenario-grid ${
                    activeScenario.envAndSupport?.length && activeScenario.recoveryAndBiosecurity?.length
                      ? ''
                      : 'single-col'
                  }`}
                >
                  {activeScenario.envAndSupport && activeScenario.envAndSupport.length > 0 && (
                    <div className="prg-sub-box env">
                      <div className="prg-sub-box-head">
                        <h4>
                          <Droplets size={16} />
                          <span>الدعم البيئي والتغذوي المصاحب</span>
                        </h4>
                      </div>
                      <ul>
                        {activeScenario.envAndSupport.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeScenario.recoveryAndBiosecurity &&
                    activeScenario.recoveryAndBiosecurity.length > 0 && (
                      <div className="prg-sub-box bio">
                        <div className="prg-sub-box-head">
                          <h4>
                            <ShieldCheck size={16} />
                            <span>التطهير وما بعد الأزمة والوقاية المستقبلية</span>
                          </h4>
                        </div>
                        <ul>
                          {activeScenario.recoveryAndBiosecurity.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                </div>
              )}

              <div className="prg-callout-danger">
                <AlertOctagon size={19} />
                <div>
                  <strong>محظورات صارمة في هذه الحالة:</strong>
                  <ul>
                    {activeScenario.forbiddenActions.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="prg-lab-line">
                <FlaskConical size={16} />
                <span><strong>الفحص المخبري للتأكيد 100%:</strong> {activeScenario.labConfirm}</span>
              </div>

              {scenarioTerms.length > 0 && (
                <div className="prg-terms-box no-print">
                  <div className="prg-terms-head">
                    <HelpCircle size={16} />
                    <span>مصطلحات صعبة في هذه الحالة — اضغط على أي مصطلح لشرحه ببساطة:</span>
                  </div>
                  <div className="prg-terms-chips">
                    {scenarioTerms.map((t) => {
                      const active = activeTermId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={`prg-term-chip ${active ? 'active' : ''}`}
                          onClick={() => setActiveTermId(active ? null : t.id)}
                        >
                          {t.term}
                        </button>
                      );
                    })}
                  </div>
                  {activeScenarioTerm && (
                    <div className="prg-term-detail">
                      <strong>{activeScenarioTerm.term}</strong>
                      <p><b>المعنى ببساطة:</b> {activeScenarioTerm.simpleMeaning}</p>
                      <p><b>ليه ده مهم في المزرعة؟</b> {activeScenarioTerm.whyItMatters}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Contraindications Matrix */}
          <section className="prg-card">
            <h2 className="prg-card-title">3. مصفوفة المحظورات القاتلة في حالات الطوارئ</h2>
            <div className="prg-table-wrap">
              <table className="prg-table">
                <thead>
                  <tr>
                    <th>الحالة المرضية</th>
                    <th>الممنوع استخدامه</th>
                    <th>السبب العلمي من المراجع</th>
                  </tr>
                </thead>
                <tbody>
                  {EMERGENCY_CONTRAINDICATIONS.map((c, idx) => (
                    <tr key={idx}>
                      <td><strong>{c.situation}</strong></td>
                      <td className="prg-td-danger">{c.forbidden}</td>
                      <td>{c.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Withdrawal Period Calculator */}
          <section className="prg-card">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">
                  <Clock size={19} />
                  <span>4. حاسبة التحقق من فترة السحب قبل البيع أو الذبح</span>
                </h2>
                <p className="prg-card-desc">
                  المرض واللقاحات المعتادة لا تملك غالباً فترة سحب دوائية، بينما تتبع كل مادة علاجية مدة السحب المكتوبة في نشرة العبوة (اللحم ≠ البيض).
                </p>
              </div>
            </div>

            <div className="prg-calc-inputs">
              <label className="prg-field">
                <span className="prg-field-label">تاريخ آخر جرعة دوائية:</span>
                <input
                  type="date"
                  value={lastDoseDate}
                  onChange={(e) => setLastDoseDate(e.target.value)}
                  className="prg-input"
                />
              </label>

              <label className="prg-field">
                <span className="prg-field-label">فترة السحب بالنشرة (أيام):</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={withdrawalDays}
                  onChange={(e) => setWithdrawalDays(Number(e.target.value))}
                  className="prg-input"
                />
              </label>
            </div>

            {withdrawalInfo ? (
              <div className={`prg-withdrawal-res ${withdrawalInfo.isSafe ? 'safe' : 'wait'}`}>
                {withdrawalInfo.isSafe ? <CheckCircle2 size={22} /> : <AlertTriangle size={22} />}
                <div>
                  <strong>
                    {withdrawalInfo.isSafe
                      ? `مضت فترة السحب (${withdrawalInfo.formatted})`
                      : `متبقٍ ${formatNumber(withdrawalInfo.daysLeft)} يوم — يُمنع التسويق قبل: ${withdrawalInfo.formatted}`}
                  </strong>
                  <p>
                    تحقق دائماً من طريقة العد في نشرة العبوة (Package Insert) وفصْل فترة سحب اللحم عن البيض، خاصة عند تغيير الجرعة أو المدة.
                  </p>
                </div>
              </div>
            ) : (
              <p className="prg-muted-hint">اختر تاريخ آخر جرعة دوائية وعدد أيام السحب لحساب أول يوم آمن للتسويق.</p>
            )}
          </section>

          {/* Plain-Arabic Emergency Glossary */}
          <section className="prg-card" id="emergency-glossary">
            <div className="prg-card-head">
              <div>
                <h2 className="prg-card-title">
                  <HelpCircle size={19} />
                  <span>5. قاموس المصطلحات الصعبة في الطوارئ — شرح مبسّط ({formatNumber(EMERGENCY_GLOSSARY.length)} مصطلحاً)</span>
                </h2>
                <p className="prg-card-desc">
                  أي مصطلح طبي أو بيطري مكتوب في خطة الطوارئ ستجد هنا معناه بلغة سهلة وسبب أهميته عملياً داخل العنبر.
                </p>
              </div>
            </div>

            <div className="prg-glossary-controls no-print">
              <div className="prg-glossary-search">
                <Search size={16} />
                <input
                  type="text"
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                  placeholder="ابحث عن مصطلح (مثال: البرسا، اليورات، التداخل الفيروسي، PCR)..."
                  className="prg-input"
                />
              </div>

              <div className="prg-glossary-cats">
                {(
                  [
                    'الكل',
                    'التحصين والطوارئ',
                    'المناعة والأمراض',
                    'الأدوية والمحظورات',
                    'التشخيص والتحاليل',
                    'العلامات والتشريح',
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`prg-term-chip ${glossaryCategory === cat ? 'active' : ''}`}
                    onClick={() => setGlossaryCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredGlossary.length === 0 ? (
              <p className="prg-muted-hint">لا توجد مصطلحات مطابقة لبحثك. جرّب كلمة أقصر أو اختر تصنيف «الكل».</p>
            ) : (
              <div className="prg-glossary-grid">
                {filteredGlossary.map((item) => (
                  <article key={item.id} className="prg-glossary-card">
                    <div className="prg-glossary-top">
                      <strong>{item.term}</strong>
                      <span className="prg-count-chip">{item.category}</span>
                    </div>
                    <p><b>المعنى ببساطة:</b> {item.simpleMeaning}</p>
                    <p className="prg-glossary-why"><b>ليه ده مهم في المزرعة؟</b> {item.whyItMatters}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
