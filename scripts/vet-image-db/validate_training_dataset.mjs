#!/usr/bin/env node
/**
 * Strict pre-training audit for the Cock veterinary image catalog.
 * This script never changes catalog records and never copies images.
 *
 * Usage:
 *   node scripts/vet-image-db/validate_training_dataset.mjs
 *   node scripts/vet-image-db/validate_training_dataset.mjs path/to/catalog.json
 */
import fs from 'node:fs';

const catalogPath = process.argv[2] || 'public/data/vet-image-db/catalog.json';
if (!fs.existsSync(catalogPath)) {
  console.error(`Catalog not found: ${catalogPath}`);
  process.exit(2);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const images = Array.isArray(catalog.images) ? catalog.images : [];
const issues = [];
const candidates = [];
const splitByCase = new Map();
const hashesBySplit = new Map();

const add = (severity, code, imageId, message) =>
  issues.push({ severity, code, imageId: imageId || null, message });

const allowedConfidence = new Set(['Verified', 'Supported']);
const allowedGeneratedRisk = new Set(['none', 'low']);
const allowedSplits = new Set(['train', 'val', 'test']);

for (const img of images) {
  const id = String(img.id || 'missing-id');
  const reasons = [];

  if (img.domain !== 'poultry') reasons.push('not_poultry_domain');
  if (!allowedConfidence.has(img.confidenceLevel)) reasons.push('diagnosis_not_verified_or_supported');
  if (img.trainingEligible !== true) reasons.push('training_gate_not_enabled');
  if (img.allowAiTraining !== true) reasons.push('license_does_not_allow_ai_training');
  if (!allowedGeneratedRisk.has(img.aiGeneratedRisk)) reasons.push('generated_image_risk_not_acceptable');
  if (!img.sourceUrl) reasons.push('missing_source_url');
  if (!img.licenseCode || /unknown|all.?rights.?reserved|view.?only|pending/i.test(String(img.licenseCode))) reasons.push('license_missing_or_restricted');
  if (!img.caseId) reasons.push('missing_case_id');
  if (!allowedSplits.has(img.datasetSplit)) reasons.push('case_split_missing_or_unassigned');
  if (!Array.isArray(img.diseaseIds) || img.diseaseIds.length === 0) reasons.push('missing_disease_labels');
  if (!img.imageType) reasons.push('missing_image_type');
  if (!img.organ) reasons.push('missing_organ_label');
  if (!img.sha256 || !/^[a-f0-9]{64}$/i.test(String(img.sha256))) reasons.push('missing_or_invalid_sha256');

  const anns = Array.isArray(img.annotations) ? img.annotations : [];
  for (const ann of anns) {
    if (!ann || typeof ann !== 'object') {
      reasons.push('malformed_annotation');
      continue;
    }
    if (ann.bbox) {
      const b = ann.bbox;
      const vals = [b.x, b.y, b.width, b.height].map(Number);
      if (vals.some((v) => !Number.isFinite(v)) || vals[0] < 0 || vals[1] < 0 ||
          vals[2] <= 0 || vals[3] <= 0 || vals[0] + vals[2] > 1.00001 || vals[1] + vals[3] > 1.00001) {
        add('error', 'invalid_bbox', id, 'Bounding box must be normalized to 0..1 and remain inside the image.');
      }
    }
    if (ann.segmentation && typeof ann.segmentation !== 'string' && !Array.isArray(ann.segmentation)) {
      reasons.push('invalid_segmentation_reference');
    }
  }

  if (img.caseId && allowedSplits.has(img.datasetSplit)) {
    const previous = splitByCase.get(img.caseId);
    if (previous && previous !== img.datasetSplit) {
      add('error', 'case_split_leakage', id, `Case ${img.caseId} appears in both ${previous} and ${img.datasetSplit}.`);
    } else {
      splitByCase.set(img.caseId, img.datasetSplit);
    }
  }

  if (img.sha256 && allowedSplits.has(img.datasetSplit)) {
    const key = String(img.sha256).toLowerCase();
    const previous = hashesBySplit.get(key);
    if (previous && previous !== img.datasetSplit) {
      add('error', 'exact_duplicate_split_leakage', id, `SHA-256 also occurs in ${previous}; exact duplicate cannot cross splits.`);
    } else {
      hashesBySplit.set(key, img.datasetSplit);
    }
  }

  if (reasons.length) {
    add('warning', 'not_training_eligible', id, reasons.join(', '));
  } else {
    candidates.push(img);
  }
}

const splitCounts = { train: 0, val: 0, test: 0 };
const detectionClassCounts = new Map();
let detectionBoxes = 0;
for (const img of candidates) {
  splitCounts[img.datasetSplit]++;
  for (const ann of (img.annotations || [])) {
    if (!ann?.bbox) continue;
    detectionBoxes++;
    const label = String(ann.lesionId || ann.label || ann.kind || '').trim();
    if (label) detectionClassCounts.set(label, (detectionClassCounts.get(label) || 0) + 1);
  }
}

const classificationReady =
  candidates.length >= 100 &&
  splitCounts.train >= 70 &&
  splitCounts.val >= 15 &&
  splitCounts.test >= 15;

const detectionReady =
  detectionBoxes >= 200 &&
  detectionClassCounts.size >= 2 &&
  [...detectionClassCounts.values()].every((n) => n >= 30);

const summary = {
  catalog: catalogPath,
  catalogVersion: catalog.version || null,
  totalImages: images.length,
  eligibleCandidates: candidates.length,
  excludedImages: images.length - candidates.length,
  splitCounts,
  detectionBoxes,
  detectionClasses: Object.fromEntries(detectionClassCounts),
  readiness: {
    classification: classificationReady,
    grossLesionDetection: detectionReady,
  },
  issueCounts: {
    error: issues.filter((i) => i.severity === 'error').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
  },
  readyForTraining: (classificationReady || detectionReady) &&
    !issues.some((i) => i.severity === 'error'),
};

console.log(JSON.stringify({ summary, issues }, null, 2));
if (!summary.readyForTraining) process.exitCode = 1;
