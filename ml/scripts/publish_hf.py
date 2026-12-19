#!/usr/bin/env python
"""Publish a baseline model + its card to the Hugging Face Hub.

Usage:
    uv run python scripts/publish_hf.py --model hyper-kvasir-baseline --dry-run
    uv run python scripts/publish_hf.py --model hyper-kvasir-baseline   # needs HF_TOKEN

House rules: dry-run performs full local validation (card + model.json + report.json)
with zero network. Real publish requires the HF_TOKEN env var; without it we exit 2
with a clear message and touch no network.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
MODELS_DIR = ML_DIR / "models"
CARDS_DIR = MODELS_DIR / "cards"
DEFAULT_REPO_OWNER = "shagunmistry"

REQUIRED_CARD_SECTIONS = ["Provenance", "Cohort", "Metrics", "Limitations", "Intended use"]


def validate_card(model_name: str) -> Path:
    card_path = CARDS_DIR / f"{model_name}.md"
    if not card_path.is_file():
        raise SystemExit(f"error: model card not found: {card_path}")
    text = card_path.read_text()
    missing = [s for s in REQUIRED_CARD_SECTIONS if s not in text]
    if missing:
        raise SystemExit(f"error: card {card_path.name} missing sections: {missing}")
    low = text.lower()
    for phrase in ["cohort-level", "not a prediction about any individual", "not clinical", "educational"]:
        if phrase not in low:
            raise SystemExit(f"error: card {card_path.name} missing mandatory limitation phrase {phrase!r}")
    return card_path


def validate_model(model_name: str) -> Path | None:
    model_path = MODELS_DIR / model_name / "model.json"
    report_path = MODELS_DIR / model_name / "report.json"
    if not report_path.is_file():
        raise SystemExit(f"error: report.json not found: {report_path} — run the trainer first")
    report = json.loads(report_path.read_text())
    for key in ("datasetId", "trainedOn", "metrics", "datasetCitation"):
        if key not in report:
            raise SystemExit(f"error: report.json missing key {key!r}")
    if not report["datasetCitation"]:
        raise SystemExit("error: report.json datasetCitation is empty")
    if not model_path.is_file():
        print(f"note: no model.json for {model_name} (fixture-only runs may skip it) — card-only publish")
        return None
    model = json.loads(model_path.read_text())
    for key in ("datasetCitation", "trainedOn"):
        if not model.get(key):
            raise SystemExit(f"error: model.json missing {key!r}")
    if model["trainedOn"] not in ("fixture", "data"):
        raise SystemExit(f"error: model.json trainedOn must be 'fixture' or 'data', got {model['trainedOn']!r}")
    return model_path


def repo_id(model_name: str) -> str:
    return f"{DEFAULT_REPO_OWNER}/ucml-{model_name}"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True, help="model name, e.g. hyper-kvasir-baseline")
    parser.add_argument("--dry-run", action="store_true", help="validate locally, no network")
    args = parser.parse_args(argv)

    card_path = validate_card(args.model)
    model_path = validate_model(args.model)

    target = repo_id(args.model)
    files = [str(card_path), str(ML_DIR / "models" / args.model / "report.json")]
    if model_path:
        files.append(str(model_path))

    if args.dry_run:
        print(f"publish dry-run: would upload to HF repo {target} (repo_type=model)")
        for f in files:
            print(f"  file: {Path(f).relative_to(ML_DIR)}")
        print("dry-run complete: card, report and model validated locally; no network was used.")
        return 0

    if not os.environ.get("HF_TOKEN"):
        print(
            "error: HF_TOKEN is not set. Real publishing requires a Hugging Face write "
            "token. Set HF_TOKEN and re-run (without --dry-run). No network was used.",
            file=sys.stderr,
        )
        return 2

    from huggingface_hub import HfApi

    api = HfApi(token=os.environ["HF_TOKEN"])
    api.create_repo(repo_id=target, repo_type="model", exist_ok=True)
    for f in files:
        api.upload_file(
            path_or_fileobj=f,
            path_in_repo=Path(f).name,
            repo_id=target,
            repo_type="model",
        )
    print(f"published {len(files)} files to {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
