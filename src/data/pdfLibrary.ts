export type PdfCategoryKey = 'core' | 'viral' | 'bacterial' | 'vaccine' | 'nutrition';

export interface PdfCategoryMeta {
  key: PdfCategoryKey;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  color: string;
}

export interface PdfSectionOutline {
  title: string;
  pages: string;
  details: string;
}

export interface PdfResource {
  id: string;
  order: number;
  title: string;
  titleEn: string;
  primaryCategory: PdfCategoryKey;
  categories: PdfCategoryKey[];
  fileUrl: string;
  downloadName: string;
  pages: number;
  description: string;
  tags: string[];
  outline: PdfSectionOutline[];
  isCombined?: boolean;
  hasAtlas?: boolean;
  hasArchive?: boolean;
  sourceNote?: string;
}

export const PDF_CATEGORIES: PdfCategoryMeta[] = [
  {
    key: 'core',
    label: 'الأساسيات والتشخيص والأمن الحيوي',
    shortLabel: 'أساسيات وتشخيص',
    description: 'مدخل صحة وأمراض الدواجن، مثلث المرض، الفحوصات المخبرية، وخطط الأمن الحيوي.',
    badgeClass: 'badge-core',
    color: '#0f5c5c',
  },
  {
    key: 'viral',
    label: 'الأمراض الفيروسية',
    shortLabel: 'أمراض فيروسية',
    description: 'مراجع شاملة لأهم الفيروسات الحقلية واللقاحات والتشخيص التفريقي وبروتوكولات التعامل.',
    badgeClass: 'badge-viral',
    color: '#be123c',
  },
  {
    key: 'bacterial',
    label: 'الأمراض البكتيرية',
    shortLabel: 'أمراض بكتيرية',
    description: 'السالمونيلا، العصيات القولونية (E. coli)، والمايكوبلازما مع اختبارات الحساسية والعلاج.',
    badgeClass: 'badge-bacterial',
    color: '#b45309',
  },
  {
    key: 'vaccine',
    label: 'التشريح والمناعة والتحصينات',
    shortLabel: 'تشريح ومناعة وتحصين',
    description: 'الدليل العملي المصوّر لخطوات التشريح المنهجي، المناعة، وطرق إعطاء اللقاحات.',
    badgeClass: 'badge-vaccine',
    color: '#0d9488',
  },
  {
    key: 'nutrition',
    label: 'التغذية والهضم والتمثيل الغذائي للدواجن',
    shortLabel: 'تغذية وهضم',
    description: 'أسس تغذية الدواجن، الجهاز الهضمي للطائر، وحساب احتياجات الطاقة والبروتين.',
    badgeClass: 'badge-nutrition',
    color: '#15803d',
  },
];

export const PDF_CATEGORY_MAP: Record<PdfCategoryKey, PdfCategoryMeta> = PDF_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<PdfCategoryKey, PdfCategoryMeta>
);

export const PDF_LIBRARY: PdfResource[] = [
  {
    id: 'poultry-intro-diagnostics',
    order: 1,
    title: 'مقدمة وأساسيات صحة وأمراض الدواجن والتشخيص والأمن الحيوي',
    titleEn: 'Introduction to Poultry Health, Diagnostics & Biosecurity',
    primaryCategory: 'core',
    categories: ['core'],
    fileUrl: './assets/aistudio/___________1-nilepdf_4bca0253.pdf',
    downloadName: 'مقدمة-صحة-وامراض-الدواجن-والتشخيص.pdf',
    pages: 19,
    description:
      'ملف تأسيسي شامل يشرح تصنيف أمراض الدواجن، معادلة ومثلث المرض، فترات الحضانة، خطوات التشخيص الميداني والمخبري الخمس، وطرق انتقال العدوى وخطط الأمن الحيوي.',
    tags: ['مقدمة', 'مثلث المرض', 'ELISA', 'HI', 'SAT', 'PCR', 'الأمن الحيوي', 'Zoning'],
    outline: [
      {
        title: 'الأهمية الاقتصادية وتصنيف الأمراض',
        pages: 'ص 1 – 5',
        details: 'الأمراض الفيروسية والبكتيرية والطفيلية والفطرية والغذائية والإدارية.',
      },
      {
        title: 'فترة الحضانة ومثلث الأمراض',
        pages: 'ص 6 – 8',
        details: 'جدول أمثلة لفترات الحضانة (IB, IBD, AI, ND, Coccidiosis, CRD, Marek’s).',
      },
      {
        title: 'الأعراض حسب الأجهزة وخطوات التشخيص',
        pages: 'ص 9 – 15',
        details: 'منهجية التشخيص الـ 5 ومزايا وعيوب اختبارات ELISA وHI وSAT وPCR.',
      },
      {
        title: 'طرق الانتقال وخطة الأمن الحيوي',
        pages: 'ص 16 – 19',
        details: 'الانتقال الرأسي والأفقي ونطاقات الأمان (الحمراء/الصفراء/الخضراء) والتطهير.',
      },
    ],
  },
  {
    id: 'infectious-bronchitis-ib',
    order: 2,
    title: 'التهاب الشعب الهوائية المعدي (IB)',
    titleEn: 'Infectious Bronchitis Virus (IBV)',
    primaryCategory: 'viral',
    categories: ['viral'],
    fileUrl: './assets/aistudio/IB______________________-nilepdf_44d2cd6f.pdf',
    downloadName: 'التهاب-الشعب-الهوائية-المعدي-IB.pdf',
    pages: 31,
    description:
      'مرجع متخصص حول فيروس IB وعَتراته الكلاسيكية والمتحورة، التشخيص التفريقي مع ILT والنيوكاسل، برامج اللقاحات الحية والميتة المتاحة، وبروتوكولات العلاج الداعم الكلوي والتنفسي.',
    tags: ['IB', 'Gammacoronavirus', 'Var2', 'QX', '4/91', 'False Layer', 'RT-PCR S1', 'اللقاحات'],
    hasAtlas: true,
    outline: [
      {
        title: 'المسبب والعترات الكلاسيكية والمتحورة',
        pages: 'ص 1 – 2',
        details: 'Gammacoronavirus وبروتين S1 وعترات Mass, Conn, 4/91, IS/1494, IS/885, QX.',
      },
      {
        title: 'الأعراض والصفة التشريحية والأطلس المصوّر',
        pages: 'ص 3 – 12',
        details: 'الآفات التنفسية والكلوية والتناسلية وظاهرة الدجاج المبيض المزيف.',
      },
      {
        title: 'التشخيص التفريقي والمخبري',
        pages: 'ص 13 – 17',
        details: 'جداول المقارنة بين IB وILT وND، وتفسير الزرق الأخضر مقابل الأبيض اليوراتي، وRT-PCR.',
      },
      {
        title: 'لقاحات السوق المصري وبروتوكولات العلاج وحماية البياض',
        pages: 'ص 18 – 23',
        details: 'GI-1, GI-23, GI-13, GI-19، اللقاحات الزيتية، جدول تنشيط المياه اليومي ومقارنة البياض بالتسمين.',
      },
      {
        title: 'أطلس صور عبوات اللقاحات',
        pages: 'ص 24 – 31',
        details: 'مرجع مصوّر لأنواع وعبوات اللقاحات المتداولة في السوق.',
      },
    ],
  },
  {
    id: 'newcastle-disease-nd',
    order: 3,
    title: 'مرض النيوكاسل في الدواجن (ND)',
    titleEn: 'Newcastle Disease (APMV-1 / NDV)',
    primaryCategory: 'viral',
    categories: ['viral'],
    fileUrl: './assets/aistudio/_________-nilepdf_67218115.pdf',
    downloadName: 'مرض-النيوكاسل-في-الدواجن-ND.pdf',
    pages: 56,
    description:
      'دليل متكامل لمرض النيوكاسل يشمل تصنيف العترات، التشخيص التفريقي، مقارنة اللقاحات، جداول التحصين، التحصين الاضطراري، اليود المائي والجوي، منشطات الكبد والغسيل الكلوي وفاتحات الشهية.',
    tags: ['ND', 'APMV-1', 'LaSota', 'Avinew', 'Clone 30', 'Hitchner B1', 'Silymarin', 'Sorbitol'],
    hasAtlas: true,
    outline: [
      {
        title: 'المسبب وتصنيف العترات والأعراض والتشريح',
        pages: 'ص 1 – 15',
        details: 'VVND/NVND/Mesogenic/Lentogenic مع صور سريرية وتشريحية مفصلة.',
      },
      {
        title: 'المقارنة التفريقية والتشخيص المخبري',
        pages: 'ص 16 – 18',
        details: 'ND vs AI vs IBD، تفسير الزرق الأخضر، وفحوصات ECE وHI وRT-PCR F-gene.',
      },
      {
        title: 'مقارنة اللقاحات وجداول التحصين والأمن الحيوي',
        pages: 'ص 19 – 39',
        details: 'Avinew وClone 30 وLaSota وHitchner B1 وبرامج التسمين والبلدي والبياض وصور اللقاحات.',
      },
      {
        title: 'خطة العلاج والتحصين الاضطراري ومضادات الفيروسات',
        pages: 'ص 40 – 47',
        details: 'شروط التحصين الاضطراري ومنع LaSota، الإنترفيرون، وجدول اليود المائي والجوي وموسعات الشعب.',
      },
      {
        title: 'منشطات الكبد والغسيل الكلوي وفاتحات الشهية',
        pages: 'ص 48 – 56',
        details: 'مقارنة Sorbitol vs Choline vs Silymarin ومحاذير الغسيل عند التهاب الكلية الحاد.',
      },
    ],
  },
  {
    id: 'gumboro-ibd',
    order: 4,
    title: 'مرض الجمبورو (التهاب جراب فابريشيوس المعدي - IBD)',
    titleEn: 'Infectious Bursal Disease (Gumboro / IBD)',
    primaryCategory: 'viral',
    categories: ['viral'],
    fileUrl: './assets/aistudio/______-nilepdf_426847af.pdf',
    downloadName: 'مرض-الجمبورو-IBD.pdf',
    pages: 36,
    description:
      'مرجع شامل عن فيروس الجمبورو، تطور آفات غدة فابريشيوس خلال أيام العدوى، معادلة Deventer لتوقيت التحصين، جدول علاج 24 ساعة والمحظورات الكلوية، واستعراض اللقاحات المتوفرة.',
    tags: ['IBD', 'Gumboro', 'Birnaviridae', 'Deventer', 'VP2', 'الكبت المناعي', 'اللقاحات'],
    hasAtlas: true,
    outline: [
      {
        title: 'المسبب والأنماط المصلية ومنحنى النفوق',
        pages: 'ص 1 – 6',
        details: 'Serotype 1 & 2، العترات الحقلية (vvIBD, Classic, Variant, Mild) والمنحنى الجرسي.',
      },
      {
        title: 'تطور آفات غدة فابريشيوس والكبت المناعي',
        pages: 'ص 7 – 14',
        details: 'صور تشريحية متدرجة من اليوم الثاني حتى السابع وأثر الفيروس على المناعة.',
      },
      {
        title: 'معادلة Deventer وبرامج التحصين والعلاج',
        pages: 'ص 15 – 25',
        details: 'جدول علاج 24 ساعة (3 فترات)، المحظورات الكلوية، أسباب فشل التحصين ومنع الاضطراري.',
      },
      {
        title: 'دليل وصور عبوات لقاحات الجمبورو',
        pages: 'ص 26 – 36',
        details: 'D78, 228E, Bursine, Bursa-Vac, Transmune, VAXXITEK, Innovax, GM97, CH/80.',
      },
    ],
  },
  {
    id: 'avian-influenza-salmonella',
    order: 5,
    title: 'إنفلونزا الطيور (AI) ومرض السالمونيلا (Salmonellosis)',
    titleEn: 'Avian Influenza & Avian Salmonellosis',
    primaryCategory: 'viral',
    categories: ['viral', 'bacterial'],
    fileUrl: './assets/aistudio/___________________-nilepdf_77116045.pdf',
    downloadName: 'انفلونزا-الطيور-والسالمونيلا.pdf',
    pages: 81,
    isCombined: true,
    hasAtlas: true,
    description:
      'مرجع مزدوج ضخم يجمع فصل إنفلونزا الطيور (عالية ومنخفضة الضراوة والوقاية واللقاحات) مع فصل السالمونيلا (الإسهال الأبيض، تايفويد الطيور، الباراتيفويد، أطلس الصور والرصد).',
    tags: ['AI', 'H5N1', 'H5N8', 'H9N2', 'Salmonella', 'Pullorum', 'Fowl Typhoid', 'Paratyphoid'],
    outline: [
      {
        title: 'الجزء الأول: إنفلونزا الطيور (AI)',
        pages: 'ص 1 – 41',
        details: 'HPAI مقابل LPAI (H9N2)، الأنواع A/B/C/D، التشخيص التفريقي (AI/ND/IBD/ILT)، اللقاحات الزيتية وrHVT-H5 وسبب منع اللقاحات الحية.',
      },
      {
        title: 'الجزء الثاني: السالمونيلا في الدواجن',
        pages: 'ص 42 – 71',
        details: 'Pullorum وFowl Typhoid وParatyphoid، الإسهال الأبيض والكبد البرونزي وأطلس صور تشريحية واسع.',
      },
      {
        title: 'الوقاية والفحص السريع والرصد والأثر الصحي',
        pages: 'ص 72 – 81',
        details: 'التفريق عن الإيكولاي، الأحماض العضوية وMOS والبروبيوتيك، فحص الدم السريع، Boot Swabs وHatchery Fluff ومقاومة المضادات.',
      },
    ],
  },
  {
    id: 'ecoli-mycoplasma',
    order: 6,
    title: 'عدوى العصيات القولونية (E. coli) ومرض المايكوبلازما (MG & MS)',
    titleEn: 'Colibacillosis (APEC) & Mycoplasmosis (MG/MS)',
    primaryCategory: 'bacterial',
    categories: ['bacterial'],
    fileUrl: './assets/aistudio/___________________-2-nilepdf_b456a317.pdf',
    downloadName: 'الايكولاي-والمايكوبلازما.pdf',
    pages: 88,
    isCombined: true,
    hasAtlas: true,
    description:
      'أكبر مرجع بكتيري مصوّر في المجموعة: يغطي كافة صور عدوى E. coli (APEC) والمقارنة التشريحية الجوهرية بينها وبين المايكوبلازما، يليها قسم كامل عن MG/MS والعلاج ومحاذير التداخلات الدوائية.',
    tags: ['E. coli', 'APEC', 'Mycoplasma', 'MG', 'MS', 'CRD', 'CCRD', 'Tiamulin'],
    outline: [
      {
        title: 'عدوى العصيات القولونية (Colibacillosis / APEC)',
        pages: 'ص 1 – 42',
        details: 'التهاب السرة وكيس المح، CCRD وColisepticemia، SHS، التهاب قناة البيض والمفاصل، Panophthalmitis، العزل وجدول العلاج.',
      },
      {
        title: 'المقارنة التشريحية بين E. coli وMycoplasma',
        pages: 'ص 43 – 45',
        details: 'الفروق الجوهرية الميدانية والتشريحية للتمييز الدقيق بين الإصابتين.',
      },
      {
        title: 'مرض المايكوبلازما (MG & MS) وأطلس الصور',
        pages: 'ص 46 – 79',
        details: 'غياب الجدار الخلوي، مظهر Fried-egg، CRD/CCRD وInfectious Synovitis، وأطلس صور سريرية وتشريحية.',
      },
      {
        title: 'اللقاحات والمجموعات الدوائية ومحاذيرها',
        pages: 'ص 80 – 88',
        details: 'البروتوكولات العلاجية وتحذير تداخل Tiamulin مع الأيونوفورات، وأسباب صعوبة الاستئصال.',
      },
    ],
  },
  {
    id: 'cav-reovirus',
    order: 7,
    title: 'فيروس فقر الدم المعدي (CAV) وفيروس الريو/التقزم (Avian Reovirus)',
    titleEn: 'Chicken Anemia Virus (CAV) & Avian Reovirus',
    primaryCategory: 'viral',
    categories: ['viral'],
    fileUrl: './assets/aistudio/_4____________4eb54d40.pdf',
    downloadName: 'فقر-الدم-المعدي-CAV-وفيروس-الريو.pdf',
    pages: 11,
    isCombined: true,
    hasAtlas: true,
    description:
      'ملخص مصوّر مزدوج يشمل فيروس فقر الدم المعدي (CAV) وأثره على نخاع العظم والمناعة، وفيروس الريو الطيري المسبب لالتهاب المفاصل والأوتار ومتلازمة التقزم وسوء الهضم.',
    tags: ['CAV', 'CIA', 'Reovirus', 'Tenosynovitis', 'Stunting', 'Helicopter', 'Pale Bird'],
    outline: [
      {
        title: 'فيروس فقر الدم المعدي (CAV / CIA)',
        pages: 'ص 1 – 3',
        details: 'Gyrovirus (DNA)، استهداف الخلايا التائية ونخاع العظم، الآفات (a–f)، التشخيص (ELISA/PCR)، ولقاحات CIRCOMUNE وNobilis CAV P4.',
      },
      {
        title: 'فيروس الريو الطيري (Avian Reovirus)',
        pages: 'ص 4 – 11',
        details: 'التهاب المفاصل والأوتار، متلازمة التقزم/الهليكوبتر، هشاشة العظام، ولوحات مقارنة سريرية وتشريحية (A–T).',
      },
    ],
  },
  {
    id: 'avian-adenovirus',
    order: 8,
    title: 'عدوى فيروس الأدينو في الطيور (Adenovirus / FAdV)',
    titleEn: 'Avian Adenovirus (IBH, HPS & EDS)',
    primaryCategory: 'viral',
    categories: ['viral'],
    fileUrl: './assets/aistudio/_5____________ab25f3d5.pdf',
    downloadName: 'فيروس-الادينو-في-الطيور-FAdV.pdf',
    pages: 6,
    hasAtlas: true,
    description:
      'عرض مركّز لعائلة Adenoviridae ومجموعاتها الثلاث، مع صور واضحة لالتهاب الكبد ذي الأجسام المشتملة (IBH) ومتلازمة استسقاء التامور (HPS) وتآكل القانصة، ومخططات الانتقال واللقاحات.',
    tags: ['Adenovirus', 'FAdV', 'IBH', 'HPS', 'EDS', 'HEV', 'Avimex 4/8', 'PCR'],
    outline: [
      {
        title: 'التصنيف ومجموعات الأدينوفيروس الثلاث',
        pages: 'ص 1 – 2',
        details: 'المجموعة الأولى (FAdV 1–12 / IBH & HPS)، الثانية (HEV / AAS)، والثالثة (DAdV-1 / EDS).',
      },
      {
        title: 'صور الآفات: IBH وHPS وتآكل القانصة',
        pages: 'ص 3 – 4',
        details: 'أجسام مشتملة داخل النواة بالكبد، استسقاء غشاء التامور، وتآكل بطانة القانصة.',
      },
      {
        title: 'طرق الانتقال والتشخيص واللقاحات',
        pages: 'ص 5 – 6',
        details: 'مخططات الانتقال الرأسي والأفقي، التشخيص بـ PCR، وصور لقاحات Avimex 4/8.',
      },
    ],
  },
  {
    id: 'necropsy-immunity-vaccination-guide',
    order: 9,
    title: 'الدليل العملي: خطوات تشريح الدواجن والمناعة وطرق التحصين',
    titleEn: 'Practical Guide: Necropsy, Avian Immunity & Vaccination',
    primaryCategory: 'vaccine',
    categories: ['vaccine', 'core'],
    fileUrl: './assets/aistudio/_______2______-nilepdf_647f68d4.pdf',
    downloadName: 'الدليل-العملي-للتشريح-والمناعة-والتحصينات.pdf',
    pages: 73,
    isCombined: true,
    hasAtlas: true,
    description:
      'دليل عملي مصوّر متكامل يضم ثلاثة أقسام رئيسية: خطوات التشريح المنهجي وأطلس الأعضاء، جهاز المناعة في الدواجن والأجسام المضادة، وأنواع اللقاحات وطرق إعطائها ميدانياً.',
    tags: ['تشريح', 'Necropsy', 'المناعة', 'IgY', 'IgM', 'IgA', 'طرق التحصين', 'ماء الشرب', 'Wing Web'],
    outline: [
      {
        title: 'خطوات التشريح المنهجي وأطلس الأعضاء',
        pages: 'ص 1 – 16',
        details: 'تسلسل عملي مصوّر لتشريح الطائر وفحص وتقييم الأعضاء الداخلية بدقة.',
      },
      {
        title: 'المناعة في الدواجن والأعضاء المناعية',
        pages: 'ص 17 – 36',
        details: 'المناعة الطبيعية والمكتسبة والأمية، IgY/IgM/IgA، والأعضاء المناعية (Bursa, Thymus, Spleen, Harderian Gland وغيرها).',
      },
      {
        title: 'أنواع اللقاحات وطرق التحصين الميدانية',
        pages: 'ص 37 – 73',
        details: 'In-Ovo، الحقن SC/IM، الرش الخشن والدقيق، التقطير بالعين، تغطيس المنقار، ماء الشرب (الحساب والمثبت والصبغة والبيوفيلم)، وWing Web.',
      },
    ],
  },
  {
    id: 'disinfection-program',
    order: 10,
    title: 'برنامج التطهير الشامل في مزارع الدواجن (بداري التسمين)',
    titleEn: 'Poultry Farm Disinfection & Biosecurity Program',
    primaryCategory: 'core',
    categories: ['core'],
    fileUrl: './assets/aistudio/_______________f1330b96.pdf',
    downloadName: 'برنامج-التطهير-في-مزارع-الدواجن.pdf',
    pages: 15,
    hasAtlas: true,
    sourceNote:
      'نسخة مصوّرة ممسوحة ضوئياً (15 لوحة مزدوجة تمثل صفحات الكتاب 19–47)، وقد تم تفريغ جميع نصوصها وجداولها وجرعاتها بالكامل في قسم الأرشيف المفرّغ لسهولة البحث والنسخ.',
    description:
      'دليل عملي تطبيقي لبرنامج تطهير مزارع بداري التسمين بين الدورات: خطوات الغسيل والتطهير والصيانة، تأمين المزرعة والمغاطس، ودليل كامل للمنظفات والمطهرات والجرعات (اليود، الفورمالين، الأمونيوم الرباعي، Virkon-S، الجير الحي، Aldecoc، Imaverol، والمبيدات الحشرية).',
    tags: [
      'التطهير',
      'الأمن الحيوي',
      'Virkon-S',
      'الفورمالين',
      'Biocid-30',
      'TH4',
      'Quatovet',
      'Aldecoc',
      'Imaverol',
      'الجير الحي',
    ],
    outline: [
      {
        title: 'مقدمة وأسس برنامج التطهير والتخلص من آثار الدورة السابقة',
        pages: 'ص 1 – 3',
        details: 'التخلص من الطيور ومخلفاتها والعلف المتبقي، خطأ تربية السردة، وأسس التطهير ضد البكتيريا والفيروسات والكوكسيديا والحشرات.',
      },
      {
        title: 'خطوات تنظيف وغسيل العنبر والصيانة والتطهير وتأمين المزرعة',
        pages: 'ص 4 – 7',
        details: 'خطوات الغسيل (1–6)، الصيانة قبل التطهير، الرش بمطهرين مختلفين، غسيل خطوط المياه، الجير الحي، والمغاطس (أشكال 1–3).',
      },
      {
        title: 'المنظفات ومطهرات العنابر (اليود، الفورمالين، الأمونيوم الرباعي)',
        pages: 'ص 8 – 11',
        details: 'Poly Car وShift، Iodosan 30 وIodol 157 وBio Sentry Iodine وBiocid-30، رش وتبخير الفورمالين والبارافورمالدهيد، Aldecol V.A وTH4.',
      },
      {
        title: 'GPC-8 وHalamid وVirkon-S ومطهرات خطوط المياه والأرضيات',
        pages: 'ص 12 – 13',
        details: 'Quatovet وخطواته الخمس، الكلور وبرمنجنات البوتاسيوم وكبريتات النحاس، الجير الحي والصودا الكاوية وAldecoc للكوكسيديا.',
      },
      {
        title: 'مطهرات صوامع العلف والمبيدات الحشرية ومغاطس الأقدام',
        pages: 'ص 14 – 15',
        details: 'Imaverol (Enilconazole)، كاوثرين (K-Othrine)، ديازينون، متروفونات، ومطهرات المغاطس (Aldekol V A، الفينيك، Virkon-S).',
      },
    ],
  },
  {
    id: 'poultry-nutrition-part2-energy-carbs',
    order: 11,
    title: 'أسس تغذية دواجن – الجزء الثاني: الكربوهيدرات والدهون وتقييم الطاقة والمياه',
    titleEn: 'Poultry Nutrition Foundations (Part 2: Carbs, Lipids, Energy & Water)',
    primaryCategory: 'nutrition',
    categories: ['nutrition'],
    fileUrl: './assets/aistudio/s_1__1__1__1__1__1__1__1__1__1__1__1__1__1__1__1__1__1__1_-5_5a19bae0.pdf',
    downloadName: 'تغذية-دواجن-جزء-ثاني-طاقة-وكربوهيدرات-ودهون.pdf',
    pages: 36,
    hasArchive: true,
    description:
      'محاضرات أ.د. ناجي السعيد أحمد عسكر (الصفحات 73–108): تغطي الكربوهيدرات والألياف الخام (CF) وNFE ودورة كربس، الدهون، نظم تقييم الطاقة في الدواجن (GE/DE/ME/NE/PE/TDN/TME/TMEn)، ومعادلات Titus وFraps، وأهمية المياه والرطوبة.',
    tags: ['تغذية دواجن', 'الكربوهيدرات', 'الدهون', 'ME', 'TMEn', 'TDN', 'Titus', 'Fraps', 'المياه'],
    outline: [
      {
        title: 'الكربوهيدرات والألياف الخام وNFE ودورة كربس',
        pages: 'ص 1 – 12',
        details: 'تقسيم الكربوهيدرات وهضمها في الطيور والتمثيل الغذائي ومسار إنتاج الطاقة.',
      },
      {
        title: 'الدهون والأحماض الدهنية ومصادر الطاقة',
        pages: 'ص 13 – 20',
        details: 'خصائص الدهون والزيوت واستخدامها في علائق الدواجن والأحماض الدهنية الأساسية.',
      },
      {
        title: 'نظم تقييم الطاقة في أعلاف الدواجن',
        pages: 'ص 21 – 32',
        details: 'GE وDE وME وNE وPE وTDN وEDN ومعادلات Titus وFraps وتقدير TME وTMEn.',
      },
      {
        title: 'المياه ومحتوى الرطوبة في العلائق',
        pages: 'ص 33 – 36',
        details: 'دور الماء الفسيولوجي وأهميته للطيور وعلاقته باستهلاك العلف والنمو.',
      },
    ],
  },
  {
    id: 'poultry-nutrition-part1-protein',
    order: 12,
    title: 'أسس تغذية دواجن – الجزء الأول: البروتينات ومضادات التغذية وتقييم البروتين',
    titleEn: 'Poultry Nutrition Foundations (Part 1: Proteins & Evaluation)',
    primaryCategory: 'nutrition',
    categories: ['nutrition'],
    fileUrl: './assets/aistudio/_______-4_20a6fbcd.pdf',
    downloadName: 'تغذية-دواجن-جزء-اول-بروتينات-وتقييم-البروتين.pdf',
    pages: 70,
    hasArchive: true,
    description:
      'محاضرات أ.د. ناجي السعيد أحمد عسكر (الصفحات 1–70): مدخل اقتصاديات التغذية (65% من التكلفة)، الفرق بين الحيوان المجمّع والمحوّل، البروتينات والأحماض الأمينية، مضادات التغذية والأفلاتوكسينات، ومقاييس تقييم البروتين.',
    tags: ['تغذية دواجن', 'البروتين', 'الأحماض الأمينية', 'جوسيبول', 'الأفلاتوكسين', 'BV', 'PER', 'NPU', 'CS', 'EAAI'],
    outline: [
      {
        title: 'مقدمة اقتصاديات التغذية والمجمّع مقابل المحوّل',
        pages: 'ص 1 – 12',
        details: 'أهمية التغذية في اقتصاديات الدواجن (نحو 65% من التكلفة) وأسس تكوين العلائق.',
      },
      {
        title: 'البروتينات والأحماض الأمينية الأساسية والضرورية',
        pages: 'ص 13 – 30',
        details: 'التركيب الكيميائي للبروتين وتصنيف الأحماض الأمينية والاتزان الأميني في الدواجن.',
      },
      {
        title: 'مضادات التغذية في خامات الأعلاف والسموم الفطرية',
        pages: 'ص 31 – 50',
        details: 'فول الصويا والفول السوداني وبذرة القطن (الجوسيبول) والكتان واللفت والسمسم والأفلاتوكسينات.',
      },
      {
        title: 'مقاييس وطرق تقييم جودة البروتين',
        pages: 'ص 51 – 70',
        details: 'NB وBV وPRV وPER وGPV وTPE وNPU وNPV وNPUm وCS وEAAI وALV.',
      },
    ],
  },
  {
    id: 'avian-digestive-metabolism',
    order: 13,
    title: 'الجهاز الهضمي والهضم والامتصاص والتمثيل الغذائي في الطيور (الدواجن)',
    titleEn: 'Avian Digestive System, Absorption & Metabolism',
    primaryCategory: 'nutrition',
    categories: ['nutrition'],
    fileUrl: './assets/aistudio/_____________-1_01c4aff0.pdf',
    downloadName: 'الجهاز-الهضمي-والتمثيل-الغذائي-في-الدواجن.pdf',
    pages: 59,
    hasArchive: true,
    description:
      'مرجع مصوّر متخصص في تشريح وفسيولوجيا الجهاز الهضمي للدواجن، جداول الأطوال وأزمنة مرور الغذاء، آليات الهضم والامتصاص، ومسارات التمثيل الغذائي (التحلل السكري، دورة كربس، نقل ونزع الأمين، دورة اليوريا، أكسدة بيتا، الأجسام الكيتونية).',
    tags: ['الجهاز الهضمي', 'الدواجن', 'الهضم والامتصاص', 'التحلل السكري', 'دورة كربس', 'دورة اليوريا', 'أكسدة بيتا'],
    outline: [
      {
        title: 'تشريح الجهاز الهضمي للطيور وأزمنة مرور الغذاء',
        pages: 'ص 1 – 16',
        details: 'المنقار، الحوصلة، المعدة الغدية، القانصة، الأمعاء، الأعورين، المجمع، وجداول الأطوال.',
      },
      {
        title: 'عمليات الهضم الإنزيمي والامتصاص',
        pages: 'ص 17 – 32',
        details: 'هضم الكربوهيدرات والبروتينات والدهون وآليات الامتصاص المعوي في الطائر.',
      },
      {
        title: 'التمثيل الغذائي للكربوهيدرات والبروتينات',
        pages: 'ص 33 – 48',
        details: 'مسار التحلل السكري (Glycolysis)، دورة كربس، نقل ونزع الأمين ودورة اليوريا/حمض اليوريك.',
      },
      {
        title: 'التمثيل الغذائي للدهون وأكسدة بيتا',
        pages: 'ص 49 – 59',
        details: 'أكسدة الأحماض الدهنية (Beta-oxidation) وتكوّن الأجسام الكيتونية.',
      },
    ],
  },
  {
    id: 'poultry-energy-protein-requirements',
    order: 14,
    title: 'حساب احتياجات الطيور من الطاقة والبروتين',
    titleEn: 'Calculating Poultry Energy & Protein Requirements',
    primaryCategory: 'nutrition',
    categories: ['nutrition'],
    fileUrl: './assets/aistudio/________________________________________________.-1_614f1862.pdf',
    downloadName: 'حساب-احتياجات-الطيور-من-الطاقة-والبروتين.pdf',
    pages: 7,
    hasArchive: true,
    description:
      'مرجع عملي موجز من إعداد د. إبراهيم عبد التواب يعرض معادلات حساب الطاقة الحافظة والإنتاجية للطيور (BMR، معادلة Kleiber 1947، معادلة Scott 1976، النمو وإنتاج البيض) واحتياجات البروتين الخام الحافظ والبنائي والريش وإنتاج البيض مع أمثلة محلولة.',
    tags: ['احتياجات الطيور', 'الطاقة الحافظة', 'BMR', 'Kleiber 1947', 'Scott 1976', 'البروتين الخام', 'إنتاج البيض'],
    outline: [
      {
        title: 'الطاقة الحافظة للكتكوت الفاقس والطائر البالغ',
        pages: 'ص 1 – 2',
        details: 'التمثيل القاعدي BMR، معادلة Kleiber (1947)، ومعادلة Scott (1976) مع أمثلة للتربية الأرضية والأقفاص.',
      },
      {
        title: 'الطاقة الإنتاجية للنمو وإنتاج البيض',
        pages: 'ص 2 – 3',
        details: 'معادلات حساب ME للنمو (الكتكوت والبياض) ولإنتاج البيض بكفاءة تحويل 60% و65%.',
      },
      {
        title: 'احتياجات البروتين الخام الحافظ (3.216 × W^0.75)',
        pages: 'ص 4 – 6',
        details: 'اشتقاق ثابت البروتين الحافظ من الآزوت التمثيلي وحساب احتياج دجاجة بياضة.',
      },
      {
        title: 'بروتين نمو الأنسجة وتكوين الريش وإنتاج البيض',
        pages: 'ص 6 – 7',
        details: 'معادلات جمع الأجزاء الأربعة لحساب الاحتياج اليومي الكلي للدجاج البياض والنامي.',
      },
    ],
  },
];

export const PDF_TOTAL_PAGES = PDF_LIBRARY.reduce((sum, doc) => sum + doc.pages, 0);
