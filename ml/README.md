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
- **export** — serialise model artifacts to `models/` (gitignored).
- **lab** — evaluation and analysis notebooks/scripts.

## House rules

- **Public datasets only** (Kaggle / Hugging Face). No scraped or identified data.
- Every `data/manifest.json` entry must carry `licence`, `citation` and `cohortNote`.
- An entry failing these gates is `status: "blocked"` and the trainer **must** skip it —
  a dataset without a verifiable licence never trains a model.
- `data/` and `models/` stay out of git (see `.gitignore`); only `models/cards/` is tracked.

## Usage

```bash
uv sync                     # create env + install deps
uv run pytest               # run the test suite
uv run python scripts/fetch_dataset.py --dry-run <id>
uv run python scripts/fetch_dataset.py <id>   # needs KAGGLE/HF credentials
uv run ruff check src tests scripts
```
