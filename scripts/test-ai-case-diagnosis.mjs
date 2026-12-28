import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('supabase/functions/poultry-case-diagnosis/index.ts', 'utf8');
const browserCatalog = fs.readFileSync('src/data/globalPoultryKnowledge.ts', 'utf8');
const serverCatalog = fs.readFileSync('supabase/functions/poultry-case-diagnosis/_shared/globalPoultryKnowledge.ts', 'utf8');
assert.equal(serverCatalog, browserCatalog, 'Server disease catalog must match the reviewed browser catalog.');
for (const token of [
  "Deno.env.get('GEMINI_API_KEY')", 'generativelanguage.googleapis.com/v1beta/models/', ':generateContent',
  'supabase.auth.getUser()', "str(x.kind, 20).toLowerCase() === 'gross'",
  'presentClinicalSigns', 'absentClinicalSigns', 'observedGrossFindings', 'GLOBAL_DISEASES.map', 'allowedIds.has',
  "responseMimeType: 'application/json'", 'AbortSignal.timeout(60000)', 'mixedInfection', 'missingObservations',
  'recommendedConfirmatoryTests', 'abstain', 'Content-Length', 'Origin not allowed.', 'Request body is too large.'
]) assert.ok(source.includes(token), 'Missing Gemini case-diagnosis contract: ' + token);
assert.ok(!source.includes('OPENAI_API_KEY'), 'Diagnosis function should match the configured Gemini integration.');
assert.ok(!source.includes('service_role'), 'The function must not use a service-role key.');
console.log('Gemini case diagnosis integration contract checks passed.');
