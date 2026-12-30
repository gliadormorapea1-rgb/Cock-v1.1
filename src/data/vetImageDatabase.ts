import { getSupabaseClient } from '../lib/supabase';

export type VetDomain = 'poultry' | 'livestock';

export type VetImageType =
  | 'clinical_signs'
  | 'gross_pathology'
  | 'normal_organ_ref'
  | 'affected_organ'
  | 'focal_diffuse_lesion'
  | 'histopathology'
  | 'microscopy'
  | 'parasite_stages'
  | 'microbial_fungal'
  | 'radiology_imaging'
  | 'lab_specimen'
  | 'mixed_case'
  | 'normal_negative_control'
  | 'progression_post_tx';

export type VetConfidenceLevel = 'Verified' | 'Supported' | 'Unverified' | 'Rejected';

export type VetStorageTier =
  | 'original_storage'
  | 'training_approved'
  | 'restricted_view_only'
  | 'quarantine_unverified';

export type VetDatasetSplit = 'train' | 'val' | 'test' | 'unassigned';

export type VetAnnotationRecord = {
  id: string;
  imageId: string;
  reviewerName: string;
  createdAt: string;
  kind:
    | 'classification'
    | 'bounding_box'
    | 'segmentation_mask'
    | 'organ_label'
    | 'gross_description'
    | 'microscopic_description'
    | 'normal_vs_affected'
    | 'differential';
  label: string;
  diseaseId?: string;
  isNormalRegion?: boolean;
  cannotDiagnoseAlone?: boolean;
  bbox?: { x: number; y: number; width: number; height: number };
  segmentation?: { format: 'polygon' | 'rle'; points: string };
  notes?: string;
  version: number;
};

export type VetImageRecord = {
  id: string;
  caseId: string;
  domain: VetDomain;
  originalFilename: string;
  localImageUrl: string;
  sourceId: string;
  sourceUrl: string;
  creator: string;
  publishedOrCapturedAt: string | null;
  species: string;
  breed: string | null;
  system: string;
  organ: string;
  diseaseIds: string[];
  lesionTags: string[];
  lesionLocation: string;
  lesionDescriptionAr: string;
  titleAr: string;
  titleEn: string;
  imageType: VetImageType;
  referenceDiagnosis: string;
  confirmationMethod: string;
  confidenceLevel: VetConfidenceLevel;
  reviewedBy: string;
  reviewedAt: string;
  licenseCode: string;
  licenseUrl: string;
  attribution: string;
  allowStorage: boolean;
  allowRedistribution: boolean;
  allowAiTraining: boolean;
  trainingEligible: boolean;
  diagnosisVerified?: boolean;
  licenseVerified?: boolean;
  trainingApprovalStatus?: 'pending' | 'approved' | 'revoked';
  trainingApprovedBy?: string | null;
  storageTier: VetStorageTier;
  datasetSplit: VetDatasetSplit;
  sha256: string;
  perceptualHash: string | null;
  widthPx: number;
  heightPx: number;
  fileSizeBytes: number;
  mimeType: string;
  qualityScore: number;
  aiGeneratedRisk: 'none' | 'low' | 'medium' | 'high' | 'confirmed_ai';
  isTamperedSuspect: boolean;
  ambiguityNotes: string | null;
  annotations: VetAnnotationRecord[];
};

export type VetDuplicateGroup = {
  matchType: 'exact_sha256' | 'perceptual_phash' | 'same_case_multi_angle' | 'near_duplicate_review';
  representativeHash: string;
  hammingDistance: number;
  imageIds: string[];
  preserveAllAngles: boolean;
};

export type VetCatalogPayload = {
  schemaVersion: string;
  version: string;
  generatedAt: string;
  note: string;
  scope: {
    poultry: string[];
    livestock: string[];
    excluded: string[];
  };
  stats: {
    totalImages: number;
    totalCases: number;
    verifiedCount: number;
    supportedCount: number;
    unverifiedCount: number;
    rejectedCount: number;
    trainingEligibleCount: number;
    splits: { train: number; val: number; test: number };
    duplicateGroupsCount: number;
  };
  duplicateGroups: VetDuplicateGroup[];
  images: VetImageRecord[];
};

export type VetAuditEntry = {
  id: string;
  timestamp: string;
  actor: string;
  action: 'verify' | 'support' | 'unverify' | 'reject' | 'annotate' | 'export' | 'training_gate';
  imageId?: string;
  summary: string;
};

export const VET_IMAGE_TYPES: { id: VetImageType; labelAr: string; labelEn: string }[] = [
  { id: 'clinical_signs', labelAr: 'أعراض وعلامات سريرية', labelEn: 'Clinical Signs' },
  { id: 'gross_pathology', labelAr: 'تشريح مرضي (Gross Pathology)', labelEn: 'Gross Pathology' },
  { id: 'normal_organ_ref', labelAr: 'أعضاء طبيعية للمقارنة', labelEn: 'Normal Organ Reference' },
  { id: 'affected_organ', labelAr: 'أعضاء مصابة', labelEn: 'Affected Organ' },
  { id: 'focal_diffuse_lesion', labelAr: 'آفات موضعية ومنتشرة', labelEn: 'Focal / Diffuse Lesion' },
  { id: 'histopathology', labelAr: 'هستوباثولوجي (Histopathology)', labelEn: 'Histopathology' },
  { id: 'microscopy', labelAr: 'ميكروسكوب / مجهر إلكتروني', labelEn: 'Microscopy' },
  { id: 'parasite_stages', labelAr: 'طفيليات ومراحلها', labelEn: 'Parasite Stages' },
  { id: 'microbial_fungal', labelAr: 'بكتيريا وفطريات وآفاتها', labelEn: 'Microbial & Fungal' },
  { id: 'radiology_imaging', labelAr: 'أشعة وتصوير تشخيصي', labelEn: 'Radiology / Imaging' },
  { id: 'lab_specimen', labelAr: 'عينات معملية ذات صلة', labelEn: 'Lab Specimen' },
  { id: 'mixed_case', labelAr: 'حالات مختلطة متعددة الآفات', labelEn: 'Mixed Case' },
  { id: 'normal_negative_control', labelAr: 'حالات سلبية وسليمة (Controls)', labelEn: 'Normal / Negative Control' },
  { id: 'progression_post_tx', labelAr: 'تطور المرض / بعد العلاج', labelEn: 'Progression / Post-Tx' },
];

export const VET_IMAGE_TYPE_LABEL: Record<VetImageType, string> = Object.fromEntries(
  VET_IMAGE_TYPES.map((t) => [t.id, t.labelAr]),
) as Record<VetImageType, string>;

export const VET_CONFIDENCE_META: Record<
  VetConfidenceLevel,
  { labelAr: string; desc: string; bg: string; color: string }
> = {
  Verified: {
    labelAr: 'موثّق (Verified)',
    desc: 'تشخيص موثق من جهة علمية أو خبير بيطري.',
    bg: 'rgba(21,128,61,.14)',
    color: 'var(--success)',
  },
  Supported: {
    labelAr: 'مدعوم (Supported)',
    desc: 'مصدر موثوق يصف الحالة لكن تفاصيل التأكيد المخبري محدودة.',
    bg: 'var(--primary-soft)',
    color: 'var(--primary)',
  },
  Unverified: {
    labelAr: 'غير مؤكد (Unverified)',
    desc: 'لا يدخل مجموعة التدريب أو يُعرض كمرجع تشخيصي موثوق.',
    bg: 'var(--amber-soft)',
    color: 'var(--warning)',
  },
  Rejected: {
    labelAr: 'مرفوض (Rejected)',
    desc: 'صورة خاطئة أو مكررة أو غير مناسبة أو مشتبه بتوليدها آليًا.',
    bg: 'var(--rose-soft)',
    color: 'var(--danger)',
  },
};

export const VET_SOURCE_REGISTRY = [
  { id: 'wikimedia-commons', name: 'Wikimedia Commons', type: 'API رسمي مفتوح', url: 'https://commons.wikimedia.org/wiki/Category:Animal_diseases', access: 'open', trainingRule: 'مسموح لـ CC0 / CC-BY / CC-BY-SA / PD فقط بعد مراجعة بيطرية؛ NC/ND قيد المراجعة.' },
  { id: 'cdc-phil', name: 'CDC PHIL (Public Health Image Library)', type: 'مكتبة حكومية', url: 'https://wwwn.cdc.gov/phil/', access: 'open', trainingRule: 'ملكية عامة غالبًا مع الإسناد الإلزامي إلى CDC والمصور.' },
  { id: 'zenodo', name: 'Zenodo Open Research Data', type: 'API رسمي مفتوح', url: 'https://zenodo.org/', access: 'api', trainingRule: 'التحقق من ترخيص كل مجموعة بيانات على حدة (NC/ND لا تُعتمد تلقائيًا).' },
  { id: 'huggingface', name: 'Hugging Face Datasets Hub', type: 'API رسمي مفتوح', url: 'https://huggingface.co/datasets', access: 'api', trainingRule: 'مراجعة بطاقة البيانات والترخيص ودليل التشخيص المرجعي.' },
  { id: 'mendeley-data', name: 'Mendeley Data', type: 'بوابة بيانات بحثية', url: 'https://data.mendeley.com/', access: 'manual', trainingRule: 'يتطلب فحص ترخيص كل ملف واعتماد شروط الاستخدام.' },
  { id: 'noahs-arkive', name: "Noah's Arkive (Davis-Thompson Foundation)", type: 'أرشيف باثولوجيا بيطرية', url: 'https://davisthompsonfoundation.org/noahs-arkive/', access: 'permission', trainingRule: 'مرجع علمي متميز؛ يتطلب إذنًا خطيًا قبل الأرشفة المحلية أو التدريب.' },
  { id: 'vet-path-universities', name: 'الجامعات وكليات الطب البيطري ومراكز البحوث', type: 'أطالس أكاديمية', url: 'https://www.vet.cornell.edu/', access: 'permission', trainingRule: 'الالتزام بشروط كل كلية؛ لا تُسحب صور محمية دون تصريح.' },
  { id: 'woah', name: 'WOAH Animal Diseases Portal', type: 'منظمة دولية', url: 'https://www.woah.org/en/what-we-do/animal-health-and-welfare/animal-diseases/', access: 'reference', trainingRule: 'مرجع تشخيصي ومعياري دولي؛ فحص الحقوق لكل أصل.' },
  { id: 'msd-vet', name: 'MSD Veterinary Manual', type: 'مرجع محمي بحقوق النشر', url: 'https://www.msdvetmanual.com/', access: 'restricted', trainingRule: 'للعرض المرجعي الخارجي فقط؛ يُمنع النسخ أو التدريب دون ترخيص.' },
  { id: 'poultrymed', name: 'PoultryMed Pathology Atlas', type: 'مرجع محمي بحقوق النشر', url: 'https://www.poultrymed.com/Atlas-of-Pathology', access: 'restricted', trainingRule: 'مرجع خارجي يتطلب إذنًا خطيًا.' },
  { id: 'aaap', name: 'AAAP Gross Pathology Atlas', type: 'كتاب/أطلس محمي', url: 'https://www.aaap.info/bookstore', access: 'restricted', trainingRule: 'مرجع علمي محمي.' },
  { id: 'merck-feedlot', name: 'Merck Feedlot Diseases Atlas', type: 'مرجع محمي بحقوق النشر', url: 'https://www.merck-animal-health.ca/', access: 'restricted', trainingRule: 'مرجع خارجي للأبقار فقط دون نسخ.' },
];

export const VET_DB_TABLES = [
  'vet_images',
  'vet_diseases',
  'vet_species',
  'vet_breeds',
  'vet_organs',
  'vet_lesions',
  'vet_pathogens',
  'vet_diagnoses',
  'vet_sources',
  'vet_licenses',
  'vet_annotations',
  'vet_reviewers',
  'vet_image_cases',
  'vet_duplicate_groups',
  'vet_dataset_versions',
  'vet_training_eligibility',
  'vet_audit_logs',
];

export const EXPANSION_STAGES = [
  { stage: 1, title: 'المرحلة الأولى', target: 1_000, focus: 'صور تجريبية عالية التوثيق لأمراض الدواجن والأبقار والجاموس الأساسية مع SHA-256 ومراجعة خبير.' },
  { stage: 2, title: 'المرحلة الثانية', target: 10_000, focus: 'توسيع المصادر المفتوحة (Zenodo / Hugging Face / Wikimedia / الجامعات) وإضافة مجموعات الأعضاء السليمة Controls.' },
  { stage: 3, title: 'المرحلة الثالثة', target: 100_000, focus: 'إدراج مجموعات هستوباثولوجي وطفيليات وميكروسكوب وشراكات جامعية مع Object Storage مستقل وتقسيم Case-level.' },
  { stage: 4, title: 'المرحلة الرابعة', target: 500_000, focus: 'أتمتة اكتشاف التكرار بالـ pHash، توسيع Bounding Boxes وSegmentation Masks، وفحص انحياز الفئات.' },
  { stage: 5, title: 'المرحلة الخامسة', target: 1_000_000, focus: 'قاعدة بيانات مرجعية وتدريبية متكاملة قابلة للتصدير لـ AI محلي مع مجموعة اختبار مستقلة لا تُمس.' },
];

const OVERRIDE_KEY = 'cock_vet_image_db_overrides_v1';
const AUDIT_KEY = 'cock_vet_image_db_audit_v1';

export type ImageOverride = {
  confidenceLevel?: VetConfidenceLevel;
  trainingEligible?: boolean;
  ambiguityNotes?: string | null;
  reviewedBy?: string;
  reviewedAt?: string;
  addedAnnotations?: VetAnnotationRecord[];
};

export function loadOverrides(): Record<string, ImageOverride> {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveOverride(imageId: string, patch: ImageOverride) {
  const all = loadOverrides();
  const prev = all[imageId] || {};
  all[imageId] = {
    ...prev,
    ...patch,
    addedAnnotations: patch.addedAnnotations ?? prev.addedAnnotations,
  };
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function applyOverrides(images: VetImageRecord[]): VetImageRecord[] {
  const overrides = loadOverrides();
  return images.map((img) => {
    const ov = overrides[img.id];
    if (!ov) return img;
    const confidence = ov.confidenceLevel ?? img.confidenceLevel;
    // Browser-local edits can never grant training eligibility. Approval is server-side only.
    const eligible = Boolean(
      img.trainingEligible &&
      img.allowAiTraining &&
      img.allowStorage &&
      confidence === 'Verified' &&
      img.diagnosisVerified === true &&
      img.licenseVerified === true &&
      img.trainingApprovalStatus === 'approved' &&
      img.aiGeneratedRisk === 'none' &&
      !img.isTamperedSuspect
    );
    return {
      ...img,
      confidenceLevel: confidence,
      trainingEligible: eligible,
      storageTier:
        confidence === 'Unverified' || confidence === 'Rejected'
          ? 'quarantine_unverified'
          : eligible
            ? 'training_approved'
            : 'restricted_view_only',
      ambiguityNotes: ov.ambiguityNotes !== undefined ? ov.ambiguityNotes : img.ambiguityNotes,
      reviewedBy: ov.reviewedBy ?? img.reviewedBy,
      reviewedAt: ov.reviewedAt ?? img.reviewedAt,
      annotations: [...img.annotations, ...(ov.addedAnnotations || [])],
    };
  });
}

export function loadAuditLog(): VetAuditEntry[] {
  try {
    return JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
  } catch {
    return [];
  }
}

export function appendAuditLog(entry: Omit<VetAuditEntry, 'id' | 'timestamp'>) {
  const list = loadAuditLog();
  const next: VetAuditEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  localStorage.setItem(AUDIT_KEY, JSON.stringify([next, ...list].slice(0, 300)));
  return next;
}

export async function fetchVetCatalog(): Promise<VetCatalogPayload> {
  const res = await fetch('./data/vet-image-db/catalog.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading catalog.json`);
  return res.json();
}

export function triggerTextDownload(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportDatasetFormat(
  images: VetImageRecord[],
  format: 'coco' | 'yolo' | 'csv' | 'json' | 'segmentation' | 'huggingface',
): { count: number; filename: string; content: string; mime: string } {
  const approved = images.filter(
    (img) =>
      img.confidenceLevel === 'Verified' &&
      img.trainingEligible &&
      img.allowAiTraining &&
      img.allowStorage &&
      img.diagnosisVerified === true &&
      img.licenseVerified === true &&
      img.trainingApprovalStatus === 'approved' &&
      img.aiGeneratedRisk === 'none' &&
      !img.isTamperedSuspect,
  );
  const classes = [...new Set(approved.flatMap((i) => i.diseaseIds))].sort();
  const classMap = new Map(classes.map((c, idx) => [c, idx]));

  if (format === 'coco') {
    const payload = {
      info: {
        description: 'Cock-v1.1 Veterinary Pathology Dataset (Training-Approved)',
        splitStrategy: 'case_level',
        exportedAt: new Date().toISOString(),
      },
      categories: classes.map((name, i) => ({ id: i + 1, name, supercategory: 'veterinary_disease' })),
      images: approved.map((img, i) => ({
        id: i + 1,
        file_name: img.localImageUrl,
        width: img.widthPx,
        height: img.heightPx,
        case_id: img.caseId,
        split: img.datasetSplit,
        license: img.licenseCode,
        source_url: img.sourceUrl,
        sha256: img.sha256,
      })),
      annotations: approved.flatMap((img, i) =>
        img.annotations
          .filter((a) => a.bbox)
          .map((a, ai) => ({
            id: i * 100 + ai + 1,
            image_id: i + 1,
            category_id: (classMap.get(a.diseaseId || img.diseaseIds[0]) ?? 0) + 1,
            bbox: [a.bbox!.x, a.bbox!.y, a.bbox!.width, a.bbox!.height],
            iscrowd: 0,
          })),
      ),
    };
    return { count: approved.length, filename: 'cock-vet-coco.json', content: JSON.stringify(payload, null, 2), mime: 'application/json' };
  }

  if (format === 'yolo') {
    const payload = {
      classes,
      splitStrategy: 'case_level',
      items: approved.map((img) => ({
        image: img.localImageUrl,
        split: img.datasetSplit,
        caseId: img.caseId,
        labels: img.annotations
          .filter((a) => a.bbox)
          .map((a) => `${classMap.get(a.diseaseId || img.diseaseIds[0]) ?? 0} ${a.bbox!.x} ${a.bbox!.y} ${a.bbox!.width} ${a.bbox!.height}`),
      })),
    };
    return { count: approved.length, filename: 'cock-vet-yolo-manifest.json', content: JSON.stringify(payload, null, 2), mime: 'application/json' };
  }

  if (format === 'segmentation') {
    const payload = approved.map((img) => ({
      image_id: img.id,
      case_id: img.caseId,
      split: img.datasetSplit,
      masks: img.annotations.filter((a) => a.segmentation),
    }));
    return { count: approved.length, filename: 'cock-vet-segmentation.json', content: JSON.stringify(payload, null, 2), mime: 'application/json' };
  }

  if (format === 'huggingface') {
    const lines = approved.map((img) =>
      JSON.stringify({
        file_name: img.localImageUrl,
        case_id: img.caseId,
        split: img.datasetSplit,
        domain: img.domain,
        species: img.species,
        disease_ids: img.diseaseIds,
        image_type: img.imageType,
        organ: img.organ,
        confidence_level: img.confidenceLevel,
        license: img.licenseCode,
        source_url: img.sourceUrl,
        sha256: img.sha256,
      }),
    );
    return { count: approved.length, filename: 'metadata.jsonl', content: lines.join('\n') + '\n', mime: 'application/x-ndjson' };
  }

  if (format === 'csv') {
    const rows = [
      ['image_id', 'case_id', 'split', 'domain', 'species', 'primary_disease', 'image_type', 'organ', 'confidence', 'license', 'sha256', 'file'].join(','),
      ...approved.map((img) =>
        [img.id, img.caseId, img.datasetSplit, img.domain, img.species, img.diseaseIds[0] || '', img.imageType, img.organ, img.confidenceLevel, img.licenseCode, img.sha256, img.localImageUrl]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(','),
      ),
    ];
    return { count: approved.length, filename: 'cock-vet-classification.csv', content: rows.join('\n') + '\n', mime: 'text/csv' };
  }

  return { count: approved.length, filename: 'cock-vet-classification.json', content: JSON.stringify(approved, null, 2), mime: 'application/json' };
}

export type VetCloudStats = {
  total_images: number;
  total_cases: number;
  public_reference_images: number;
  training_approved_images: number;
  storage_objects_linked: number;
  pending_training_reviews: number;
  pending_license_reviews: number;
  pending_source_reviews: number;
};

export async function fetchVetCloudStats(): Promise<VetCloudStats> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured in this deployment.');
  const { data, error } = await client
    .from('vet_image_repository_stats')
    .select('*')
    .single();
  if (error) throw error;
  return data as VetCloudStats;
}
