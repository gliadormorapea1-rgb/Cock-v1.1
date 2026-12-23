// Comprehensive, source-cited Vaccination, Disinfection & Emergency Programs
// All figures, strains, trade names, dilutions, and contraindications come directly
// from the encyclopedia's 51 chapters and 10 reference PDFs.

export type ProgramFlockProfileId = 'broiler_normal' | 'broiler_high' | 'layer_breeder';

export interface SourceRef {
  label: string;
  chapterSlug?: string;
  archiveDocId?: string;
}

export interface VaccineStep {
  id: string;
  dayMin: number;
  dayMax: number;
  ageLabel: string;
  disease: string;
  vaccineType: 'live' | 'killed' | 'vector' | 'complex' | 'combo';
  vaccineTypeLabel: string;
  strain: string;
  tradeExamples: string[];
  route: string;
  goal: string;
  notes?: string;
  warning?: string;
  optional?: boolean;
  source: SourceRef;
}

export interface VaccineProfile {
  id: ProgramFlockProfileId;
  title: string;
  badge: string;
  durationLabel: string;
  summary: string;
  criticalNotes: string[];
  steps: VaccineStep[];
  maintenance?: {
    title: string;
    items: { period: string; action: string; route: string; goal: string }[];
  };
}

export const VACCINE_PROFILES: VaccineProfile[] = [
  {
    id: 'broiler_normal',
    title: 'بداري التسمين — مناطق عادية / منخفضة الخطورة',
    badge: 'تسمين قياسي',
    durationLabel: '35 – 42 يوماً',
    summary:
      'خطة متوازنة تعتمد على اللقاحات الحية الاستثارية عبر الرش الخشن أو التقطير أو ماء الشرب لتأسيس مناعة مخاطية وجهازية دون إجهاد مفرط للطائر، مع إمكانية إضافة جرعة زيتية بالفقاسة اختيارياً عند الحاجة.',
    criticalNotes: [
      'يُحظر إيقاف الكلور أو المطهرات أو المضادات الحيوية عن ماء الشرب بأقل من 48 ساعة قبل التحصين الحي و24 ساعة بعده.',
      'يُعتمد مبدأ الحماية المتقاطعة الموسعة (Protectotype) في الـ IB بدمج عترة كلاسيكية (H120/Ma5) مع عترة متحورة (Var2 أو 4/91).',
      'لا تخلط لقاحين في زجاجة واحدة إلا إذا نصّت نشرة الشركة المصنعة صراحةً على التوافق.',
      'استخدم دائماً الحليب المجفف خالي الدسم (2.5 جم/لتر ماء) أو أقراص التثبيت قبل حل اللقاح الحي بـ 15–20 دقيقة.',
    ],
    steps: [
      {
        id: 'bn-1',
        dayMin: 1,
        dayMax: 1,
        ageLabel: 'اليوم 1 (بالفقاسة)',
        disease: 'النيوكاسل (ND) + التهاب الشعب (IB كلاسيكي)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (عترة ضعيفة)',
        strain: 'Hitchner B1 + H120 أو Ma5 (GI-1)',
        tradeExamples: ['Nobilis ND Hitchner', 'Cevac IB Bird / Nobilis IB Ma5', 'MEVAC HB1 + H120', 'Nobilis Ma5 + Clone 30'],
        route: 'رش خشن بالفقاسة أو تقطير بالعين',
        goal: 'تأسيس مناعة مخاطية فورية في العين (غدة هاردر) والجهاز التنفسي العلوي دون رد فعل حاد.',
        notes: 'يتعامل Hitchner B1 بأمان مع المناعة الأمية دون تضارب حاد.',
        source: { label: 'أرشيف IB والنيوكاسل', archiveDocId: 'infectious-bronchitis-ib' },
      },
      {
        id: 'bn-2',
        dayMin: 1,
        dayMax: 1,
        ageLabel: 'اليوم 1 (اختياري بالمناطق التي بها H5)',
        disease: 'إنفلونزا الطيور (H5) / أو الجمبورو (Vector)',
        vaccineType: 'vector',
        vaccineTypeLabel: 'لقاح ناقل (Vector) اختياري',
        strain: 'rHVT-H5 أو Vector IBD / Immune Complex',
        tradeExamples: ['rHVT-H5', 'لقاحات Vector / Immune Complex (Winterfield 2512)'],
        route: 'حقن تحت الجلد (0.2 – 0.25 مل) بالفقاسة',
        goal: 'حماية مبكرة طويلة الأمد لا تتأثر بالمناعة الأمية (MDA) عند توفرها في برنامج الفقاسة.',
        optional: true,
        source: { label: 'فصل اللقاحات والمناعة', chapterSlug: 'vaccines-immunity-withdrawal' },
      },
      {
        id: 'bn-3',
        dayMin: 7,
        dayMax: 10,
        ageLabel: 'اليوم 7 – 10',
        disease: 'النيوكاسل (ND) — تنشيطية أولى',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (عترة متوسطة/مستنسخة)',
        strain: 'Clone 30 أو Avinew (VG/GA)',
        tradeExamples: ['Nobilis ND Clone 30', 'Avinew', 'Cevac New L'],
        route: 'تقطير بالعين (الأفضل) أو ماء الشرب',
        goal: 'تنشيط المناعة الموضعية التنفسية والهضمية؛ يُفضّل Avinew إذا وُجد أي تحسس تنفسي أو إجهاد حراري.',
        notes: 'Avinew يتكاثر أساساً بالأمعاء فلا يسبب حشرجة تنفسية.',
        source: { label: 'أرشيف مرض النيوكاسل', archiveDocId: 'newcastle-disease-nd' },
      },
      {
        id: 'bn-4',
        dayMin: 10,
        dayMax: 14,
        ageLabel: 'اليوم 10 – 14',
        disease: 'التهاب الشعب (IB متحور — Protectotype)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (عترة متحورة)',
        strain: 'Var2 (EGY/VAR-2 / GI-23) أو 4/91 (793B / GI-13)',
        tradeExamples: ['MEVAC IB Var2', 'Cevac IB Var2 / IB208', 'Nobilis IB 4-91', 'Cevac CR88'],
        route: 'رش خشن أو ماء الشرب أو تقطير بالعين',
        goal: 'توسيع المظلة المناعية ضد العترات الكلوية والمتحورة المنتشرة حقلياً (حماية متقاطعة تتجاوز 85% حسب المصدر).',
        notes: 'اختر Var2 عند شيوع العترات الكلوية المصرية، أو 4/91 / CR88 لتوسيع الحماية المتقاطعة.',
        source: { label: 'أرشيف IB (جدول Protectotype)', archiveDocId: 'infectious-bronchitis-ib' },
      },
      {
        id: 'bn-5',
        dayMin: 10,
        dayMax: 14,
        ageLabel: 'اليوم 10 – 14',
        disease: 'الجمبورو (IBD)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (عترة متوسطة)',
        strain: 'Intermediate: D78 / Bursa-Vac / Bursine-2',
        tradeExamples: ['Nobilis Gumboro D78', 'Bursine-2', 'Cevac Gumbo L', 'Jovac IBD D78', 'Bursa-Vac'],
        route: 'ماء الشرب (بعد إيقاف الكلور 48 ساعة)',
        goal: 'بناء حماية آمنة لغدة فابريشيوس دون التسبب في ضمور شديد أو كبت مناعي.',
        warning: 'يتحدد اليوم الأدق بناءً على مستوى المناعة الأمية (ELISA) إن وُجد.',
        source: { label: 'أرشيف مرض الجمبورو', archiveDocId: 'gumboro-ibd' },
      },
      {
        id: 'bn-6',
        dayMin: 18,
        dayMax: 20,
        ageLabel: 'اليوم 18 – 20',
        disease: 'النيوكاسل (ND) — تنشيطية ثانية',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف',
        strain: 'Avinew أو Clone 30 (أو LaSota فقط إن خلا القطيع تماماً من الحشرجة)',
        tradeExamples: ['Avinew', 'Nobilis ND Clone 30', 'Cevac New L / LaSota'],
        route: 'ماء الشرب (مع 2.5 جم حليب خالي الدسم / لتر)',
        goal: 'تعزيز المناعة لحماية النصف الثاني من دورة التسمين حتى التسويق.',
        warning: 'افحص القصبة والصوت التنفسي قبل LaSota؛ إذا وُجدت أي خشخرة استبدلها فوراً بـ Avinew.',
        source: { label: 'أرشيف مرض النيوكاسل', archiveDocId: 'newcastle-disease-nd' },
      },
    ],
  },
  {
    id: 'broiler_high',
    title: 'بداري التسمين — مناطق موبوءة / شديدة الخطورة',
    badge: 'حماية قصوى',
    durationLabel: '35 – 42 يوماً',
    summary:
      'برنامج مكثّف للمزارع التي شهدت إصابات سابقة أو تقع بجوار بؤر وبائية للنيوكاسل الضاري أو IB الكلوي أو الجمبورو الضاري (vvIBD) أو إنفلونزا الطيور، ويدمج اللقاحات الحية مع الزيتية الميتة.',
    criticalNotes: [
      'أخرج اللقاح الزيتي من الثلاجة قبل الحقن بـ 4–6 ساعات ليصل لدرجة حرارة الغرفة (20–25°م / حتى 25–30°م حسب المصدر) ورجّه جيداً لتفادي الخراريج.',
      'غيّر سنون الحقن كل 500–1000 طائر واستخدم إبر قصيرة للكتاكيت (20–22G طول 1/4–3/8 بوصة).',
      'لا تستخدم عترة الجمبورو الحارة (228E) إلا في مناطق التفشي الشديد وعلى قطيع سليم تماماً من المشاكل التنفسية والمعوية.',
      'بعد جرعة 228E قدّم رافع مناعة (فيتامين E + سيلينيوم) وموسع شعب/مضاد إجهاد لمدة 24 ساعة.',
    ],
    steps: [
      {
        id: 'bh-1',
        dayMin: 1,
        dayMax: 1,
        ageLabel: 'اليوم 1 (الفقاسة / الاستقبال)',
        disease: 'النيوكاسل (ND) + IB كلاسيكي (+ زيتي ميت أو rHVT)',
        vaccineType: 'combo',
        vaccineTypeLabel: 'حي مضعّف + زيتي ميت / ناقل',
        strain: 'Hitchner B1 + Ma5/H120 (+ Killed ND أو rHVT-H5/IBD)',
        tradeExamples: ['Nobilis IB Ma5 + ND B1', 'Volvac ND / Nobilis ND Killed', 'MEVAC IB H120', 'rHVT-H5'],
        route: 'رش خشن أو تقطير بالعين (للحي) + حقن 0.2 مل تحت الجلد (للزيتي/الناقل)',
        goal: 'حماية مبكرة مزدوجة: مناعة مخاطية موضعية فورية + مناعة دموية طويلة الأمد طوال الدورة.',
        source: { label: 'أرشيف النيوكاسل ص 30', archiveDocId: 'newcastle-disease-nd' },
      },
      {
        id: 'bh-2',
        dayMin: 7,
        dayMax: 10,
        ageLabel: 'اليوم 7 – 10',
        disease: 'النيوكاسل (ND) + خيار لقاح زيتي ميت مركب',
        vaccineType: 'combo',
        vaccineTypeLabel: 'حي مضعّف (+ ميت زيتي مركب حسب الخطر)',
        strain: 'Clone 30 أو B1 (+ Killed ND + IB + IB Var2 أو H9N2/H5)',
        tradeExamples: ['Nobilis ND Clone 30', 'Mevac ND + IB + IB Var2', 'MEVAC MULTI IB+H9+ND', 'Cevac ND IB K'],
        route: 'تقطير بالعين (للحي) + حقن تحت الجلد بالرقبة أو العضل حسب النشرة (للزيتي)',
        goal: 'تأسيس سد مناعي دموي ومخاطي متزامن ضد النيوكاسل والـ IB المتحور وإنفلونزا H9/H5 في المناطق الموبوءة.',
        warning: 'احقن الطيور السليمة فقط ودفئ اللقاح الزيتي قبل الاستخدام بـ 4–6 ساعات.',
        source: { label: 'أرشيف IB والإنفلونزا', archiveDocId: 'avian-influenza-salmonella' },
      },
      {
        id: 'bh-3',
        dayMin: 10,
        dayMax: 12,
        ageLabel: 'اليوم 10 – 12',
        disease: 'الجمبورو (IBD) — الجرعة الأولى (التهيئة)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (معتدل)',
        strain: 'D78 / Bursa-Vac / Bursine-2',
        tradeExamples: ['Nobilis Gumboro D78', 'Bursine-2', 'Bursa-Vac'],
        route: 'ماء الشرب (مع 2.5 جم حليب خالي الدسم / لتر)',
        goal: 'حماية مبكرة وآمنة للكتاكيت ذات المناعة الأمية المنخفضة ضمن برنامج الدمج المزدوج (D78 ثم 228E).',
        source: { label: 'أرشيف الجمبورو ص 23', archiveDocId: 'gumboro-ibd' },
      },
      {
        id: 'bh-4',
        dayMin: 10,
        dayMax: 14,
        ageLabel: 'اليوم 10 – 14',
        disease: 'التهاب الشعب الهوائية (IB متحور كلوي/QX)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (متحور)',
        strain: 'Var2 (GI-23) أو 4/91 (GI-13) أو QX (GI-19)',
        tradeExamples: ['MEVAC IB Var2', 'Cevac IB Var2', 'Nobilis IB 4-91', 'Nobilis IB QX / Cevac IB QX'],
        route: 'رش خشن أو تقطير بالعين أو ماء الشرب',
        goal: 'إغلاق الفجوة المناعية ضد العترات الكلوية وعترات QX المسببة لتضخم الكلى ونفوق مرتفع.',
        source: { label: 'أرشيف IB ص 18–19', archiveDocId: 'infectious-bronchitis-ib' },
      },
      {
        id: 'bh-5',
        dayMin: 14,
        dayMax: 18,
        ageLabel: 'اليوم 14 – 18',
        disease: 'الجمبورو (IBD) — الجرعة الثانية (للمناطق الموبوءة)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (حار / Intermediate Plus)',
        strain: '228E / IBD L',
        tradeExamples: ['Nobilis Gumboro 228E', 'Cevac IBD L'],
        route: 'ماء الشرب',
        goal: 'كسر المناعات الأمية المرتفعة المتبقية ومواجهة العترات الحقلية شديدة الضراوة (vvIBD).',
        warning: 'يُشترط سلامة القطيع تنفسياً ومعوياً؛ أعطِ فيتامين E + سيلينيوم ومضاد إجهاد لمدة 24 ساعة بعده.',
        source: { label: 'أرشيف الجمبورو ص 20–24', archiveDocId: 'gumboro-ibd' },
      },
      {
        id: 'bh-6',
        dayMin: 18,
        dayMax: 20,
        ageLabel: 'اليوم 18 – 20',
        disease: 'النيوكاسل (ND) — الجرعة الحرجة',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (متوسط / قوي)',
        strain: 'LaSota (فقط عند سلامة القصبة الهوائية) أو Clone 30 / Avinew',
        tradeExamples: ['LaSota', 'Nobilis ND Clone 30', 'Avinew', 'Cevac New L'],
        route: 'ماء الشرب أو رش خشن',
        goal: 'بناء أقوى جدار مناعي في نهاية الدورة ضد النيوكاسل الضاري.',
        warning: 'يُحظر إعطاء LaSota إذا كانت هناك حشرجة أو ميكوبلازما/إيكولاي نشطة؛ استبدلها بـ Avinew.',
        source: { label: 'أرشيف النيوكاسل ص 27–30', archiveDocId: 'newcastle-disease-nd' },
      },
      {
        id: 'bh-7',
        dayMin: 21,
        dayMax: 25,
        ageLabel: 'اليوم 21 – 25 (عند الحاجة الوبائية)',
        disease: 'مراقبة سيرولوجية (ELISA / HI) أو تنشيطية اختيارية',
        vaccineType: 'live',
        vaccineTypeLabel: 'متابعة مناعية / تنشيطية',
        strain: 'سحب عينات دم (HI لـ ND وAI / ELISA لـ IBD وIB)',
        tradeExamples: ['اختبار HI (المستوى الحامي لـ ND غالباً ≥ 2⁶ / 64 أو أعلى)'],
        route: 'مختبر مرجعي / متابعة بيطرية',
        goal: 'قياس نجاح التحصين وتجانس القطيع (CV%) واكتشاف أي قفزة غير متوقعة في الأجسام المضادة.',
        optional: true,
        source: { label: 'مقدمة التشخيص ص 12–13', archiveDocId: 'poultry-intro-diagnostics' },
      },
    ],
  },
  {
    id: 'layer_breeder',
    title: 'الدجاج البياض والأمهات والبلدي',
    badge: 'تربية + إنتاج',
    durationLabel: 'دورة طويلة (60 – 80 أسبوعاً)',
    summary:
      'استراتيجية مناعية مزدوجة تحمي قناة البيض والمبيض منذ أول أسبوعين (لمنع الدجاج الصامت)، وتمد الأجسام المضادة الدموية (IgY) طوال فترة الإنتاج عبر اللقاحات الزيتية الميتة عند 14–18 أسبوعاً مع برنامج صيانة كل 6–8 أسابيع.',
    criticalNotes: [
      'اللقاح الحي يبني مناعة مخاطية موضعية (sIgA)، بينما اللقاح الزيتي الميت قبل التبويض (14–18 أسبوعاً) هو الدرع الأساسي الوحيد لحماية المبيض وقناة البيض.',
      'يُمنع حقن اللقاح الزيتي للطيور المريضة أو الهزيلة؛ أعطِ فيتامين AD3E قبل الحقن بـ 48 ساعة وبعده.',
      'للأمهات تحديداً: تُضاف تحصينات حماية الأجيال القادمة من الانتقال الرأسي (الأدينو IBH 4/8، الريو، الأنيميا CAV، والجمبورو الميت).',
      'أنهِ لقاحات AE (التهاب الدماغ والنخاع) وجدري الطيور قبل بداية وضع البيض بمدة كافية.',
    ],
    steps: [
      {
        id: 'lb-1',
        dayMin: 1,
        dayMax: 1,
        ageLabel: 'اليوم 1 (بالفقاسة)',
        disease: 'مرض الماريك (Marek’s Disease)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف (فقاسة)',
        strain: 'HVT (Serotype 3) أو Rispens (CVI988) أو ثنائي/ثلاثي',
        tradeExamples: ['HVT', 'SB-1', 'CVI988 / Rispens', 'HVT + SB-1 + Rispens'],
        route: 'حقن تحت الجلد (0.2 – 0.25 مل) أو داخل البيضة (In-ovo)',
        goal: 'حماية من الأورام والشلل طوال عمر القطيع (يحمي من المرض لكنه لا يمنع دخول الفيروس كلياً).',
        source: { label: 'فصل مرض الماريك', chapterSlug: 'mareks-disease' },
      },
      {
        id: 'lb-2',
        dayMin: 1,
        dayMax: 1,
        ageLabel: 'اليوم 1 (بالفقاسة)',
        disease: 'الوقاية المبكرة لقناة البيض — IB + ND',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف',
        strain: 'Ma5 / H120 + (Var2 أو QX) + Hitchner B1',
        tradeExamples: ['Nobilis IB Ma5', 'MEVAC IB H120', 'Nobilis IB QX', 'Nobilis ND Hitchner'],
        route: 'رش خشن بالفقاسة أو تقطير بالعين',
        goal: 'منع ظاهرة «الدجاج البياض الصامت / الكاذب» (Cystic Oviduct) عند التعرض لـ IB بأقل من أسبوعين.',
        source: { label: 'أرشيف IB ص 22', archiveDocId: 'infectious-bronchitis-ib' },
      },
      {
        id: 'lb-3',
        dayMin: 7,
        dayMax: 10,
        ageLabel: 'اليوم 7 – 10',
        disease: 'النيوكاسل (ND) — تأسيسية',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف',
        strain: 'Clone 30 أو Hitchner B1',
        tradeExamples: ['Nobilis ND Clone 30', 'Cevac ND'],
        route: 'تقطير بالعين (الأفضل) أو ماء الشرب',
        goal: 'تأسيس المناعة التنفسية الأولى وتحفيز الأغشية المخاطية.',
        source: { label: 'أرشيف النيوكاسل ص 32', archiveDocId: 'newcastle-disease-nd' },
      },
      {
        id: 'lb-4',
        dayMin: 12,
        dayMax: 14,
        ageLabel: 'اليوم 12 – 14',
        disease: 'IB متحور + الجمبورو (IBD)',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف',
        strain: 'IB (Var2 أو 4/91) + IBD (D78 / Bursine-2)',
        tradeExamples: ['MEVAC IB Var2', 'Nobilis IB 4-91', 'Nobilis Gumboro D78', 'Bursine-2'],
        route: 'رش/تقطير للـ IB | ماء الشرب للـ IBD',
        goal: 'إغلاق الأغشية المخاطية أمام فيروس الحقل وحماية غدة البرسا.',
        source: { label: 'أرشيف IB ص 22 والجمبورو', archiveDocId: 'gumboro-ibd' },
      },
      {
        id: 'lb-5',
        dayMin: 20,
        dayMax: 22,
        ageLabel: 'اليوم 20 – 22',
        disease: 'النيوكاسل (ND) — تنشيطية ثانية',
        vaccineType: 'live',
        vaccineTypeLabel: 'حي مضعّف',
        strain: 'LaSota أو Avinew',
        tradeExamples: ['Avinew', 'Cevac New L / LaSota'],
        route: 'ماء الشرب',
        goal: 'تغطية مرحلة الحضانة المبكرة وتعزيز الحماية الموضعية.',
        source: { label: 'أرشيف النيوكاسل ص 32', archiveDocId: 'newcastle-disease-nd' },
      },
      {
        id: 'lb-6',
        dayMin: 21,
        dayMax: 84,
        ageLabel: 'الأسبوع 3 – 12 (كل 3–4 أسابيع)',
        disease: 'تغطية IB المتبادلة + الميكوبلازما (الأسبوع 8) + ILT/AE/الجدري',
        vaccineType: 'combo',
        vaccineTypeLabel: 'برامج حية متتابعة',
        strain: 'IB (Mass/4-91/Var2 بالتبادل) | MG حي (أسبوع 8: F-strain/ts-11) | ILT (TCO/CEO/HVT-ILT) | AE + Fowl Pox',
        tradeExamples: ['Nobilis IB 4-91 / Var2', 'MG F-strain / ts-11', 'ILT (تقطير بالعين المفضل)', 'AE + الجدري قبل التبويض'],
        route: 'تقطير بالعين (ILT الأفضل) | رش/ماء شرب (IB/MG) | حسب النشرة (AE/Pox)',
        goal: 'إدامة المناعة المخاطية (sIgA)، وتهيئة الطائر للجرعة الزيتية، وتغطية الأمراض التناسلية قبل الإنتاج.',
        notes: 'تجنّب استخدام مضادات تؤثر على MG عند إعطاء لقاح MG الحي.',
        source: { label: 'أرشيف الميكوبلازما ص 82 وفصل AE', archiveDocId: 'ecoli-mycoplasma' },
      },
      {
        id: 'lb-7',
        dayMin: 49,
        dayMax: 56,
        ageLabel: 'الأسبوع 7 – 8',
        disease: 'النيوكاسل (ND) — زيتي + حي (+ الأدينو 4/8 للأمهات)',
        vaccineType: 'killed',
        vaccineTypeLabel: 'زيتي ميت + حي',
        strain: 'Killed ND (+ حي LaSota) | وللأمهات: IBH/HPS 4 & 8',
        tradeExamples: ['Volvac ND / Nobilis ND Killed', 'ibh 4/8 Killed / hepatitis 4/8 (Avimex)'],
        route: 'حقن 0.5 مل في العضل أو تحت الجلد (للميت) + ماء شرب (للحي)',
        goal: 'بناء مناعة سيادية مبكرة، وحماية الأمهات من انتقال فيروس الأدينو رأسياً للكتاكيت.',
        source: { label: 'أرشيف الأدينو ص 6 والنيوكاسل ص 32', archiveDocId: 'avian-adenovirus' },
      },
      {
        id: 'lb-8',
        dayMin: 70,
        dayMax: 112,
        ageLabel: 'قبل الإنتاج (حسب توصية الأمهات)',
        disease: 'فقر الدم المعدي (CAV) + الريو (Avian Reovirus) — للأمهات',
        vaccineType: 'combo',
        vaccineTypeLabel: 'حي / ميت للأمهات قبل التبويض',
        strain: 'CAV حي مضعّف (للأمهات) + Avian Reovirus (جرعتين)',
        tradeExamples: ['NOBILIS CAV P4', 'CIRCOMUNE (CAV)', 'لقاحات الريو للأمهات'],
        route: 'حسب نشرة المنتج (قبل بداية الإنتاج)',
        goal: 'نقل مناعة أمومية قوية تمنع الانتقال الرأسي للتقزم (الهليكوبتر) وفقر الدم المعدي للنسل.',
        optional: true,
        source: { label: 'أرشيف CAV والريو ص 3 و5', archiveDocId: 'cav-reovirus' },
      },
      {
        id: 'lb-9',
        dayMin: 98,
        dayMax: 126,
        ageLabel: 'الأسبوع 14 – 18 (أهم تحصينة قبل وضع البيض)',
        disease: 'اللقاحات الزيتية الميتة متعددة التكافؤ (ND + IB + EDS + IBD + AI + MG)',
        vaccineType: 'killed',
        vaccineTypeLabel: 'زيتي ميت (إجباري للبياض والأمهات)',
        strain: 'ND + IB (Mass/Var2/QX) + EDS-76 | IBD Inac | MG/MS Bacterin (عمر 16 أسبوعاً) | AI H5/H9 | IBH 4/8',
        tradeExamples: ['Gallimune 208', 'Nobilis ND+IB+EDS', 'Nobilis RT+IB+ND', 'Cevac IBD K / Nobilis Gumboro Inac', 'newcastle hepatitis 4/8'],
        route: 'حقن 0.5 مل في العضل (الصدر بزاوية 45°) أو تحت الجلد بالرقبة',
        goal: 'الدرع الأساسي لحماية المبيض وقناة البيض وجودة القشرة وتوفير مناعة أمومية متجانسة لـ 60–80 أسبوعاً.',
        warning: 'أعطِ فيتامين AD3E قبل الحقن بـ 48 ساعة وبعده، ودفئ اللقاح 4–6 ساعات، ولا تحقن الطيور الهزيلة أو المريضة.',
        source: { label: 'أرشيف النيوكاسل ص 32 وIB ص 22–23', archiveDocId: 'infectious-bronchitis-ib' },
      },
    ],
    maintenance: {
      title: 'برنامج الصيانة أثناء فترة الإنتاج (من عمر 20 أسبوعاً فما فوق)',
      items: [
        {
          period: 'كل 6 – 8 أسابيع',
          action: 'لقاح نيوكاسل حي تنشيطي (Avinew / LaSota حسب الحالة الصحية والتنفسية) ± IB حي حسب الضغط الوبائي',
          route: 'ماء الشرب (مع مثبت لقاح)',
          goal: 'صيانة المناعة المخاطية دون إحداث إجهاد يهبط بإنتاج البيض.',
        },
        {
          period: 'بعد 3 – 4 أسابيع من الحقن الزيتي ودورياً',
          action: 'متابعة سيرولوجية (HI لـ ND وAI وEDS | ELISA لـ IB وIBD)',
          route: 'سحب عينات دم عشوائية',
          goal: 'التأكد من ثبات العيارات المناعية وتجانس القطيع (CV%) واكتشاف أي عدوى حقلية مبكراً.',
        },
        {
          period: 'عمر 45 – 50 أسبوعاً (اختياري عند هبوط العيار)',
          action: 'إعادة حقن لقاح زيتي ميت (ND / AI / IB حسب التحليل)',
          route: 'حقن عضلي 0.5 مل',
          goal: 'منع نفاد المناعة المخزنة بالدم في الثلث الأخير من دورة الإنتاج.',
        },
      ],
    },
  },
];

// ---------------------------------------------------------------------------
// Vaccination application methods & failure causes (source: Practical Guide PDF)
// ---------------------------------------------------------------------------

export interface VaccineMethodGuide {
  id: 'water' | 'spray' | 'eyedrop' | 'injection';
  title: string;
  accuracy: string;
  stress: string;
  localImmunity: string;
  waterRule: string;
  timing: string;
  steps: string[];
  audit: string;
  pitfalls: string[];
  source: SourceRef;
}

export const VACCINE_METHODS: VaccineMethodGuide[] = [
  {
    id: 'water',
    title: 'التحصين عبر ماء الشرب (Drinking Water)',
    accuracy: 'متوسطة إلى عالية (تعتمد على شرب كل طائر)',
    stress: 'معدوم تقريباً',
    localImmunity: 'معوية ومباشرة (بقع باير ولوزتي الأعورين)',
    waterRule: 'كمية يشربها القطيع كاملة خلال 1.5 إلى 2 ساعة فقط',
    timing: 'إيقاف الكلور/المطهرات/المضادات 48 ساعة قبل و24 ساعة بعد | تعطيش: 1–2 ساعة صيفاً (حد أقصى 2)، وحتى 4 ساعات شتاءً',
    steps: [
      'غسل وتفريغ خطوط وحلمات الشرب من البيوفيلم قبل التحصين بيوم (بماء نقي دون صابون متبقٍ).',
      'إضافة حليب مجفف خالي الدسم (2.5 جم / لتر = 250 جم / 100 لتر) أو أقراص التثبيت قبل حل اللقاح بـ 15–20 دقيقة.',
      'فك الغطاء المطاطي لعبوة اللقاح تحت سطح الماء داخل دورق بلاستيكي نظيف (2–3 لتر) وشطف العبوة جيداً.',
      'صب المحلول في الخزان الرئيسي وتقليبه بعصا بلاستيكية أو خشبية (تجنب الأدوات المعدنية).',
      'إنزال الخطوط وتصريف الماء القديم الراكد من نهايات الخطوط حتى يظهر ماء اللقاح الملون.',
    ],
    audit: 'فحص الصبغة الزرقاء بعد 30 دقيقة من انتهاء الشرب في 50–100 طائر عشوائي: المستهدف ظهورها على اللسان والحويصلة في أكثر من 95% من الطيور.',
    pitfalls: [
      'وجود كلور أو مطهر أو أحماض بالماء يقتل الفيروس الحي فوراً.',
      'إطالة التعطيش أكثر من ساعتين صيفاً تسبب تدافعاً وكسوراً.',
      'زيادة كمية الماء عن حاجة ساعتين تؤدي لموت الفيروس قبل شربه.',
      'تعرض خزان التحصين لأشعة الشمس المباشرة يرفع الحرارة ويتلف اللقاح.',
    ],
    source: { label: 'الدليل العملي ص 66–69', archiveDocId: 'necropsy-immunity-vaccination-guide' },
  },
  {
    id: 'spray',
    title: 'التحصين بالرش الخشن (Coarse Spray)',
    accuracy: 'عالية',
    stress: 'منخفض',
    localImmunity: 'قوية (العين، غدة هاردر، والمسالك التنفسية)',
    waterRule: 'الفقاسة: 0.5–1 لتر / 1000 طائر | المزرعة (2–4 أسابيع فأكثر): 1–2 لتر / 1000 طائر (ماء مقطر/خالٍ من الكلور)',
    timing: 'إغلاق المراوح والشفاطات أثناء الرش وتركها مغلقة 15–20 دقيقة بعد الانتهاء',
    steps: [
      'خفض الإضاءة وتجميع الطيور بحواجز بلاستيكية مؤقتة لضمان تغطية موحدة.',
      'إضافة مثبت لقاح أو حليب فرز خالي الدسم (2.5 جم/لتر) وتركه 10–15 دقيقة قبل فك اللقاح تحت الماء.',
      'حمل الرشاشة بارتفاع 30–50 سم فوق رؤوس الطيور والتحرك بخطوات ثابتة وحركة قوسية كالمطر الخفيف.',
      'حساب سرعة المشي لتنتهي الكمية مع نهاية العنبر تماماً دون زيادة أو نقص.',
      'إعادة تشغيل الشفاطات تدريجياً بعد 15–20 دقيقة وغسل الرشاشة بماء مقطر نقي فقط (بلا صابون).',
    ],
    audit: 'التحقق من وصول الرذاذ لجميع الطيور وعدم وجود تجمعات مبللة مفرطة أو قطرات دقيقة جداً تهيج الرئة.',
    pitfalls: [
      'تشغيل الشفاطات أثناء الرش يبدّد السحابة خارج العنبر.',
      'بقايا صابون أو مطهر في خزان الرشاشة تقتل الفيروس الحي.',
      'استخدام رذاذ فائق النعومة في الأعمار الصغيرة يزيد رد الفعل التنفسي العميق.',
    ],
    source: { label: 'الدليل العملي ص 55–56', archiveDocId: 'necropsy-immunity-vaccination-guide' },
  },
  {
    id: 'eyedrop',
    title: 'التقطير بالعين (Eye Drop)',
    accuracy: '100% (جرعة كاملة لكل طائر)',
    stress: 'مرتفع (بسبب إمساك كل طائر)',
    localImmunity: 'الأقوى على الإطلاق (غدة هاردر + الجهاز التنفسي العلوي)',
    waterRule: 'مذيب معقم قياسي من الشركة (غالباً 30 مل أو 50 مل / 1000 جرعة) — قطرة 0.03–0.05 مل',
    timing: 'الانتهاء من القطيع كاملاً خلال 1–2 ساعة كحد أقصى من فك اللقاح',
    steps: [
      'حفظ اللقاح والمذيب في سلسلة تبريد (2–8°م) حتى لحظة التحضير.',
      'إذابة البودرة بلطف دون رغوة داخل زجاجة اللقاح ثم إعادتها لزجاجة المذيب وتركيب القطارة القياسية.',
      'خفض الإضاءة وتجميع الطيور بحواجز صغيرة لتفادي الجري والاختناق.',
      'تثبيت الرأس بأفقية إحدى العينين وتقطير قطرة واحدة والانتظار لثوانٍ حتى يرمش الطائر ويبتلعها.',
      'مثالي لـ ILT وND (خاصة الجرعات الأولى والبؤر الوبائية) والـ IB.',
    ],
    audit: 'عند استخدام صبغة غذائية ملونة: فحص 50–100 طائر للتأكد من ظهورها في العين واللسان والحلق.',
    pitfalls: [
      'العجلة وإسقاط الطائر قبل أن يرمش أو يبتلع القطرة.',
      'تدفئة زجاجة المذيب داخل قبضة اليد لفترة طويلة مما يضعف الفيروس الحي.',
      'تجاوز مدة ساعتين بعد الفك.',
    ],
    source: { label: 'الدليل العملي ص 60–62', archiveDocId: 'necropsy-immunity-vaccination-guide' },
  },
  {
    id: 'injection',
    title: 'الحقن تحت الجلد أو بالعضل (SC / IM)',
    accuracy: '100% (جرعة كاملة ومستقرة)',
    stress: 'مرتفع',
    localImmunity: 'مناعة دموية جهازية طويلة الأمد (IgY) بلا رد فعل تنفسي',
    waterRule: 'الكتاكيت يوم 1: 0.2–0.25 مل (SC) | الكبار: 0.3–0.5 مل (SC أو IM) حسب نشرة المستحضر',
    timing: 'تدفئة اللقاح الزيتي 4–6 ساعات في حرارة الغرفة (20–25°م، وحتى 25–30°م بالجو البارد) ورجّه جيداً قبل وأثناء العمل',
    steps: [
      'تحت الجلد (SC): في الثلث الأوسط خلف الرقبة، بسحب الجلد لتكوين جيب وإدخال الإبرة بموازاة الرقبة لتجنب العمود الفقري.',
      'في العضل (IM): عضلة الصدر بزاوية 45° باتجاه الذيل لتجنب اختراق القفص الصدري أو الكبد (يفضل تجنب الفخذ في التسمين لحماية جودة اللحم).',
      'استخدام إبر 20–22G (طول 1/4–3/8 بوصة) للكتاكيت، وإبر 18–19G (طول 1/2 بوصة) للطيور الكبيرة واللقاحات الزيتية.',
      'تغيير الإبرة كل 500–1000 طائر أو فوراً عند انحنائها أو تلوثها.',
      'إعطاء فيتامين AD3E قبل الحقن بـ 48 ساعة وبعده في القطعان البياضة والأمهات.',
    ],
    audit: 'معايرة المحقن الأوتوماتيكي قبل وأثناء العمل ومراقبة عدم وجود بلل بالريش أو نزف أو تورم/خراريج مكان الحقن.',
    pitfalls: [
      'حقن اللقاح الزيتي بارداً يسبب تكتلات وخراريج (Granulomas) وفشل الاستجابة المناعية.',
      'الحقن الخاطئ بأوعية الدم أو عظام الرقبة يؤدي لنفوق فوري.',
      'عدم تغيير الإبر ينقل أمراضاً دموية وبكتيرية (مثل الماريك أو المكورات العنقودية).',
    ],
    source: { label: 'الدليل العملي ص 45–49 وأرشيف الإنفلونزا ص 36', archiveDocId: 'necropsy-immunity-vaccination-guide' },
  },
];

export const VACCINE_MIXING_RULES = [
  {
    title: 'الخلط في نفس العبوة (Mixing) ≠ التزامن (Simultaneous)',
    detail: 'يمكن إعطاء لقاحين في نفس اليوم بطرق وأماكن مختلفة عند اعتماد البرنامج، لكن يُحظر خلط لقاحين في زجاجة واحدة إلا إذا نصت النشرة صراحةً على ذلك.',
  },
  {
    title: 'اللقاح الحي + اللقاح الزيتي الميت',
    detail: 'لا يُخلطان أبداً في عبوة واحدة لاختلاف طبيعة المستحضر وطريقة الإعطاء.',
  },
  {
    title: 'اللقاح الميت من شركتين مختلفتين',
    detail: 'لا يُخلطان لاحتمال عدم توافق المواد المساعدة والمستحلبات.',
  },
  {
    title: 'التطابق الجيني (خاصة إنفلونزا الطيور وIB)',
    detail: 'اختلاف العترة/الـ Clade يقلل الحماية الحقلية بشدة حتى لو ارتفعت قراءة الأجسام المضادة في التحليل.',
  },
  {
    title: 'اللقاح الحي + المطهرات أو المضادات',
    detail: 'إعطاء كلور/مطهر/حمض مع اللقاح الحي يعطّل الفيروس أو البكتيريا اللقاحية فوراً.',
  },
  {
    title: 'المناعة الأمية (MDA) وفترة السحب',
    detail: 'التحصين المبكر جداً مع MDA مرتفعة يعادل اللقاح؛ ومعظم اللقاحات فترة سحبها صفرية لكن يجب دائماً مراجعة نشرة كل مستحضر.',
  },
];

// ---------------------------------------------------------------------------
// Disinfection Program (Source: Disinfection Program PDF 15 pages + Biosecurity PDF)
// ---------------------------------------------------------------------------

export interface DisinfectionStep {
  id: string;
  order: number;
  phase: string;
  title: string;
  timing: string;
  details: string[];
  criticalWarning?: string;
  recommendedProducts: string[];
  source: SourceRef;
}

export const DISINFECTION_STEPS: DisinfectionStep[] = [
  {
    id: 'ds-1',
    order: 1,
    phase: 'التخلية الكاملة',
    title: 'الإخلاء التام للطيور وبقايا العلف (All-In / All-Out)',
    timing: 'اليوم 0 (نهاية الدورة)',
    details: [
      'إخراج جميع الطيور من المزرعة بالكامل وعدم الإبقاء على أي دجاجة أو طيور «سردة» مريضة أو منخفضة الوزن حتى في الأدوار الأخرى.',
      'التخلص من جميع بقايا العلف القديمة وعدم تخزينها لإعادة التغذية في الدورة الجديدة.',
      'توسيع التطهير ليشمل غرفة العمال واستراحة الفنيين وغرفة الإدارة ومخزن العلف ومناطق الخروج.',
    ],
    criticalWarning: 'تحذير حقلي: تطهير الدور الأرضي واستقبال كتاكيت جديدة مع بقاء «السردة» بالدور العلوي هو سبب رئيسي لتكرار الأوبئة وفشل التطهير.',
    recommendedProducts: ['تطبيق قاعدة: اعتبر المزرعة موبوءة لتطهيرها بجدية وحزم'],
    source: { label: 'برنامج التطهير ص 1–2', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-2',
    order: 2,
    phase: 'التنظيف الجاف',
    title: 'إزالة الفرشة القديمة والشقرفة ونقل المعدات',
    timing: 'اليوم 1 – 2',
    details: [
      'إزالة الفرشة القديمة والتخلص منها بعيداً عن المزرعة بمسافة لا تقل عن 500 متر، دون نثرها أو تخزينها بالقرب منها.',
      'شقرفة وتنظيف الأرضيات جيداً من كافة بقايا الزرق والريش والتكتلات.',
      'فك ونقل جميع المعدات القابلة للإزالة (المساقي، المعالف، الدفايات، الستائر، حواجز التحضين) خارج العنبر لغسلها.',
    ],
    recommendedProducts: ['شقرفة ميكانيكية + كنس جاف'],
    source: { label: 'برنامج التطهير ص 4 والنيوكاسل ص 31', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-3',
    order: 3,
    phase: 'الغسيل المائي والمنظف',
    title: 'الغسيل بالماء العادي ثم بالمنظف الساخن ثم الشطف التام',
    timing: 'اليوم 2 – 3 (ترك المنظف 30–120 دقيقة)',
    details: [
      'غسل العنبر من الداخل بالماء العادي أولاً بالترتيب: الأسقف ← الحوائط والشبابيك ← الأرضيات ← صوامع العلف.',
      'إعادة غسيل العنبر والمعدات بالماء الساخن مضافاً إليه منظف قوي لإزالة المواد العضوية (زرق، ريش، زغب، دهون).',
      'ترك المحلول المنظف لمدة لا تقل عن نصف ساعة إلى ساعتين (حتى اليوم التالي إن أمكن).',
      'شطف كامل بقايا الصابون والمنظف بالماء العادي المضغوط باستخدام موتور الرش.',
    ],
    criticalWarning: 'عدم شطف الصابون جيداً يعوق كيميائياً فاعلية اليود، وبقايا بعض المنظفات تعوق فاعلية الفورمالين!',
    recommendedProducts: ['Poly Car (0.5–1%)', 'Universal Barn Cleaner (4–8 سم/لتر)', 'Shift (1 لتر / 250–500 لتر ماء)'],
    source: { label: 'برنامج التطهير ص 4–5 و8', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-4',
    order: 4,
    phase: 'الصيانة والترميم',
    title: 'إصلاح المباني وسد الشقوق وصيانة الشبكات',
    timing: 'اليوم 3 – 4 (قبل التطهير النهائي)',
    details: [
      'سد جميع الشقوق في الحوائط والأرضيات بالأسمنت لمنع اختباء الميكروبات والحشرات.',
      'إصلاح الأبواب والشبابيك والشبك السلكي الضيق (مانع الطيور البرية) وسد مداخل القوارض.',
      'صيانة الدفايات، مولد الكهرباء، المراوح، الشفاطات، المبردات، خطوط المياه والعلف، والتوصيلات الكهربائية.',
      'بعد انتهاء الصيانة يُمنع دخول أي عمال لغير أعمال التطهير.',
    ],
    recommendedProducts: ['أسمنت + شبك سلكي ضيق + صيانة كاملة'],
    source: { label: 'برنامج التطهير ص 5 والأمن الحيوي ص 18', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-5',
    order: 5,
    phase: 'التطهير المزدوج (الجولة 1)',
    title: 'رش المطهر الأول واسع المدى (بكتيري / فيروسي / فطري)',
    timing: 'اليوم 5 (إغلاق 24 ساعة ثم شطف)',
    details: [
      'تُرش كل باكية من نهاية العنبر للخارج (من الداخل إلى الباب)، وبترتيب: السقف ← الحوائط والشبابيك ← الأرضيات.',
      'في المزارع متعددة الأدوار: يُرش الدور العلوي أولاً ثم الأدنى حتى الأرضي.',
      'يُغلق العنبر 24 ساعة بعد الرش لضمان زمن التلامس الكامل، ثم يُفتح ويُشطف جيداً بالماء العادي.',
    ],
    criticalWarning: 'لا تخلط مطهرين معاً أبداً في نفس الخزان؛ قد يتفاعلان وينتجان مادة غير فعالة أو سامة.',
    recommendedProducts: ['Virkon-S (1%)', 'TH4 (1:200)', 'GPC-8 (1:200)', 'Aldecol V.A (1%)', 'Halamid (10 جم/لتر)', 'Biocid-30 (1:250 أو 1:100 عند الوباء)'],
    source: { label: 'برنامج التطهير ص 5 و9–12', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-6',
    order: 6,
    phase: 'التطهير المزدوج (الجولة 2)',
    title: 'مطهر ثانٍ من عائلة كيميائية مختلفة (أو التبخير)',
    timing: 'اليوم 6 – 7 (إغلاق 24–48 ساعة للرش أو 6+ ساعات للتبخير)',
    details: [
      'يُستخدم مطهر من عائلة مختلفة عن الجولة الأولى لعدم وجود مطهر واحد يقتل كافة أنواع الفيروسات والبكتيريا والفطريات.',
      'مثال: بعد الكوات/الجلوتارالدهيد (TH4/Aldecol) يُستخدم مطهر مؤكسد أو يود (Virkon-S/Iodol) أو فورمالين/بارافورمالدهيد عند الوباء.',
      'للتبخير بالفورمالين + برمنجنات البوتاسيوم: نسبة 2:2:1 (40 سم فورمالين + 20 جم برمنجنات / م²) في إناء عميق مع تشغيل المراوح وإغلاق ≥ 6 ساعات.',
      'للبارافورمالدهيد المسحوق: 10 جم / 3 م³ على سخانات موزعة تُشغل من الداخل للخارج مع رفع الرطوبة وإغلاق محكم ثم تهوية جيدة.',
    ],
    criticalWarning: 'ارتدِ كمامة/قناع واقٍ عند التعامل مع الفورمالين، وتجنب وجود أي بقايا أمونيا أو كوات لأنها تعطل مفعول الفورمالين تماماً.',
    recommendedProducts: ['Virkon-S (1%)', 'الفورمالين السائل (2–5%)', 'فورمالين + برمنجنات (2:2:1)', 'مسحوق البارافورمالدهيد (10 جم/3 م³)', 'Iodol 157 (1:200)'],
    source: { label: 'برنامج التطهير ص 5 و10–11', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-7',
    order: 7,
    phase: 'شبكة المياه والصوامع',
    title: 'تطهير خزانات ومواسير المياه + صوامع ومخازن العلف',
    timing: 'اليوم 7 – 8 (نقع 24 ساعة بالخطوط ثم شطف تام)',
    details: [
      'يُملأ خزان العنبر بالماء وتُغلق خطوط السقايات، ثم يُضاف مطهر الخطوط (مثل Quatovet بتركيز 0.5–1%).',
      'يُضخ المحلول لجميع الخطوط ويُترك 24 ساعة، ثم يُفرّغ من خلال المساقي الأوتوماتيكية ويُشطف الخزان والخطوط بماء نقي تماماً.',
      'رش الصوامع ومخازن العلف وهي فارغة بمطهر فطري مضاد للأبواغ (Imaverol / Enilconazole 0.7% — 700 سم³ / 100 لتر ماء) وتركها تجف قبل التخزين.',
    ],
    recommendedProducts: ['Quatovet (0.5–1 لتر/100 لتر)', 'Virkon-S', 'الكلور (3 سم/لتر للتطهير)', 'برمنجنات (2 جم/لتر)', 'كبريتات النحاس (2 جم/لتر)', 'Imaverol (700 سم³/100 لتر)'],
    source: { label: 'برنامج التطهير ص 5–6 و12–14', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-8',
    order: 8,
    phase: 'الأرضيات والكوكسيديا',
    title: 'تطهير الأرضيات ضد حويصلات الكوكسيديا والديدان',
    timing: 'اليوم 8 – 9',
    details: [
      'الصودا الكاوية 1–2% (قشور 98%): للأرضيات فقط مع ارتفاع 0.5 متر من الحائط — لا تُستخدم للمعدات أو الشبابيك.',
      'الديكوك (Aldecoc) بتركيز 3%: (3 لتر + 75 لتر ماء / 500 م² مع ارتفاع 0.5 م من الحائط) للقضاء على الكوكسيديا وحويصلات الديدان والفطريات (يكفي سنوياً).',
      'الجير الحي: يُوضع كأكوام منتظمة داخل وخارج العنبر ثم يُرش بالماء من الداخل للخارج (تصاعد الدخان دليل الفاعلية) ويُفرد بعد هدوء الدخان مع التركيز على الأركان وتحت الأعمدة.',
    ],
    criticalWarning: 'الصودا الكاوية شديدة الكوي للجلد والملابس والعين؛ احفظها بعيداً عن الرطوبة واستخدم معدات الوقاية.',
    recommendedProducts: ['Aldecoc (3%)', 'الصودا الكاوية (1–2%)', 'الجير الحي المطفأ داخل العنبر'],
    source: { label: 'برنامج التطهير ص 6 و13', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-9',
    order: 9,
    phase: 'المكافحة الحشرية',
    title: 'رش المبيد الحشري (الخطوة الأخيرة حتماً)',
    timing: 'اليوم 10 (لا يُرش أي شيء بعده)',
    details: [
      'يُرش المبيد الحشري خاصة بالمزارع القريبة من أراضٍ زراعية أو مصارف أو ترع للقضاء على الفاش والقراد والذباب والبعوض والقمل وخنفساء الظلام.',
      'هو آخر مادة تُرش في برنامج التطهير ولا يُرش أي مطهر بعدها لأن له تأثيراً ممتد المفعول.',
      'غسل الأيدي والوجه فور الانتهاء، وفي حال الملامسة: خلع الملابس الملوثة وغسل الجلد والعينين بكثرة ماء.',
    ],
    recommendedProducts: ['K-Othrine (3.33–4.33 لتر / 500 لتر ماء للرش)', 'Diazinon (40 سم / لتر ماء لـ 20 م²)', 'Metriphonate (15 جم/10 لتر ماء = 0.5%)'],
    source: { label: 'برنامج التطهير ص 5 و14–15', archiveDocId: 'disinfection-program' },
  },
  {
    id: 'ds-10',
    order: 10,
    phase: 'الراحة البيولوجية والأمن الحيوي',
    title: 'فترة التفريغ (Down-Time) وتجهيز المغاطس والفرشة الجديدة',
    timing: '14 – 21 يوماً على الأقل قبل التسـكين',
    details: [
      'ترك العنبر فارغاً ومطهراً ومغلقاً لمدة لا تقل عن 14 إلى 21 يوماً للشمس والتهوية لضمان موت بقايا الفيروسات.',
      'ملء حوض تطهير السيارات بالبوابة (عمق ≥ 30 سم) ومغاطس الأقدام أمام كل عنبر بمحلول مطهر وتجديده كل 2–3 أيام (Virkon-S 1% يتغير عند اختفاء لونه الوردي).',
      'تطبيق نظام نطاقات الأمان (أحمر: بوابات وإدارة | أصفر: طرق وصوامع | أخضر: عنابر الإنتاج بعد الدش وتبديل الملابس).',
      'فرش فرشة جديدة نظيفة (تبن أو نشارة) مع رش خفيف اختياري لـ Imaverol لمنع الأسبرجيلوزس، ومعالجة مياه الشرب بالكلور 2–5 ppm (أو UV) قبل التسكين.',
    ],
    recommendedProducts: ['Aldekol V.A (1 لتر / 20 لتر للمغاطس)', 'Virkon-S (1% — تجديد عند زوال اللون الوردي)', 'الفينيك (للمغاطس والبوابة فقط، ضعيف على الفيروسات)'],
    source: { label: 'برنامج التطهير ص 6 و15 والأمن الحيوي ص 18–19', archiveDocId: 'poultry-intro-diagnostics' },
  },
];

export type DisinfectantCalcType =
  | 'polycar'
  | 'universal_cleaner'
  | 'shift'
  | 'virkon_barn'
  | 'virkon_water'
  | 'th4'
  | 'gpc8'
  | 'aldecol_barn'
  | 'aldecol_bath'
  | 'halamid'
  | 'biocid30_barn'
  | 'biocid30_outbreak'
  | 'iodol157_barn'
  | 'iodosan30_barn'
  | 'biosentry904'
  | 'formalin_spray'
  | 'formalin_fumigate'
  | 'paraformaldehyde'
  | 'quatovet'
  | 'caustic_soda'
  | 'aldecoc'
  | 'imaverol'
  | 'kothrine'
  | 'diazinon'
  | 'metriphonate_floor';

export interface DisinfectantProduct {
  id: DisinfectantCalcType;
  name: string;
  category: 'منظفات' | 'مطهر عنابر' | 'تبخير' | 'خطوط مياه' | 'أرضيات وكوكسيديا' | 'صوامع وفطريات' | 'مبيدات حشرية' | 'مغاطس';
  active: string;
  dilutionLabel: string;
  target: string;
  warning?: string;
  calcMode: 'area' | 'volume' | 'tank';
  // How to compute exact required amount
  compute: (params: { areaSqm: number; heightM: number; tankLiters: number }) => {
    productAmount: string;
    waterAmount: string;
    extra?: string;
  };
}

export const DISINFECTANT_PRODUCTS: DisinfectantProduct[] = [
  {
    id: 'polycar',
    name: 'بولي كير (Poly Car)',
    category: 'منظفات',
    active: 'سائل منظف للمواد العضوية',
    dilutionLabel: '0.5 – 1 لتر / 100 لتر ماء (حسب التلوث)',
    target: 'إزالة الزرق والريش والدهون قبل التطهير',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3); // ~0.3 L/m² practical surface wash estimate
      return {
        productAmount: `${(water * 0.005).toFixed(2)} – ${(water * 0.01).toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء (تقديري لتغطية ${areaSqm} م² بمعدل 0.3 لتر/م²)`,
        extra: 'اترك المنظف 30–120 دقيقة ثم اشطفه بالماء العادي تماماً.',
      };
    },
  },
  {
    id: 'universal_cleaner',
    name: 'يونيفرسال بارن كلينر',
    category: 'منظفات',
    active: 'منظف عنابر مركز',
    dilutionLabel: '4 – 8 سم³ / 1 لتر ماء',
    target: 'السقف والحوائط والأرضيات والمعدات',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${((water * 4) / 1000).toFixed(2)} – ${((water * 8) / 1000).toFixed(2)} لتر (${water * 4}–${water * 8} مل)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'shift',
    name: 'شفت (Shift)',
    category: 'منظفات',
    active: 'منظف أسطح',
    dilutionLabel: '1 لتر / 250 – 500 لتر ماء',
    target: 'غسيل الأسطح والمعدات حسب شدة الاتساخ',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 500).toFixed(2)} – ${(water / 250).toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'virkon_barn',
    name: 'فيركون-إس (Virkon-S) — رش العنبر/مغاطس',
    category: 'مطهر عنابر',
    active: 'مؤكسد واسع المدى (فعال ضد 17 عائلة فيروسية)',
    dilutionLabel: '1:100 (1 كجم / 100 لتر ماء) = 1%',
    target: 'الفيروسات والبكتيريا والميكوبلازما والفطريات — آمن غير مسبب للتآكل',
    warning: 'في المغاطس يتغير المحلول فوراً بمجرد اختفاء اللون الوردي المميز.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water * 10).toFixed(0)} جم (${(water * 0.01).toFixed(2)} كجم)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'virkon_water',
    name: 'فيركون-إس (Virkon-S) — خطوط المياه',
    category: 'خطوط مياه',
    active: 'مؤكسد قابل للذوبان',
    dilutionLabel: '1:200 (0.5 كجم / 200 لتر ماء وفق نص المصدر)',
    target: 'تطهير خطوط المياه والسقايات',
    warning: 'ملاحظة دقة: ورد في الصفحة 12 من الكتاب 0.5 كجم/200 لتر للخطوط و1 كجم/200 لتر للرش بوجود الطيور؛ راجع نشرة العبوة دائماً.',
    calcMode: 'tank',
    compute: ({ tankLiters }) => ({
      productAmount: `${((tankLiters / 200) * 500).toFixed(0)} جم (للخطوط حسب المصدر) أو ${(tankLiters * 5).toFixed(0)} جم (لتركيز 1:200 القياسي)`,
      waterAmount: `${tankLiters} لتر ماء`,
    }),
  },
  {
    id: 'th4',
    name: 'TH4',
    category: 'مطهر عنابر',
    active: 'جلوتارالدهيد + 4 مشتقات أمونيوم رباعية',
    dilutionLabel: '1:200 (1 لتر / 200 لتر ماء)',
    target: 'تآزر قوي ضد الفيروسات والبكتيريا والفطريات',
    warning: 'تجنب الماء العسر وبقايا الصابون ولا تخلطه بالفورمالين.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 200).toFixed(2)} لتر (${Math.round((water / 200) * 1000)} مل)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'gpc8',
    name: 'جي بي سي-8 (GPC-8)',
    category: 'مطهر عنابر',
    active: 'مطهر واسع المدى',
    dilutionLabel: '1:200 (1 لتر / 200 لتر ماء)',
    target: 'IBD، ND، IB، الريو، MG، E. coli، كوليرا، كلوستريديا، أسبرجيلوس وكوكسيديا',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 200).toFixed(2)} لتر (${Math.round((water / 200) * 1000)} مل)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'aldecol_barn',
    name: 'ألديكول (Aldecol V.A) — رش العنبر',
    category: 'مطهر عنابر',
    active: 'أمونيوم رباعية + جلوتارالدهيد + جليوكسال + فورمالدهيد',
    dilutionLabel: '1% (1 لتر / 100 لتر ماء تكفي 300 م³)',
    target: 'تطهير شامل واسع المدى للأسطح والفراغ',
    calcMode: 'volume',
    compute: ({ areaSqm, heightM }) => {
      const vol = Math.ceil(areaSqm * heightM);
      const water = Math.ceil((vol / 300) * 100);
      return {
        productAmount: `${(water / 100).toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء (لتغطية ${vol} م³)`,
      };
    },
  },
  {
    id: 'aldecol_bath',
    name: 'ألديكول (Aldecol V.A) — مغاطس الأقدام',
    category: 'مغاطس',
    active: 'أمونيوم رباعية + ألدهيدات',
    dilutionLabel: '1 لتر / 20 لتر ماء (5%)',
    target: 'أحواض غطس الأقدام أمام العنابر والبوابة — يُجدّد كل 2–3 أيام',
    calcMode: 'tank',
    compute: ({ tankLiters }) => ({
      productAmount: `${(tankLiters / 20).toFixed(2)} لتر (${Math.round((tankLiters / 20) * 1000)} مل)`,
      waterAmount: `${tankLiters} لتر (سعة حوض الغطس)`,
    }),
  },
  {
    id: 'halamid',
    name: 'هالاميد بودرة (Halamid)',
    category: 'مطهر عنابر',
    active: 'N-Sodium-N-Chloro paratoluen sulfonamide (كلور نشط 25%)',
    dilutionLabel: '10 جم / 1 لتر ماء (1%)',
    target: 'قاتل للبكتيريا والفيروسات والفطريات ولا يسبب تآكل المعدات والخشب والبلاستيك',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water * 10).toFixed(0)} جم (${(water * 0.01).toFixed(2)} كجم)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'biocid30_barn',
    name: 'بيوسيد-30 (Biocid-30) — تطهير روتيني',
    category: 'مطهر عنابر',
    active: 'أيودوفور (يود نشط + أحماض عضوية)',
    dilutionLabel: '1 لتر / 250 لتر ماء (المغاطس: 50 مل/20 لتر | ماء الشرب: 1/2500)',
    target: 'فعال ضد البكتيريا والفطريات وبعض الفيروسات خاصة الجمبورو',
    warning: 'اشطف بقايا الصابون جيداً لأنه يعطل فاعلية اليود.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 250).toFixed(2)} لتر (${Math.round((water / 250) * 1000)} مل)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'biocid30_outbreak',
    name: 'بيوسيد-30 (Biocid-30) — عنبر موبوء (نيوكاسل / كوليرا)',
    category: 'مطهر عنابر',
    active: 'أيودوفور مركز',
    dilutionLabel: '1 لتر / 100 لتر ماء (1%)',
    target: 'تطهير عنبر موبوء بالنيوكاسل أو الكوليرا',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 100).toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'iodol157_barn',
    name: 'أيودول 157 (Iodol 157)',
    category: 'مطهر عنابر',
    active: 'أيودوفور',
    dilutionLabel: 'عنابر/معدات: 1/200 | مياه شرب: 1/3000',
    target: 'رش العنابر والمعدات وتطهير ماء الشرب',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water / 200).toFixed(2)} لتر (${Math.round((water / 200) * 1000)} مل)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'iodosan30_barn',
    name: 'أيودوسان 30 (Iodosan 30)',
    category: 'مطهر عنابر',
    active: 'أيودوفور',
    dilutionLabel: 'عنابر: 1:600 | معدات: 1:800 | أيدٍ: 1:400',
    target: 'تطهير العنابر والمعدات والأيدي (مراجعة نشرة العبوة لجرعة مياه الشرب)',
    warning: 'ملاحظة دقة: ورد في المصدر المطبوع 1:400 لمياه الشرب وهو رقم يحتاج مراجعة نشرة الشركة المصنعة قبل التطبيق في الشرب.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${Math.round((water / 600) * 1000)} مل (${(water / 600).toFixed(2)} لتر)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'biosentry904',
    name: 'Bio Sentry 904',
    category: 'مطهر عنابر',
    active: 'مطهر عام واسع المدى وممتد المفعول',
    dilutionLabel: '4 مل / 1 لتر ماء (ضغط منخفض)',
    target: 'البكتيريا والفيروسات والفطريات',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${water * 4} مل (${((water * 4) / 1000).toFixed(2)} لتر)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'formalin_spray',
    name: 'الفورمالين السائل (34–38%) — رش',
    category: 'تبخير',
    active: 'فورمالدهيد سائل',
    dilutionLabel: '2 – 5% في ماء عادي',
    target: 'رش وتبخير العنبر مع إغلاق 24–48 ساعة ثم تهوية',
    warning: 'مادة كاوية ومهيجة بشدة؛ ارتدِ قناعاً واقياً وارفع الحرارة والرطوبة وأزل أي بقايا أمونيا مسبقاً.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.3);
      return {
        productAmount: `${(water * 0.02).toFixed(2)} – ${(water * 0.05).toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'formalin_fumigate',
    name: 'التبخير بالفورمالين + برمنجنات البوتاسيوم (2:2:1)',
    category: 'تبخير',
    active: 'غاز الفورمالدهيد (تفاعل طارد للحرارة)',
    dilutionLabel: 'لكل 1 م²: 40 سم³ فورمالين + 20 جم برمنجنات + ماء دافئ (= ضعف البرمنجنات)',
    target: 'تعقيم عميق للعنبر الفارغ والمغلق لمدة لا تقل عن 6 ساعات',
    warning: 'استخدم أوانٍ عميقة تتحمل الحرارة والفوران، وشغّل المراوح لتوزيع البخار، واخرج فوراً بارتداء قناع واقٍ.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const formL = (areaSqm * 40) / 1000;
      const permKg = (areaSqm * 20) / 1000;
      return {
        productAmount: `${formL.toFixed(1)} لتر فورمالين + ${permKg.toFixed(1)} كجم برمنجنات`,
        waterAmount: `${formL.toFixed(1)} لتر ماء دافئ (يساوي الفورمالين)`,
        extra: 'ضع الماء الدافئ والبرمنجنات أولاً ثم أضف الفورمالين.',
      };
    },
  },
  {
    id: 'paraformaldehyde',
    name: 'مسحوق البارافورمالدهيد (فورماديس مسحوق)',
    category: 'تبخير',
    active: 'بارافورمالدهيد صلب',
    dilutionLabel: '10 جم / 3 م³ من حجم العنبر',
    target: 'تبخير العنبر المغلق فوق سخانات كهربائية بعد رفع الرطوبة بالماء',
    warning: 'شغّل السخانات من الداخل للخارج في اتجاه باب الخروج.',
    calcMode: 'volume',
    compute: ({ areaSqm, heightM }) => {
      const vol = Math.ceil(areaSqm * heightM);
      const grams = Math.ceil((vol / 3) * 10);
      return {
        productAmount: `${grams} جم (${(grams / 1000).toFixed(2)} كجم)`,
        waterAmount: `رش ماء عادي مسبقاً لرفع الرطوبة (الحجم: ${vol} م³)`,
      };
    },
  },
  {
    id: 'quatovet',
    name: 'Quatovet (غسيل خزانات ومواسير المياه)',
    category: 'خطوط مياه',
    active: 'Benzalkonium Chloride',
    dilutionLabel: '0.5 – 1 لتر / 100 لتر ماء (0.5 – 1%)',
    target: 'الطحالب والفطريات والبكتيريا والفيروسات داخل خطوط الشرب (نقع 24 ساعة ثم شطف)',
    calcMode: 'tank',
    compute: ({ tankLiters }) => ({
      productAmount: `${(tankLiters * 0.005).toFixed(2)} – ${(tankLiters * 0.01).toFixed(2)} لتر`,
      waterAmount: `${tankLiters} لتر (سعة الخزان)`,
      extra: 'اتركه 24 ساعة داخل المواسير ثم صفّ واشطف جيداً بماء نقي.',
    }),
  },
  {
    id: 'caustic_soda',
    name: 'الصودا الكاوية (قشور 98%)',
    category: 'أرضيات وكوكسيديا',
    active: 'هيدروكسيد الصوديوم',
    dilutionLabel: '1 – 2% للأرضيات + 0.5 م من الحائط',
    target: 'الفيروسات ومعظم البكتيريا وحويصلات الكوكسيديا بالأرضية فقط',
    warning: 'لا تُستخدم للمعدات أو الشبابيك؛ كاوية بشدة للجلد والعين والملابس.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm * 0.25);
      return {
        productAmount: `${(water * 0.01).toFixed(2)} – ${(water * 0.02).toFixed(2)} كجم`,
        waterAmount: `${water} لتر ماء (للأرضيات فقط)`,
      };
    },
  },
  {
    id: 'aldecoc',
    name: 'الديكوك (Aldecoc)',
    category: 'أرضيات وكوكسيديا',
    active: 'Parameta cresol + كحولات طويلة السلسلة + surfactants',
    dilutionLabel: '3% (3 لتر + 75 لتر ماء لكل 500 م² + 0.5 م حائط)',
    target: 'حويصلات الكوكسيديا (إيميريا) وحويصلات الديدان والفطريات — يكفي مرة سنوياً',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const factor = areaSqm / 500;
      return {
        productAmount: `${(factor * 3).toFixed(2)} لتر الديكوك`,
        waterAmount: `${Math.ceil(factor * 75)} لتر ماء`,
      };
    },
  },
  {
    id: 'imaverol',
    name: 'إيمافيرول (Imaverol 15%)',
    category: 'صوامع وفطريات',
    active: 'Enilconazole 150 ملجم/مل',
    dilutionLabel: '700 سم³ / 100 لتر ماء (= 0.7%) أو 7 سم³/لتر ماء لـ 75 م²',
    target: 'قاتل للفطريات والأبواغ المقاومة (الأسبرجيلوزس) — صوامع ومخازن العلف والمفقسات والفرشة',
    warning: 'ملاحظة دقة من المصدر: السطر الأول يذكر «7%» بينما المعادلة الرقمية الدقيقة هي 700 سم³/100 لتر = 0.7%.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const litersWater = Math.ceil(areaSqm / 75);
      const ml = litersWater * 7;
      return {
        productAmount: `${ml} مل (${(ml / 1000).toFixed(3)} لتر)`,
        waterAmount: `${litersWater} لتر ماء (بمعدل 1 لتر محلول / 75 م² وفق المصدر)`,
      };
    },
  },
  {
    id: 'kothrine',
    name: 'كاوثرين (K-Othrine) — رش حشري',
    category: 'مبيدات حشرية',
    active: 'مبيد حشري سائل',
    dilutionLabel: '3.33 – 4.33 لتر / 500 لتر ماء (1 لتر محلول لـ 6–7 م²)',
    target: 'الذباب والقراد والبعوض والبق والقمل (آخر خطوة بالتطهير)',
    warning: 'لا يُرش أي مطهر بعده لأن له تأثيراً ممتد المفعول.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm / 6.5);
      const prodMin = (water / 500) * 3.33;
      const prodMax = (water / 500) * 4.33;
      return {
        productAmount: `${prodMin.toFixed(2)} – ${prodMax.toFixed(2)} لتر`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'diazinon',
    name: 'ديازينون (Diazinon)',
    category: 'مبيدات حشرية',
    active: 'مبيد حشري فسفوري سائل',
    dilutionLabel: '40 سم³ / 1 لتر ماء (يكفي 20 م²)',
    target: 'الجرب، القراد، القمل، الذباب، والحشرات حول وداخل العنابر',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.ceil(areaSqm / 20);
      return {
        productAmount: `${water * 40} مل (${((water * 40) / 1000).toFixed(2)} لتر)`,
        waterAmount: `${water} لتر ماء`,
      };
    },
  },
  {
    id: 'metriphonate_floor',
    name: 'متروفونات (Metriphonate) — رش العنابر',
    category: 'مبيدات حشرية',
    active: 'مسحوق متروفونات نقي',
    dilutionLabel: 'محلول 0.15% (25 مل محلول تكفي 6 م²) — أو 0.5%: 15 جم / 10 لتر ماء',
    target: 'الجرب، القراد، الفاش، القمل، البراغيث، الذباب',
    warning: 'يُحضّر طازجاً بماء دافئ لا تزيد حرارته عن 40°م.',
    calcMode: 'area',
    compute: ({ areaSqm }) => {
      const water = Math.max(1, Math.ceil((areaSqm / 6) * 0.025));
      const grams = (water * 1.5).toFixed(1);
      return {
        productAmount: `${grams} جم مسحوق (تركيز 0.15%)`,
        waterAmount: `${water} لتر ماء دافئ (≤ 40°م)`,
      };
    },
  },
];

export const DISINFECTION_INCOMPATIBILITIES = [
  {
    rule: 'الصابون والمنظفات × اليود (Iodophors)',
    effect: 'بقايا الصابون تعوق كيميائياً فاعلية اليود — يجب الشطف الكامل بالماء العادي أولاً.',
  },
  {
    rule: 'المنظفات / الأمونيا × الفورمالين',
    effect: 'النشادر وبقايا بعض المنظفات والمواد العضوية تعطل مفعول الفورمالين التطهيري تماماً.',
  },
  {
    rule: 'الأمونيوم الرباعية (Quats) × الفورمالين أو الماء العسر',
    effect: 'لا تُخلط مع الفورمالين لأنها تعوقه، ولا تُضاف لماء عسر (كالسيوم/ماغنسيوم/حديد/ألومنيوم).',
  },
  {
    rule: 'خلط مطهرين معاً في خزان واحد',
    effect: 'ممنوع تماماً لتجنب تفاعلات كيميائية تُبطل المفعول أو تنتج أبخرة سامة؛ يُرش كل مطهر منفرداً.',
  },
  {
    rule: 'المبيد الحشري × أي مطهر بعده',
    effect: 'المبيد الحشري هو آخر خطوة في التطهير ولا يُرش بعده شيء للحفاظ على أثره الممتد.',
  },
  {
    rule: 'الفينيك (Black Phenyl) داخل العنابر',
    effect: 'لا يُعتمد عليه لتطهير العنابر لأنه ضعيف التأثير على الفيروسات؛ يُقصر على أحواض البوابة والأحذية فقط.',
  },
];

// ---------------------------------------------------------------------------
// Emergency Outbreak Response Program
// ---------------------------------------------------------------------------

export interface EmergencySixHourStep {
  id: string;
  order: number;
  title: string;
  window: string;
  actions: string[];
  critical?: boolean;
}

export const EMERGENCY_FIRST_6_HOURS: EmergencySixHourStep[] = [
  {
    id: 'em-1',
    order: 1,
    title: 'العزل والحجر الفوري وإيقاف الحركة',
    window: 'خلال 0 – 30 دقيقة',
    actions: [
      'أوقف تماماً حركة الزوار والسيارات ونقل المعدات وبيع الطيور الحية فوراً.',
      'افصل العنبر المصاب بملابس وأدوات مخصصة ومغاطس أقدام نشطة (Virkon-S 1% أو Aldecol 5%).',
      'اعزل الطيور التي تظهر أعراضاً عصبية صريحة (التواء رقبة / شلل) في النيوكاسل وتخلص منها لأنها مصدر نشر فيروسي ولا تشفى.',
    ],
    critical: true,
  },
  {
    id: 'em-2',
    order: 2,
    title: 'حماية العمالة ومكافحة الأمراض المشتركة',
    window: 'خلال 0 – 30 دقيقة',
    actions: [
      'إلزام العمال بارتداء معدات الوقاية (كمامة N95، قفازات، نظارات واقية، أفرول مخصص) عند الاشتباه بإنفلونزا الطيور أو السالمونيلا.',
      'منع لمس الوجه أو الأكل والشرب داخل العنابر مع غسيل وتطهير الأيدي بعد كل دخول.',
    ],
    critical: true,
  },
  {
    id: 'em-3',
    order: 3,
    title: 'التسجيل الميداني والتشريح وسحب العينات للتأكيد',
    window: 'خلال 1 – 2 ساعة',
    actions: [
      'سجّل منحنى النفوق اليومي، استهلاك العلف والماء، العمر، السلالة، وجدول التحصينات المطبق.',
      'شرّح طيوراً حديثة النفوق أو مذبوحة رحيماً بشكل نظامي (الأكياس الهوائية، القصبة، المعدة الغدية، القانصة، الأمعاء ولوزتا الأعورين، الكبد، الكلى، البرسا، العصب الفخذي).',
      'اسحب مسحات القصبة الهوائية والمجمع / عينات دم للفحص المرجعي الحاسم (PCR / ELISA / HI / AST).',
    ],
  },
  {
    id: 'em-4',
    order: 4,
    title: 'إدارة البيئة والمياه الفورية لتخفيف النفوق',
    window: 'خلال 1 – 3 ساعات',
    actions: [
      'ارفع حرارة العنبر بمقدار 1–2°م عن المعتاد (في الإصابات الفيروسية/الكلوية) لتقليل العبء الأيضي.',
      'امنع التيارات الهوائية المباشرة تماماً مع إبقاء تهوية علوية لطرد الأمونيا والرطوبة.',
      'في الإجهاد الحراري: عكس ذلك — تبريد عاجل وتهوية وتقليل كثافة وفيتامين C وإلكتروليتات.',
      'طهّر هواء العنبر بالرش الآمن بوجود الطيور عند الحاجة (مثل Virkon-S 1:200 أو زيوت عطرية مثل Mentofin/Eucalyptol 1 مل/لتر بعد إيقاف الشفاط 15 دقيقة).',
    ],
  },
  {
    id: 'em-5',
    order: 5,
    title: 'التخلص الآمن من النافق مرتين يومياً',
    window: 'صباحاً ومساءً طوال الأزمة',
    actions: [
      'اجمع الطيور النافقة في أكياس محكمة الغلق وأخرجها فوراً من العنبر.',
      'التخلص بإحدى الطرق الآمنة: المحارق المغلقة (Incinerators)، التخمير اللاأكسجيني (Composting)، أو الحفر العميقة (عمق ≥ 1 متر) مع طبقة جير حي فوقها قبل الردم.',
      'يُحظر إلقاء النافق في الترع أو الطرق أو إطعامه للحيوانات الضالة.',
    ],
    critical: true,
  },
  {
    id: 'em-6',
    order: 6,
    title: 'قرار التحصين الاضطراري + البروتوكول الداعم وفترة السحب',
    window: 'خلال 3 – 6 ساعات (بعد التشخيص الأولي)',
    actions: [
      'راجع مصفوفة القرار أدناه قبل أي لقاح طوارئ: مسموح بشروط صارمة في ND (بغير LaSota)، ممنوع تماماً في IBD وHPAI!',
      'أوقف أي لقاحات حية روتينية مجدولة أثناء التفشي الحاد أو في LPAI H9N2 حتى يتعافى القطيع.',
      'وثّق أي مضاد حيوي مستخدم واحسب فترة السحب الدقيقة من نشرة المنتج قبل أي بيع أو ذبح.',
    ],
  },
];

export interface EmergencyScenario {
  id: string;
  disease: string;
  urgency: 'critical' | 'high' | 'moderate';
  emergencyVacStatus: 'forbidden' | 'conditional' | 'not_applicable';
  emergencyVacLabel: string;
  durationNote?: string;
  keyRedFlags: string[];
  immediateProtocol: string[];
  schedule24h?: { slot: string; medication: string; goal: string }[];
  envAndSupport?: string[];
  recoveryAndBiosecurity?: string[];
  forbiddenActions: string[];
  labConfirm: string;
  source: SourceRef;
}

export const EMERGENCY_SCENARIOS: EmergencyScenario[] = [
  {
    id: 'hpai',
    disease: 'إنفلونزا الطيور عالية الضراوة (HPAI — H5)',
    urgency: 'critical',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'ممنوع — مرض سيادي واجب الإبلاغ',
    durationNote: 'إغلاق فوري وتدخل السلطات البيطرية الرسمية (WOAH)',
    keyRedFlags: [
      'نفوق مفاجئ مرتفع جداً وقد يصل إلى 80–100%',
      'احتقان وازرقاق العرف والدلايات والوجه',
      'أنزفة تحت الجلد وتحت حراشف الأرجل وتورم الرأس',
      'قد يصاحبه خطر مرض مشترك خطير على الإنسان (Zoonotic)',
    ],
    immediateProtocol: [
      'الإغلاق الكامل والحجر الصحي الفوري: امنع خروج أو دخول أي طائر حي أو بيض أو علف أو زرق أو سيارات أو معدات أو عمال من المزرعة.',
      'الإبلاغ الرسمي الفوري للهيئة/السلطات البيطرية الوطنية (تخضع HPAI لقوانين المنظمة العالمية لصحة الحيوان WOAH).',
      'حماية العمالة إلزامياً (خطر مشترك): ارتداء كمامة N95، قفازات، نظارات واقية، وأفرول مخصص، ومنع لمس الوجه أو الأكل والشرب داخل العنابر مع غسيل وتطهير الأيدي والجسم عند الخروج.',
      'سحب العينات المرجعية بحرص: مسحات من القصبة الهوائية والمجمع (Tracheal & Cloacal swabs) من طيور مريضة أو نافقة حديثاً وإرسالها للمعمل المرجعي للتفريق القاطع بين H5 وH9 والنيوكاسل (RT-PCR).',
      'الإعدام الصحي (Stamping Out) للقطيع المصاب والمخالط تحت الإشراف البيطري لمنع تفشي البؤر الوبائية للمزارع المجاورة.',
      'الجمع اليومي للنافق في أكياس محكمة الغلق وحرقه في محرقة المزرعة أو دفنه فوراً في حفرة عميقة (≥ 1 متر) مع تغطيته بطبقة من الجير الحي (Quicklime) قبل الردم.',
      'فرض نطاق حجر صحي بقطر 3 – 10 كم حول بؤرة الإصابة ومنع حركة الطيور والمعدات داخله.',
    ],
    envAndSupport: [
      'إيقاف أي نقل للفرشة أو بيع «السردة» أو الذبح العشوائي خارج الإشراف الرسمي.',
      'حصر سجل المخالطين والسيارات والعاملين الذين زاروا المزرعة خلال آخر 14 يوماً لإخطار الجهة البيطرية.',
      'منع تواصل أي حيوانات ضالة أو طيور برية مائية مع النافق أو مخلفات العنبر.',
    ],
    recoveryAndBiosecurity: [
      'إعدام وحرق الفرشة القديمة بالكامل بعيداً عن المزرعة، وغسيل وتطهير العنبر والمعدات بمطهرات قوية (مثل Virkon-S أو الفورمالين أو TH4) تحت إشراف رسمي.',
      'ترك فترة راحة بيولوجية (Down-Time) طويلة بعد إتمام التطهير المزدوج وتغيير مغاطس البوابة والعنابر قبل أي إعادة تسكين مصرح بها.',
      'للدورات المستقبلية في المناطق الموبوءة: الالتزام باللقاحات الميتة الزيتية المطابقة جينياً (Clade matching) مثل bivalent H5 أو rHVT-H5 يوم 1 بالفقاسة مع متابعة HI بعد 3–4 أسابيع.',
    ],
    forbiddenActions: [
      'يُمنع منعاً باتاً محاولة العلاج أو بيع الطيور الحية أو بيض البؤرة المصابة.',
      'يُمنع إلقاء النافق في الترع أو الطرق أو إطعامه للحيوانات الضالة.',
      'يُمنع التحصين الاضطراري أثناء البؤرة النشطة (يعني لا تُعطِ لقاحاً لطائر مصاب فعلاً بفيروس H5؛ لأنه لن يحميه بل قد ينشر العدوى).',
    ],
    labConfirm: 'مسحات القصبة الهوائية والمجمع ← RT-PCR للتفريق القاطع بين H5 وH9 والنيوكاسل (+ HI للسيرولوجي).',
    source: { label: 'أرشيف الإنفلونزا ص 31–32 و36', archiveDocId: 'avian-influenza-salmonella' },
  },
  {
    id: 'lpai',
    disease: 'إنفلونزا الطيور منخفضة الضراوة (LPAI — H9N2)',
    urgency: 'high',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'يُؤجل أي لقاح حي حتى تمام التعافي',
    durationNote: 'عزل ومتابعة داعمة ومضاد ثانوي حتى التعافي وانتهاء الدورة',
    keyRedFlags: [
      'تدهور تنفسي وخشخرة وعطس وإفرازات عينية/أنفية',
      'ترفع النفوق بشكل حاد جداً عند تداخل E. coli أو IB أو الميكوبلازما',
      'تراجع استهلاك العلف ومعدل النمو وهبوط إنتاج البيض',
    ],
    immediateProtocol: [
      'العزل الفوري للعنبر المصاب وتقييد حركة العمال والأدوات مع تفعيل مغاطس الأقدام (Virkon-S 1% أو Aldecol 5%) وحماية العمالة بالكمامة والقفازات.',
      'ضبط البيئة والتهوية فوراً: رفع كفاءة التهوية لتقليل تركيز الأمونيا داخل العنبر مع الحفاظ على درجة حرارة دافئة ومنع التيارات الهوائية الباردة المباشرة.',
      'دعم المناعة ومضادات الأكسدة: إعطاء فيتامين C بجرعات عالية، مع فيتامين E + سيلينيوم لدعم المناعة وتقليل الإجهاد التأكسدي.',
      'السيطرة على العدوى البكتيرية الثانوية (المضاد لا يقتل الفيروس): استخدام مضاد حيوي تنفسي واسع المجال مثل الدوكسي سايكلين (Doxycycline)، أو التايلوزين (Tylosin)، أو التلميكوزين (Tilmicosin)، أو الفلورفينيكول (Florfenicol) للسيطرة على E. coli والميكوبلازما.',
      'إضافة مذيبات بلغم وموسعات شعب عند وجود خشخرة أو إفرازات مخاطية كثيفة لتقليل الاختناق.',
      'الرش الجوي الدوري بمطهر آمن في وجود الطيور (مثل Virkon-S المخفف بنسبة 1:200) لتقليل الحمل الفيروسي في هواء العنبر.',
      'تأجيل جميع التحصينات الحية المجدولة (خصوصاً تحصينات الجهاز التنفسي مثل ND/IB) لحين تعافي القطيع تماماً.',
      'سحب مسحات من القصبة الهوائية والمجمع وإرسالها لـ RT-PCR لنفي وجود عترات عالية الضراوة (H5) أو النيوكاسل.',
    ],
    envAndSupport: [
      'تجنب الإجهاد الحراري والزحام أو أي عمليات إمساك/نقل للطيور خلال ذروة الأعراض.',
      'إعطاء إلكتروليتات ومقويات كبد عند ارتفاع الحرارة أو طول كورس المضاد الحيوي.',
    ],
    recoveryAndBiosecurity: [
      'الاستمرار في تطبيق العزل حتى انتهاء الدورة تماماً، وعدم نقل طيور «السردة» لعنابر أخرى.',
      'بعد البيع: إزالة الفرشة وحرقها/نقلها بعيداً، تطهير شامل مزدوج، فترة راحة ≥ 14–21 يوماً، ثم تحصين وقائي ميت مطابق للعترة في الدورة القادمة مع فحص HI بعد 3–4 أسابيع.',
    ],
    forbiddenActions: [
      'يُؤجّل أي تحصين حي (خاصة التنفسي) لحين تعافي القطيع تماماً.',
      'لا تعتمد على المضاد الحيوي كعلاج للفيروس نفسه دون إصلاح التهوية ودعم المناعة.',
      'يُمنع تسويق طيور قبل إتمام فترة السحب الكاملة للمضاد المستخدم.',
    ],
    labConfirm: 'RT-PCR لمسحات القصبة الهوائية والمجمع (للتفريق عن H5 وND) + اختبار HI للمتابعة السيرولوجية.',
    source: { label: 'أرشيف الإنفلونزا ص 32–33 و36', archiveDocId: 'avian-influenza-salmonella' },
  },
  {
    id: 'nd',
    disease: 'النيوكاسل الضاري (Velogenic ND)',
    urgency: 'critical',
    emergencyVacStatus: 'conditional',
    emergencyVacLabel: 'مشروط (Avinew / Clone 30 فقط — LaSota محظور)',
    durationNote: 'كورس العزل الدوائي 5 – 7 أيام + تطهير جوي يومي + راحة 21 يوماً بعد الدورة',
    keyRedFlags: [
      'إسهال مائي أخضر زيتي ملتصق بريش المجمع',
      'شهيق بفرقعة وحشرجة تنفسية حادة وتورم بالوجه والعينين',
      'علامة فاصلة: التواء الرقبة (Torticollis) وشلل الأرجل والدوران حول النفس',
      'نزف نقطي على حلمات المعدة الغدية وتقرح بقع باير وتنكرز لوزتي الأعورين',
    ],
    immediateProtocol: [
      'البيئة الفورية (الخطوة 1): ارفع حرارة الدفايات 1 – 2°م عن المعتاد، افصل التيارات الهوائية المباشرة تماماً، وافتح التهوية السقفية العلوية فقط لشفط الأمونيا.',
      'العلاج بالماء 5 – 7 أيام (الخطوة 2 — قسّم اليوم فترتين 12 ساعة): صباحاً مضاد حيوي تنفسي (Tylosin أو Doxycycline أو Tylodox أو Enrofloxacin بجرعة 1 جم/1–2 لتر حسب العبوة) + موسع شعب ومذيب بلغم (Bromhexine 2% أو Mentofin أو Mentovet بجرعة 1 مل/2 لتر).',
      'مساءً (12 ساعة الثانية): رافع مناعة ومضاد إجهاد (فيتامين C + E + سيلينيوم مثل Vitamix C / E-Selenium 10% / C-Phos بجرعة 1 جم أو مل/لتر) + إلكتروليتات وأحماض أمينية (Hydrasip / Aminovit / Nutrivet بجرعة 1 جم/لتر لتعويض أملاح الإسهال الأخضر).',
      'حماية الكبد والغسيل الكلوي (بالتناوب 12 ساعة مساءً لمدة 3–5 أيام): مركب يحتوي Choline Chloride + Sorbitol + L-Carnitine + Silymarin + سترات صوديوم/بوتاسيوم (مثل Hepatovet / Renalin / Biotasid / Sorbitox / Heparenal بجرعة 1–2 مل/لتر).',
      'محفزات المناعة ومضادات الفيروسات الطبيعية صباحاً: مركبات محفزة للإنترفيرون أو مستخلصات عشبية (مثل Interferon/Intersem أو Beta-Glucans/Poly I:C أو Phyto-Guard/ViroStop) للمساعدة في كبح التكاثر الفيروسي خلال أول 5–7 أيام.',
      'الرش الجوي اليومي (الخطوة 3 — 1 إلى 2 مرة يومياً): أغلق الشفاطات 10–15 دقيقة ورُش رذاذاً ناعماً فوق رؤوس الطيور بأحد الخيارات: Virkon-S (5 جم/لتر ماء دافئ) أو TH4+ (1–2 مل/لتر) أو يود/يودوسبت/كيم يود (1–2 مل/لتر ماء دافئ) أو Mentofin/Eucalyptol (1 مل/لتر ماء دافئ).',
      'اليود في ماء الشرب (اختياري لتطهير الأمعاء والماء): 0.5 – 1 مل/لتر ماء — شرط أساسي: لا يُخلط أبداً مع أي دواء أو لقاح حي!',
      'الفرز والتخلص من النافق (الخطوة 4): اجمع النافق مرتين يومياً بأكياس مغلقة وادفنه بعمق ≥ 1 متر مع طبقة جير حي (Quicklime)، وافرز الطيور ذات الأعراض العصبية الصريحة (التواء رقبة/شلل) وتخلص منها فوراً لأنها لا تشفى وتنشر الفيروس.',
      'قرار التحصين الاضطراري (الخطوة 5 — لظاهرة التداخل الفيروسي خلال 24–48 ساعة): مسموح فقط إذا كانت الأعراض في أقل من 20–30% من القطيع ودون إصابة تنفسية مختلطة شديدة أو ارتفاع نافق دراماتيكي. الخيار الأول والأكثر أماناً: Avinew، والثاني: Clone 30 (رش خشن أو تقطير بالعين، أو ماء شرب إذا تعذر) مصحوباً بموسع شعب ومنشط كبد ومضاد حيوي خفيف.',
    ],
    schedule24h: [
      { slot: '12 ساعة صباحاً (5 – 7 أيام)', medication: 'مضاد حيوي تنفسي (Tylosin / Doxycycline / Tylodox / Enrofloxacin: 1 جم / 1–2 لتر) + موسع شعب (Mentofin / Bromhexine 2%: 1 مل / 2 لتر) ± محفز إنترفيرون/أعشاب', goal: 'منع العدوى البكتيرية الثانوية وتوسيع الشعب ودعم المناعة الفطرية' },
      { slot: '12 ساعة مساءً (5 – 7 أيام)', medication: 'فيتامين C + E + سيلينيوم (1 جم أو مل/لتر) + إلكتروليتات وأحماض أمينية (Aminovit/Hydrasip: 1 جم/لتر) + منشط كبد وغسول كلوي بالتناوب (Hepatovet/Renalin/Sorbitox: 1–2 مل/لتر لمدة 3–5 أيام)', goal: 'تعويض الجفاف والأملاح وطرد السموم الفيروسية ومنع النقرس' },
      { slot: 'رش جوي (1 – 2 مرة يومياً)', medication: 'Virkon-S (5 جم/لتر ماء دافئ) أو TH4+ (1–2 مل/لتر) أو يود (1–2 مل/لتر) أو Mentofin/Eucalyptol (1 مل/لتر)', goal: 'خفض الحمل الفيروسي في الهواء وتهدئة القصبة الهوائية (أغلق الشفاط 10–15 دقيقة)' },
    ],
    recoveryAndBiosecurity: [
      'بعد انتهاء الدورة وخروج القطيع (الخطوة 6): إزالة الفرشة وحرقها خارج المزرعة، غسل بالماء والمنظف، تطهير مزدوج (TH4+ 1% ثم Virkon-S أو الفورمالين)، وإغلاق العنبر فترة راحة لا تقل عن 21 يوماً.',
      'تجنّب تكرار الكارثة في الدورة القادمة عبر تطبيق برنامج النيوكاسل للمناطق الموبوءة (حي + زيتي ميت) وفحص HI بعد 3–4 أسابيع.',
    ],
    forbiddenActions: [
      'يُحظر تماماً استخدام لقاح LaSota في التحصين الاضطراري (رد فعله التنفسي الشديد يندمج مع الفيروس فيفجّر النفوق!).',
      'يُحظر التحصين الاضطراري نهائياً إذا تفشّت الأعراض بأكثر من 20–30% من القطيع أو وُجدت خشخرة حادة/ارتفاع نافق دراماتيكي (لأن جسم الطائر يكون منهكاً واللقاح الحي لن يلحق أن يبني مناعة بل يزيد النفوق).',
      'لا تخلط اليود أو أي مطهر مائي مع المضاد الحيوي أو اللقاح الحي أبداً (المطهر يبطل مفعول الدواء ويقتل فيروس اللقاح).',
    ],
    labConfirm: 'RT-PCR (جين F للتفريق بين العترة الضارية Velogenic واللقاحية Lentogenic) + اختبار HI (المستوى الحامي غالباً ≥ 2⁶ / 64).',
    source: { label: 'أرشيف النيوكاسل ص 40–50', archiveDocId: 'newcastle-disease-nd' },
  },
  {
    id: 'ib_renal',
    disease: 'التهاب الشعب الهوائية الكلوي (Renal IB)',
    urgency: 'high',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'العلاج داعم فقط (لا يوجد مضاد فيروسي)',
    durationNote: 'برنامج تنشيط المياه الثلاثي خلال أول 3 – 5 أيام',
    keyRedFlags: [
      'انتشار خاطف يصل 100% خلال 24 ساعة مع عطس وشخشخة',
      'إسهال مائي أبيض غزير باليورات يغرق الفرشة بالكامل (Wet Litter)',
      'عطش شديد وإقبال هائل على الماء (Polydipsia) وجفاف الجسم',
      'تضخم وشحوب الكلى الرخامي باليورات البيضاء بالحالبين',
    ],
    immediateProtocol: [
      'الضوابط البيئية الفورية: ارفع حرارة العنبر بمقدار 1 – 2°م فوق المعتاد (يقلل حاجة الطائر لحرق الطاقة لتدفئة جسمه فيخف العبء الأيضي على الكلى).',
      'الحد الأدنى من التهوية (Minimum Ventilation) دون تيارات هواء باردة مباشرة لطرد الأمونيا والرطوبة الناتجة عن بلل الفرشة الشديد.',
      'غسيل وتطهير خطوط المياه فوراً بضخ مطهر عضوي/كبدي أو بيروكسيد الهيدروجين لإزالة الريم والأحياء الدقيقة التي تتكاثر سريعاً مع زيادة شرب الماء.',
      'إدارة التغذية العاجلة: تقليل نسبة البروتين الخام في العلف مؤقتاً بنسبة 1 – 2% (أو إضافة نسبة من الذرة المجروشة مجاناً) لتخفيف الحمل الأيضي المكون لحامض اليوريك على الكلى.',
      'غسولات ومدرات الكلى (12 ساعة يومياً / أو الـ 8 ساعات الأولى لمدة 3–5 أيام): سترات البوتاسيوم/الصوديوم (Potassium/Sodium Citrate) أو كلوريد الأمونيوم (Ammonium Chloride) أو الهيكسامين (Hexamine) أو السوربيتول لتحميض البول وتذويب بلورات اليورات في الحالبين.',
      'تعويض الأملاح والإجهاد (الـ 8 ساعات الثانية): إلكتروليتات + فيتامين C (بجرعة 1 – 2 جم/لتر) + فيتامين E وسيلينيوم بالتبادل مع غسول الكلى لإعادة التوازن الحمضي-القاعدي للدم.',
      'منع العدوى البكتيرية الثانوية (الـ 8 ساعات الثالثة — دون إجهاد الكلى): استخدم فقط مضاداً حيوياً آمناً على الكلى مثل Doxycycline + Tylosin أو Aivlosin (Tylvalosin) أو Tilmicosin أو Florfenicol (بجرعات دقيقة ومتابعة الكلى) + موسع شعب ومذيب بلغم.',
    ],
    schedule24h: [
      { slot: '8 ساعات الأولى (صباحاً)', medication: 'غسول كلى ومدر بول (Potassium/Sodium Citrate أو Ammonium Chloride أو Hexamine أو Sorbitol)', goal: 'تحميض البول وتذويب ترسبات بلورات اليورات في الكلى والحالبين' },
      { slot: '8 ساعات الثانية (ظهراً)', medication: 'فيتامين C + إلكتروليتات (1 – 2 جم/لتر) + فيتامين E وسيلينيوم', goal: 'تعويض الأملاح المفقودة بالإسهال المائي ودعم المناعة وتقليل الإجهاد' },
      { slot: '8 ساعات الثالثة (مساءً)', medication: 'مضاد حيوي تنفسي آمن (Doxycycline / Tylosin / Aivlosin / Tilmicosin / Florfenicol) + موسع شعب', goal: 'السيطرة على E. coli والميكوبلازما الثانوية دون سمية كلوية' },
    ],
    envAndSupport: [
      'مراقبة وتجفيف الفرشة المبللة باستمرار (استبدال التكتلات وإضافة فرشة جافة) لمنع الكوكسيديا والكلوستريديا وارتفاع الأمونيا.',
      'إعطاء فيتامين A بجرعات مناسبة عند وجود شخشخة/عطس مصاحب لترميم خلايا القصبة الهوائية.',
    ],
    recoveryAndBiosecurity: [
      'لا تكرر نفس العثرة في الدورة القادمة: طبّق استراتيجية Protectotype (يوم 1 بالفقاسة H120/Ma5 + يوم 10–14 Var2 أو 4/91؛ وللبياض إضافة اللقاح الزيتي الميت عمر 14–18 أسبوعاً).',
      'التزم بفترة السحب لأي مضاد حيوي مستخدم قبل البيع.',
    ],
    forbiddenActions: [
      'تُمنع نهائياً المضادات السامة للكلى (Nephrotoxic): مجموعة السلفا (Sulfonamides)، الأمينوجليكوزيدات (Gentamicin / Neomycin)، والكوليستين (Colistin) بجرعات عالية أو لمدد طويلة!',
      'لا تُعطِ دواءً مضاداً للفيروسات غير معتمد؛ التركيز كلياً على دعم الكلى ومنع الثانوي.',
    ],
    labConfirm: 'RT-PCR (جين S1 لتحديد العترة الكلوية مثل Var2/IS885/QX) + قياس Uric Acid وCreatinine بالدم.',
    source: { label: 'أرشيف IB ص 20–22', archiveDocId: 'infectious-bronchitis-ib' },
  },
  {
    id: 'ib_resp',
    disease: 'التهاب الشعب الهوائية التنفسي (Respiratory IB)',
    urgency: 'high',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'العلاج داعم وموسعات شعب فقط',
    durationNote: 'دعم تنفسي وموسعات شعب لمدة 5 أيام متواصلة',
    keyRedFlags: [
      'عطس وصفير وصوت «خنفة وشخشخة» جماعي يشمل 100% من العنبر خلال 24 ساعة',
      'سدادات تجبنية صفراء عند تفرع القصبة الهوائية (Syrinx Caseous Plug) بلا نزف دموي صريح',
      'في البياض: انخفاض إنتاج البيض 20–70% وقشرة رقيقة/مجعدة وزلال مائي (Watery Albumen)',
    ],
    immediateProtocol: [
      'الضوابط البيئية الفورية: ارفع حرارة العنبر بمقدار 1 – 2°م فوق المعتاد لتخفيف الإجهاد التنفسي.',
      'تطبيق الحد الأدنى من التهوية (Minimum Ventilation) دون تيارات باردة مباشرة لخفض الأمونيا والغبار المهيج للأهداب.',
      'موسعات الشعب ومذيبات البلغم (أساس تقليل الاختناق): أضف Bromhexine أو Menthol & Eucalyptus oils في ماء الشرب أو بالرش بالرذاذ الناعم فوق الطيور لتسهيل طرد المخاط ومنع انسداد منطقة تشعب القصبة (Syrinx).',
      'ترميم بطانة الجهاز التنفسي: قدّم فيتامين A بجرعات عالية (بالماء أو الرش) لإعادة بناء وتجديد الخلايا الطلائية المخاطية المبطنة للقصبة الهوائية.',
      'تغطية العدوى البكتيرية الثانوية (E. coli / الميكوبلازما / الكلوستريديا) فقط عند وجود مؤشرات أو التهاب أكياس هوائية، بمضاد حيوي آمن مثل Doxycycline + Tylosin أو Aivlosin أو Tilmicosin أو Florfenicol.',
      'غسيل وتطهير خطوط المياه بمنتج آمن لإزالة البيوفيلم دون خلطه مع الأدوية.',
      'مراقبة الكلى والزرق الأبيض يومياً؛ فإذا ظهرت علامات العترة الكلوية انتقل فوراً لجدول تنشيط المياه الثلاثي (Renal IB) وتجنب أدوية الكلى السامة.',
    ],
    envAndSupport: [
      'في قطعان البياض: افحص جودة القشرة والزلال وسجّل نسبة الانخفاض وأرسل عينات لنفي تداخل ND أو EDS أو AI.',
      'دعم المناعة بفيتامين C وإلكتروليتات ومضاد إجهاد خلال ساعات الذروة أو عند ارتفاع النفوق.',
    ],
    recoveryAndBiosecurity: [
      'تنبيه للبياض والأمهات: تلف قناة البيض (Cystic Oviduct) الناجم عن عدوى مبكرة بأقل من أسبوعين لا يُعالج باللقاح لاحقاً — الوقاية الحتمية تبدأ من عمر يوم بالفقاسة + اللقاح الزيتي الميت عند 14–18 أسبوعاً.',
    ],
    forbiddenActions: [
      'لا تتجاهل سدادات التشعب الهوائي (Syrinx) لأنها السبب الرئيسي للاختناق السريع والصفير.',
      'لا تخلط المطهر المائي مع المضاد الحيوي أو الفيتامينات في نفس الخط.',
      'لا تستخدم السلفا أو الأمينوجليكوزيدات إذا ظهر أي تأثر كلوي.',
    ],
    labConfirm: 'RT-PCR (جين S1 لتحديد النمط الجيني GI-1/GI-13/GI-19/GI-23) + ELISA لمتابعة الأجسام المضادة.',
    source: { label: 'أرشيف IB ص 13–15 و20–23', archiveDocId: 'infectious-bronchitis-ib' },
  },
  {
    id: 'ibd',
    disease: 'مرض الجمبورو الحاد (IBD / vvIBD)',
    urgency: 'critical',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'ممنوع نهائياً (غلق نافذة التداخل الفيروسي)',
    durationNote: 'تستمر الأزمة 5 – 7 أيام؛ التركيز الكلي على حماية الكلى وتقليل الإجهاد',
    keyRedFlags: [
      'غالباً بعمر 3 – 6 أسابيع مع خمول وانتفاش ريش وتكدس وجلوس على العرقوب',
      'إسهال أبيض طباشيري/حليبي محاط بسائل مائي وتلطخ ريش المجمع (عكس غرق الفرشة الكلي في IB)',
      'تضخم أو نزف أو وذمة بغدة فابريشيوس (Bursa) مع أنزفة على عضلات الصدر والفخذ',
    ],
    immediateProtocol: [
      'السبب العلمي لمنع التحصين الاضطراري: يدمر الفيروس خلايا B-lymphocytes في غدة البرسا حصرياً (حضانة 2–3 أيام وكورس 5–7 أيام مقابل 5–8 أيام لتكوين مناعة اللقاح)، لذا تُغلق نافذة التداخل الفيروسي ولا يفيد اللقاح بل يضاعف النفوق!',
      'الإجراء البيئي الفوري (1): رفع درجة حرارة العنبر 1 – 2°م لتقليل الإجهاد الحراري واستهلاك الطاقة في التدفئة.',
      'الإجراء البيئي الفوري (2): زيادة التهوية اللطيفة لطرد الأمونيا والرطوبة دون إحداث أي تيار هواء بارد مباشر على الطيور.',
      'تعديل برنامج التغذية مؤقتاً: تصويم/رفع العلف لمدة 2 – 3 ساعات يومياً لأن استقلاب البروتين يولّد حمض اليوريك الذي يجهد الكلى المترسبة بالأملاح، مع تشجيع الطيور على شرب الماء لتعويض الجفاف.',
      'تطبيق جدول مياه الشرب الثلاثي (3 × 8 ساعات يومياً لمدة 5–7 أيام):',
      '• (8 ساعات) خوافض حرارة ومضادات نزيف ومسكنات ألم لتقليل الحمى ودعم الشعيرات الدموية والنزف الداخلي في البرسا والعضلات.',
      '• (8 ساعات) غسول كلى ومدر بول ومحمض ماء: سترات بوتاسيوم أو صوديوم (تعادل الحموضة وتذوب اليورات) + خل عضوي/حمض أسيتيك 5% (2 – 3 سم³/لتر) + أكسالات البوتاسيوم أو السوربيتول كمدر بول طبيعي.',
      '• (8 ساعات) إلكتروليتات معالجة الجفاف (NaCl + KCl + NaHCO₃ + Glucose) + فيتامين E وسيلينيوم + فيتامين C + بيتاين (Betaine) + كولين كلورايد (Choline Chloride) + سيليمارين (Silymarin) لحماية الكبد وتنشيط المناعة.',
      'مضاد حيوي خفيف آمن على الكلى يُضاف فقط عند ثبوت عدوى بكتيرية ثانوية (مثل E. coli)، نظراً للكبت المناعي الناتج عن إصابة البرسا.',
    ],
    schedule24h: [
      { slot: '8 ساعات الأولى', medication: 'خوافض حرارة ومضادات نزيف ومسكنات ألم (حسب التوصية البيطرية)', goal: 'خفض الحمى وتقليل النزف الداخلي في البرسا وعضلات الصدر والفخذ' },
      { slot: '8 ساعات الثانية', medication: 'سترات بوتاسيوم/صوديوم + خل عضوي/حمض أسيتيك 5% (2–3 سم³/لتر) + سوربيتول أو أكسالات البوتاسيوم', goal: 'غسيل الكلى وإذابة ترسبات اليورات ومنع الفشل الكلوي' },
      { slot: '8 ساعات الثالثة', medication: 'إلكتروليتات (NaCl/KCl/NaHCO₃/Glucose) + فيتامين E/Se + فيتامين C + Betaine + Choline + Silymarin', goal: 'تعويض الجفاف الحاد وحماية الكبد ودعم الخلايا الليمفاوية المتبقية' },
    ],
    recoveryAndBiosecurity: [
      'بسبب الكبت المناعي (Immunosuppression) بعد الجمبورو: راقب القطيع جيداً ضد العدوى الثانوية (إيكولاي/أدينو/ريو) خلال الأسابيع التالية.',
      'بعد البيع: فيروس الجمبورو شديد المقاومة (غير مغلف)؛ يتطلب تطهيراً قوياً (الفورمالين، Virkon-S، أو جلوتارالدهيد + أمونيوم رباعي) مع تجريف كامل للفرشة وفترة راحة لا تقل عن 14 – 21 يوماً.',
    ],
    forbiddenActions: [
      'يُحظر تماماً إجراء التحصين الاضطراري الحي أثناء تفشي الجمبورو (أي لا تُعطِ لقاح جمبورو حي بعد ظهور المرض؛ لأن الفيروس يكون قد دمّر غدة البرسا المسؤولة عن صنع المناعة، ودورة المرض أسرع من وقت عمل اللقاح، فيزيد الإجهاد والنفوق بلا أي فائدة).',
      'تُمنع نهائياً الأدوية السامة/المجهدة للكلى: مجموعة السلفوناميد (Sulfonamides)، الأمينوجليكوزيدات (Gentamicin / Neomycin / Streptomycin)، والكوليستين (Colistin) بجرعات عالية!',
      'لا تترك البروتين المرتفع مستمراً دون فترة إراحة قصيرة (رفع العلف 2–3 ساعات يومياً) عند ارتفاع اليورات والنفوق.',
    ],
    labConfirm: 'RT-PCR (جين VP2) + تشريح البرسا والفحص النسيجي (تفريغ وضمور الخلايا الليمفاوية بالبرسا مع ترسبات فيبرينية) + Biochemical Uric Acid.',
    source: { label: 'أرشيف الجمبورو ص 18–19 و25–26', archiveDocId: 'gumboro-ibd' },
  },
  {
    id: 'ilt',
    disease: 'التهاب الحنجرة والقصبة الهوائية المعدي (ILT)',
    urgency: 'critical',
    emergencyVacStatus: 'conditional',
    emergencyVacLabel: 'وفق تقييم بيطري فوري (تقطير بالعين فقط للطيور غير المصابة)',
    durationNote: 'عزل ميكانيكي صارم + تهدئة القصبة الهوائية ومنع الاختناق',
    keyRedFlags: [
      'علامة مؤكدة: سعال دموي (Hemoptysis) وتناثر قطرات دم على الجدران والفرشة وخطوط السقايات',
      'وضع المستجدي (Pump-handle respiration): مد الرقبة للأعلى والأمام مع فتح الفم كلياً عند الشهيق',
      'التهاب ملتحمة حاد وإفرازات صديدية وإغلاق العينين',
      'تشريحياً: تجلط دموي صريح (Blood Cast) أو غشاء متخثر يسد القصبة الهوائية دون أعراض عصبية',
    ],
    immediateProtocol: [
      'العزل الميكانيكي الصارم فوراً: فيروس ILT شديد العدوى وينتقل بسرعة على الملابس والأحذية وأطباق البيض والأدوات — خصص عمالة منفصلة تماماً للعنبر المصاب ومغاطس أقدام فعالة.',
      'التفريق الميداني الفوري عن ND وIB: لا توجد أي أعراض عصبية ولا إسهال أخضر زيتي، والزرق طبيعي/أبيض خفيف؛ المميز القاطع هو السعال الدموي وتجلطات الدم (Blood Casts) داخل القصبة.',
      'خفض الإجهاد والتهيج فوراً: منع التيارات الهوائية المباشرة، تقليل الغبار والأمونيا، خفض الإضاءة نسبياً لتقليل حركة الطيور ونوبات الاختناق، وتجنب أي إمساك غير ضروري.',
      'موسعات الشعب ومذيبات البلغم لتسهيل طرد التجلطات والمخاط ومنع الاختناق (مثل Bromhexine أو المستخلصات العطرية/المنثول بجرعات هادئة) مع فيتامين A وC وإلكتروليتات لدعم الأغشية المخاطية.',
      'استخدام مضاد حيوي فقط للعدوى البكتيرية الثانوية (المضادات الحيوية لا تعالج فيروس الهربس ILTV نفسه).',
      'استشارة الطبيب البيطري فوراً لتقييم التحصين الاضطراري بالتقطير في العين (Eye drop) للطيور/العنابر المجاورة التي لم تُصب بعد لاحتواء البؤرة.',
      'الجمع اليومي للنافق في أكياس مغلقة والتخلص الآمن بالدفن العميق مع الجير الحي أو المحرقة.',
    ],
    envAndSupport: [
      'مراقبة خطوط المياه والأدوات وتطهيرها لمنع انتقال الإفرازات التنفسية الدموية بين الطيور.',
      'الحفاظ على حرارة مريحة للعنبر لمنع الإجهاد الحراري أو البارد.',
    ],
    recoveryAndBiosecurity: [
      'قد تبقى الطيور المتعافية حاملة للفيروس (Latency لكونه فيروس هربس)؛ لذلك يُمنع خلطها بدفعات جديدة أو نقلها لمزارع أخرى!',
      'بعد إخلاء المزرعة: تطهير شامل ومزدوج وفترة راحة ≥ 14–21 يوماً، واعتماد التقطير بالعين (TCO أو HVT-ILT حسب البرنامج) للدورات القادمة بالمناطق الموبوءة.',
    ],
    forbiddenActions: [
      'لا تُعطِ لقاحات CEO في ماء الشرب أو الرش بشكل عشوائي أثناء أزمة حادة دون إشراف بيطري.',
      'لا تعتمد على المضادات الحيوية كعلاج لفيروس الهربس نفسه.',
      'لا تخلط الطيور المتعافية بقطعان جديدة لاحتمال بقاء حالة الحمل الفيروسي.',
    ],
    labConfirm: 'PCR + الفحص النسيجي لوجود الأجسام الاحتوائية داخل أنوية الخلايا الظهارية للقصبة الهوائية.',
    source: { label: 'فصل ILT وأرشيف IB ص 13–15', chapterSlug: 'infectious-laryngotracheitis' },
  },
  {
    id: 'ecoli',
    disease: 'الكوليباكتيريوز الجهازي وتسمم الدم (E. coli)',
    urgency: 'high',
    emergencyVacStatus: 'not_applicable',
    emergencyVacLabel: 'بكتيري انتهازي — يعالج بمضاد وفق AST وإصلاح السبب',
    durationNote: 'كورس مضاد حسب AST + 3 أيام خافض حرارة + 3–5 أيام بروبيوتيك بعد الانتهاء',
    keyRedFlags: [
      'أكياس هوائية عكرة وسميكة ممتلئة بكتل فيبرينية صفراء متجبنة (Caseous plugs — لا رغوة صابون)',
      'التهاب التامور الفيبريني (Pericarditis) والتهاب محفظة الكبد (Perihepatitis) بطبقة صفراء تُقشر بسهولة',
      'التهاب سرة وكيس صفار بالكتاكيت أو تورم مفاصل بسائل كريمي/متجبن',
    ],
    immediateProtocol: [
      'القاعدة الميدانية الذهبية: E. coli بكتيريا انتهازية — أصلِح السبب الأولي أولاً (أمونيا، سوء تهوية، تلوث مياه، IB، أو MG) وإلا سيتوقف النفوق مؤقتاً ثم ينتكس القطيع خلال أيام! (السيطرة على الميكوبلازما وND وIB تقضي على 80% من القولونيات الجهازية).',
      'إجراء العزل البكتيري (MacConkey Agar) واختبار الحساسية للمضادات الحيوية (AST) لاختيار الدواء الأدق وتجنب المقاومة الدوائية.',
      'خيارات التآزر الدوائي (Synergism) المذكورة بالمصدر للحالات الشديدة والمختلطة: أموكسيسيلين + كوليستين | دوكسي سايكلين + كوليستين | إنروفلوكساسين + كوليستين (تغطي الإصابة الجهازية والمعوية معاً — مع مراجعة الكلى وفترة السحب!).',
      'تعديل الخيار عند تأثر الكلى: إذا أظهر التشريح احتقاناً في الكلى أو ترسب أملاح اليورات، استبدل السلفا والكوليستين العالي بالأموكسيسيلين أو الفلورفينيكول.',
      'خافضات الحرارة ومضادات الالتهاب لمدة 3 أيام: باراسيتامول (Paracetamol) أو حمض الساليسيليك (الأسبرين) في مياه الشرب لتقليل الحمى وتخفيف تكوّن الإفرازات الفيبرينية حول القلب والكبد.',
      'مذيبات البلغم وموسعات الشعب (Mucolytics): برومهيكسين أو مستخلصات المنتول والزعتر (عند وجود أعراض تنفسية وتجبن بالأكياس الهوائية) لتقليل الاختناق.',
      'دعم المناعة وترميم الأغشية المخاطية: فيتامين A (لإعادة بناء الخلايا الطلائية التالفة) + فيتامين E وسيلينيوم + فيتامين C (لرفع كفاءة البلعمة Phagocytosis وخفض الإجهاد التأكسدي).',
      'منشطات الكبد ومضاد السموم فور انتهاء المضاد: لأن الإيكولاي تفرز سموماً داخلية (Endotoxins) عند موتها بفعل المضاد الحيوي!',
    ],
    envAndSupport: [
      'ضبط التهوية الدنيا لخفض الأمونيا (الأمونيا تشل أهداب القصبة الهوائية Cilia وتفتح الباب للإيكولاي) دون تيارات باردة.',
      'تطهير خطوط المياه والبيوفيلم يومياً بثاني أكسيد الكلور (Chlorine Dioxide) أو فوق أكسيد الهيدروجين + الفضة (أوقفه فقط أثناء ساعات المضاد الحيوي إذا تعارض معه ثم استأنفه فوراً).',
      'إزالة تكتلات الفرشة المبللة أسفل السقايات وتقليبها أو إضافة جير مطفأ / فرشة جافة.',
    ],
    recoveryAndBiosecurity: [
      'إعادة تأهيل الأمعاء: فور الانتهاء من المضاد الحيوي بيوم واحد، قدّم بروبيوتيك + أحماض عضوية لمدة 3 – 5 أيام لاستعادة توازن الفلورا المعوية ومنع الانتكاس.',
      'تشديد تطهير بيض التفريخ والفقاسات لمنع التهاب السرة في الدورات القادمة.',
      'الالتزام التام بفترة السحب المكتوبة على نشرة كل مضاد حيوي قبل البيع.',
    ],
    forbiddenActions: [
      'تجنّب مركبات السلفا أو الجرعات العالية من الكوليستين عند وجود احتقان كلوي أو ترسب يورات.',
      'لا تستخدم البنسلين أو الأموكسيسيلين أو السيفالوسبورينات لعلاج الميكوبلازما المصاحبة (تفتقر لجدار الخلية فهي مقاومة تماماً).',
      'لا تعتمد على المضاد الحيوي وحده دون إصلاح التهوية والمياه والسبب الفيروسي الأولي.',
    ],
    labConfirm: 'عزل على MacConkey Agar (مستعمرات وردية مخمرة للاكتوز) + اختبار الحساسية للمضادات (AST).',
    source: { label: 'أرشيف الإيكولاي والميكوبلازما ص 41–46', archiveDocId: 'ecoli-mycoplasma' },
  },
  {
    id: 'adenovirus',
    disease: 'عدوى الأدينو (IBH / استسقاء التامور HPS / AGE)',
    urgency: 'high',
    emergencyVacStatus: 'forbidden',
    emergencyVacLabel: 'لا يوجد علاج فيروسي — دعم وتحذير من مضادات السموم',
    durationNote: 'علاج داعم حذر مع تأكيد فوري عبر PCR',
    keyRedFlags: [
      'نفوق مفاجئ بنسبة 2 – 40% (وقد يصل 80% ويستمر 9–14 يوماً) غالباً بعمر 3–8 أسابيع',
      'خمول والوقوف مغمض العين (تقليص حجم العين) ولا يتحرك عند هَشّه + شحوب الوجه والعرف والدلايات',
      'كبد متضخم وهش أصفر مع بقع نخرية أحمر أرجواني أو نزف تحت المحفظة',
      'سائل شفاف أصفر حول القلب (استسقاء التامور HPS) أو تآكل وقرحة بطانة القانصة (AGE بعمر 10–12 يوماً)',
    ],
    immediateProtocol: [
      'الفحص التأكيدي الفوري عبر PCR: اسحب عينات من الكبد/الطيور المصابة للتفريق القاطع بين الأدينو (FAdV 4/8/2) وبين الجمبورو والريو والسموم الفطرية والتسمم بالسلفا ونقص فيتامين K.',
      'تذكّر التحذير الحقلي الحاسم (أرشيف الأدينو ص 6): الفيروس شديد المقاومة (DNA غير مغلف يتحمل 60°م لمدة 30 دقيقة وpH من 3 إلى 9)، وعند الإصابة بالأدينو فإن وضع مضاد سموم أو مضاد كلوي يزيد معدل النفوق أكثر!',
      'العزل وتقليل الإجهاد الفوري: توفير تدفئة وتهوية مناسبة وماء نقي وتقليل التعامل اليدوي أو الإزعاج داخل العنبر.',
      'دعم عام خفيف ومتزن (فيتامينات وأملاح/إلكتروليتات ومضادات إجهاد وفق إشراف بيطري حذر لتقليل الضغط على الكبد والكلى).',
      'المضادات الحيوية تُستخدم فقط عند وجود دليل تشريحي أو مخبري على عدوى بكتيرية ثانوية مصاحبة (المضاد لا يقتل فيروس الأدينو نفسه).',
      'توثيق مصدر الكتاكيت وقطيع الأمهات (لأن الانتقال الرأسي عبر بيض التفريخ هو المسار الرئيسي وغالباً لا تظهر الأعراض إلا بعد الأسبوع الثالث).',
      'الجمع الآمن للنافق مرتين يومياً والتخلص منه بالحرق أو الدفن العميق مع الجير الحي.',
    ],
    envAndSupport: [
      'التفريق عن الأمراض الكابتة للمناعة (IBD وCAV) التي تمهد لظهور IBH كعدوى ثانوية شديدة.',
      'مراجعة جودة العلف وظروف التخزين لنفي السموم الفطرية دون التسرع بوضع مضادات سموم قبل نفي الأدينو مخبرياً!',
    ],
    recoveryAndBiosecurity: [
      'فيروس الأدينو مقاوم جداً للمطهرات العادية والمذيبات الدهنية وللحرارة والـ pH؛ يلزم غسيل وتطهير صارم بمطهرات قوية (مثل الفورمالين أو المؤكسدات القوية أو الأمونيوم الرباعية + ألدهيدات) مع فترة راحة بيولوجية كافية.',
      'الوقاية في الدورات القادمة: تحصين الأمهات بلقاح زيتي ميت يحتوي النمطين المصليين 4 و8 (بعمر 8 و18 أسبوعاً) أو تحصين الكتاكيت بعمر يوم تحت جلد الرقبة بلقاح IBH/HP عند عدم معرفة مصدر الكتاكيت.',
    ],
    forbiddenActions: [
      'تحذير حقلي مباشر: عند الإصابة بالأدينو لا تضع مضاد سموم ولا مضاد كلوي عشوائياً لأنهما يرفعان نسبة النفوق!',
      'لا تتجاهل فحص PCR بعمر يوم عند الشك في مصدر الكتاكيت لحفظ حق المزرعة.',
    ],
    labConfirm: 'PCR (وتوصيف السيروتيب 1 / 2 / 4 / 8) + فحص نسيجي لوجود الأجسام الاحتوائية داخل نواة خلايا الكبد (Intranuclear Inclusion Bodies).',
    source: { label: 'أرشيف فيروس الأدينو ص 5–6', archiveDocId: 'avian-adenovirus' },
  },
  {
    id: 'heat_stress_toxic',
    disease: 'الإجهاد الحراري الحاد / السالمونيلا / الكوليرا الحادة',
    urgency: 'high',
    emergencyVacStatus: 'not_applicable',
    emergencyVacLabel: 'تدخل إداري / علاجي فوري حسب المسبب',
    durationNote: 'التصنيف الفوري يحدد الإنقاذ خلال أول ساعة',
    keyRedFlags: [
      'إجهاد حراري: لهث شديد ومد الأجنحة وإسهال مائي ونفوق مفاجئ في ساعات الذروة',
      'سالمونيلا (بولوروم): إسهال أبيض طباشيري ملتصق بالمخرج ونفوق مرتفع بالكتاكيت | (تيفود): كبد متضخم أخضر برونزي',
      'كوليرا الطيور: تسمم دموي حاد ونفوق مفاجئ وإسهال مائي أخضر وتورم الدلايات بالطيور البالغة',
    ],
    immediateProtocol: [
      'أولاً — عند الإجهاد الحراري الحاد: ارفع سرعة الهواء والتهوية القصوى وشغّل ألواح التبريد، أوقف تقديم العلف مؤقتاً خلال ساعات ذروة الحرارة لتخفيف الحرارة الأيضية، وقدّم ماءً بارداً مضافاً إليه فيتامين C وإلكتروليتات لتعويض الأملاح واختلال حموضة الدم، مع منع أي إمساك أو حركة داخل العنبر.',
      'ثانياً — عند الاشتباه بالسالمونيلا (بولوروم / تيفود / برا تيفود): عزل فوري وحماية العاملين (مرض مشترك خطير عبر اللحوم والبيض وخاصة البرا تيفود!). اسحب عينات للعزل واختبار الحساسية (AST). تذكّر القاعدة العلمية: المضادات الحيوية ليست حلاً لاستئصال البولوروم ولا تقضي على حالة الحمل البكتيري في التيفود.',
      'في قطعان الأمهات والجدود (السالمونيلا): نفّذ اختبار التلزن السريع بالدم (SAT / SPA) فوراً لاكتشاف الأمهات الحاملة للمرض واستبعادها لمنع الانتقال الرأسي عبر البيض.',
      'ثالثاً — عند الاشتباه بكوليرا الطيور الحادة (Pasteurella multocida): عزل صارم + جمع فوري للنافق مرتين يومياً وحرقه أو دفنه مع جير حي (مصدر رئيسي لنشر الميكروب للقطيع وللحيوانات الضالة).',
      'استخدم المضاد الحيوي المناسب ضد الكوليرا بناءً على تقييم الطبيب البيطري واختبار الحساسية (AST) والتشريعات المحلية، مع الانتباه لاحتمال عودة الإصابة بعد إيقاف العلاج عند بقاء طيور حاملة.',
      'المكافحة العاجلة للنواقل: القوارض (الفئران والجرذان) هي المخزن الرئيسي للسالمونيلا، والطيور البرية والحيوانات السائبة مصدر رئيسي للكوليرا.',
    ],
    envAndSupport: [
      'تعقيم مياه الشرب (كلور 2 – 5 ppm أو UV) بعد إتمام أي كورس علاجي، وتخزين العلف في صوامع مغلقة لمنع تلوثه ببراز القوارض والطيور البرية.',
      'عدم الإبقاء على أي بقايا علف قديم أو فرشة مبللة وتنفيذ نظام الدفعة الواحدة (All-In / All-Out).',
    ],
    recoveryAndBiosecurity: [
      'بعد بؤرة كوليرا أو نيوكاسل: يمكن رفع تركيز Biocid-30 إلى 1 لتر / 100 لتر ماء للتطهير، مع التنظيف الجاف والغسيل والتطهير المزدوج وفترة راحة ≥ 14–21 يوماً.',
      'الالتزام التام بفترة السحب المكتوبة في نشرة أي مضاد حيوي مستخدم قبل الذبح أو بيع البيض.',
    ],
    forbiddenActions: [
      'يُمنع الاعتماد على المضادات الحيوية لاستئصال البولوروم أو التيفود في الأمهات بدلاً من برامج الاستبعاد والفحص (SAT/العزل).',
      'يُمنع تسويق طيور أو بيض قبل انقضاء فترة السحب الكاملة لأي دواء علاجي.',
      'يُمنع تقديم العلف أو إجهاد الطيور في ذروة الموجة الحرارية.',
    ],
    labConfirm: 'عزل بكتيري واختبار حساسية (AST) للسالمونيلا والكوليرا + اختبار التجمع على الشريحة (SAT) للكشف السريع عن الأمهات الحاملة للسالمونيلا.',
    source: { label: 'فصول السالمونيلا والكوليرا ومقدمة الأمراض', chapterSlug: 'fowl-cholera' },
  },
];

export const EMERGENCY_CONTRAINDICATIONS = [
  {
    situation: 'التهاب الشعب الكلوي (Renal IB)',
    forbidden: 'السلفوناميدات، الجنتاميسين، النيومايسين، الكوليستين بجرعات عالية/طويلة',
    reason: 'سمية كلوية حادة وترسيب بلوري بالأنابيب الكلوية يضاعف النفوق.',
  },
  {
    situation: 'التحصين الاضطراري للنيوكاسل (ND)',
    forbidden: 'عترة LaSota (وأي تحصين إن أصيب > 20–30% أو وُجدت خشخرة شديدة)',
    reason: 'رد الفعل التنفسي الشديد يندمج مع الفيروس الضاري فيفجر النفوق.',
  },
  {
    situation: 'تفشي الجمبورو الحاد (IBD)',
    forbidden: 'التحصين الاضطراري الحي (إعطاء لقاح حي بعد ظهور المرض)',
    reason: 'الفيروس يدمّر غدة البرسا الوحيدة القادرة على صنع المناعة، ودورته (5–7 أيام) أسرع من تكوّن مناعة اللقاح (5–8 أيام)، فيزيد النفوق بلا فائدة.',
  },
  {
    situation: 'إنفلونزا عالية الضراوة (HPAI — H5)',
    forbidden: 'العلاج أو بيع الطيور الحية أو نقل النافق',
    reason: 'مرض وبائي سيادي عالي الخطورة ومشترك مع الإنسان — يتطلب إبلاغاً رسمياً وإعداماً صحياً وحجراً.',
  },
  {
    situation: 'عدوى فيروس الأدينو (IBH / HPS)',
    forbidden: 'إضافة مضاد سموم أو مضاد كلوي عشوائياً أثناء التفشي',
    reason: 'ورد في مرجع الأدينو الميداني ص 6 أن كليهما يرفع النفوق خلال الإصابة النشطة.',
  },
  {
    situation: 'إصابة الميكوبلازما (MG / MS)',
    forbidden: 'البنسلين، الأموكسيسيلين، السيفالوسبورينات (كمضاد للميكوبلازما)',
    reason: 'هذه الأدوية تعمل على تدمير «جدار الخلية» البكتيرية، والميكوبلازما ليس لها جدار خلية أصلاً فتكون مقاومة لها تماماً.',
  },
  {
    situation: 'حقن لقاح زيتي بارد أو لطيور مريضة',
    forbidden: 'الحقن المباشر من الثلاجة أو في قطيع منهك/هزيل',
    reason: 'يسبب تكتلات وخراريج تحت الجلد/العضل (Granulomas) وصدمة حرارية وفشل تكوين المناعة.',
  },
];

export type EmergencyGlossaryCategory =
  | 'التحصين والطوارئ'
  | 'المناعة والأمراض'
  | 'الأدوية والمحظورات'
  | 'التشخيص والتحاليل'
  | 'العلامات والتشريح';

export interface EmergencyGlossaryTerm {
  id: string;
  term: string;
  category: EmergencyGlossaryCategory;
  simpleMeaning: string;
  whyItMatters: string;
  scenarios: string[];
}

export const EMERGENCY_GLOSSARY: EmergencyGlossaryTerm[] = [
  {
    id: 'emergency-vac',
    term: 'التحصين الاضطراري الحي (Emergency Vaccination)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'إعطاء لقاح حي بسرعة للقطيع بعد ظهور المرض فعلاً، على أمل إنقاذ الطيور التي لم تُصب بعد.',
    whyItMatters: 'لا يصلح لكل الأمراض! يُسمح به بشروط صارمة جداً في النيوكاسل (بـ Avinew أو Clone 30 فقط) وفي ILT بالتقطير للطيور السليمة، لكنه محظور تماماً في الجمبورو والإنفلونزا عالية الضراوة لأنه يزيد النفوق.',
    scenarios: ['hpai', 'lpai', 'nd', 'ibd', 'ilt'],
  },
  {
    id: 'viral-interference',
    term: 'التداخل الفيروسي (Viral Interference)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'ظاهرة بيولوجية يدخل فيها فيروس اللقاح الضعيف ليشغل نفس المستقبلات في خلايا الطائر، فيزاحم الفيروس القوي ويمنعه مؤقتاً من التكاثر.',
    whyItMatters: 'هذه هي الفكرة الوحيدة للتحصين الاضطراري في بداية النيوكاسل (خلال 24–48 ساعة)، أما في الجمبورو فتكون نافذتها مغلقة لأن الفيروس دمّر غدة البرسا أصلاً.',
    scenarios: ['nd', 'ibd'],
  },
  {
    id: 'bursa',
    term: 'غدة فابريشيوس (البرسا / Bursa of Fabricius)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'غدة صغيرة فوق فتحة المجمع مباشرة، وهي «مصنع المناعة» الرئيسي للكتاكيت الصغار لإنتاج الأجسام المضادة.',
    whyItMatters: 'فيروس الجمبورو يضرب هذه الغدة تحديداً ويدمّرها، لذلك يصبح القطيع ضعيف المناعة وعرضة لأي ميكروب آخر، ولا يستطيع الاستجابة للقاح حي جديد.',
    scenarios: ['ibd', 'adenovirus'],
  },
  {
    id: 'b-lymphocytes',
    term: 'خلايا B-lymphocytes',
    category: 'المناعة والأمراض',
    simpleMeaning: 'نوع من خلايا الدم البيضاء الموجودة في غدة البرسا، وهي المسؤولة عن تصنيع الأجسام المضادة التي تقاتل الفيروسات.',
    whyItMatters: 'تدميرها في مرض الجمبورو يعني أن جسم الطائر يفقد قدرته على بناء مناعة جديدة من اللقاحات لفترة طويلة.',
    scenarios: ['ibd'],
  },
  {
    id: 'immunosuppression',
    term: 'الكبت المناعي (Immunosuppression)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'ضعف شديد أو توقف مؤقت/دائم في جهاز مناعة الطائر، فيفشل في مقاومة الأمراض البسيطة ولا يستجيب للتحصينات جيداً.',
    whyItMatters: 'يحدث بعد الجمبورو أو الأدينو أو السموم الفطرية، ويجعل الإيكولاي والميكوبلازما يهاجمون القطيع بقوة مضاعفة.',
    scenarios: ['ibd', 'adenovirus', 'ecoli'],
  },
  {
    id: 'nephrotoxic',
    term: 'الأدوية السامة للكلى (Nephrotoxic)',
    category: 'الأدوية والمحظورات',
    simpleMeaning: 'مضادات حيوية تتعب الكلى وقد تترسب داخل أنابيبها الدقيقة، فتزيد الطين بلة إذا كانت الكلى ملتهبة أو متورمة أصلاً.',
    whyItMatters: 'تشمل السلفوناميد (السلفا)، الجنتاميسين، النيومايسين، الستربتومايسين، والكوليستين بجرعة عالية — وتُمنع تماماً في الجمبورو وIB الكلوي وأي حالة بها ترسب يورات.',
    scenarios: ['ib_renal', 'ibd', 'ecoli', 'ib_resp'],
  },
  {
    id: 'urates',
    term: 'اليورات / حمض اليوريك (Urates / Uric Acid)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'الفضلات البيضاء الطباشيرية التي يطرحها الطائر مع الزرق (بديل البول في البشر)، وتكثر جداً عند هضم البروتين أو الجفاف.',
    whyItMatters: 'عندما تفشل الكلى أو يجف الطائر، تتراكم هذه الأملاح البيضاء على الكلى والحالبين وتسبب الموت السريع، لذا نُخفف البروتين ونستخدم سترات وغسول كلى.',
    scenarios: ['ib_renal', 'ibd', 'ecoli'],
  },
  {
    id: 'withdrawal-period',
    term: 'فترة السحب (Withdrawal Period)',
    category: 'الأدوية والمحظورات',
    simpleMeaning: 'عدد الأيام التي يجب أن تنتظرها بعد آخر جرعة دواء قبل بيع الطيور للذبح أو تسويق البيض، حتى ينظف جسم الطائر من بقايا الدواء.',
    whyItMatters: 'البيع قبل انتهاء هذه الفترة يعرض المستهلك لبقايا مضادات حيوية ضارة، كما قد تختلف مدة سحب اللحم عن البيض لنفس الدواء.',
    scenarios: ['lpai', 'nd', 'ib_renal', 'ecoli', 'heat_stress_toxic'],
  },
  {
    id: 'secondary-infection',
    term: 'العدوى البكتيرية الثانوية (Secondary Infection)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'بكتيريا مثل الإيكولاي أو الميكوبلازما تستغل ضعف الطائر بسبب فيروس (مثل النيوكاسل أو الإنفلونزا أو IB)، فتهاجمه وتضاعف النفوق.',
    whyItMatters: 'المضاد الحيوي وقت الفيروسات لا يقتل الفيروس نفسه، وإنما يُعطى فقط لكبح هذه البكتيريا الانتهازية التي تقتل معظم الطيور.',
    scenarios: ['lpai', 'nd', 'ib_renal', 'ib_resp', 'ibd', 'ilt', 'adenovirus'],
  },
  {
    id: 'opportunistic',
    term: 'بكتيريا انتهازية (Opportunistic)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'ميكروب موجود أصلاً حول الطيور ولا يمرضها طالما العنبر نظيف، لكنه ينتهز أي خطأ (أمونيا، برد، ماء ملوث، فيروس) ليسبب أزمة كبيرة.',
    whyItMatters: 'أشهر مثال هو الإيكولاي (E. coli)؛ لذلك إعطاء مضاد حيوي بدون إصلاح التهوية والماء يجعل المرض يرجع فوراً بعد أيام.',
    scenarios: ['ecoli', 'ib_resp'],
  },
  {
    id: 'zoonotic',
    term: 'مرض مشترك مع الإنسان (Zoonotic)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'مرض ينتقل من الطيور المريضة أو منتجاتها (بيض/لحم/رذاذ/زرق) إلى البشر ويسبب لهم إصابة خطيرة.',
    whyItMatters: 'مثل إنفلونزا الطيور عالية الضراوة (H5) والسالمونيلا (خصوصاً البرا تيفود) — لذلك كمامة N95 والقفازات والنظافة الصارمة إلزامية لحماية العمال.',
    scenarios: ['hpai', 'lpai', 'heat_stress_toxic'],
  },
  {
    id: 'stamping-out',
    term: 'الإعدام الصحي (Stamping Out)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'التخلص الرسمي الآمن من القطيع المصاب والمخالط بالكامل تحت إشراف الطب البيطري لمنع تحول المزرعة إلى بؤرة تعدي مزارع المنطقة كلها.',
    whyItMatters: 'هو الإجراء القانوني والمعتمد عالمياً مع إنفلونزا الطيور عالية الضراوة (H5)؛ لأن محاولة العلاج أو البيع العشوائي تنشر الوباء.',
    scenarios: ['hpai'],
  },
  {
    id: 'woah',
    term: 'المنظمة العالمية لصحة الحيوان (WOAH) / مرض سيادي',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'جهة دولية تحدد الأمراض الأخطر على الثروة الحيوانية والاقتصاد وصحة الإنسان، ويُسمّى المرض «سيادياً واجب الإبلاغ» عندما يلزم إبلاغ السلطات فوراً عند الاشتباه به.',
    whyItMatters: 'إخفاء حالة اشتباه في H5N1 أو بيع طيورها يُعد خطراً عاماً ومخالفة قانونية؛ الإبلاغ السريع يحمي باقي المزارع.',
    scenarios: ['hpai'],
  },
  {
    id: 'clade-matching',
    term: 'مطابقة العترة / الكلاد (Clade Matching)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'اختيار لقاح ميت مصنوع من نفس السلالة/الفرع الجيني لفيروس الإنفلونزا المنتشر في منطقتك حالياً.',
    whyItMatters: 'لأن فيروس الإنفلونزا يتغير باستمرار؛ لو استخدمت لقاحاً من فرع قديم مختلف جينياً تكون الحماية ضعيفة جداً.',
    scenarios: ['hpai', 'lpai'],
  },
  {
    id: 'biofilm',
    term: 'البيوفيلم / الريم (Biofilm)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'طبقة لزجة رقيقة تتكون داخل مواسير وخزانات المياه وتحتمي بداخلها البكتيريا والفيروسات والفطريات.',
    whyItMatters: 'تحمي الميكروبات من المطهرات العادية وتُضعف فعالية الأدوية واللقاحات المضافة للماء، لذا يجب غسل الخطوط بمطهرات مخصصة (مثل بيروكسيد الهيدروجين أو ثاني أكسيد الكلور).',
    scenarios: ['ib_renal', 'ib_resp', 'ecoli'],
  },
  {
    id: 'down-time',
    term: 'فترة الراحة البيولوجية (Down-Time)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'عدد الأيام التي يُترك فيها العنبر فارغاً ونظيفاً ومطهراً ومغلقاً بعد خروج دورة وقبل دخول الدورة الجديدة.',
    whyItMatters: 'تساعد على موت بقايا الفيروسات القوية مثل النيوكاسل والجمبورو والأدينو (14–21 يوماً على الأقل بعد البؤر).',
    scenarios: ['hpai', 'lpai', 'nd', 'ibd', 'ilt', 'adenovirus', 'heat_stress_toxic'],
  },
  {
    id: 'all-in-all-out',
    term: 'نظام الدفعة الواحدة (All-In / All-Out)',
    category: 'التحصين والطوارئ',
    simpleMeaning: 'أن تكون كل طيور المزرعة بنفس العمر تقريباً، فتدخل معاً وتُباع كلها معاً ثم تُطهر المزرعة بالكامل.',
    whyItMatters: 'يمنع انتقال العدوى من الطيور الكبيرة الحاملة للميكروب إلى الكتاكيت الجديدة الضعيفة.',
    scenarios: ['heat_stress_toxic', 'ilt'],
  },
  {
    id: 'latency',
    term: 'حالة الحمل الكامن (Latency)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'بقاء الفيروس مختبئاً داخل جسم الطائر بعد ما يبدو أنه شُفي تماماً، ويمكن أن يخرج مرة أخرى ويعدي طيوراً سليمة عند أي إجهاد.',
    whyItMatters: 'ميزة خطيرة في فيروس ILT (فيروس هربس)؛ لذلك ممنوع تماماً خلط طيور متعافية بدفعات جديدة.',
    scenarios: ['ilt'],
  },
  {
    id: 'endotoxins',
    term: 'السموم الداخلية (Endotoxins)',
    category: 'الأدوية والمحظورات',
    simpleMeaning: 'مواد سامة تخرج من جسم بعض البكتيريا (مثل الإيكولاي) لحظة موتها وتفتتها بفعل المضاد الحيوي.',
    whyItMatters: 'قد تسبب إجهاداً للكبد وارتفاعاً مؤقتاً بالحمى والخمول بعد العلاج، لذلك يُنصح بمنشط كبد ومضاد سموم فور انتهاء المضاد الحيوي.',
    scenarios: ['ecoli'],
  },
  {
    id: 'synergism',
    term: 'التآزر الدوائي (Synergism)',
    category: 'الأدوية والمحظورات',
    simpleMeaning: 'جمع مضادين حيويين متوافقين معاً بحيث يقوّي كل منهما تأثير الآخر فيكون القضاء على البكتيريا أسرع وأقوى من كل واحد بمفرده.',
    whyItMatters: 'مثل دمج الأموكسيسيلين أو الدوكسي سايكلين مع الكوليستين في حالات الإيكولاي الشديدة (بشرط سلامة الكلى وإشراف بيطري).',
    scenarios: ['ecoli'],
  },
  {
    id: 'mucolytics',
    term: 'مذيبات البلغم وموسعات الشعب (Mucolytics)',
    category: 'الأدوية والمحظورات',
    simpleMeaning: 'أدوية أو زيوت عطرية (مثل البرومهيكسين، المنثول، الأوكالبتوس) تُسيّل المخاط اللزج وتفتح مجرى التنفس.',
    whyItMatters: 'تقلل جداً الموت بالاختناق في النيوكاسل وIB وILT وتمنع تكون سدادات تجبنية تسد القصبة الهوائية.',
    scenarios: ['lpai', 'nd', 'ib_resp', 'ilt', 'ecoli'],
  },
  {
    id: 'non-enveloped',
    term: 'فيروس غير مغلف (Non-enveloped Virus)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'فيروس يحيط به غلاف بروتيني صلب جداً (بلا طبقة دهنية هشة)، فيصعب جداً قتله بالمطهرات العادية أو الحرارة أو الصابون.',
    whyItMatters: 'أمثلة: الجمبورو والأدينو والريو؛ لذا تحتاج بعد تفشيها مطهرات قوية جداً (مثل الفورمالين، Virkon-S، جلوتارالدهيد + أمونيوم رباعي) وفترة راحة طويلة.',
    scenarios: ['ibd', 'adenovirus'],
  },
  {
    id: 'torticollis',
    term: 'التواء الرقبة (Torticollis)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'انحناء والتواء رقبة الطائر للخلف أو للأسفل أو للجنب بشكل غير طبيعي مع فقدان التوازن أو الدوران حول نفسه.',
    whyItMatters: 'علامة عصبية مميزة للنيوكاسل الضاري؛ الطيور التي تصل لهذه المرحلة لا تشفى ويجب فرزها والتخلص منها لأنها تنشر الفيروس.',
    scenarios: ['nd'],
  },
  {
    id: 'hemoptysis-pump',
    term: 'السعال الدموي (Hemoptysis) ووضع المستجدي (Pump-handle)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'طرد دم مع الكحة فتظهر نقط دم على الجدران والفرشة، ومد الطائر رقبته للأعلى والأمام مع فتح الفم كاملاً لالتقاط الهواء.',
    whyItMatters: 'أوضح علامتين ميدانيتين للتفريق السريع بين التهاب الحنجرة والقصبة (ILT) وبين النيوكاسل أو IB.',
    scenarios: ['ilt'],
  },
  {
    id: 'blood-cast-syrinx',
    term: 'تجلط دموي قصبي (Blood Cast) مقابل سدادة التشعب (Syrinx Plug)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'في التشريح: إذا وُجدت جلطة دم صريحة تسد القصبة الهوائية فهذا غالباً ILT، أما إذا وُجدت سدادة صفراء متجبنة عند نقطة تفرع القصبة للرئتين (Syrinx) دون دم فهذا غالباً IB.',
    whyItMatters: 'يساعدان على التفريق السريع في العنبر قبل وصول نتيجة المعمل لأن خطة التعامل تختلف في كل مرض.',
    scenarios: ['ilt', 'ib_resp'],
  },
  {
    id: 'polydipsia',
    term: 'العطش الشديد وبلل الفرشة (Polydipsia / Wet Litter)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'إقبال غير طبيعي للطائر على شرب كميات ضخمة من الماء، مما يسبب إسهالاً مائياً شديداً يحوّل الفرشة إلى مستنقع مبلل.',
    whyItMatters: 'مميز جداً للعترات الكلوية من فيروس IB (لأن الكلى لا تحجز الماء)، بعكس الجمبورو الذي تكون فيه بقع جافة طباشيرية غالباً حول مكان تكتل الطيور.',
    scenarios: ['ib_renal', 'ibd'],
  },
  {
    id: 'cystic-oviduct',
    term: 'قناة البيض الكيسية / الدجاج الصامت (Cystic Oviduct)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'تلف دائم يصيب قناة البيض عند الكتاكيت الصغيرة فتنتفخ بالسوائل وتتحول لكيس مائي؛ فتكبر الدجاجة بشكل طبيعي لكنها لا تبيض أبداً.',
    whyItMatters: 'تحدث إذا أصاب فيروس IB (خاصة QX) الإناث في أول أسبوعين من العمر، ولا تُعالج لاحقاً بأي دواء — الوقاية بالتحصين المبكر فقط.',
    scenarios: ['ib_resp'],
  },
  {
    id: 'perihepatitis',
    term: 'التهاب التامور (Pericarditis) ومحفظة الكبد (Perihepatitis)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'تغطي غلاف القلب وسطح الكبد بطبقة صفراء/بيضاء فيبرينية سميكة تشبه القشرة ويمكن تقشيرها عند التشريح.',
    whyItMatters: 'العلامة التشريحية الأشهر لتسمم الدم البكتيري بالإيكولاي (E. coli)، وتستلزم مضاداً حيوياً مناسباً + خافض حرارة + إصلاح السبب الأولي.',
    scenarios: ['ecoli'],
  },
  {
    id: 'inclusion-bodies',
    term: 'أجسام احتوائية داخل النواة (Intranuclear Inclusion Bodies)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'تجمعات دقيقة من الفيروس تظهر تحت الميكروسكوب داخل نواة خلايا العضو المصاب في الفحص النسيجي بالمعمل.',
    whyItMatters: 'هي البصمة الميكروسكوبية المؤكدة لفيروس الأدينو في خلايا الكبد (IBH) وفيروس ILT في خلايا القصبة الهوائية.',
    scenarios: ['adenovirus', 'ilt'],
  },
  {
    id: 'rt-pcr',
    term: 'فحص PCR / RT-PCR',
    category: 'التشخيص والتحاليل',
    simpleMeaning: 'أدق تحليل معملـي يكشف البصمة الجينية (الحمض النووي) للفيروس أو البكتيريا مباشرةً، ويميز بين العترة الضعيفة (اللقاح) والعترة الخطيرة (الحقلية).',
    whyItMatters: 'يحسم الشك نهائياً بين الأمراض المتشابهة جداً مثل H5 وH9 والنيوكاسل، أو يحدد نوع فيروس IB الكلوي بدقة.',
    scenarios: ['hpai', 'lpai', 'nd', 'ib_renal', 'ib_resp', 'ibd', 'ilt', 'adenovirus'],
  },
  {
    id: 'ast',
    term: 'اختبار الحساسية للمضادات (AST)',
    category: 'التشخيص والتحاليل',
    simpleMeaning: 'اختبار بالمعمل يزرع البكتيريا ويجرب عليها عدة مضادات حيوية في أطباق لمعرفة أي مضاد يقتلها فعلاً وأي مضاد مقاوم له.',
    whyItMatters: 'يوفر عليك تكلفة شراء مضادات غير فعالة ويقلل النفوق، خاصة في الإيكولاي والسالمونيلا والكوليرا.',
    scenarios: ['ecoli', 'heat_stress_toxic'],
  },
  {
    id: 'hi-elisa',
    term: 'اختبار HI واختبار ELISA',
    category: 'التشخيص والتحاليل',
    simpleMeaning: 'تحاليل دم تقيس كمية الأجسام المضادة (قوة المناعة) داخل جسم الطيور لتعرف هل التحصين نجح أم أصابها فيروس حقلي.',
    whyItMatters: 'اختبار HI هو المعيار الذهبي لمتابعة مناعة النيوكاسل وإنفلونزا الطيور، بينما ELISA شائع للجمبورو وIB ومعرفة المناعة الأمية.',
    scenarios: ['hpai', 'lpai', 'nd', 'ib_resp'],
  },
  {
    id: 'sat-test',
    term: 'اختبار التلزن على الشريحة (SAT / SPA)',
    category: 'التشخيص والتحاليل',
    simpleMeaning: 'فحص دم سريع في المزرعة (تظهر نتيجته في دقيقة أو دقيقتين): إذا تكتلت قطرة الدم مع المحلول على الشريحة يكون الطائر حاملاً للميكروب.',
    whyItMatters: 'يُستخدم خصوصاً في قطعان الأمهات لاكتشاف واستبعاد الطيور الحاملة للسالمونيلا (البولوروم/التيفود) والميكوبلازما قبل نقلها للكتاكيت.',
    scenarios: ['heat_stress_toxic'],
  },
  {
    id: 'phagocytosis',
    term: 'البلعمة (Phagocytosis)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'عملية «ابتلاع» وهضم خلايا المناعة للبكتيريا والميكروبات داخل جسم الطائر لتخليصه منها.',
    whyItMatters: 'فيتامين C وE والسيلينيوم ترفع كفاءة هذه العملية، لذا نُضيفها بانتظام في برامج الطوارئ الداعمة.',
    scenarios: ['ecoli', 'nd', 'lpai'],
  },
  {
    id: 'velogenic-lentogenic',
    term: 'عترة ضارية (Velogenic) مقابل ضعيفة (Lentogenic)',
    category: 'المناعة والأمراض',
    simpleMeaning: 'الضارية هي النسخة الشديدة الفتاكة من الفيروس (قد تقتل حتى 100% من القطيع)، أما الضعيفة فهي نسخة لطيفة جداً تُستخدم لتصنيع اللقاحات الحية.',
    whyItMatters: 'التفريق بينهما عبر RT-PCR يطمئنك هل الفيروس الموجود في العينة هو بقايا لقاحك أم عدوى حقلية خطيرة.',
    scenarios: ['nd'],
  },
  {
    id: 'granulomas',
    term: 'خراريج الحقن (Granulomas)',
    category: 'العلامات والتشريح',
    simpleMeaning: 'تكتلات صلبة والتهابات مؤلمة تحت الجلد أو داخل العضلة مكان إبرة الحقن.',
    whyItMatters: 'تحدث إذا حقنت لقاحاً زيتياً بارداً مباشرةً من الثلاجة أو بإبرة ملوثة، وتسبب فشلاً في المناعة وضعفاً في جودة الذبيحة.',
    scenarios: [],
  },
];

