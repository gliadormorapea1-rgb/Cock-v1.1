import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('src/components/SmartSuiteWorkbench.tsx', 'utf8');
for (const token of [
  "'/functions/v1/poultry-case-diagnosis'",
  "Authorization: 'Bearer ' + token",
  "finding.kind === 'clinical'",
  "finding.kind === 'gross'",
  'grossFindings:', 'absent:', 'rankedDifferentials', 'mixedInfection',
  'missingObservations', 'diagnosisResult.abstain', 'PCR أو الزرع أو ELISA',
]) assert.ok(source.includes(token), 'Missing AI UI integration contract: ' + token);
assert.ok(!source.includes('input.candidates'), 'The browser must not send a disease candidate catalog.');
console.log('AI diagnosis UI integration checks passed.');
