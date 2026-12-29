#!/usr/bin/env python
"""Export a trained model for the web app — the only bridge between Python and TS.

Reads the artifact a training run left in `models/<name>/` (gitignored) and writes
the committed file the site imports:

    apps/web/lib/lab/model.json

The browser never talks to Python: this JSON is the whole hand-off. It is written
by hand, not by CI, because the trained artifact is not in git. Output is
deterministic — the same inputs always produce byte-identical bytes — and values
are rounded to six decimals so a re-run never shows a spurious diff.

Usage:
    uv run python scripts/export_web.py
    uv run python scripts/export_web.py --model PATH --report PATH --out PATH

The model's features are per-image (32x32 grayscale pixels plus per-row mean and
std), so there are no standardisation vectors to ship: the raw coefficients *are*
the model, exported as they are.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = ML_DIR.parent
DEFAULT_MODEL = ML_DIR / "models" / "hyper-kvasir-baseline" / "model.json"
DEFAULT_REPORT = ML_DIR / "models" / "hyper-kvasir-baseline" / "report.json"
DEFAULT_OUT = REPO_ROOT / "apps" / "web" / "lib" / "lab" / "model.json"

PRECISION = 6

REQUIRED_MODEL_KEYS = (
    "featureNames",
    "coefficients",
    "intercept",
    "datasetCitation",
    "trainedOn",
    "limitations",
)
REQUIRED_METRICS = ("rocAuc", "accuracy", "brier")


def round_floats(values: list[float], precision: int = PRECISION) -> list[float]:
    return [round(float(v), precision) for v in values]


def artifact_hash(path: Path) -> str:
    """sha256 of the exact bytes read, so the web file can be traced to its source."""
    return hashlib.sha256(path.read_bytes()).hexdigest()


def metrics_from_report(report: dict) -> dict:
    metrics = report.get("metrics") or {}
    missing = [key for key in REQUIRED_METRICS if key not in metrics]
    if missing:
        raise SystemExit(f"error: report is missing metrics: {', '.join(missing)}")
    n = metrics.get("n") or {}
    for key in ("train", "test"):
        if key not in n:
            raise SystemExit(f"error: report metrics are missing n.{key}")
    return {
        "rocAuc": round(float(metrics["rocAuc"]), PRECISION),
        "accuracy": round(float(metrics["accuracy"]), PRECISION),
        "brier": round(float(metrics["brier"]), PRECISION),
        "n": {"train": int(n["train"]), "test": int(n["test"])},
    }


def build_payload(model: dict, report: dict, model_path: Path) -> dict:
    """The committed shape: weights, provenance and the published cohort metrics."""
    missing = [key for key in REQUIRED_MODEL_KEYS if key not in model]
    if missing:
        raise SystemExit(f"error: model is missing keys: {', '.join(missing)}")

    names = list(model["featureNames"])
    coefficients = list(model["coefficients"])
    if len(names) != len(coefficients):
        raise SystemExit(
            "error: featureNames and coefficients differ in length "
            f"({len(names)} vs {len(coefficients)})"
        )
    if not names:
        raise SystemExit("error: model has no features")
    if not str(model["datasetCitation"]).strip():
        raise SystemExit("error: model has an empty datasetCitation")
    if not model["limitations"]:
        raise SystemExit("error: model has no limitations to show")

    return {
        "featureNames": [str(name) for name in names],
        "coefficients": round_floats(coefficients),
        "intercept": round(float(model["intercept"]), PRECISION),
        "datasetCitation": str(model["datasetCitation"]),
        "trainedOn": str(model["trainedOn"]),
        "limitations": [str(line) for line in model["limitations"]],
        "sourceArtifactHash": artifact_hash(model_path),
        "metrics": metrics_from_report(report),
    }


def write_json(payload: dict, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    out_path.write_text(text, encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="trained model.json")
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT, help="training report.json")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="web JSON to write")
    args = parser.parse_args(argv)

    for path, label in ((args.model, "model"), (args.report, "report")):
        if not path.is_file():
            print(
                f"error: no {label} at {path}. Train first, for example:\n"
                "  uv run python src/ucml/train.py --dataset hyper-kvasir "
                "--archive data/hyper-kvasir/hyper-kvasir-labeled-images.zip --with-model",
                file=sys.stderr,
            )
            return 2

    model = json.loads(args.model.read_text(encoding="utf-8"))
    report = json.loads(args.report.read_text(encoding="utf-8"))

    payload = build_payload(model, report, args.model)
    write_json(payload, args.out)

    n = payload["metrics"]["n"]
    print(
        f"exported {len(payload['featureNames'])} features "
        f"(rocAuc={payload['metrics']['rocAuc']:.3f}, "
        f"n={n['train'] + n['test']}) to {args.out}"
    )
    print(f"source artifact sha256 {payload['sourceArtifactHash']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
