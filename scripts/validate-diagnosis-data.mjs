import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/data/differentialDiagnosis.ts', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../public/data/manifest.json', import.meta.url), 'utf8'));
const archiveManifest = JSON.parse(readFileSync(new URL('../public/data/archive/manifest.json', import.meta.url), 'utf8'));

const signSection = source.split('export const CLINICAL_SIGNS: ClinicalSign[] = [')[1]?.split('export const SIGN_MAP')[0];
const diseaseSection = source.split('export const DISEASE_PROFILES: DiseaseProfile[] = [')[1]?.split('export const QUICK_REFERENCE_MATRICES')[0];

if (!signSection || !diseaseSection) {
  console.error('Could not locate clinical signs or disease profiles.');
  process.exit(1);
}

const signIds = [...signSection.matchAll(/\bid:\s*'([^']+)'/g)].map((match) => match[1]);
const diseaseIds = [...diseaseSection.matchAll(/\bid:\s*'([^']+)'/g)].map((match) => match[1]);
const signSet = new Set(signIds);
const chapterSet = new Set(manifest.chapters.map((chapter) => chapter.slug));
const archiveSet = new Set(archiveManifest.documents.map((doc) => doc.id));
const duplicateSigns = signIds.filter((id, index) => signIds.indexOf(id) !== index);
const duplicateDiseases = diseaseIds.filter((id, index) => diseaseIds.indexOf(id) !== index);
const referenced = new Set();
const errors = [];
const warnings = [];

for (const profile of diseaseSection.split(/\n\s*\{\s*id:\s*'/).slice(1)) {
  const diseaseId = profile.match(/^([^']+)'/)?.[1] ?? 'unknown';
  const signsBlock = profile.match(/\bsigns:\s*\{([\s\S]*?)\n\s*\},\s*(?:contradicts:|matrix:)/)?.[1];
  const contradictsBlock = profile.match(/\bcontradicts:\s*\{([\s\S]*?)\n\s*\},\s*matrix:/)?.[1] ?? '';

  if (!signsBlock) {
    errors.push(`${diseaseId}: missing signs map`);
    continue;
  }

  for (const match of signsBlock.matchAll(/^\s*([a-zA-Z0-9_]+):\s*(-?\d+)\s*,?/gm)) {
    const [, signId, rawWeight] = match;
    const weight = Number(rawWeight);
    referenced.add(signId);
    if (!signSet.has(signId)) errors.push(`${diseaseId}: unknown sign "${signId}"`);
    if (!Number.isInteger(weight) || weight < 1 || weight > 4) errors.push(`${diseaseId}: invalid weight ${weight} for "${signId}"`);
  }

  for (const match of contradictsBlock.matchAll(/^\s*([a-zA-Z0-9_]+):\s*(-?\d+)\s*,?/gm)) {
    const [, signId, rawWeight] = match;
    const weight = Number(rawWeight);
    if (!signSet.has(signId)) errors.push(`${diseaseId}: unknown contradiction sign "${signId}"`);
    if (!Number.isInteger(weight) || weight < 1 || weight > 4) errors.push(`${diseaseId}: invalid contradiction weight ${weight} for "${signId}"`);
  }

  const linksBlock = profile.match(/\blinks:\s*\[([\s\S]*?)\n\s*\],/)?.[1] ?? '';
  for (const match of linksBlock.matchAll(/chapterSlug:\s*'([^']+)'/g)) {
    if (!chapterSet.has(match[1])) errors.push(`${diseaseId}: unknown chapter slug "${match[1]}"`);
  }
  for (const match of linksBlock.matchAll(/archiveDocId:\s*'([^']+)'/g)) {
    if (!archiveSet.has(match[1])) errors.push(`${diseaseId}: unknown archive document "${match[1]}"`);
  }
}

const unlinkedSigns = signIds.filter((id) => !referenced.has(id));
if (unlinkedSigns.length) warnings.push(`Unlinked clinical signs (${unlinkedSigns.length}): ${unlinkedSigns.join(', ')}`);

if (duplicateSigns.length) errors.push(`Duplicate clinical sign IDs: ${[...new Set(duplicateSigns)].join(', ')}`);
if (duplicateDiseases.length) errors.push(`Duplicate disease IDs: ${[...new Set(duplicateDiseases)].join(', ')}`);

console.log(`Clinical signs: ${signIds.length}`);
console.log(`Disease profiles: ${diseaseIds.length}`);
console.log(`Linked chapters: ${chapterSet.size} | Archive documents: ${archiveSet.size}`);
for (const warning of warnings) console.warn('Warning:', warning);

if (errors.length) {
  console.error('Diagnosis data validation failed:');
  for (const error of errors) console.error(' -', error);
  process.exit(1);
}

console.log('Diagnosis data integrity checks passed.');
