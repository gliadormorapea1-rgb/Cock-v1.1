import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'poultry-knowledge-check-'));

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

function fixImport(filePath, from, to) {
  const content = readFileSync(filePath, 'utf8').replace(from, to);
  writeFileSync(filePath, content);
}

try {
  const dataPath = join(temp, 'src/data/differentialDiagnosis.js');
  const graphPath = join(temp, 'src/data/knowledgeGraph.js');
  const enginePath = join(temp, 'src/utils/diagnosisEngine.js');
  compile('src/data/differentialDiagnosis.ts', dataPath);
  compile('src/data/knowledgeGraph.ts', graphPath);
  compile('src/utils/diagnosisEngine.ts', enginePath);
  fixImport(graphPath, "from './differentialDiagnosis'", "from './differentialDiagnosis.js'");
  fixImport(enginePath, "from '../data/differentialDiagnosis'", "from '../data/differentialDiagnosis.js'");

  const graph = await import(pathToFileURL(graphPath).href);
  const engine = await import(pathToFileURL(enginePath).href);
  const clinicalOnly = graph.clinicalOnlySummary('سعال دموي وآفات بالقصبة. يؤكد التشخيص بـ PCR أو الزرع.');
  assert.match(clinicalOnly, /سعال دموي/);
  assert.doesNotMatch(clinicalOnly, /PCR|زرع/i);

  const diseaseIds = new Set(graph.KNOWLEDGE_DISEASES.map((item) => item.id));
  const findingIds = new Set(graph.KNOWLEDGE_FINDINGS.map((item) => item.id));
  const sourceIds = new Set(graph.KNOWLEDGE_SOURCES.map((item) => item.id));

  assert.ok(graph.KNOWLEDGE_DISEASES.length > 10, 'knowledge graph should contain the existing disease catalogue');
  assert.ok(graph.KNOWLEDGE_FINDINGS.length > 20, 'knowledge graph should contain clinical and gross findings');
  assert.ok(graph.DISEASE_FINDING_EDGES.length > 50, 'disease-finding relationships should be generated');
  assert.ok(graph.KNOWLEDGE_FINDINGS.every((item) => item.category !== 'production_egg_general'), 'production-only signs must not enter diagnosis knowledge');
  assert.ok(graph.DISEASE_FINDING_EDGES.every((edge) => diseaseIds.has(edge.diseaseId) && findingIds.has(edge.findingId)), 'every relationship must reference existing nodes');
  assert.ok(graph.DISEASE_FINDING_EDGES.every((edge) => edge.weight >= 1 && edge.weight <= 4), 'legacy weights must remain within the documented scale');
  assert.ok(graph.DISEASE_FINDING_EDGES.every((edge) => edge.sourceIds.every((id) => sourceIds.has(id))), 'every edge provenance must resolve to a source record');
  assert.ok(graph.DISEASE_FINDING_EDGES.every((edge) => edge.evidenceStatus === 'needs_citation'), 'legacy relationships must not be misrepresented as published evidence');
  assert.ok(graph.KNOWLEDGE_IMAGES.every((image) => diseaseIds.has(image.diseaseId) && sourceIds.has(image.sourceId)), 'every image must map to a disease and source');
  assert.ok(graph.KNOWLEDGE_IMAGES.some((image) => image.modality === 'gross_pathology'), 'gross pathology images must be present');
  assert.ok(graph.KNOWLEDGE_IMAGES.some((image) => image.modality === 'histopathology'), 'histopathology images must be distinguished');

  const empty = engine.runDifferentialDiagnosis({
    flockType: null, ageStage: null, mortality: null, selectedSigns: [],
  });
  assert.equal(empty.hasEvidence, false, 'empty case must not create diagnostic evidence');
  assert.deepEqual(empty.mixedCandidates, [], 'empty case must not suggest mixed infection');

  const mixed = engine.runDifferentialDiagnosis({
    flockType: 'broiler',
    ageStage: 'w5_8',
    mortality: 'high_gradual',
    selectedSigns: ['resp_blood_cough', 'pm_trachea_blood_cast', 'drop_green_oily', 'pm_provent_hem'],
  });
  const hasIltNdPair = mixed.mixedCandidates.some((item) =>
    [item.firstDisease.id, item.secondDisease.id].includes('ilt') &&
    [item.firstDisease.id, item.secondDisease.id].includes('nd')
  );
  assert.equal(hasIltNdPair, true, 'independent ILT and ND finding clusters should raise a cautious mixed-infection hint');

  console.log(JSON.stringify({
    diseases: graph.KNOWLEDGE_DISEASES.length,
    findings: graph.KNOWLEDGE_FINDINGS.length,
    diseaseFindingEdges: graph.DISEASE_FINDING_EDGES.length,
    curatedImages: graph.KNOWLEDGE_IMAGES.length,
    sources: graph.KNOWLEDGE_SOURCES.length,
    mixedHintGenerated: hasIltNdPair,
    status: 'PASS',
  }, null, 2));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
