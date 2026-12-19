# Stage 4 Implementation Plan — `ml/` Package + Model Lab

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task. Do not push to `main` without the owner's go-ahead.

**Goal:** Make the platform a participant in UC research: a reproducible `ml/` workspace that trains small, honest models on public data and publishes them with model cards to Hugging Face, plus a `/lab` page that runs one of those models in the browser as a cohort-level (never personal) illustrative tool.

**Architecture:** New top-level `ml/` (Python, `uv`-managed, pytest) beside the pnpm workspaces — not inside them. The web app never talks to Python; the only bridge is a small generated JSON of published model coefficients that `apps/web` imports as data. Everything patient-facing stays orange (`--signal`) and cohort-level.

**Tech stack:** Python 3.12+ via `uv`, `pytest`, `scikit-learn` (logistic baseline), `huggingface_hub` for upload. Browser side: no ONNX dependency — a generalized-linear model is just weights, computed in TS. This is deliberately boring and honest.

## Global constraints

- Public datasets only (Kaggle/HF). No scraped, identified, or patient data, ever.
- Every published model carries a model card: data provenance, cohort, metrics, limitations, and the sentence "cohort-level, not a prediction about any individual".
- No "AI advice" surface: `/lab` outputs statistics with sources, framed illustrative, orange, linking `/disclaimer`.
- Anything that would need accounts/secrets (HF token) stays in env vars; scripts fail cleanly without them.

## Review focus

- `ml/` tests pass in CI without network (fixtures committed; real-data paths behind a flag).
- The lab tool refuses to show a number without its cohort source; every stat maps to a `sourceId` or dataset citation.
- The generated weights JSON is deterministic given the model file (pinned precision).

---

### Task 1: `ml/` scaffold

**Files:** Create `ml/pyproject.toml` (uv, package `ucml`), `ml/src/ucml/__init__.py`, `ml/tests/test_smoke.py`, `ml/README.md`, `ml/.python-version`.

- [ ] `uv sync && uv run pytest` passes a smoke test. `ruff` or equivalent minimal lint if standard on this machine.
- [ ] Root `README.md` Layout table gains `ml/`. Commit: `feat(ml): scaffold uv python workspace`

### Task 2: Dataset acquisition + provenance manifest

**Files:** Create `ml/scripts/fetch_dataset.py`, `ml/data/README.md` (a *manifest*, datasets themselves stay out of git), `ml/tests/test_provenance.py`.

**Produces:** `DatasetSpec { id, name, source (kaggle|hf), ref, licence, citation, cohortNote }` written as `ml/data/manifest.json`. Candidate public sets: a public UC/IBD clinical tabular set and a public gut-microbiome table — exact refs chosen at implementation time and recorded in the manifest with licence terms. The script downloads to `ml/data/<id>/` (gitignored) via the Kaggle/HF CLI or API; failing without credentials is a supported mode (tests use fixtures only).

- [ ] Test: every manifest entry has licence + citation + cohortNote; ids unique. Run, expect failure, implement, pass.
- [ ] Commit: `feat(ml): dataset manifest and fetch script`

### Task 3: Baseline model + eval

**Files:** Create `ml/src/ucml/{features.py,train.py,evaluate.py}`, `ml/tests/test_train.py`, `ml/models/` (gitignored artifacts) + `ml/models/cards/` (committed cards).

**Produces:** A logistic baseline for one target on the primary dataset (e.g. flare/remission association or 1‑year colectomy risk by published cohort factors): standard feature engineering, stratified split, ROC‑AUC + calibration report, all printed to a JSON at `ml/models/<name>/report.json`. Train script is `--dry-run` on fixtures for CI.

- [ ] Tests (fixtures): train runs end-to-end on synthetic data, report has required keys, metrics in [0,1], deterministic seed reproducibility. Run, expect failure, implement, pass.
- [ ] Commit: `feat(ml): logistic baseline with calibration report`

### Task 4: Model card + Hugging Face publish

**Files:** Create `ml/models/cards/<name>.md` (template in `ml/models/cards/_template.md`), `ml/scripts/publish_hf.py`.

**Produces:** Card sections: provenance (manifest ref), cohort, metrics (from report.json), limitations (at minimum: cohort-level, single dataset, not clinical), intended use (education). Publish script: `HF_TOKEN` env → `huggingface_hub` upload of card + `model.json` (coefficients + feature names + means/stds); no token → clear exit message, no network.

- [ ] Test: card parses (frontmatter has the required sections), `model.json` matches the trained artifact schema, publish script dry-run mode validates both. Implement, pass.
- [ ] Commit: `feat(ml): model card template and HF publish script`

### Task 5: Bridge — generated weights for the web

**Files:** Create `ml/scripts/export_web.py` → writes `apps/web/lib/lab/model.json` (+ its TS type `apps/web/lib/lab/model.ts`); test `apps/web/test/lab-model.test.ts`.

**Produces:** `export_web.py` serialises a trained model to `model.json` `{ featureNames, means, stds, coefficients, intercept, datasetCitation, sourceIds }`, rounded to 6 decimals, with a hash of the source artifact for traceability. Web import validates the shape in a test; the committed file is generated by hand-run script (documented in `ml/README.md`), not by CI.

- [ ] Tests: `model.json` matches the TS type; every `sourceId` exists in `SOURCES`; `datasetCitation` non-empty. Commit: `feat(lab): generated cohort model weights`

### Task 6: `/lab` page — cohort mirror tool

**Files:** Create `apps/web/lib/lab/compute.ts` (pure: profile → cohort-level statistic + which source supports it), test `apps/web/test/lab-compute.test.ts`; create `apps/web/app/lab/page.tsx`, `apps/web/components/lab/CohortMirror.tsx`; modify `apps/web/components/Header.tsx`.

**Produces:** A "describe a profile, see published cohort statistics" tool — *not* a personal risk score. Sliders map to the model's features; output renders as "In the published cohort behind [source], people described like this had X% Y over Z [timeframe]" with the confidence-language rules: percentages shown with the cohort n and citation, always orange, always the standing sentence: "This is a cohort statistic, not a prediction about you", and a link to `/disclaimer`. Empty/invalid model (`model.json` missing/foreign) → honest empty state, tool hidden.

- [ ] Tests: `compute` on fixture profiles → exact rounded outputs against a hand-checked example; missing/foreign model → `null`; every output carries a sourceId that exists. Run, expect failure, implement, pass.
- [ ] Browser check: 390/1440, both themes, keyboard-only, orange treatment obvious, offline works (static data).
- [ ] Commit: `feat(lab): cohort-mirror tool with sourced statistics`

### Task 7: Docs, cards index, full pass

**Files:** Modify `README.md`, `CONTRIBUTING.md` (how to run the ml pipeline end-to-end), `ml/README.md` (pipeline diagram fetch→train→card→export→lab).

- [ ] `pnpm install && pnpm test && pnpm typecheck && pnpm build && pnpm verify:evidence && pnpm verify:links` and in `ml/`: `uv run pytest` (fixtures, no network).
- [ ] Commit: `docs: stage 4 ml workspace and model lab`

## Risks & open questions

1. **Dataset licences**: the manifest task gates everything — if no suitably licensed public dataset exists for a target, the model is not built. This is a hard stop, not a workaround.
2. **The line between educational tool and risk predictor**: CohortMirror deliberately exposes cohort statistics, never "your risk". If it drifts during implementation toward personal prediction, stop and reshape.
3. **Freshness**: HF publish is manual and rare (each publish = a card + a commit hash); no auto-push, ever.