import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/components/SmartSuiteWorkbench.tsx', 'utf8');
const page = fs.readFileSync('src/pages/SmartSectionPage.tsx', 'utf8');

for (const token of [
  'population', 'sick', 'dead', 'feedIntake', 'waterIntake', 'vaccination',
  'mortality:', 'scoreGlobalCase(item.signs)', 'clinicalFindings', 'grossLesions',
  'sourceUrl', 'reviewed: false', 'exportWorkspace', 'importWorkspace',
  'STORAGE_KEY', 'poultry_gross_lesion_triage', 'visionEndpoint',
  'لا تُضاف اقتراحات الصورة تلقائيًا', 'خارج محرك التشخيص'
]) assert.ok(source.includes(token), 'Missing smart-suite contract: ' + token);

assert.ok(page.includes('<SmartSuiteWorkbench />'), 'Smart suite must be mounted in the Smart Section.');
assert.ok(source.includes('https:'), 'Image endpoint must require secure HTTPS except local development.');
assert.ok(source.includes('FormData'), 'Image connector must send images as multipart data.');
assert.ok(source.includes("item.kind.trim().toLowerCase() === 'gross'"), 'The browser must reject findings not explicitly classified as gross.');
assert.ok(source.includes('correct zero-based imageIndex'), 'Image findings must be traceable to the correct uploaded image.');
assert.ok(source.includes('Do not guess organs or invent lesions'), 'The image provider prompt must discourage guessed anatomy and invented lesions.');
assert.ok(source.includes('imageFiles[finding.imageIndex]'), 'The UI must show which uploaded image produced each finding.');
assert.ok(source.includes('type VisionFinding = { label: string; imageIndex?: number;'), 'Image findings must carry an image index.');
assert.ok(!source.includes('finding.confidence'), 'The UI must not present uncalibrated model confidence as a diagnostic score.');
assert.ok(source.includes('reviewed: false'), 'New knowledge must start unreviewed.');
assert.ok(source.includes('scoreGlobalCase(item.signs)'), 'Case reports must show transparent finding-based candidates.');
console.log('Smart suite contract checks passed.');
