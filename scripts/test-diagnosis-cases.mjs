import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'poultry-dx-regression-'));

function compile(sourcePath, outputPath) {
  const source = readFileSync(join(root, sourcePath), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
      strict: true,
    },
    fileName: sourcePath,
  }).outputText;
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, output);
}

try {
  const dataOutput = join(temp, 'src/data/differentialDiagnosis.js');
  const engineOutput = join(temp, 'src/utils/diagnosisEngine.js');
  compile('src/data/differentialDiagnosis.ts', dataOutput);
  compile('src/utils/diagnosisEngine.ts', engineOutput);

  // Node's ESM resolver requires the emitted extension on this relative import.
  const engineJs = readFileSync(engineOutput, 'utf8').replace(
    "from '../data/differentialDiagnosis'",
    "from '../data/differentialDiagnosis.js'",
  );
  writeFileSync(engineOutput, engineJs);

  const { runDifferentialDiagnosis } = await import(pathToFileURL(engineOutput).href);

  // Core engine invariants: unknown is not the same as examined-and-absent.
  const empty = runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null, selectedSigns: [],
  });
  assert.equal(empty.hasEvidence, false, 'empty case must not manufacture a diagnosis');

  const positiveCast = runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null,
    selectedSigns: ['pm_trachea_blood_cast'],
  });
  const absentCast = runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null,
    selectedSigns: [], absentSigns: ['pm_trachea_blood_cast'],
  });
  const positiveIltScore = positiveCast.results.find((item) => item.disease.id === 'ilt')?.rawScore;
  const absentIltScore = absentCast.results.find((item) => item.disease.id === 'ilt')?.rawScore;
  assert.ok(Number.isFinite(positiveIltScore) && Number.isFinite(absentIltScore));
  assert.ok(positiveIltScore > absentIltScore, 'a hallmark explicitly examined and absent should reduce support');

  const duplicateState = runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null,
    selectedSigns: ['pm_trachea_blood_cast'], absentSigns: ['pm_trachea_blood_cast'],
  });
  assert.equal(
    duplicateState.results.find((item) => item.disease.id === 'ilt')?.rawScore,
    positiveIltScore,
    'a finding cannot be both present and absent',
  );

  const unknownSign = runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null,
    selectedSigns: ['not-a-real-clinical-sign'],
  });
  assert.equal(unknownSign.hasEvidence, false, 'unknown IDs must not manufacture evidence');
  assert.equal(unknownSign.results.length, 0, 'unknown IDs alone must not rank diseases');

  // These are de-identified finding sets transcribed from published field reports.
  // They deliberately exclude laboratory results when testing the clinical ranking.
  const cases = [
    {
      id: 'egypt-hpai-sharkia-2013',
      expected: ['ai_hpai'],
      input: {
        flockType: 'broiler', ageStage: null, mortality: 'sudden_spike',
        selectedSigns: ['gen_cyanosis_comb', 'resp_facial_edema', 'pm_shank_foot_ecchymosis'],
      },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4427178/',
    },
    {
      id: 'egypt-ilt-broiler-outbreak-2020-2021',
      expected: ['ilt'],
      input: {
        flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_blood_cough', 'pm_trachea_blood_cast', 'resp_facial_edema', 'resp_conjunctivitis', 'resp_rattling'],
      },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9701306/',
    },
    {
      id: 'egypt-fayoum-nephropathogenic-ib-2003',
      expected: ['ib'],
      input: {
        flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'resp_conjunctivitis', 'pm_kidney_urates'],
      },
      source: 'https://link.springer.com/article/10.1186/1743-422X-3-78',
    },
    {
      id: 'indonesia-commercial-ibd-2021-2022',
      expected: ['ibd'],
      input: {
        flockType: 'broiler', ageStage: null, mortality: null,
        selectedSigns: ['pm_bursa_lesion', 'pm_thigh_muscle_hem', 'pm_provent_hem'],
      },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10420711/',
    },
    {
      id: 'assuit-necrotic-enteritis-2009',
      expected: ['necrotic_enteritis'],
      input: {
        flockType: 'broiler', ageStage: 'w2_4', mortality: 'high_gradual',
        selectedSigns: ['drop_bloody', 'pm_intestine_necrotic', 'pm_liver_focal_necrosis'],
      },
      source: 'https://avmj.journals.ekb.eg/jufile?ar_sfile=414345#page=5',
    },
    {
      id: 'turkey-histomonosis-genotype-2-2015',
      expected: ['histomoniasis'],
      input: {
        flockType: 'turkey_duck', ageStage: null, mortality: 'high_gradual',
        selectedSigns: ['pm_ceca_wall_thick_necrotic'],
      },
      source: 'https://pubmed.ncbi.nlm.nih.gov/26478167/',
    },
    {
      id: 'mareks-field-outbreak-ethiopia-2023',
      expected: ['marek'],
      input: {
        flockType: null, ageStage: null, mortality: null,
        selectedSigns: ['neuro_leg_split', 'pm_sciatic_nerve'],
      },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9997020/',
    },
    {
      id: 'egypt-ilt-commercial-layers-2018',
      kind: 'published_outbreak',
      expected: ['ilt'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'high_gradual',
        selectedSigns: ['resp_blood_cough', 'pm_trachea_blood_cast', 'resp_rattling', 'prod_egg_drop_severe'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6184029/',
    },
    {
      id: 'serbia-ilt-layers-breeder-2020-2021',
      kind: 'published_outbreak',
      expected: ['ilt'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'high_gradual',
        selectedSigns: ['resp_facial_edema', 'resp_conjunctivitis', 'pm_trachea_blood_cast', 'pm_larynx_trachea_diphtheritic_membrane'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9774371/',
    },
    {
      id: 'egypt-fayoum-h9n2-isolate-2012',
      kind: 'published_isolate',
      expected: ['ai_lpai'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['resp_rattling', 'pm_trachea_caseous_plug', 'resp_rapid_sneeze'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'Clinical lesions are reported for the selected isolate row; common respiratory signs are described for the study cohort.',
    },
    {
      id: 'egypt-vndv-proventricular-hemorrhage-2013',
      kind: 'published_isolate',
      expected: ['nd'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['pm_provent_hem', 'resp_rattling'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'The isolate table reports proventricular gland hemorrhage; respiratory signs are cohort-level.',
    },
    {
      id: 'egypt-ib-h9-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'ai_lpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_trachea_caseous_plug', 'pm_airsac_thick'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'Combination is PCR-confirmed at flock-cohort level; symptoms are aggregated across the respiratory cohort.',
    },
    {
      id: 'egypt-ib-h5-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'ai_hpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rapid_sneeze', 'pm_shank_foot_ecchymosis', 'pm_trachea_caseous_plug'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'Combination is PCR-confirmed at flock-cohort level; findings are not linked to a single named flock.',
    },
    {
      id: 'egypt-ib-h9-h5-triple-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'ai_lpai', 'ai_hpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_shank_foot_ecchymosis', 'pm_trachea_caseous_plug'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed triple combination; cohort-level clinical signs only.',
    },
    {
      id: 'egypt-ib-single-cohort',
      kind: 'cohort_pattern',
      expected: ['ib'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_trachea_caseous_plug'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed IBV-only category; clinical findings are study-cohort aggregates.',
    },
    {
      id: 'egypt-h9-single-cohort',
      kind: 'cohort_pattern',
      expected: ['ai_lpai'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_trachea_caseous_plug'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed H9N2-only category; clinical findings are study-cohort aggregates.',
    },
    {
      id: 'egypt-h5-single-cohort',
      kind: 'cohort_pattern',
      expected: ['ai_hpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rattling', 'pm_shank_foot_ecchymosis', 'gen_cyanosis_comb'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed H5N1-only category; clinical findings are study-cohort aggregates.',
    },
    {
      id: 'egypt-nd-single-cohort',
      kind: 'cohort_pattern',
      expected: ['nd'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['resp_rattling', 'neuro_torticollis', 'pm_provent_hem'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed virulent NDV-only category; clinical findings are study-cohort aggregates.',
    },
    {
      id: 'egypt-ib-nd-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'nd'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'neuro_torticollis', 'pm_provent_hem'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed IBV + virulent NDV category; symptoms aggregated at cohort level.',
    },
    {
      id: 'egypt-h9-h5-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ai_lpai', 'ai_hpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rattling', 'pm_shank_foot_ecchymosis', 'gen_cyanosis_comb'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed H9N2 + H5N1 category; symptoms aggregated at cohort level.',
    },
    {
      id: 'egypt-ib-h5-nd-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'ai_hpai', 'nd'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rapid_sneeze', 'pm_shank_foot_ecchymosis', 'pm_provent_hem'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed IBV + H5N1 + virulent NDV category; symptoms aggregated at cohort level.',
    },
    {
      id: 'egypt-ib-h9-h5-nd-mixed-cohort',
      kind: 'cohort_pattern',
      expected: ['ib', 'ai_lpai', 'ai_hpai', 'nd'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_shank_foot_ecchymosis', 'neuro_torticollis', 'pm_provent_hem'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7107169/',
      evidenceNote: 'PCR-confirmed four-virus category; clinical signs are study-cohort aggregates.',
    },
    {
      id: 'malaysia-ib-with-e-coli-case',
      kind: 'published_mixed_case',
      expected: ['ib', 'ecoli'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'high_gradual',
        selectedSigns: ['resp_rattling', 'pm_pericarditis_perihep', 'pm_airsac_thick', 'pm_liver_fibrinous_coating'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8043339/',
    },
    {
      id: 'malaysia-ccrd-coccidiosis-case',
      kind: 'published_mixed_case',
      expected: ['mg', 'ecoli', 'coccidiosis'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['resp_rattling', 'pm_airsac_thick', 'pm_pericarditis_perihep', 'drop_bloody'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8757677/',
      evidenceNote: 'E. coli and M. gallisepticum were detected; histology supported concurrent coccidiosis.',
    },
    {
      id: 'iran-primary-ibh-fadv11',
      kind: 'published_outbreak',
      expected: ['ibh_hps'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'high_gradual',
        selectedSigns: ['pm_liver_ibh', 'pm_hydropericardium', 'gen_pale_anemia'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7871742/',
    },
    {
      id: 'egypt-ibh-hps-fadv-2020-2022',
      kind: 'published_outbreak',
      expected: ['ibh_hps'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'high_gradual',
        selectedSigns: ['pm_liver_ibh', 'pm_hydropericardium', 'pm_heart_hem'] },
      source: 'https://www.mdpi.com/2076-2607/13/5/1107',
    },
    {
      id: 'egypt-ibd-variant-h9-complicated-respiratory',
      kind: 'published_mixed_case',
      expected: ['ibd', 'ai_lpai'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['pm_bursa_lesion', 'pm_airsac_thick', 'pm_pericarditis_perihep', 'resp_rattling'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10893078/',
      evidenceNote: 'IBDV variant detected in bursal samples and H9N2 in broiler samples; other chronic respiratory agents were suspected from lesions.',
    },
    {
      id: 'japan-cav-ibv-concurrent-chicks',
      kind: 'published_mixed_case',
      expected: ['cav', 'ib'],
      input: { flockType: 'broiler', ageStage: 'day_7', mortality: 'moderate',
        selectedSigns: ['pm_bone_marrow_fatty', 'pm_bursa_lesion', 'gen_pale_anemia', 'pm_kidney_urates'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7192730/',
    },
    {
      id: 'nigeria-layer-coccidiosis-32-week',
      kind: 'published_outbreak',
      expected: ['coccidiosis'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'sudden_spike',
        selectedSigns: ['drop_bloody', 'pm_ceca_blood_cores', 'gen_pale_anemia'] },
      source: 'https://jaat.fudutsinma.edu.ng/index.php/jaat/article/view/441',
    },
    {
      id: 'poland-commercial-histomonosis',
      kind: 'published_outbreak',
      expected: ['histomoniasis'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'high_gradual',
        selectedSigns: ['pm_liver_blackhead', 'pm_ceca_wall_thick_necrotic'] },
      source: 'https://link.springer.com/article/10.1007/s11259-015-9637-2',
    },
    {
      id: 'egypt-ibh-ciav-case-control-positive',
      kind: 'published_outbreak',
      expected: ['ibh_hps'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['pm_liver_ibh', 'gen_pale_anemia', 'pm_bone_marrow_fatty'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9592805/',
      evidenceNote: 'Review reports PCR-positive FAdV-D in 7/10 suspected flocks; CIAV antibodies in IBH-positive flocks. Clinical signs are summarized from the cited Egyptian case-control study.',
    },
    {
      id: 'libya-velogenic-newcastle-2023',
      kind: 'published_outbreak',
      expected: ['nd'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'sudden_spike',
        selectedSigns: ['resp_facial_edema', 'drop_green_oily', 'pm_provent_hem', 'pm_cecal_tonsils'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11563623/',
    },
    {
      id: 'california-virulent-newcastle-2018',
      kind: 'published_outbreak',
      expected: ['nd'],
      input: { flockType: 'broiler', ageStage: 'adult', mortality: 'sudden_spike',
        selectedSigns: ['resp_conjunctivitis', 'resp_facial_edema', 'pm_provent_hem', 'pm_cecal_tonsils'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6505901/',
    },
    {
      id: 'india-infectious-coryza-five-outbreaks',
      kind: 'published_outbreak',
      expected: ['coryza'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'moderate',
        selectedSigns: ['resp_facial_edema', 'resp_conjunctivitis', 'resp_rapid_sneeze', 'resp_foam_eye'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4777797/',
      evidenceNote: 'Five outbreaks; PCR confirmation reported at study level.',
    },
    {
      id: 'alberta-infectious-coryza-layer-2024',
      kind: 'published_outbreak',
      expected: ['coryza'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'moderate',
        selectedSigns: ['resp_facial_edema', 'resp_conjunctivitis', 'resp_foam_eye', 'pm_liver_focal_necrosis'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12915445/',
    },
    {
      id: 'bangladesh-fowl-cholera-pasteurella-2015',
      kind: 'published_outbreak',
      expected: ['cholera'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['pm_liver_focal_necrosis', 'pm_heart_hem', 'gen_cyanosis_comb'] },
      source: 'https://bdvets.org/javar/2/3/wrqnrm',
    },
    {
      id: 'california-acute-fowl-cholera-2025',
      kind: 'published_outbreak',
      expected: ['cholera'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'sudden_spike',
        selectedSigns: ['pm_liver_focal_necrosis', 'pm_heart_hem', 'pm_lung_nodules', 'gen_cyanosis_comb'] },
      source: 'https://pubmed.ncbi.nlm.nih.gov/40643942/',
    },
    {
      id: 'egypt-marek-meq-pcr-2025',
      kind: 'published_outbreak',
      expected: ['marek'],
      input: { flockType: 'broiler', ageStage: 'adult', mortality: 'low',
        selectedSigns: ['neuro_leg_split', 'pm_sciatic_nerve', 'neuro_curled_toe'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12048604/',
    },
    {
      id: 'marek-layers-broilers-pathology-2023',
      kind: 'published_outbreak',
      expected: ['marek'],
      input: { flockType: 'layer', ageStage: 'adult', mortality: 'high_gradual',
        selectedSigns: ['pm_sciatic_nerve', 'neuro_leg_split'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10755812/',
    },
    {
      id: 'egypt-avian-reovirus-tenosynovitis-2023',
      kind: 'published_outbreak',
      expected: ['reovirus'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'low',
        selectedSigns: ['joint_swelling', 'joint_green_skin', 'bone_brittle_rickets', 'pm_pancreas_atrophy'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10150020/',
    },
    {
      id: 'texas-avian-reovirus-arthritis-2024',
      kind: 'published_outbreak',
      expected: ['reovirus'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'low',
        selectedSigns: ['joint_swelling', 'joint_synovial_yellow'] },
      source: 'https://tvmdl.tamu.edu/case-studies/viral-arthritis-in-broiler-chickens/',
    },
    {
      id: 'iran-avian-reovirus-tenosynovitis-2019',
      kind: 'published_outbreak',
      expected: ['reovirus'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'low',
        selectedSigns: ['joint_swelling', 'joint_green_skin'] },
      source: 'https://www.tandfonline.com/doi/full/10.1080/03079457.2019.1654086',
    },
    {
      id: 'iraq-mycoplasma-gallisepticum-2021',
      kind: 'published_outbreak',
      expected: ['mg'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['resp_foam_eye', 'resp_rattling', 'resp_conjunctivitis'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9270947/',
    },
    {
      id: 'egypt-colibacillosis-11-farms-2019',
      kind: 'published_outbreak',
      expected: ['ecoli'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'moderate',
        selectedSigns: ['pm_pericarditis_perihep', 'pm_liver_fibrinous_coating', 'pm_airsac_thick', 'resp_rattling'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8654741/',
    },
    {
      id: 'brazil-ms-reovirus-arthritis-mixed',
      kind: 'published_mixed_case',
      expected: ['ms', 'reovirus'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'low',
        selectedSigns: ['joint_swelling', 'joint_synovial_caseous', 'joint_green_skin'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6893155/',
      evidenceNote: 'PCR survey of 1,224 arthritic lesions; both pathogens were detected, including dual-positive lesions.',
    },
    {
      id: 'turkey-fowl-cholera-2019',
      kind: 'published_outbreak',
      expected: ['cholera'],
      input: { flockType: 'turkey_duck', ageStage: 'adult', mortality: 'sudden_spike',
        selectedSigns: ['pm_liver_focal_necrosis', 'pm_heart_hem', 'gen_cyanosis_comb'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6838699/',
    },
    {
      id: 'spain-ibh-ten-year-retrospective',
      kind: 'published_outbreak',
      expected: ['ibh_hps'],
      input: { flockType: 'broiler', ageStage: 'w2_4', mortality: 'moderate',
        selectedSigns: ['pm_liver_ibh', 'gen_pale_anemia'] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8617850/',
      evidenceNote: 'Retrospective series of 981 submitted suspected IBH cases; representative lesion pattern, not 981 independent test vectors.',
    },
    {
      id: 'india-mg-crd-40-flock-pcr-study',
      kind: 'cohort_pattern',
      expected: ['mg'],
      input: { flockType: 'broiler', ageStage: 'w5_8', mortality: 'low',
        selectedSigns: ['resp_rapid_sneeze', 'resp_rattling', 'pm_airsac_thick'] },
      source: 'https://journalmrji.com/index.php/MRJI/article/view/1559',
      evidenceNote: 'PCR detected MG in 8/40 flocks; clinical lesions were aggregated among the study flocks.',
    },
    {
      id: 'egypt-respiratory-panel-negative-control',
      kind: 'negative_panel_control',
      expected: [],
      input: { flockType: null, ageStage: null, mortality: null, selectedSigns: [] },
      source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11000479/',
      evidenceNote: '66/359 flocks were negative for the four tested respiratory viruses; individual clinical signs were not separately reported, so this is an engine abstention control, not a reconstructed clinical case.',
    }
  ];

  const failures = [];
  const metrics = { top1: 0, top3: 0, top5: 0, singleLabelCases: 0, mixedCases: 0, cohortPatternChecks: 0, negativeControls: 0, falseTop1: 0 };
  for (const testCase of cases) {
    const result = runDifferentialDiagnosis(testCase.input);
    const rankedIds = result.results.map((item) => item.disease.id);
    if (testCase.kind === 'negative_panel_control') {
      metrics.negativeControls++;
      const passed = result.hasEvidence === false && result.results.length === 0;
      console.log(`${passed ? 'PASS' : 'FAIL'} ${testCase.id}: negative/abstention control; got ${rankedIds.slice(0, 5).join(', ') || 'no results'}`);
      if (!passed) failures.push({ id: testCase.id, expected: [], rankedIds: rankedIds.slice(0, 5), source: testCase.source });
      continue;
    }
    if (testCase.kind === 'cohort_pattern' || testCase.expected.length > 1) {
      if (testCase.kind === 'cohort_pattern') metrics.cohortPatternChecks++;
      else metrics.mixedCases++;
      const topFive = rankedIds.slice(0, 5);
      const visible = testCase.expected.filter((id) => topFive.includes(id));
      const passed = visible.length === testCase.expected.length;
      console.log(`${passed ? 'PASS' : 'FAIL'} ${testCase.id} [${testCase.kind}]: expected ${testCase.expected.join('/')} within top 5; got ${topFive.join(', ')}`);
      if (!passed) failures.push({ id: testCase.id, expected: testCase.expected, rankedIds: topFive, source: testCase.source });
      continue;
    }
    metrics.singleLabelCases++;
    const rank = rankedIds.indexOf(testCase.expected[0]) + 1;
    if (rank === 1) metrics.top1++;
    if (rank > 0 && rank <= 3) metrics.top3++;
    if (rank > 0 && rank <= 5) metrics.top5++;
    if (rank !== 1) metrics.falseTop1++;
    const passed = rank > 0 && rank <= 3;
    console.log(`${passed ? 'PASS' : 'FAIL'} ${testCase.id} [${testCase.kind || 'published_case'}]: expected ${testCase.expected[0]} rank=${rank || 'not ranked'}; top5=${rankedIds.slice(0, 5).join(', ')}`);
    if (!passed) failures.push({ id: testCase.id, expected: testCase.expected, rank, rankedIds: rankedIds.slice(0, 5), source: testCase.source });
  }

  // Documented mixed outbreak: ILT + Newcastle + Salmonella. The symptom engine
  // is not expected to identify Salmonella without culture/PCR evidence.
  const iranMixed = runDifferentialDiagnosis({
    flockType: 'broiler', ageStage: null, mortality: 'high_gradual',
    selectedSigns: ['neuro_torticollis', 'resp_conjunctivitis', 'resp_rattling', 'pm_larynx_trachea_diphtheritic_membrane'],
  });
  const iranTopFive = iranMixed.results.slice(0, 5).map((item) => item.disease.id);
  const iranPass = iranTopFive.includes('ilt') && iranTopFive.includes('nd');
  metrics.mixedCases++;
  console.log(`${iranPass ? 'PASS' : 'FAIL'} iran-mixed-ilt-nd-salmonella-2019: ILT and ND visible in top 5; got ${iranTopFive.join(', ')}`);
  if (!iranPass) failures.push({ id: 'iran-mixed-ilt-nd-salmonella-2019', expected: ['ilt', 'nd'], rankedIds: iranTopFive, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8328262/' });

  const pct = (n, d) => d ? `${(100 * n / d).toFixed(1)}%` : 'n/a';
  console.log('RANKING METRICS');
  console.log(JSON.stringify({
    singleLabelCases: metrics.singleLabelCases,
    top1Accuracy: pct(metrics.top1, metrics.singleLabelCases),
    top3Recall: pct(metrics.top3, metrics.singleLabelCases),
    top5Recall: pct(metrics.top5, metrics.singleLabelCases),
    top1WrongRate: pct(metrics.falseTop1, metrics.singleLabelCases),
    mixedCaseChecks: metrics.mixedCases,
    cohortPatternChecks: metrics.cohortPatternChecks,
    negativeAbstentionControls: metrics.negativeControls,
    totalScenarioRecords: cases.length,
    failedChecks: failures.length,
  }, null, 2));
  console.log('NOTE: cohort_pattern records use PCR-confirmed pathogen combinations but cohort-aggregated clinical findings; they are not independent flock-level clinical validation cases.');
  console.log('NOTE: negative_panel_control has no per-flock clinical input and tests abstention only; it is not counted in clinical ranking denominators.');

  if (failures.length) {
    console.error(JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  } else {
    console.log(`All ${cases.length + 1} published evidence regression checks passed.`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
