# Cock Poultry Hybrid Vision

Status: foundation design. No model has been trained or clinically validated yet.

## Goal

Build a poultry-only image understanding system for clinical photographs, gross necropsy, organs, lesions, histopathology, microscopy, parasite stages, and mixed/negative cases. The system must distinguish **visible observations** from **disease hypotheses** and must be able to abstain.

## Hybrid architecture

1. **Capture and quality gate** — validate MIME/size, detect blur, low light, obstruction, and whether the subject/organ is actually visible. Ask for a retake when the image cannot support analysis.
2. **General vision triage** — the existing Supabase Edge Function `poultry-image-triage` provides an initial Arabic organ inventory and gross observations. Treat its output as provisional, not ground truth.
3. **Specialist visual models** — independently trained models:
   - organ / anatomical-region detection;
   - gross-lesion detection and segmentation;
   - multi-label image classification for image type and lesion patterns;
   - later, separate microscopy / histopathology models. Do not mix microscopic and gross labels into one undifferentiated class set.
4. **Evidence fusion** — combine model detections with age, flock type, clinical signs, mortality pattern, and the Cock differential-diagnosis knowledge base. The current rule engine's match index is compatibility, not calibrated probability.
5. **Safety and report** — show observations, ranked differentials, evidence for/against, missing information, and recommended confirmatory tests. Never claim laboratory confirmation from an image.

## Non-negotiable data governance

An image is **not training eligible** unless all are true:
- its source and exact image-level license are recorded;
- the license explicitly permits AI training and the intended use;
- diagnosis confidence is `Verified` or `Supported`, with reviewer and timestamp;
- image quality and required metadata pass validation;
- synthetic/AI-generated risk is `none` or `low`;
- the case-level split is locked and assigned;
- duplicate review is resolved.

Unknown, NC, ND, restricted, view-only, or permission-pending images remain reference-only or quarantined. Never infer training permission from public availability. A diagnosis may be multi-label or mixed; never force one disease label when evidence supports more than one or is inconclusive.

## Dataset split and leakage control

Split by **case**, not by image. All views, crops, and near-duplicates from one case must remain in the same split. Keep evaluation holdout inaccessible to training/export. Never tune thresholds on the final test set. Keep a separate out-of-source evaluation set to test generalization beyond source-specific image styles.

## Initial model sequence

- **V0 — data readiness:** audit metadata, licenses, labels, class balance, case splits, duplicates, and image quality.
- **V1 — organ + gross-lesion detection:** begin only when expert box/mask annotations exist for the relevant classes.
- **V2 — multi-label lesion classification:** add organ context and normal/negative controls.
- **V3 — disease differential fusion:** integrate image findings with clinical context and explainable disease profiles.
- **V4 — specialist modules:** microscopy, histopathology, parasites, and mixed infections as separate evaluation tracks.

## Evaluation

Report per-class precision, recall, F1, PR-AUC where applicable, confusion matrix, calibration, and sensitivity at clinically useful operating points. For detection/segmentation report mAP and IoU/Dice. Also report:
- case-level and source-level held-out performance;
- false-positive rate on normal controls;
- performance on mixed cases and low-quality images;
- abstention / ungradable rate;
- confidence calibration and subgroup performance by age, bird type, organ, and image source.

Do not publish a single overall accuracy as proof of clinical readiness. Require veterinary-pathologist review and prospective field validation before diagnostic claims.

## Cock integration

- Existing routes: `/image-database`, `/image-database/case/:caseId`, and `/admin/image-database`.
- Existing first-pass function: `poultry-image-triage`.
- Existing disease differential engine: `src/utils/diagnosisEngine.ts`.
- Existing catalog/export workflow: `public/data/vet-image-db/catalog.json` and `scripts/vet-image-db/export_ai_datasets.mjs`.

The first implementation increment adds a strict pre-training audit. It does not alter the live database, upload images, deploy a model, or silently promote records into training.
