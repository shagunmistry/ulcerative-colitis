# Model Card: hyper-kvasir-baseline

Logistic-regression baseline for gastrointestinal endoscopy images (pathological vs
normal findings), built as an educational, licence-clean pipeline. **This model is not
a medical device and must never be used to inform clinical decisions.**

## Provenance
- Dataset: hyper-kvasir — HyperKvasir, comprehensive multi-class GI endoscopy image dataset
- Source: Kaggle `kelkalot/the-hyper-kvasir-dataset`
- Licence: CC BY 4.0 (per dataset license.txt: https://creativecommons.org/licenses/by/4.0/)
- Citation: Borgli, H., Thambawita, V., Smedsrud, P.H. et al. HyperKvasir: A comprehensive
  multi-class image dataset for gastrointestinal abnormality classification. Sci Data 7, 83
  (2020). https://doi.org/10.1038/s41597-020-00622-y
- Trainer: `ml/src/ucml/train.py` — logistic regression (max_iter=1000) on 1088 simple
  features per image (32x32 grayscale pixels + per-row mean/std), seed 42
- Trained on: **fixture** (seeded synthetic vectors) — at card-writing time the real
  HyperKvasir download had not completed, so the metrics below are fixture-only and
  say nothing about real-world performance. Real-data training is pending the dataset
  download; the report's `trainedOn` field is the source of truth.

## Cohort
- HyperKvasir images come from adult gastrointestinal endoscopy patients
  (Bærum Hospital, Norway); the dataset includes labelled ulcerative-colitis severity
  classes alongside other findings, healthy controls and anatomical landmarks.
  Fully anonymised; no identifiable data.
- Binary task: pathological findings (label 1) vs normal findings (label 0); landmark
  and other classes are excluded.
- Split: stratified 80/20 (seed 42); all metrics computed on the held-out 20% only.

## Metrics (fixture — not real data)
- trainedOn: fixture
- ROC-AUC: 1.0000 (on synthetic fixtures — meaningless for real data)
- Accuracy: 1.0000 (on synthetic fixtures)
- Brier score: 0.0000 (on synthetic fixtures)
- n_train: 160   n_test: 40
- These numbers are cohort-level, not a prediction about any individual — and here not
  even cohort-level in any real sense, because the training data was synthetic.

## Limitations
- **Cohort-level only, not a prediction about any individual.** Even with real data,
  these metrics describe aggregate behaviour on one dataset, never any one patient.
- **Single dataset**: trained (when real training happens) only on HyperKvasir; no
  external validation of any kind.
- **Not UC-specific**: HyperKvasir is general gastrointestinal endoscopy imagery;
  UC severity classes are only a subset of it, and this baseline targets
  pathological-vs-normal findings, not UC severity.
- **Endoscopy images only**: no clinical, tabular, or microbiome signal is used.
- **Educational only, not clinical**: this model is not a medical device and must not
  inform diagnosis, triage, or any medical decision.
- **Fixture-trained at time of writing**: metrics shown are from seeded synthetic
  vectors, so they demonstrate the pipeline works, not that the model performs.

## Intended use
- Educational demonstration of an honest, licence-clean ML pipeline (provenance,
  licence gating, held-out evaluation, calibration reporting, transparent card).
- Research/teaching example of a deliberately simple baseline.
- Not for diagnosis, triage, clinical decision support, or any individual-level use.
