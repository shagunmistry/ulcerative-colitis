# ml/ — UC machine learning pipeline

Python workspace for exploratory ML on ulcerative-colitis-related **public** datasets.
It lives beside the pnpm workspaces and is intentionally **not** wired into turbo.

## Pipeline

```
fetch ──▶ train ──▶ card ──▶ export ──▶ lab
(manifest) (sklearn) (metadata)  (artifacts) (evaluation)
```

- **fetch** — `scripts/fetch_dataset.py <id>` downloads a manifest entry to `data/<id>/`.
- **train** — fit models on a fetched dataset (skipped for `status: "blocked"` entries).
- **card** — write a model card under `models/cards/` documenting data, licence, cohort.
- **export** — serialise model artifacts to `models/` (gitignored), then hand-run
  `scripts/export_web.py` to produce the committed JSON the site imports.
- **lab** — evaluation and analysis notebooks/scripts.

## Exporting for the web (by hand, not CI)

The trained artifact is gitignored, so the export is a deliberate hand-run step. It is
deterministic: the same artifact always writes byte-identical output, and running it twice
leaves no diff.

```bash
uv run python src/ucml/train.py --dataset hyper-kvasir \
  --archive data/hyper-kvasir/hyper-kvasir-labeled-images.zip --with-model
uv run python scripts/export_web.py       # -> apps/web/lib/lab/model.json
```

- `export_web.py` copies the weights at six decimals, adds `sourceArtifactHash` (sha256 of
  the artifact it read) and the cohort metrics from `report.json`. There are no
  standardisation vectors to ship: the features are per-image, so the raw coefficients are
  the model.
- `apps/web/test/lab-model.test.ts` validates the output, so a stale export fails the web
  tests rather than the build.

## House rules

- **Public datasets only** (Kaggle / Hugging Face). No scraped or identified data.
- Every `data/manifest.json` entry must carry `licence`, `citation` and `cohortNote`.
- An entry failing these gates is `status: "blocked"` and the trainer **must** skip it —
  a dataset without a verifiable licence never trains a model.
- `data/` and `models/` stay out of git (see `.gitignore`); only `models/cards/` is tracked.
- The site never talks to Python and never fetches at runtime: the exported JSON is data.

## Usage

```bash
uv sync                     # create env + install deps
uv run pytest               # run the test suite
uv run python scripts/fetch_dataset.py --dry-run <id>
uv run python scripts/fetch_dataset.py <id>   # needs KAGGLE/HF credentials
uv run python scripts/export_web.py           # after a training run
uv run ruff check src tests scripts
```
