# Training runbook

This directory is intentionally a training workspace specification, not a shipped model artifact.

## First trainable task

Start with gross-lesion object detection only after the annotation audit confirms enough reviewed bounding boxes per lesion class. Do not train disease classification from weakly inferred disease labels. The initial detection classes should be morphology-based (for example hemorrhage, fibrinous exudate, caseous exudate, necrosis), with organ context stored separately.

## Required input

1. Run the catalog audit:
   `node scripts/vet-image-db/validate_training_dataset.mjs`
2. Resolve every error and review warning counts.
3. Export only approved records:
   `node scripts/vet-image-db/export_ai_datasets.mjs public/data/vet-image-db/catalog.json tmp/vet-export`
4. Confirm train/validation/test are case-level disjoint and that the test split is never used for training or tuning.
5. Confirm that each exported image file is available in the private training workspace and that the source license permits the actual use.

## Training and release gates

- Record the base model, framework version, dataset version, class map, split manifest, hyperparameters, random seed, and code commit.
- Keep model weights and raw images out of GitHub. Store artifacts in private object storage or a dedicated model registry.
- Evaluate by case and source, not random image rows.
- Require expert review of false positives and false negatives before promoting a model.
- Keep model versions immutable; rollback by changing the active model pointer, not overwriting weights.
- No automated treatment recommendation is permitted from an image-only output.
