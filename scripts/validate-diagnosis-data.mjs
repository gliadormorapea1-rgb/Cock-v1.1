import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/data/differentialDiagnosis.ts', import.meta.url), 'utf8');
const signSection = source.split('export const CLINICAL_SIGNS: ClinicalSign[] = [')[1]?.split('export const SIGN_MAP')[0];
const diseaseSection = source.split('export const DISEASE_PROFILES: DiseaseProfile[] = [')[1]?.split('export const QUICK_REFERENCE_MATRICES')[0];

if (!signSection || !diseaseSection) {
  console.error('Could not locate clinical signs or disease profiles.');
  process.exit(1);
}

const signIds = [...signSection.matchAll(/\bid:\s*'([^']+)'/g)].map((match) => match[1]);
const signSet = new Set(signIds);
const duplicateSigns = signIds.filter((id, index) => signIds.indexOf(id) !== index);
const referenced = new Set();
const unknownReferences = [];

for (const profile of diseaseSection.split(/\n\s*\{\s*id:\s*'/).slice(1)) {
  const diseaseId = profile.match(/^([^']+)'/)?.[1] ?? 'unknown';
  const signsBlock = profile.match(/\bsigns:\s*\{([\s\S]*?)\n\s*\},\s*(?:contradicts:|matrix:)/)?.[1];
  if (!signsBlock) {
    unknownReferences.push(`${diseaseId}: missing signs map`);
    continue;
  }
  for (const match of signsBlock.matchAll(/^\s*([a-zA-Z0-9_]+):\s*[1-4]\s*,?/gm)) {
    const signId = match[1];
    referenced.add(signId);
    if (!signSet.has(signId)) unknownReferences.push(`${diseaseId}: unknown sign "${signId}"`);
  }
}

const unlinkedSigns = signIds.filter((id) => !referenced.has(id));
console.log(`Clinical signs: ${signIds.length}`);
console.log(`Disease profiles: ${(diseaseSection.match(/\bid:\s*'/g) || []).length}`);
console.log(`Unlinked signs: ${unlinkedSigns.length}`);
if (unlinkedSigns.length) console.log('Review unlinked signs:', unlinkedSigns.join(', '));

if (duplicateSigns.length || unknownReferences.length) {
  if (duplicateSigns.length) console.error('Duplicate clinical sign IDs:', [...new Set(duplicateSigns)].join(', '));
  if (unknownReferences.length) console.error('Invalid disease references:', unknownReferences.join('; '));
  process.exit(1);
}

console.log('Diagnosis data integrity checks passed.');
