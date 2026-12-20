#!/usr/bin/env python
"""Baseline trainer: logistic regression on simple image features.

Usage:
    uv run python src/ucml/train.py --fixture [--seed=42] [--out=...] [--with-model]
    uv run python src/ucml/train.py --dataset hyper-kvasir   # real data (must be fetched first)

House rules: only unblocked manifest datasets (verifiable permissive licence)
are ever trained on; blocked entries are a hard stop. Fixture mode uses seeded
synthetic vectors and is clearly labelled trainedOn: "fixture".
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

from ucml.evaluate import compute_metrics
from ucml.report import build_report, write_report

ML_DIR = Path(__file__).resolve().parents[2]
MANIFEST_PATH = ML_DIR / "data" / "manifest.json"
DEFAULT_OUT = ML_DIR / "models" / "hyper-kvasir-baseline"
FEATURE_SIZE = 32  # -> 32*32 + 64 = 1088 features

# HyperKvasir labeled-image layout as it exists on disk (Simula zip): there is
# no "normal-findings" folder — normal findings are the anatomical-landmarks
# and quality-of-mucosal-views categories (Borgli et al. 2020, Fig. 3).
LOWER_GI_MARKER = "lower-gi-tract"
POSITIVE_MARKER = "pathological-findings"
NEGATIVE_MARKERS = ("anatomical-landmarks", "quality-of-mucosal-views")


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text())


def manifest_entry(manifest: dict, dataset_id: str) -> dict | None:
    for entry in manifest.get("datasets", []):
        if entry["id"] == dataset_id:
            return entry
    return None


def make_fixture_data(seed: int, n: int = 200) -> tuple[np.ndarray, np.ndarray]:
    """Seeded synthetic feature vectors: two separable classes + noise."""
    rng = np.random.default_rng(seed)
    half = n // 2
    n_features = FEATURE_SIZE * FEATURE_SIZE + 2 * FEATURE_SIZE
    # class 1 has higher pixel means (brighter images), mimicking feature signal
    X0 = rng.normal(0.30, 0.10, size=(half, n_features))
    X1 = rng.normal(0.55, 0.10, size=(n - half, n_features))
    X = np.clip(np.vstack([X0, X1]), 0.0, 1.0)
    y = np.array([0] * half + [1] * (n - half))
    # shuffle jointly
    order = rng.permutation(n)
    return X[order], y[order]


def stratified_split(X: np.ndarray, y: np.ndarray, seed: int) -> dict:
    """80/20 stratified split; metrics always come from the held-out test set."""
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=seed, stratify=y
    )
    return {"X_train": X_train, "X_test": X_test, "y_train": y_train, "y_test": y_test}


def _iter_images(data_dir: Path):
    """Yield (relative posix path, loader) for each labelled image."""
    for img_path in sorted(data_dir.rglob("*.jpg")):
        yield img_path.relative_to(data_dir).as_posix(), lambda p=img_path: _read_image(p)


def _read_image(path: Path):
    from PIL import Image

    return Image.open(path)


def _iter_zip_images(archive: Path):
    """Stream labelled images straight out of a zip archive, in memory (no extraction)."""
    import zipfile

    with zipfile.ZipFile(archive) as zf:
        for name in sorted(n for n in zf.namelist() if n.lower().endswith(".jpg")):
            yield name, lambda zf=zf, n=name: _open_bytes(zf.read(n))


def _open_bytes(data: bytes):
    import io

    from PIL import Image

    return Image.open(io.BytesIO(data))


def _vector_from_image(img, feature_size: int) -> np.ndarray:
    from ucml.features import image_to_vector_arr

    gray = np.asarray(img.convert("L").resize((feature_size, feature_size)), dtype=float) / 255.0
    return image_to_vector_arr(gray)


def load_real_dataset(data_dir: Path | None, archive: Path | None = None) -> tuple[np.ndarray, np.ndarray]:
    """Read labelled HyperKvasir images, label from folder names (or zip member paths).

    Binary task, lower-GI tract only (UC-relevant): pathological findings
    (label 1) vs normal findings — anatomical landmarks and quality of
    mucosal views (label 0).
    Images can come from an extracted directory or be streamed from the kagglehub
    zip archive without extracting it.
    """
    if archive is not None:
        iterator = _iter_zip_images(archive)
    elif data_dir is not None and data_dir.is_dir():
        iterator = _iter_images(data_dir)
    else:
        raise SystemExit(
            "error: no HyperKvasir data available. Run scripts/fetch_dataset.py "
            "hyper-kvasir (or pass --archive pointing at the downloaded zip)."
        )

    vectors: list[np.ndarray] = []
    labels: list[int] = []
    for rel, loader in iterator:
        rel_lower = rel.lower()
        if LOWER_GI_MARKER not in rel_lower:
            continue  # upper-GI categories are outside the UC-relevant binary task
        if POSITIVE_MARKER in rel_lower:
            label = 1
        elif any(m in rel_lower for m in NEGATIVE_MARKERS):
            label = 0
        else:
            continue  # therapeutic-interventions etc. are not part of the binary task
        with loader() as img:
            vectors.append(_vector_from_image(img, FEATURE_SIZE))
        labels.append(label)
    if not vectors:
        raise SystemExit(
            "error: no labelled images found (looked for lower-GI "
            "'*pathological-findings*' and normal-finding categories "
            "'*anatomical-landmarks*' / '*quality-of-mucosal-views*')."
        )
    return np.vstack(vectors), np.asarray(labels)


def train_and_evaluate(X: np.ndarray, y: np.ndarray, seed: int) -> tuple[dict, object]:
    split = stratified_split(X, y, seed)
    model = LogisticRegression(max_iter=1000, random_state=seed)
    model.fit(split["X_train"], split["y_train"])
    y_proba = model.predict_proba(split["X_test"])[:, 1]
    metrics = compute_metrics(split["y_test"], y_proba)
    metrics["n"]["train"] = int(split["X_train"].shape[0])
    return metrics, model


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dataset", default="hyper-kvasir", help="manifest dataset id (default)")
    mode.add_argument(
        "--fixture",
        action="store_true",
        help="train on seeded synthetic vectors instead of real data",
    )
    parser.add_argument(
        "--archive", type=Path, default=None, help="train on labelled images inside a zip archive"
    )
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="output directory")
    parser.add_argument(
        "--with-model", action="store_true", help="also write model.json (weights export)"
    )
    args = parser.parse_args(argv)

    dataset_id = args.dataset
    entry = manifest_entry(load_manifest(), dataset_id)
    if entry is None:
        print(f"error: unknown dataset id {dataset_id!r}", file=sys.stderr)
        return 2
    if entry.get("status") == "blocked":
        print(
            f"error: dataset {dataset_id!r} is blocked (licence unverifiable) — "
            "the trainer refuses to train on it. This is a hard stop.",
            file=sys.stderr,
        )
        return 4

    citation = entry["citation"]

    if args.fixture:
        X, y = make_fixture_data(args.seed)
        trained_on = "fixture"
    else:
        data_dir = ML_DIR / "data" / dataset_id
        if args.archive is None and not data_dir.is_dir():
            print(
                f"error: {data_dir} does not exist. "
                f"Run: uv run python scripts/fetch_dataset.py {dataset_id} "
                "(or pass --archive pointing at the downloaded zip)",
                file=sys.stderr,
            )
            return 3
        X, y = load_real_dataset(data_dir if data_dir.is_dir() else None, args.archive)
        trained_on = "data"

    metrics, model = train_and_evaluate(X, y, args.seed)

    from ucml.features import feature_names

    names = feature_names(FEATURE_SIZE)
    report = build_report(
        dataset_id=dataset_id,
        trained_on=trained_on,
        metrics=metrics,
        feature_names=names,
        dataset_citation=citation,
        model=model,
    )
    out_path = write_report(report, args.out, include_model=args.with_model)

    print(
        f"trained on {trained_on}: n_train={metrics['n']['train']} "
        f"n_test={metrics['n']['test']} rocAuc={metrics['rocAuc']:.4f} "
        f"accuracy={metrics['accuracy']:.4f} brier={metrics['brier']:.4f}"
    )
    print(f"report written to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
