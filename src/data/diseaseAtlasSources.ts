export type AtlasSource = {
  id: string;
  title: string;
  organization: string;
  url: string;
  scope: 'poultry' | 'livestock' | 'both';
  material: string;
  reuse: 'reference-only' | 'permission-required' | 'license-to-check';
  note: string;
};

export const DISEASE_ATLAS_SOURCES: AtlasSource[] = [
  {
    id: 'poultrymed-pathology',
    title: 'PoultryMed Pathology Atlas',
    organization: 'PoultryMed · Dr. Nati Elkin',
    url: 'https://www.poultrymed.com/Atlas-of-Pathology',
    scope: 'poultry',
    material: 'صور تشريح مرضي مع وصف، مصنفة حسب العامل المسبب',
    reuse: 'permission-required',
    note: 'مرجع بصري للمراجعة والربط؛ لا تُنسخ الصور إلى قاعدة Cock قبل الحصول على إذن صاحب الحقوق.',
  },
  {
    id: 'aaap-gross-pathology',
    title: 'Gross Pathology of Avian Diseases: Text and Atlas',
    organization: 'American Association of Avian Pathologists',
    url: 'https://www.aaap.info/bookstore',
    scope: 'poultry',
    material: 'أطلس مرجعي يضم أكثر من 1,200 شكل مرضي لأكثر من 120 مرضًا',
    reuse: 'permission-required',
    note: 'مرجع علمي أساسي لمراجعة الآفات؛ الكتاب محمي بحقوق النشر ولا يعني توفر الصور لإعادة النشر.',
  },
  {
    id: 'msd-images',
    title: 'MSD Veterinary Manual · Image Library',
    organization: 'MSD Veterinary Manual',
    url: 'https://www.msdvetmanual.com/pages-with-widgets/images',
    scope: 'both',
    material: 'صور سريرية وتشريحية لأنواع حيوانية متعددة، ومنها الأبقار والدواجن',
    reuse: 'license-to-check',
    note: 'يجب مراجعة شروط استخدام كل صورة قبل النسخ أو إعادة العرض داخل Cock.',
  },
  {
    id: 'merck-feedlot-atlas',
    title: 'Feedlot Diseases Atlas',
    organization: 'Merck Animal Health',
    url: 'https://www.merck-animal-health.ca/producers/tools-and-resources/feedlot-disease-atlas-app/',
    scope: 'livestock',
    material: 'أكثر من 700 صورة تعليمية، تشمل آفات ما بعد النفوق وعلامات سريرية للأبقار',
    reuse: 'permission-required',
    note: 'مرجع للأبقار؛ الصور لا تُستورد إلى Cock دون إذن صريح.',
  },
  {
    id: 'wikimedia-coccidiosis-lucyin',
    title: 'Cecal coccidiosis in broilers · Wikimedia Commons',
    organization: 'Lucyin / Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Cocsidiooze_boigne_boyea_poye_drovou.jpg',
    scope: 'poultry',
    material: 'صورة تشريحية للأعور في كوكسيديا الدجاج؛ الملف يذكر Eimeria tenella ضمن التصنيفات.',
    reuse: 'license-to-check',
    note: 'CC BY-SA 3.0؛ يلزم الإسناد ورابط الترخيص، وتخضع المشتقات للمشاركة بالمثل.',
  },
  {
    id: 'wikimedia-coccidiosis-lucyin-2012',
    title: 'Cecal coccidiosis in broilers · Wikimedia Commons (2012)',
    organization: 'Lucyin / Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Cocsidi%C3%B4ze_boigne_boyea1.jpg',
    scope: 'poultry',
    material: 'صورة تشريحية مستقلة أخرى للكوكسيديا الأعورية في دجاج التسمين، مع توثيق Eimeria tenella.',
    reuse: 'license-to-check',
    note: 'CC BY-SA 3.0؛ يلزم إسناد Lucyin ورابط الترخيص ومشاركة المشتقات بالمثل.',
  },
  {
    id: 'cdc-phil-mastitis',
    title: 'CDC PHIL 24046 · Nocardial mastitis in a cow',
    organization: 'CDC / Dr. William Kaplan',
    url: 'https://wwwn.cdc.gov/phil/Details.aspx?pid=24046',
    scope: 'livestock',
    material: 'تشريح ضرع بقرة مصاب بالتهاب الضرع بالنوكارديا؛ يصف المصدر التليف والعقد والمادة القيحية.',
    reuse: 'reference-only',
    note: 'صورة ملكية عامة؛ CDC يشترط الإسناد إلى CDC والمصور وموقع PHIL عند إعادة التوزيع.',
  },
  {
    id: 'wikimedia-lumpy-skin-pavanaja',
    title: 'Lumpy Skin Disease 02 · Wikimedia Commons',
    organization: 'Pavanaja / Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Lumpy_Skin_Disease_02.jpg',
    scope: 'livestock',
    material: 'صورة ميدانية لأبقار متأثرة بالجلد العقدي.',
    reuse: 'license-to-check',
    note: 'CC BY-SA 4.0؛ يلزم الإسناد ورابط الترخيص ومشاركة المشتقات بالمثل.',
  },
  {
    id: 'woah-animal-disease-portal',
    title: 'WOAH Animal Diseases Portal and Technical Disease Cards',
    organization: 'World Organisation for Animal Health (WOAH)',
    url: 'https://www.woah.org/en/what-we-do/animal-health-and-welfare/animal-diseases/',
    scope: 'both',
    material: 'بطاقات مرضية ومعايير دولية للأمراض المدرجة، ومنها أمراض الدواجن والحمى القلاعية والبابيزيا والتسمم الدموي النزفي والجلد العقدي.',
    reuse: 'reference-only',
    note: 'مصدر علمي وإرشادي؛ لا يعني إدراج المرض أو البطاقة السماح بنسخ الصور أو المحتوى المحمي.',
  },
  {
    id: 'bovine-pathology-atlas',
    title: 'Bovine Pathology: A Text and Color Atlas',
    organization: 'CAB International',
    url: 'https://www.wolterskluwer.com/en/solutions/ovid/bovine-pathology--a-text-and-color-atlas-14474',
    scope: 'livestock',
    material: 'أطلس مرضي للأبقار يضم أكثر من 1,000 صورة ملونة',
    reuse: 'permission-required',
    note: 'مرجع للمراجعة العلمية وليس مصدرًا لإعادة نشر الصور دون ترخيص.',
  },
];

export type AtlasImageRecord = {
  id: string;
  domain: 'poultry' | 'livestock';
  diseaseIds: string[];
  title: string;
  species: string;
  ageOrStage?: string;
  organ: string;
  lesionTags: string[];
  imageType: 'normal-anatomy' | 'gross-lesion' | 'clinical-farm' | 'histopathology' | 'radiology';
  sourceId: string;
  sourceUrl: string;
  creator?: string;
  license: 'CC0' | 'CC-BY' | 'CC-BY-SA' | 'public-domain' | 'written-permission' | 'external-reference-only' | 'pending';
  permissionEvidence?: string;
  diagnosticConfidence: 'confirmed-case' | 'reference-image' | 'differential-example' | 'unverified';
  caseId?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  licenseVersion?: string;
  licenseUrl?: string;
  caption: string;
  alt: string;
};

// Individually sourced reference images only; these are not represented as farm-confirmed cases.
export const DISEASE_ATLAS_IMAGES: (AtlasImageRecord & {imageUrl:string})[] = [
  {
    "id": "poultry-cecal-coccidiosis-lucyin-2006",
    "domain": "poultry",
    "diseaseIds": [
      "coccidiosis"
    ],
    "title": "Cecal coccidiosis in broilers",
    "species": "دجاج تسمين",
    "organ": "الأعور",
    "lesionTags": [
      "كوكسيديا أعورية",
      "محتوى دموي",
      "Eimeria tenella"
    ],
    "imageType": "gross-lesion",
    "sourceId": "wikimedia-coccidiosis-lucyin",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Cocsidiooze_boigne_boyea_poye_drovou.jpg",
    "creator": "Lucyin",
    "license": "CC-BY-SA",
    "licenseVersion": "3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "diagnosticConfidence": "reference-image",
    "caption": "صورة مرجعية منشورة بعنوان كوكسيديا أعورية في دجاج التسمين. ليست حالة من مزرعة Cock.",
    "alt": "آفة كوكسيديا أعورية في دجاج التسمين",
    "imageUrl": "https://upload.wikimedia.org/wikipedia/commons/9/96/Cocsidiooze_boigne_boyea_poye_drovou.jpg"
  },
  {
    "id": "bovine-mastitis-cdc-24046",
    "domain": "livestock",
    "diseaseIds": [
      "mastitis"
    ],
    "title": "Bovine mastitis, udder dissection",
    "species": "أبقار",
    "organ": "الضرع",
    "lesionTags": [
      "التهاب الضرع",
      "تليف",
      "مادة صديدية"
    ],
    "imageType": "gross-lesion",
    "sourceId": "cdc-phil-mastitis",
    "sourceUrl": "https://wwwn.cdc.gov/phil/Details.aspx?pid=24046",
    "creator": "CDC / Dr. William Kaplan",
    "license": "public-domain",
    "licenseVersion": "CDC PHIL public-domain terms",
    "licenseUrl": "https://wwwn.cdc.gov/phil/Details.aspx?pid=24046",
    "diagnosticConfidence": "reference-image",
    "caption": "صورة CDC رقم 24046: تشريح ضرع مصاب بالتهاب ضرع نوكارديا؛ للاستخدام التعليمي مع ذكر CDC والمصور والمصدر.",
    "alt": "مقطع تشريحي لضرع بقرة مصاب بالتهاب الضرع مع مناطق تليف وصديد",
    "imageUrl": "https://wwwn.cdc.gov/phil/PHIL_Images/24046/24046_lores.jpg"
  },
  {
    "id": "bovine-lumpy-skin-pavanaja-2023",
    "domain": "livestock",
    "diseaseIds": [
      "lumpy-skin"
    ],
    "title": "Cattle affected by lumpy skin disease",
    "species": "أبقار",
    "organ": "الجلد",
    "lesionTags": [
      "عقيدات جلدية",
      "مرض الجلد العقدي"
    ],
    "imageType": "clinical-farm",
    "sourceId": "wikimedia-lumpy-skin-pavanaja",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Lumpy_Skin_Disease_02.jpg",
    "creator": "Pavanaja",
    "license": "CC-BY-SA",
    "licenseVersion": "4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "diagnosticConfidence": "reference-image",
    "caption": "صورة ميدانية منشورة لحيوانات مصابة بالجلد العقدي؛ مرخصة CC BY-SA 4.0 مع الإسناد ومشاركة المشتقات بالمثل.",
    "alt": "أبقار تظهر عليها إصابات مرتبطة بمرض الجلد العقدي",
    "imageUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d1/Lumpy_Skin_Disease_02.jpg"
  }
  {
    "id": "poultry-cecal-coccidiosis-lucyin-2012",
    "domain": "poultry",
    "diseaseIds": ["coccidiosis"],
    "title": "Cecal coccidiosis in broilers (2012)",
    "species": "دجاج تسمين",
    "organ": "الأعور",
    "lesionTags": ["كوكسيديا أعورية", "نزف أعوري", "Eimeria tenella"],
    "imageType": "gross-lesion",
    "sourceId": "wikimedia-coccidiosis-lucyin-2012",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Cocsidi%C3%B4ze_boigne_boyea1.jpg",
    "creator": "Lucyin",
    "license": "CC-BY-SA",
    "licenseVersion": "3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
    "diagnosticConfidence": "reference-image",
    "caption": "صورة مستقلة ثانية للكوكسيديا الأعورية في دجاج التسمين، منشورة بواسطة Lucyin بتاريخ 20 يونيو 2012؛ ليست حالة من مزرعة Cock.",
    "alt": "آفة كوكسيديا الأعور في دجاج التسمين",
    "imageUrl": "https://upload.wikimedia.org/wikipedia/commons/6/61/Cocsidi%C3%B4ze_boigne_boyea1.jpg"
  },
];
