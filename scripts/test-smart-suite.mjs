import fs from 'node:fs';
import assert from 'node:assert/strict';

const source = fs.readFileSync('src/components/SmartSuiteWorkbench.tsx', 'utf8');
const page = fs.readFileSync('src/pages/SmartSectionPage.tsx', 'utf8');
const imageStore = fs.readFileSync('src/lib/caseImageStore.ts', 'utf8');

for (const token of [
  'population', 'sick', 'dead', 'feedIntake', 'waterIntake', 'vaccination',
  'saveCaseImages', 'getCaseImage', 'deleteCaseImages', 'imageAttachments', 'صور الحالات تبقى على هذا الجهاز',
  'mortality:', 'scoreGlobalCase(item.signs)', 'clinicalFindings', 'grossLesions',
  'sourceUrl', 'reviewed: false', 'exportWorkspace', 'importWorkspace',
  'STORAGE_KEY', 'poultry_gross_lesion_triage', 'visionEndpoint',
  'لا تُضاف اقتراحات الصورة تلقائيًا', 'خارج محرك التشخيص'
]) assert.ok(source.includes(token), 'Missing smart-suite contract: ' + token);

assert.ok(imageStore.includes('indexedDB.open') && imageStore.includes('createObjectStore'));
assert.ok(imageStore.includes("createIndex('caseId'"));
assert.ok(source.includes('image/jpeg,image/png,image/webp'));
assert.ok(source.includes('imageAttachments: []'), 'Cloud backups must not claim local-only image blobs are synced.');
assert.ok(source.includes('localAttachments.get(item.id) || []'), 'Cloud pull should preserve local image files for matching case IDs.');
assert.ok(page.includes('<SmartSuiteWorkbench />'), 'Smart suite must be mounted in the Smart Section.');
assert.ok(source.includes('https:'), 'Image endpoint must require secure HTTPS except local development.');
assert.ok(source.includes('FormData'), 'Image connector must send images as multipart data.');
assert.ok(source.includes("item.kind.trim().toLowerCase() === 'gross'"), 'The browser must reject findings not explicitly classified as gross.');
assert.ok(source.includes('Exclude histopathology, histology, microscopy'), 'The image provider prompt must exclude microscopic findings.');
assert.ok(source.includes('reviewed: false'), 'New knowledge must start unreviewed.');
assert.ok(source.includes('scoreGlobalCase(item.signs)'), 'Case reports must show transparent finding-based candidates.');
console.log('Smart suite contract checks passed.');
