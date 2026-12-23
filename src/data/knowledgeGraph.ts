import {
  CLINICAL_SIGNS,
  DISEASE_PROFILES,
  SIGN_MAP,
  type SignCategory,
} from './differentialDiagnosis';

export type FindingKind = 'clinical' | 'gross_lesion';
export type EvidenceStatus = 'needs_citation' | 'curated_publication';

export interface KnowledgeSource {
  id: string;
  title: string;
  authors: string;
  year: number;
  publication: string;
  doi: string;
  url: string;
  license: string;
  note: string;
}

export interface KnowledgeDisease {
  id: string;
  name: string;
  nameEn: string;
  type: string;
  typeLabel: string;
  agent: string;
  summary: string;
  ages: string[];
  chapterSlugs: string[];
}

export interface KnowledgeFinding {
  id: string;
  label: string;
  category: SignCategory;
  kind: FindingKind;
  organ: string;
  hint: string;
  searchTerms: string[];
}

export interface DiseaseFindingEdge {
  id: string;
  diseaseId: string;
  findingId: string;
  weight: number;
  evidenceStatus: EvidenceStatus;
  provenance: string;
  sourceIds: string[];
  note: string;
}

export interface KnowledgeImage {
  id: string;
  diseaseId: string;
  title: string;
  caption: string;
  src: string;
  modality: 'gross_pathology' | 'histopathology';
  organs: string[];
  lesionDescription: string;
  sourceId: string;
  figure: string;
  license: string;
  limitations: string;
}

export const KNOWLEDGE_SOURCES: KnowledgeSource[] = [
  {
    id: 'legacy-differential-dataset',
    title: 'قاعدة التفريق المرضي الحالية بالموسوعة',
    authors: 'فريق إعداد بيانات Cock-v1.1',
    year: 2026,
    publication: 'بيانات داخلية للمشروع وليست مرجعاً بحثياً منشوراً',
    doi: '',
    url: 'https://github.com/gliadormorapea1-rgb/Cock-v1.1',
    license: 'بيانات المشروع',
    note: 'تُستخدم هذه القاعدة لإظهار العلاقات القديمة كما هي. لا تُعد توثيقاً مستقلاً لكل علاقة مرض–علامة، ولذلك تظهر هذه العلاقات بحالة «تحتاج مرجعاً» ولا يصح وصفها بأنها مثبتة من دراسة بعينها.',
  },
  {
    id: 'ibd-vetworld-2023',
    title: 'Examination of macroscopic and microscopic lesions in IBDV-infected organs and molecular characterization of IBDV VP1 gene fragments obtained from commercial broiler farms in Indonesia',
    authors: 'Damairia BA, Putri K, Wibowo MH',
    year: 2023,
    publication: 'Veterinary World, 16(5):1061–1070, Figure 1',
    doi: '10.14202/vetworld.2023.1061-1070',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10420711/',
    license: 'CC BY 4.0',
    note: 'الصورة المرفقة شكل تشريحي عياني لأعضاء الطيور المصابة بـ IBDV؛ لا تُحوّل نتيجة التحليل الجزيئي في البحث إلى مدخل تشخيصي.',
  },
  {
    id: 'ibv-egypt-virology-2006',
    title: 'S1 gene sequence analysis of a nephropathogenic strain of avian infectious bronchitis virus in Egypt',
    authors: 'Abdel-Moneim AS, El-Kady MF, Ladman BS, Gelb J Jr.',
    year: 2006,
    publication: 'Virology Journal, 3:78, Figure 5',
    doi: '10.1186/1743-422X-3-78',
    url: 'https://link.springer.com/article/10.1186/1743-422X-3-78',
    license: 'CC BY 2.0',
    note: 'الشكل المعروض نسيجي مجهري (Histopathology)، وليس صورة تشريحية عيانية. يُعرض للتعلم البصري فقط ولا يدخل في حساب التشخيص.',
  },
];

const GROSS_CATEGORIES = new Set<SignCategory>([
  'necropsy_respiratory_heart',
  'necropsy_digestive_liver',
  'necropsy_renal_immune_blood',
]);

const ORGAN_BY_FINDING: Record<string, string> = {
  pm_bursa_lesion: 'جراب فابريشيوس',
  pm_kidney_urates: 'الكلى',
  pm_ceca_blood_cores: 'الأعوران',
  pm_cecal_tonsils: 'اللوزتان الأعوريتان',
  pm_provent_hem: 'المعدة الغدية',
  pm_gizzard_erosion: 'القانصة',
  pm_thigh_muscle_hem: 'عضلات الفخذ',
  pm_blue_wing_hem: 'العضلات والأنسجة تحت الجلد',
  pm_omphalitis: 'السرة وكيس المح',
  pm_intestine_necrotic: 'الأمعاء',
  pm_intestine_pale_undigested: 'الأمعاء',
  pm_ceca_wall_thick_necrotic: 'جدار الأعورين',
  pm_liver_bronze: 'الكبد',
  pm_liver_caseous_surface: 'الكبد',
  pm_liver_surface_blood_clots: 'الكبد',
  pm_liver_fatty_pale: 'الكبد',
  pm_shank_foot_ecchymosis: 'الساق والقدم',
  pm_liver_ibh: 'الكبد',
  pm_liver_focal_necrosis: 'الكبد',
  pm_liver_fibrinous_coating: 'الكبد',
  pm_heart_hem: 'القلب',
  pm_pericarditis_perihep: 'القلب وغلاف الكبد',
  pm_airsac_thick: 'الأكياس الهوائية',
  pm_trachea_blood_cast: 'القصبة الهوائية',
  pm_trachea_ring_hem: 'القصبة الهوائية',
  pm_trachea_caseous_plug: 'القصبة الهوائية',
  pm_larynx_trachea_diphtheritic_membrane: 'الحنجرة والقصبة الهوائية',
  pm_bone_marrow_fatty: 'نخاع العظم',
  pm_sciatic_nerve: 'العصب الوركي',
  pm_lung_nodules: 'الرئتان',
  pm_pancreas_atrophy: 'البنكرياس',
};

export const KNOWLEDGE_DISEASES: KnowledgeDisease[] = DISEASE_PROFILES.map((disease) => ({
  id: disease.id,
  name: disease.name,
  nameEn: disease.nameEn,
  type: disease.type,
  typeLabel: disease.typeLabel,
  agent: disease.agent,
  summary: disease.summary,
  ages: disease.ages,
  chapterSlugs: disease.links.map((link) => link.chapterSlug).filter((slug): slug is string => Boolean(slug)),
}));

export const KNOWLEDGE_FINDINGS: KnowledgeFinding[] = CLINICAL_SIGNS
  .filter((sign) => sign.category !== 'production_egg_general')
  .map((sign) => ({
    id: sign.id,
    label: sign.label,
    category: sign.category,
    kind: GROSS_CATEGORIES.has(sign.category) ? 'gross_lesion' : 'clinical',
    organ: ORGAN_BY_FINDING[sign.id] || (GROSS_CATEGORIES.has(sign.category) ? 'عضو/نسيج يحتاج تحديداً أدق' : 'علامة سريرية عامة'),
    hint: sign.hint || '',
    searchTerms: sign.searchTerms || [],
  }));

export const DISEASE_FINDING_EDGES: DiseaseFindingEdge[] = DISEASE_PROFILES.flatMap((disease) =>
  Object.entries(disease.signs)
    .filter(([findingId, weight]) => weight > 0 && Boolean(SIGN_MAP[findingId]) && SIGN_MAP[findingId].category !== 'production_egg_general')
    .map(([findingId, weight]) => ({
      id: disease.id + ':' + findingId,
      diseaseId: disease.id,
      findingId,
      weight,
      evidenceStatus: 'needs_citation' as const,
      provenance: 'legacy_differential_profile',
      sourceIds: ['legacy-differential-dataset'],
      note: 'منقول من أوزان قاعدة التفريق القديمة؛ لم يُربط بعد بمرجع منشور يثبت هذه العلاقة تحديداً.',
    })),
);

export const KNOWLEDGE_IMAGES: KnowledgeImage[] = [
  {
    id: 'ibd-vetworld-2023-figure-1',
    diseaseId: 'ibd',
    title: 'آفات عيانية في أعضاء مصابة بمرض الجمبورو',
    caption: 'شكل 1 (A–K): صور لأعضاء مختلفة في طيور مصابة بفيروس التهاب جراب فابريشيوس.',
    src: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10420711/bin/Vetworld-16-1061-g001.jpg',
    modality: 'gross_pathology',
    organs: ['جراب فابريشيوس', 'الطحال', 'الغدة الزعترية', 'عضلات الفخذ', 'اتصال المعدة الغدية بالقانصة', 'الكلى'],
    lesionDescription: 'مجموعة صور تشريحية عيانية للأعضاء والآفات الموضحة في الشكل الأصلي؛ يجب الرجوع إلى شرح الشكل في الورقة لفهم كل لوحة على حدة.',
    sourceId: 'ibd-vetworld-2023',
    figure: 'Figure 1 (A–K)',
    license: 'CC BY 4.0',
    limitations: 'الصورة متعددة اللوحات ولا ينبغي تعميم آفة واحدة على كل الأعضاء أو كل حالات IBD.',
  },
  {
    id: 'ibv-egypt-2006-figure-5',
    diseaseId: 'ib',
    title: 'تغيرات نسيجية في القصبة الهوائية والكلى مع فيروس IB',
    caption: 'شكل 5: صور نسيجية مجهرية للقصبة الهوائية والكلى.',
    src: 'https://media.springernature.com/lw685/springer-static/image/art%3A10.1186%2F1743-422X-3-78/MediaObjects/12985_2006_Article_185_Fig5_HTML.jpg',
    modality: 'histopathology',
    organs: ['القصبة الهوائية', 'الكلى'],
    lesionDescription: 'الشكل يوضح تغيرات نسيجية مجهرية؛ لا تُعرض هذه الصورة كآفة عيانية أثناء التشريح.',
    sourceId: 'ibv-egypt-virology-2006',
    figure: 'Figure 5',
    license: 'CC BY 2.0',
    limitations: 'صورة مجهرية تعليمية وليست دليلاً بصرياً عيانياً في واجهة تسجيل الآفات.',
  },
];

export function getDiseaseFindings(diseaseId: string): Array<{ finding: KnowledgeFinding; edge: DiseaseFindingEdge }> {
  const findingMap = new Map<string, KnowledgeFinding>(KNOWLEDGE_FINDINGS.map((finding) => [finding.id, finding] as const));
  return DISEASE_FINDING_EDGES
    .filter((edge) => edge.diseaseId === diseaseId)
    .map((edge) => ({ finding: findingMap.get(edge.findingId), edge }))
    .filter((item): item is { finding: KnowledgeFinding; edge: DiseaseFindingEdge } => Boolean(item.finding))
    .sort((a, b) => b.edge.weight - a.edge.weight);
}

export function getDiseaseImages(diseaseId: string): KnowledgeImage[] {
  return KNOWLEDGE_IMAGES.filter((image) => image.diseaseId === diseaseId);
}

/** Remove sentences about laboratory confirmation from the Smart Section's clinical-only summaries. */
export function clinicalOnlySummary(summary: string): string {
  return summary
    .split(/(?<=[.!؟])\\s+/)
    .filter((sentence) => !/(PCR|ELISA|زرع|عزل|معملي|مختبري|فحص نسيجي|تحليل جزيئي)/i.test(sentence))
    .join(' ')
    .trim();
}
