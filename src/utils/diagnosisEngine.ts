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
}

export interface DifferentialAnalysis {
  results: DiagnosisResult[];
  suggestedQuestions: ClinicalSign[];
  hasEvidence: boolean;
}

/**
 * Deterministic, explainable weighted scoring engine derived directly from
 * the site's 51 encyclopedia chapters and 10 veterinary PDF references.
 */
export function runDifferentialDiagnosis(input: DiagnosisInput): DifferentialAnalysis {
  const selectedSet = new Set(input.selectedSigns);
  const hasSigns = selectedSet.size > 0;
  const hasProfile = Boolean(input.flockType || input.ageStage || input.mortality);
  const hasEvidence = hasSigns || hasProfile;

  if (!hasEvidence) {
    return {
      results: [],
      suggestedQuestions: [],
      hasEvidence: false,
    };
  }

  // Max possible positive weight from the user's selected signs (for normalizing coverage)
  const totalSelectedCount = selectedSet.size;

  const scored: DiagnosisResult[] = DISEASE_PROFILES.map((disease) => {
    let rawScore = 0;
    const matchedSigns: Array<{ sign: ClinicalSign; weight: number }> = [];
    const hallmarkHits: ClinicalSign[] = [];
    const contradictions: ClinicalSign[] = [];
    const profileMatches: string[] = [];
    const profileNotes: string[] = [];

    // 1. Score selected clinical/post-mortem signs
    let maxMatchedWeight = 0;
    selectedSet.forEach((signId) => {
      const w = disease.signs[signId];
      const sign = SIGN_MAP[signId];
      if (!sign) return;
      if (w) {
        // Extra boost for pathognomonic hallmarks (weight 4)
        const effectiveW = w >= 4 ? w * 1.45 : w;
        rawScore += effectiveW;
        maxMatchedWeight += effectiveW;
        matchedSigns.push({ sign, weight: w });
        if (w >= 4) hallmarkHits.push(sign);
      }

      const penalty = disease.contradicts?.[signId];
      if (penalty) {
        rawScore -= penalty * 1.25;
        contradictions.push(sign);
      }
    });

    // Sort matched signs strongest first
    matchedSigns.sort((a, b) => b.weight - a.weight);

    // 2. Profile compatibility bonuses / mild adjustments
    let profileBonus = 0;
    if (input.flockType) {
      if (disease.flockTypes.includes(input.flockType)) {
        profileBonus += 1.2;
        profileMatches.push('نوع القطيع متوافق');
      } else {
        profileBonus -= 2.2;
        profileNotes.push('أقل شيوعاً في نوع القطيع المحدد');
      }
    }
    if (input.ageStage) {
      if (disease.ages.includes(input.ageStage)) {
        profileBonus += 1.5;
        profileMatches.push('العمر متوافق');
      } else {
        profileBonus -= 1.8;
        profileNotes.push('أقل شيوعاً في هذه المرحلة العمرية');
      }
    }
    if (input.mortality) {
      if (disease.mortality.includes(input.mortality)) {
        profileBonus += 1.3;
        profileMatches.push('نمط النفوق متوافق');
      } else {
        profileBonus -= 1.1;
        profileNotes.push('نمط النفوق يختلف عادةً عن النمط المعتاد');
      }
    }
    rawScore += profileBonus;

    // 3. Identify highest-value missing hallmark signs (to confirm or rule out)
    const missingKeySigns = Object.entries(disease.signs)
      .filter(([signId, w]) => !selectedSet.has(signId) && w >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([signId]) => SIGN_MAP[signId])
      .filter(Boolean);

    // 4. Compute intuitive match percentage (blends disease coverage + user-symptom explanation)
    const topDiseaseWeightSum = Object.values(disease.signs)
      .sort((a, b) => b - a)
      .slice(0, Math.max(3, Math.min(5, totalSelectedCount || 3)))
      .reduce((sum, w) => sum + (w >= 4 ? w * 1.45 : w), 0);

    let matchPercent = 0;
    if (hasSigns) {
      const diseaseCoverage = topDiseaseWeightSum > 0 ? maxMatchedWeight / topDiseaseWeightSum : 0;
      const explainedRatio =
        totalSelectedCount > 0 ? matchedSigns.length / Math.min(totalSelectedCount, 5) : 0;
      const contradictionFactor = contradictions.length > 0 ? Math.max(0.35, 1 - contradictions.length * 0.24) : 1;
      const profileFactor = hasProfile ? (profileBonus >= 0 ? 1 + profileBonus * 0.035 : Math.max(0.65, 1 + profileBonus * 0.08)) : 1;
      const hallmarkBonus = hallmarkHits.length > 0 ? Math.min(18, hallmarkHits.length * 8) : 0;

      matchPercent = Math.round(
        Math.min(
          99,
          Math.max(0, (diseaseCoverage * 52 + explainedRatio * 34 + hallmarkBonus) * contradictionFactor * profileFactor)
        )
      );
      if (matchedSigns.length === 0) matchPercent = Math.min(matchPercent, 12);
    } else if (hasProfile) {
      matchPercent = Math.max(15, Math.min(72, Math.round(40 + profileBonus * 8)));
    }

    const tier: 'high' | 'medium' | 'low' =
      matchPercent >= 62 ? 'high' : matchPercent >= 35 ? 'medium' : 'low';
    const tierLabel =
      tier === 'high' ? 'احتمال مرتفع' : tier === 'medium' ? 'احتمال متوسط' : 'مستبعد / منخفض';

    return {
      disease,
      rawScore,
      matchPercent,
      tier,
      tierLabel,
      matchedSigns,
      hallmarkHits,
      contradictions,
      missingKeySigns,
      profileMatches,
      profileNotes,
    };
  });

  // Sort by score descending, then matchPercent descending, then hallmark hits
  scored.sort((a, b) => {
    if (b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
    if (b.matchPercent !== a.matchPercent) return b.matchPercent - a.matchPercent;
    return b.hallmarkHits.length - a.hallmarkHits.length;
  });

  const filtered = hasSigns
    ? scored.filter((r) => r.matchedSigns.length > 0)
    : scored.filter((r) => r.rawScore >= 1.2);

  const results = (filtered.length > 0 ? filtered : scored).slice(0, 10);

  // 5. Compute smart discriminating next questions that best differentiate the top 4 contenders
  const topContenders = results.slice(0, 4);
  const questionScores: Array<{ sign: ClinicalSign; score: number }> = [];

  for (const sign of CLINICAL_SIGNS) {
    if (selectedSet.has(sign.id)) continue;
    let presentCount = 0;
    let maxWeight = 0;
    for (const r of topContenders) {
      const w = r.disease.signs[sign.id] || 0;
      if (w >= 2) {
        presentCount++;
        if (w > maxWeight) maxWeight = w;
      }
    }
    if (presentCount === 0) continue;
    // Prefer signs that appear in some (not all) top contenders -> maximal discrimination!
    const discrimination =
      topContenders.length >= 2 && presentCount < topContenders.length ? 3.5 : 1.0;
    const score = maxWeight * discrimination + (sign.hallmark ? 2 : 0);
    questionScores.push({ sign, score });
  }

  questionScores.sort((a, b) => b.score - a.score);
  const suggestedQuestions = questionScores.slice(0, 6).map((q) => q.sign);

  return {
    results,
    suggestedQuestions,
    hasEvidence,
  };
}
