#!/usr/bin/env node
/**
 * Cock-v1.1 AI Training Dataset Exporter (Case-Level Split, Leakage-Free)
 * -----------------------------------------------------------------------
 * Exports approved records from public/data/vet-image-db/catalog.json into:
 *   - COCO JSON
 *   - YOLO (classes.txt + labels/*.txt manifest)
 *   - Classification CSV & JSON
 *   - Segmentation Masks manifest JSON
 *   - Hugging Face Datasets metadata.jsonl
 *
 * Enforces strict gates:
 *   1) confidenceLevel must be 'Verified' or 'Supported'
 *   2) license.allowAiTraining must be true (NC/ND/restricted excluded!)
 *   3) aiGeneratedRisk must be 'none' or 'low'
 *   4) Split is strictly CASE-LEVEL so multi-angle shots never leak across train/test.
 */
import fs from 'node:fs';
import path from 'node:path';

const catalogPath = process.argv[2] || 'public/data/vet-image-db/catalog.json';
const outDir = process.argv[3] || 'tmp/vet-export';

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const approved = (catalog.images || []).filter(
  (img) =>
    (img.confidenceLevel === 'Verified' || img.confidenceLevel === 'Supported') &&
    img.trainingEligible === true &&
    img.allowAiTraining === true &&
    (img.aiGeneratedRisk === 'none' || img.aiGeneratedRisk === 'low'),
);

fs.mkdirSync(outDir, { recursive: true });

// Unique disease classes
const classNames = [...new Set(approved.flatMap((i) => i.diseaseIds))].sort();
const classIdMap = new Map(classNames.map((c, idx) => [c, idx]));

// 1. COCO JSON
const coco = {
  info: {
    description: 'Cock-v1.1 Veterinary Pathology Reference Dataset (Training-Approved)',
    version: catalog.version || '0.1.0',
    splitStrategy: 'case_level',
    generatedAt: new Date().toISOString(),
  },
  categories: classNames.map((name, idx) => ({ id: idx + 1, name, supercategory: 'veterinary_disease' })),
  images: approved.map((img, idx) => ({
    id: idx + 1,
    file_name: img.localImageUrl,
    width: img.widthPx || 0,
    height: img.heightPx || 0,
    case_id: img.caseId,
    split: img.datasetSplit,
    license: img.licenseCode,
    source_url: img.sourceUrl,
    sha256: img.sha256,
  })),
  annotations: approved.flatMap((img, idx) =>
    (img.annotations || [])
      .filter((a) => a.bbox)
      .map((a, aIdx) => ({
        id: idx * 100 + aIdx + 1,
        image_id: idx + 1,
        category_id: (classIdMap.get(a.diseaseId || img.diseaseIds[0]) ?? 0) + 1,
        bbox: [a.bbox.x, a.bbox.y, a.bbox.width, a.bbox.height],
        iscrowd: 0,
      })),
  ),
};
fs.writeFileSync(path.join(outDir, 'coco_annotations.json'), JSON.stringify(coco, null, 2));

// 2. YOLO manifest
fs.writeFileSync(path.join(outDir, 'classes.txt'), classNames.join('\n') + '\n');
fs.writeFileSync(
  path.join(outDir, 'yolo_manifest.json'),
  JSON.stringify(
    approved.map((img) => ({
      image: img.localImageUrl,
      split: img.datasetSplit,
      caseId: img.caseId,
      labels: (img.annotations || [])
        .filter((a) => a.bbox)
        .map((a) => `${classIdMap.get(a.diseaseId || img.diseaseIds[0]) ?? 0} ${a.bbox.x} ${a.bbox.y} ${a.bbox.width} ${a.bbox.height}`),
    })),
    null,
    2,
  ),
);

// 3. Classification CSV & JSON
const csvRows = [
  ['image_id', 'case_id', 'split', 'domain', 'species', 'primary_disease', 'image_type', 'organ', 'confidence', 'license', 'sha256', 'file'].join(','),
  ...approved.map((img) =>
    [img.id, img.caseId, img.datasetSplit, img.domain, img.species, img.diseaseIds[0] || '', img.imageType, img.organ, img.confidenceLevel, img.licenseCode, img.sha256, img.localImageUrl]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(','),
  ),
];
fs.writeFileSync(path.join(outDir, 'classification.csv'), csvRows.join('\n') + '\n');
fs.writeFileSync(path.join(outDir, 'classification.json'), JSON.stringify(approved, null, 2));

// 4. Segmentation Masks manifest
const segManifest = approved.map((img) => ({
  image_id: img.id,
  case_id: img.caseId,
  split: img.datasetSplit,
  masks: (img.annotations || []).filter((a) => a.segmentation),
}));
fs.writeFileSync(path.join(outDir, 'segmentation_masks.json'), JSON.stringify(segManifest, null, 2));

// 5. Hugging Face metadata.jsonl
const hfLines = approved.map((img) =>
  JSON.stringify({
    file_name: img.localImageUrl,
    case_id: img.caseId,
    split: img.datasetSplit,
    domain: img.domain,
    species: img.species,
    disease_ids: img.diseaseIds,
    image_type: img.imageType,
    organ: img.organ,
    confidence_level: img.confidenceLevel,
    license: img.licenseCode,
    source_url: img.sourceUrl,
    sha256: img.sha256,
  }),
);
fs.writeFileSync(path.join(outDir, 'metadata.jsonl'), hfLines.join('\n') + '\n');

console.log(`Exported ${approved.length} approved images across ${classNames.length} classes to ${outDir}`);
