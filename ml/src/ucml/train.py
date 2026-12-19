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

POSITIVE_MARKER = "pathological-findings"
NEGATIVE_MARKER = "normal-findings"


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


def load_real_dataset(data_dir: Path) -> tuple[np.ndarray, np.ndarray]:
    """Read images from the fetched HyperKvasir layout, label from folder names.

    Binary task: pathological findings (label 1) vs normal findings (label 0).
    """
    from ucml.features import image_to_vector

    vectors: list[np.ndarray] = []
    labels: list[int] = []
    for img_path in sorted(data_dir.rglob("*.jpg")):
        rel = img_path.relative_to(data_dir).as_posix().lower()
        if POSITIVE_MARKER in rel:
            label = 1
        elif NEGATIVE_MARKER in rel:
            label = 0
        else:
            continue  # landmarks etc. are not part of the binary task
        vec, _ = image_to_vector(img_path, FEATURE_SIZE)
        vectors.append(vec)
        labels.append(label)
    if not vectors:
        raise SystemExit(
            f"error: no labelled images found under {data_dir} "
            f"(looked for '*{POSITIVE_MARKER}*' and '*{NEGATIVE_MARKER}*' subfolders). "
            "Run scripts/fetch_dataset.py hyper-kvasir first."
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
        if not data_dir.is_dir():
            print(
                f"error: {data_dir} does not exist. "
                f"Run: uv run python scripts/fetch_dataset.py {dataset_id}",
                file=sys.stderr,
            )
            return 3
        X, y = load_real_dataset(data_dir)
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
