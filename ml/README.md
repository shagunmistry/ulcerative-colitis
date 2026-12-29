# ml/ — UC machine learning pipeline

Python workspace for exploratory ML on ulcerative-colitis-related **public** datasets.
It lives beside the pnpm workspaces and is intentionally **not** wired into turbo.

## Pipeline

```
fetch ──▶ train ──▶ card ──▶ publish ──▶ export ──▶ lab
(manifest) (sklearn) (metadata) (Hugging Face) (web JSON) (site page)
```

- **fetch** — `scripts/fetch_dataset.py <id>` downloads a manifest entry to `data/<id>/`.
- **train** — fit models on a fetched dataset (skipped for `status: "blocked"` entries).
- **card** — write a model card under `models/cards/` documenting data, licence, cohort.
- **publish** — `scripts/publish_hf.py` uploads the card and `model.json` to Hugging Face
  (needs `HF_TOKEN`; it exits cleanly without one).
- **export** — `scripts/export_web.py` turns the trained artifact into the committed JSON
  the site imports, `apps/web/lib/lab/model.json`. This is the only bridge to the web.
- **lab** — the `/lab` page in `apps/web` runs that published model on committed sample
  images and reports cohort-level statistics. It never accepts a visitor's image.

## Exporting for the web (by hand, not CI)

The trained artifact is gitignored, so the export is a deliberate hand-run step. It is
deterministic: the same artifact always writes byte-identical output, and running it twice
leaves no diff.

```bash
uv run python src/ucml/train.py --dataset hyper-kvasir \
  --archive data/hyper-kvasir/hyper-kvasir-labeled-images.zip --with-model
uv run python scripts/export_web.py       # -> apps/web/lib/lab/model.json
uv run python scripts/export_samples.py   # -> sample images + apps/web/test/fixtures
```

- `export_web.py` copies the weights at six decimals, adds `sourceArtifactHash` (sha256 of
  the artifact it read) and the cohort metrics from `report.json`. There are no
  standardisation vectors to ship: the features are per-image, so the raw coefficients are
  the model.
- `export_samples.py` writes six hand-picked HyperKvasir images (display copies plus the
  grayscale 32×32 image the model sees) and the Python-computed feature vectors the web
  test checks its own arithmetic against. HyperKvasir is CC BY 4.0; the attribution is
  written to `apps/web/public/lab/samples/ATTRIBUTION.md`.
- `apps/web/test/lab-model.test.ts` and `apps/web/test/lab-samples.test.ts` validate both
  outputs. A stale export fails those tests, not the build.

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
