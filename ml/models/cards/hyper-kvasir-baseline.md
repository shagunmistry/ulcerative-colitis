---
license: cc-by-4.0
library_name: sklearn
tags:
- medical-imaging
- endoscopy
- ulcerative-colitis
- educational
datasets:
- hyper-kvasir
---

# Model Card: hyper-kvasir-baseline

Logistic-regression baseline for gastrointestinal endoscopy images (pathological vs
normal findings), built as an educational, licence-clean pipeline. **This model is not
a medical device and must never be used to inform clinical decisions.**

## Provenance
- Dataset: hyper-kvasir — HyperKvasir, comprehensive multi-class GI endoscopy image dataset
- Source: official Simula release, `https://datasets.simula.no/downloads/hyper-kvasir/hyper-kvasir-labeled-images.zip`
  (labeled-images subset only; the Kaggle mirror `kelkalot/the-hyper-kvasir-dataset`
  bundles ~54 GB including unlabeled data and was not used)
- Licence: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)
- Citation: Borgli, H., Thambawita, V., Smedsrud, P.H. et al. HyperKvasir: A comprehensive
  multi-class image dataset for gastrointestinal abnormality classification. Sci Data 7, 83
  (2020). https://doi.org/10.1038/s41597-020-00622-y
- Trainer: `ml/src/ucml/train.py` — logistic regression (max_iter=1000) on 1088 simple
  features per image (32x32 grayscale pixels + per-row mean/std), seed 42
- Trained on: **real data** — 5,219 labeled lower-GI images streamed directly from the
  Simula zip archive (`--archive` mode, no extraction). The report's `trainedOn` field
  is the source of truth.

## Cohort
- HyperKvasir images come from adult gastrointestinal endoscopy patients
  (Bærum Hospital, Norway); the dataset includes labelled ulcerative-colitis severity
  classes alongside other findings, healthy controls and anatomical landmarks.
  Fully anonymised; no identifiable data.
- Binary task, lower-GI tract only (UC-relevant): pathological findings (label 1,
  1,885 images: polyps, hemorrhoids, ulcerative-colitis grades 0-3) vs normal findings
  (label 0, 3,334 images: anatomical landmarks — cecum, ileum, retroflex-rectum — and
  quality-of-mucosal-views categories). HyperKvasir has no "normal-findings" folder;
  normal findings are the anatomical-landmarks and quality-of-mucosal-views categories.
  Upper-GI categories and therapeutic interventions are excluded.
- Split: stratified 80/20 (seed 42); all metrics computed on the held-out 20% only.

## Metrics (real data, held-out test set)
- trainedOn: data
- ROC-AUC: 0.9535
- Accuracy: 0.8898
- Brier score: 0.0818
- n_train: 4175   n_test: 1044
- These numbers are cohort-level, not a prediction about any individual.

## Limitations
- **Cohort-level only, not a prediction about any individual.** These metrics describe
  aggregate behaviour on one dataset's held-out split, never any one patient.
- **Single dataset**: trained only on HyperKvasir; no external validation of any kind.
- **Not UC-specific**: HyperKvasir is general gastrointestinal endoscopy imagery;
  UC severity classes are only a subset of it, and this baseline targets
  pathological-vs-normal findings, not UC severity.
- **Endoscopy images only**: no clinical, tabular, or microbiome signal is used.
- **Simple features**: 32x32 grayscale pixel features cannot represent the visual
  detail a clinician (or a CNN) sees; performance is a baseline floor, not a ceiling.
- **Educational only, not clinical**: this model is not a medical device and must not
  inform diagnosis, triage, or any medical decision.

## Intended use
- Educational demonstration of an honest, licence-clean ML pipeline (provenance,
  licence gating, held-out evaluation, calibration reporting, transparent card).
- Research/teaching example of a deliberately simple baseline.
- Not for diagnosis, triage, clinical decision support, or any individual-level use.
