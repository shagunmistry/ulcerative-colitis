"""Assemble and write the baseline report.json / model.json artifacts."""

from __future__ import annotations

import json
from pathlib import Path

LIMITATIONS = [
    "Trained on a single dataset (HyperKvasir): cohort-level results only, not a prediction about any individual.",
    "Not UC-specific: HyperKvasir is general gastrointestinal endoscopy imagery; UC severity classes are only a subset.",
    "Educational only, not clinical: this model is not a medical device and must not inform clinical decisions.",
    "Metrics are computed on a held-out split of the same cohort — no external validation.",
]


def build_report(
    *,
    dataset_id: str,
    trained_on: str,
    metrics: dict,
    feature_names: list[str],
    dataset_citation: str,
    model=None,
) -> dict:
    n_train = metrics["n"]["train"]
    report = {
        "datasetId": dataset_id,
        "trainedOn": trained_on,  # "fixture" or "data"
        "metrics": metrics,
        "nTotal": (n_train or 0) + metrics["n"]["test"],
        "featureNames": feature_names,
        "featureShape": len(feature_names),
        "datasetCitation": dataset_citation,
        "limitations": LIMITATIONS,
    }
    if model is not None:
        report["model"] = {
            "type": "logistic-regression",
            "coefficients": [float(c) for c in model.coef_[0]],
            "intercept": float(model.intercept_[0]),
        }
    return report


def write_report(report: dict, out_dir: Path | str, include_model: bool = False) -> Path:
    out_dir = Path(out_dir)
    if out_dir.suffix == ".json":  # a report file path was given
        out_dir.parent.mkdir(parents=True, exist_ok=True)
        out_dir.write_text(json.dumps(report, indent=2) + "\n")
        if include_model and "model" in report:
            model_doc = _model_doc(report)
            (out_dir.with_name("model.json")).write_text(json.dumps(model_doc, indent=2) + "\n")
        return out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / "report.json"
    path.write_text(json.dumps(report, indent=2) + "\n")
    if include_model and "model" in report:
        model_doc = _model_doc(report)
        (out_dir / "model.json").write_text(json.dumps(model_doc, indent=2) + "\n")
    return path


def _model_doc(report: dict) -> dict:
    return {
        "featureNames": report["featureNames"],
        "coefficients": report["model"]["coefficients"],
        "intercept": report["model"]["intercept"],
        "datasetCitation": report["datasetCitation"],
        "trainedOn": report["trainedOn"],
        "limitations": report["limitations"],
    }
