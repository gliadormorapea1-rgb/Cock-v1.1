import {
  CLINICAL_SIGNS,
  DISEASE_PROFILES,
  SIGN_MAP,
  type AgeStage,
  type ClinicalSign,
  type DiseaseProfile,
  type FlockType,
  type MortalityPattern,
} from '../data/differentialDiagnosis';

export interface DiagnosisInput {
  flockType: FlockType | null;
  ageStage: AgeStage | null;
  mortality: MortalityPattern | null;
  selectedSigns: string[];
  /** Findings explicitly checked and confirmed absent. Unknown findings must not be added here. */
  absentSigns?: string[];
}

export interface DiagnosisResult {
  disease: DiseaseProfile;
  rawScore: number;
  matchPercent: number;
  tier: 'high' | 'medium' | 'low';
  tierLabel: string;
  matchedSigns: Array<{ sign: ClinicalSign; weight: number }>;
  hallmarkHits: ClinicalSign[];
  contradictions: ClinicalSign[];
  missingKeySigns: ClinicalSign[];
  profileMatches: string[];
  profileNotes: string[];
  evidenceFor: number;
  evidenceAgainst: number;
  evidenceSummary: string;
}

export interface MixedInfectionHint {
  firstDisease: DiseaseProfile;
  secondDisease: DiseaseProfile;
  firstIndependentFindings: ClinicalSign[];
  secondIndependentFindings: ClinicalSign[];
  note: string;
}

export interface DifferentialAnalysis {
  results: DiagnosisResult[];
  mixedCandidates: MixedInfectionHint[];
  suggestedQuestions: ClinicalSign[];
  hasEvidence: boolean;
  quality: {
    positiveFindings: number;
    negativeFindings: number;
    examinedCategories: number;
    level: 'limited' | 'developing' | 'broad';
    topGap: number | null;
    message: string;
  };
}

const POSITIVE_LOG_EVIDENCE: Record<number, number> = {
  1: 0.22,
  2: 0.58,
  3: 1.02,
  4: 1.55,
};

const NEGATIVE_LOG_EVIDENCE: Record<number, number> = {
  1: 0.05,
  2: 0.28,
  3: 0.62,
  4: 1.05,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function likelihoodOfFinding(weight: number): number {
  if (weight >= 4) return 0.94;
  if (weight === 3) return 0.82;
  if (weight === 2) return 0.66;
  if (weight === 1) return 0.48;
  return 0.12;
}

function entropy(probabilities: number[]): number {
  return probabilities.reduce((sum, p) => {
    if (p <= 0) return sum;
    return sum - p * Math.log2(p);
  }, 0);
}

/**
 * Explainable evidence-ranking engine.
 * Positive findings, explicitly absent findings, contradictions and flock context
 * are handled separately. The displayed percentage is a compatibility index,
 * never a calibrated disease probability.
 */
export function runDifferentialDiagnosis(input: DiagnosisInput): DifferentialAnalysis {
  // Ignore stale or malformed IDs so they cannot manufacture evidence.
  const selectedSet = new Set(input.selectedSigns.filter((id) => Boolean(SIGN_MAP[id])));
  const absentSet = new Set(
    (input.absentSigns || []).filter((id) => Boolean(SIGN_MAP[id]) && !selectedSet.has(id))
  );
  const hasSigns = selectedSet.size > 0 || absentSet.size > 0;
  const hasProfile = Boolean(input.flockType || input.ageStage || input.mortality);
  const hasEvidence = hasSigns || hasProfile;

  if (!hasEvidence) {
    return {
      results: [],
      mixedCandidates: [],
      suggestedQuestions: [],
      hasEvidence: false,
      quality: {
        positiveFindings: 0,
        negativeFindings: 0,
        examinedCategories: 0,
        level: 'limited',
        topGap: null,
        message: 'لم تُسجل بيانات كافية لبدء المقارنة. ابدأ ببيانات القطيع ثم العلامات التي فُحصت فعلياً.',
      },
    };
  }

  const scored: DiagnosisResult[] = DISEASE_PROFILES.map((disease) => {
    let rawScore = 0;
    let evidenceFor = 0;
    let evidenceAgainst = 0;
    const matchedSigns: Array<{ sign: ClinicalSign; weight: number }> = [];
    const hallmarkHits: ClinicalSign[] = [];
    const contradictions: ClinicalSign[] = [];
    const profileMatches: string[] = [];
    const profileNotes: string[] = [];
    const categoryCounts = new Map<string, number>();

    selectedSet.forEach((signId) => {
      const sign = SIGN_MAP[signId];
      if (!sign) return;
      const weight = disease.signs[signId] || 0;
      if (weight > 0) {
        matchedSigns.push({ sign, weight });
        categoryCounts.set(sign.category, (categoryCounts.get(sign.category) || 0) + 1);
        if (weight >= 4 && sign.hallmark) hallmarkHits.push(sign);
      }
      const contradictionWeight = disease.contradicts?.[signId] || 0;
      if (contradictionWeight > 0) contradictions.push(sign);
    });

    // Correlated signs from the same body system are down-weighted so a cluster
    // of similar respiratory signs cannot overwhelm one highly specific lesion.
    matchedSigns.forEach(({ sign, weight }) => {
      const count = categoryCounts.get(sign.category) || 1;
      const categoryFactor = 1 / Math.sqrt(Math.max(1, count));
      const evidence = (POSITIVE_LOG_EVIDENCE[weight] || 0) * categoryFactor;
      rawScore += evidence;
      evidenceFor += evidence;
    });

    // Absence is evidence only when the user explicitly examined for that sign.
    absentSet.forEach((signId) => {
      const weight = disease.signs[signId] || 0;
      if (weight < 2) return;
      const evidence = (NEGATIVE_LOG_EVIDENCE[weight] || 0) * 1.15;
      rawScore -= evidence;
      evidenceAgainst += evidence;
    });

    // A disease-specific contradiction means the observed sign is atypical
    // for that disease; it is penalized independently of ordinary support.
    contradictions.forEach((sign) => {
      const penalty = disease.contradicts?.[sign.id] || 0;
      const evidence = Math.min(0.45, penalty * 0.12);
      rawScore -= evidence;
      evidenceAgainst += evidence;
    });

    // Flock, age and mortality are contextual priors, not decisive evidence.
    if (input.flockType) {
      if (disease.flockTypes.includes(input.flockType)) {
        rawScore += 0.28;
        profileMatches.push('نوع القطيع متوافق');
      } else {
        rawScore -= 0.38;
        profileNotes.push('نوع القطيع أقل توافقاً مع النمط المعتاد');
      }
    }
    if (input.ageStage) {
      if (disease.ages.includes(input.ageStage)) {
        rawScore += 0.34;
        profileMatches.push('العمر متوافق');
      } else {
        rawScore -= 0.48;
        profileNotes.push('العمر أقل توافقاً مع النمط المعتاد');
      }
    }
    if (input.mortality) {
      if (disease.mortality.includes(input.mortality)) {
        rawScore += 0.24;
        profileMatches.push('نمط النفوق متوافق');
      } else {
        rawScore -= 0.32;
        profileNotes.push('نمط النفوق أقل توافقاً مع المعتاد');
      }
    }

    const missingKeySigns = Object.entries(disease.signs)
      .filter(([signId, weight]) => !selectedSet.has(signId) && !absentSet.has(signId) && weight >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([signId]) => SIGN_MAP[signId])
      .filter((sign): sign is ClinicalSign => Boolean(sign));

    // Convert evidence balance to a bounded compatibility index. This is
    // intentionally not called probability or diagnostic certainty.
    const contextOnly = !hasSigns;
    let matchPercent = Math.round(100 / (1 + Math.exp(-(rawScore - (contextOnly ? 0.15 : 0.45)) * 0.78)));
    if (contextOnly) matchPercent = clamp(matchPercent, 8, 68);
    else {
      const observedCount = selectedSet.size + absentSet.size;
      const evidenceCoverage = clamp(observedCount / 5, 0.25, 1);
      matchPercent = Math.round(clamp(matchPercent * (0.72 + evidenceCoverage * 0.28), 1, 96));
      if (matchedSigns.length === 0 && evidenceAgainst === 0) matchPercent = Math.min(matchPercent, 18);
    }

    const tier: 'high' | 'medium' | 'low' =
      matchPercent >= 68 && evidenceFor >= 1.1 && evidenceAgainst < 0.8
        ? 'high'
        : matchPercent >= 38
          ? 'medium'
          : 'low';
    const tierLabel =
      tier === 'high' ? 'توافق قوي' : tier === 'medium' ? 'توافق متوسط' : 'توافق ضعيف';

    const evidenceSummary = evidenceAgainst > evidenceFor
      ? 'الأدلة المعارضة أقوى من الأدلة الداعمة حالياً'
      : evidenceFor > 0
        ? 'توجد علامات داعمة؛ يلزم فحص العلامات الفارقة الناقصة'
        : 'البيانات الحالية غير كافية لترجيح المرض';

    return {
      disease,
      rawScore,
      matchPercent,
      tier,
      tierLabel,
      matchedSigns: matchedSigns.sort((a, b) => b.weight - a.weight),
      hallmarkHits,
      contradictions,
      missingKeySigns,
      profileMatches,
      profileNotes,
      evidenceFor: Number(evidenceFor.toFixed(2)),
      evidenceAgainst: Number(evidenceAgainst.toFixed(2)),
      evidenceSummary,
    };
  });

  scored.sort((a, b) =>
    b.rawScore - a.rawScore ||
    b.evidenceFor - a.evidenceFor ||
    a.evidenceAgainst - b.evidenceAgainst
  );

  const filtered = selectedSet.size > 0
    ? scored.filter((r) => r.matchedSigns.length > 0 || r.evidenceAgainst > 0)
    : absentSet.size > 0
      ? scored.filter((r) => r.evidenceAgainst > 0 || r.profileMatches.length > 0)
      : scored.filter((r) => r.profileMatches.length > 0);
  const results = (filtered.length > 0 ? filtered : scored).slice(0, 10);

  // Ask the question with the greatest expected information gain across the
  // leading candidates, rather than merely preferring high-weight symptoms.
  const candidates = results.slice(0, Math.min(6, results.length));
  const maxScore = candidates.length ? Math.max(...candidates.map((r) => r.rawScore)) : 0;
  const expScores = candidates.map((r) => Math.exp(clamp((r.rawScore - maxScore) * 1.15, -12, 0)));
  const totalExp = expScores.reduce((a, b) => a + b, 0) || 1;
  const candidateProbabilities = expScores.map((v) => v / totalExp);
  const currentEntropy = entropy(candidateProbabilities);
  const questionScores: Array<{ sign: ClinicalSign; score: number }> = [];

  for (const sign of CLINICAL_SIGNS) {
    if (selectedSet.has(sign.id) || absentSet.has(sign.id)) continue;
    const findingLikelihoods = candidates.map((r) => likelihoodOfFinding(r.disease.signs[sign.id] || 0));
    if (findingLikelihoods.length < 2) continue;
    const minLikelihood = Math.min(...findingLikelihoods);
    const maxLikelihood = Math.max(...findingLikelihoods);
    if (maxLikelihood - minLikelihood < 0.18) continue;

    let presentMass = 0;
    let absentMass = 0;
    for (let i = 0; i < candidates.length; i++) {
      presentMass += candidateProbabilities[i] * findingLikelihoods[i];
      absentMass += candidateProbabilities[i] * (1 - findingLikelihoods[i]);
    }
    const expectedEntropy =
      presentMass * entropy(candidateProbabilities.map((p, i) =>
        (p * findingLikelihoods[i]) / (presentMass || 1)
      )) +
      absentMass * entropy(candidateProbabilities.map((p, i) =>
        (p * (1 - findingLikelihoods[i])) / (absentMass || 1)
      ));
    const informationGain = Math.max(0, currentEntropy - expectedEntropy);
    const hallmarkBoost = sign.hallmark ? 0.08 : 0;
    questionScores.push({ sign, score: informationGain + hallmarkBoost });
  }

  questionScores.sort((a, b) => b.score - a.score);
  // Prefer questions that distinguish the leading candidates while avoiding
  // repeated questions from a category already heavily represented in the case.
  const observedCategories = new Set(
    [...selectedSet, ...absentSet]
      .map((id) => SIGN_MAP[id]?.category)
      .filter((category): category is NonNullable<typeof category> => Boolean(category))
  );
  const categoryCounts = new Map<string, number>();
  [...selectedSet, ...absentSet].forEach((id) => {
    const category = SIGN_MAP[id]?.category;
    if (category) categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
  });
  questionScores.forEach((item) => {
    const alreadyExamined = categoryCounts.get(item.sign.category) || 0;
    const categoryBalance = 1 / Math.sqrt(1 + alreadyExamined * 0.35);
    item.score *= categoryBalance;
  });
  questionScores.sort((a, b) => b.score - a.score);
  const suggestedQuestions = questionScores.slice(0, 4).map((q) => q.sign);

  // Data sufficiency is reported separately from disease ranking. It describes
  // breadth of the examination, not diagnostic certainty.
  const positiveFindings = selectedSet.size;
  const negativeFindings = absentSet.size;
  const examinedCategories = observedCategories.size;
  const observedCount = positiveFindings + negativeFindings;
  const topGap = results.length > 1
    ? Number((results[0].rawScore - results[1].rawScore).toFixed(2))
    : null;
  const level: 'limited' | 'developing' | 'broad' =
    observedCount >= 6 && examinedCategories >= 3
      ? 'broad'
      : observedCount >= 3 && examinedCategories >= 2
        ? 'developing'
        : 'limited';
  const ambiguityNote = topGap !== null && topGap < 0.25
    ? 'النتائج الأولى متقاربة؛ لا تعتبر المرض الأول تشخيصاً مؤكداً، وركّز على السؤال الفارق التالي.'
    : '';
  const qualityMessage = [
    level === 'broad'
      ? 'تم إدخال علامات من عدة أجهزة، لذلك أصبحت المقارنة أكثر اكتمالاً، لكنها تظل فرزاً استرشادياً.'
      : level === 'developing'
        ? 'المعلومات بدأت تكوّن صورة مبدئية. فحص علامات من أجهزة أخرى قد يغيّر ترتيب الأمراض.'
        : 'المعلومات ما زالت محدودة. لا تعتمد على ترتيب الأمراض قبل فحص علامات إضافية وتسجيل الغائب منها عند التأكد.',
    ambiguityNote,
  ].filter(Boolean).join(' ');

  // A mixed-infection signal is shown only when two ranked diseases each have
  // at least one independently supportive observed finding. This is a prompt
  // for further examination, never a claim that coinfection is confirmed.
  const mixedCandidates: MixedInfectionHint[] = [];
  if (selectedSet.size >= 3) {
    const leading = results.slice(0, 6);
    for (let i = 0; i < leading.length; i++) {
      for (let j = i + 1; j < leading.length; j++) {
        const first = leading[i];
        const second = leading[j];
        const firstIndependentFindings = first.matchedSigns
          .filter(({ sign, weight }) => weight >= 2 && (second.disease.signs[sign.id] || 0) === 0)
          .map(({ sign }) => sign);
        const secondIndependentFindings = second.matchedSigns
          .filter(({ sign, weight }) => weight >= 2 && (first.disease.signs[sign.id] || 0) === 0)
          .map(({ sign }) => sign);
        const evidenceBalance = Math.min(first.evidenceFor, second.evidenceFor) /
          Math.max(first.evidenceFor, second.evidenceFor, 0.01);
        if (
          firstIndependentFindings.length > 0 &&
          secondIndependentFindings.length > 0 &&
          evidenceBalance >= 0.42
        ) {
          mixedCandidates.push({
            firstDisease: first.disease,
            secondDisease: second.disease,
            firstIndependentFindings,
            secondIndependentFindings,
            note: 'توجد مجموعتان من العلامات المرصودة تدعمان احتمالين مختلفين بصورة مستقلة. افحص العلامات الفارقة وراجع الطبيب؛ هذا تنبيه لاحتمال عدوى مصاحبة وليس إثباتاً لها.',
          });
        }
      }
    }
  }

  return {
    results,
    mixedCandidates: mixedCandidates.slice(0, 3),
    suggestedQuestions,
    hasEvidence,
    quality: {
      positiveFindings,
      negativeFindings,
      examinedCategories,
      level,
      topGap,
      message: qualityMessage,
    },
  };
}
