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
  caption: string;
  alt: string;
};

// Intentionally empty: no image is admitted until provenance, reuse rights and veterinary review are recorded.
export const DISEASE_ATLAS_IMAGES: AtlasImageRecord[] = [];
