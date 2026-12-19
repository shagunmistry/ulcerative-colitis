# Model Card: <model name>

## Provenance
- Dataset: <dataset id, source, ref>
- Licence: <dataset licence>
- Citation: <dataset citation>
- Trainer: `ml/src/ucml/train.py` (logistic regression baseline, seed 42)
- Trained on: <fixture | real data — state which honestly>

## Cohort
- <Describe the cohort the data represents, from the manifest cohortNote.>
- Split: stratified 80/20 (seed 42); metrics computed on the held-out 20% only.

## Metrics
- trainedOn: <fixture | data>  (fixture metrics say nothing about real performance)
- ROC-AUC: <value>
- Accuracy: <value>
- Brier score: <value>
- n_train: <value>   n_test: <value>
- These numbers are cohort-level, not a prediction about any individual.

## Limitations
- Cohort-level results on a single dataset — not a prediction about any individual.
- Not UC-specific: <explain — endoscopy images only, general GI findings>.
- Educational only, not clinical — not a medical device; must not inform clinical decisions.
- No external validation; <any other limitations, e.g. fixture-only training>.

## Intended use
- Educational demonstration of an honest, licence-clean ML pipeline.
- Not for diagnosis, triage, or any individual-level decision.
