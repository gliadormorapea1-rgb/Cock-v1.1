import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

const root = new URL('..', import.meta.url);
const source = readFileSync(new URL('src/data/globalPoultryKnowledge.ts', root), 'utf8');
const output = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const temp = mkdtempSync(join(tmpdir(), 'poultry-global-knowledge-'));
try {
  const file = join(temp, 'knowledge.cjs');
  writeFileSync(file, output);
  const require = createRequire(import.meta.url);
  const knowledge = require(file);

  const sourceIds = new Set(knowledge.GLOBAL_SOURCES.map((item) => item.id));
  const diseaseIds = new Set(knowledge.GLOBAL_DISEASES.map((item) => item.id));
  const allFindingIds = knowledge.GLOBAL_DISEASES.flatMap((d) => [...d.clinical, ...d.gross].map((f) => f.id));
  assert.equal(new Set(allFindingIds).size, allFindingIds.length, 'finding IDs must be unique across the global library');
  assert.equal(diseaseIds.size, knowledge.GLOBAL_DISEASES.length, 'disease IDs must be unique');
  assert.ok(knowledge.GLOBAL_DISEASES.length >= 14, 'global library should contain at least ten independently sourced diseases');
  assert.ok(knowledge.GLOBAL_SOURCES.length >= 10, 'global library should cite multiple external references');
  assert.ok(knowledge.GLOBAL_DISEASES.every((d) => d.sourceIds.length > 0 && d.sourceIds.every((id) => sourceIds.has(id))), 'every disease must cite valid sources');
  assert.ok(knowledge.GLOBAL_DISEASES.every((d) => [...d.clinical, ...d.gross].every((f) => f.sourceIds.length > 0 && f.sourceIds.every((id) => sourceIds.has(id)))), 'every clinical/gross finding must cite a valid source');
  assert.ok(knowledge.GLOBAL_DISEASES.every((d) => d.clinical.every((f) => f.kind === 'clinical') && d.gross.every((f) => f.kind === 'gross')), 'clinical signs and gross lesions must remain separate');
  assert.ok(knowledge.GLOBAL_SOURCES.every((s) => s.url.startsWith('https://')), 'all external references must use HTTPS');
  assert.ok(knowledge.GLOBAL_CO_INFECTION_NOTES.every((note) => note.diseases.every((id) => diseaseIds.has(id)) && note.sourceIds.every((id) => sourceIds.has(id))), 'coinfection notes must point to known diseases and sources');
  assert.doesNotMatch(source, /PCR.{0,30}(?:score|weight|finding)|(?:score|weight|finding).{0,30}PCR/i, 'laboratory tests must not be used as diagnostic features');
  const coccidiaAndNE = knowledge.scoreGlobalCase(['cocci-cecal-blood', 'ne-pseudomembrane']);
  assert.ok(coccidiaAndNE.some((item) => item.disease.id === 'global-cocci-tenella'), 'cecal hemorrhage should support E tenella');
  assert.ok(coccidiaAndNE.some((item) => item.disease.id === 'global-ne'), 'small-intestinal pseudomembrane should support necrotic enteritis');
  assert.deepEqual(knowledge.scoreGlobalCase([]), [], 'empty cases must not produce candidate diseases');
  const histomoniasis = knowledge.scoreGlobalCase(['histo-cecal-ulcers', 'histo-liver-target']);
  assert.equal(histomoniasis[0]?.disease.id, 'global-histomoniasis', 'cecal and liver lesions should rank the sourced histomoniasis pattern first');
  const ilt = knowledge.scoreGlobalCase(['ilt-bloody-mucus', 'ilt-tracheal-hemorrhage']);
  assert.equal(ilt[0]?.disease.id, 'global-ilt', 'bloody mucus with hemorrhagic tracheal lesions should rank the sourced ILT pattern first');
  console.log(JSON.stringify({
    diseases: knowledge.GLOBAL_DISEASES.length,
    sources: knowledge.GLOBAL_SOURCES.length,
    clinicalFindings: knowledge.GLOBAL_DISEASES.reduce((n, d) => n + d.clinical.length, 0),
    grossLesions: knowledge.GLOBAL_DISEASES.reduce((n, d) => n + d.gross.length, 0),
    coInfectionNotes: knowledge.GLOBAL_CO_INFECTION_NOTES.length,
    status: 'PASS',
  }, null, 2));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
