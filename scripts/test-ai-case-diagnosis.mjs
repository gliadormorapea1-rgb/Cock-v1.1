import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('supabase/functions/poultry-case-diagnosis/index.ts', 'utf8');
const browserCatalog = fs.readFileSync('src/data/globalPoultryKnowledge.ts', 'utf8');
const serverCatalog = fs.readFileSync('supabase/functions/poultry-case-diagnosis/_shared/globalPoultryKnowledge.ts', 'utf8');
assert.equal(serverCatalog, browserCatalog, 'Server disease catalog must match the reviewed browser catalog.');
for (const token of [
  'OPENAI_API_KEY', 'DIAGNOSIS_API_URL', 'https://api.openai.com/v1/chat/completions', 'gpt-6.3-astra', 'reasoning_effort: \'high\'', 'store: false',
  'if (!providerKey) return reply', 'supabase.auth.getUser()', "str(x.kind, 20).toLowerCase() === 'gross'",
  'presentClinicalSigns', 'absentClinicalSigns', 'observedGrossFindings',
  'Never use, request, infer, or mention PCR, culture, ELISA',
  'response_format: { type: \'json_object\' }',
  'const mixed = result.mixedInfection', 'mixed.plausible', 'allowedIds.has', 'GLOBAL_DISEASES.map', 'untrusted observations', 'Content-Length', 'Origin not allowed.', 'mixedInfection', 'missingObservations', 'abstain',
  'AbortSignal.timeout(60000)'
]) assert.ok(source.includes(token), 'Missing AI diagnosis contract: ' + token);
assert.ok(!source.includes('service_role'), 'The function must not use a service-role key.');
console.log('AI case diagnosis contract checks passed.');
