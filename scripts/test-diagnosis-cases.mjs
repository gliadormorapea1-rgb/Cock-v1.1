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
  ];

  const failures = [];
  for (const testCase of cases) {
    const result = runDifferentialDiagnosis(testCase.input);
    const rankedIds = result.results.map((item) => item.disease.id);
    const ranks = testCase.expected.map((id) => rankedIds.indexOf(id) + 1);
    const bestRank = Math.min(...ranks.filter((rank) => rank > 0), Infinity);
    const passed = bestRank <= 3;
    console.log(`${passed ? 'PASS' : 'FAIL'} ${testCase.id}: expected ${testCase.expected.join('/')} within top 3; got ${rankedIds.slice(0, 5).join(', ')}`);
    if (!passed) failures.push({ id: testCase.id, expected: testCase.expected, rankedIds: rankedIds.slice(0, 5), source: testCase.source });
  }

  // A documented mixed outbreak: ILT + Newcastle + Salmonella. The test only
  // checks that both viral diagnoses remain visible; it does not pretend the
  // symptom score can prove co-infection or identify Salmonella without culture.
  const mixed = runDifferentialDiagnosis({
    flockType: 'broiler', ageStage: null, mortality: 'high_gradual',
    selectedSigns: ['neuro_torticollis', 'resp_conjunctivitis', 'resp_rattling', 'pm_larynx_trachea_diphtheritic_membrane'],
  });
  const mixedTopFive = mixed.results.slice(0, 5).map((item) => item.disease.id);
  const mixedPass = mixedTopFive.includes('ilt') && mixedTopFive.includes('nd');
  console.log(`${mixedPass ? 'PASS' : 'FAIL'} iran-mixed-ilt-nd-salmonella-2019: ILT and ND both visible in top 5; got ${mixedTopFive.join(', ')}`);
  if (!mixedPass) failures.push({
    id: 'iran-mixed-ilt-nd-salmonella-2019',
    expected: ['ilt', 'nd'],
    rankedIds: mixedTopFive,
    source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8328262/',
  });

  if (failures.length) {
    console.error(JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  } else {
    console.log(`All ${cases.length + 1} published-case regression checks passed.`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
