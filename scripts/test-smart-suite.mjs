import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/components/SmartSuiteWorkbench.tsx', 'utf8');
const page = fs.readFileSync('src/pages/SmartSectionPage.tsx', 'utf8');
const diagnosis = fs.readFileSync('supabase/functions/poultry-case-diagnosis/index.ts', 'utf8');
const imageTriage = fs.readFileSync('supabase/functions/poultry-image-triage/index.ts', 'utf8');

for (const token of [
  'population', 'sick', 'dead', 'feedIntake', 'waterIntake', 'vaccination',
  'mortality:', 'scoreGlobalCase(item.signs)', 'clinicalFindings', 'grossLesions',
  'sourceUrl', 'reviewed: false', 'exportWorkspace', 'importWorkspace',
  'STORAGE_KEY', 'poultry_organ_inventory_and_gross_lesion_triage', 'visionEndpoint',
  'لا تُضاف اقتراحات الصورة تلقائيًا', 'خارج محرك التشخيص'
]) assert.ok(source.includes(token), 'Missing smart-suite contract: ' + token);

assert.ok(page.includes('<SmartSuiteWorkbench />'), 'Smart suite must be mounted in the Smart Section.');
assert.ok(source.includes('https:'), 'Image endpoint must require secure HTTPS except local development.');
assert.ok(source.includes('FormData'), 'Image connector must send images as multipart data.');
assert.ok(source.includes("item.kind.trim().toLowerCase() === 'gross'"), 'The browser must reject findings not explicitly classified as gross.');
assert.ok(source.includes('matching imageIndex') && source.includes('imageFiles[finding.imageIndex]'), 'Image findings must be traceable to the correct uploaded image.');
assert.ok(imageTriage.includes('لا تذكر عضوًا لمجرد أنه متوقع تشريحيًا') && imageTriage.includes('لا تخترع إفرازات'), 'The image provider prompt must discourage guessed anatomy and invented lesions.');
assert.ok(source.includes('imageFiles[finding.imageIndex]'), 'The UI must show which uploaded image produced each finding.');
assert.ok(source.includes('type VisionFinding = { label: string; imageIndex?: number;'), 'Image findings must carry an image index.');
assert.ok(!source.includes('finding.confidence'), 'The UI must not present uncalibrated model confidence as a diagnostic score.');
assert.ok(source.includes('reviewed: false'), 'New knowledge must start unreviewed.');
assert.ok(source.includes('scoreGlobalCase(item.signs)'), 'Case reports must show transparent finding-based candidates.');
for (const token of ['GEMINI_API_KEY', 'systemInstruction', 'GLOBAL_SOURCES', 'recommendedConfirmatoryTests', 'feedIntake', 'waterIntake', 'vaccination', 'medications']) {
  assert.ok(diagnosis.includes(token), 'Diagnosis engine must include: ' + token);
}
assert.ok(!diagnosis.includes('OPENAI_API_KEY') && !diagnosis.includes('api.openai.com'), 'Diagnosis engine must not depend on paid OpenAI configuration.');
assert.ok(diagnosis.includes('لا تتظاهر باليقين') || diagnosis.includes('لا تتظاهر'), 'Diagnosis prompt must require cautious abstention.');
assert.ok(diagnosis.includes('مستويات الدعم وصفية'), 'Diagnosis prompt must avoid calibrated probability claims.');
assert.ok(imageTriage.includes('GEMINI_API_KEY'), 'Image triage must use the server-side Gemini secret.');
assert.ok(imageTriage.includes('imageIndex'), 'Image findings must preserve per-image traceability.');
console.log('Smart suite contract checks passed.');
