"""TDD tests for the model card template and the HF publish script (dry-run only)."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
CARDS_DIR = ML_DIR / "models" / "cards"

REQUIRED_SECTIONS = [
    "Provenance",
    "Cohort",
    "Metrics",
    "Limitations",
    "Intended use",
]
REQUIRED_LIMITATION_PHRASES = [
    "cohort-level",
    "not UC-specific",
    "not a prediction about any individual",
    "educational",
    "not clinical",
    "single dataset",
]


def card_text() -> str:
    return (CARDS_DIR / "hyper-kvasir-baseline.md").read_text()


def template_text() -> str:
    return (CARDS_DIR / "_template.md").read_text()


def test_template_has_required_sections():
    text = template_text()
    for section in REQUIRED_SECTIONS:
        assert section in text, f"template missing section {section!r}"


def test_card_has_required_sections():
    text = card_text()
    for section in REQUIRED_SECTIONS:
        assert section in text, f"card missing section {section!r}"


def test_card_has_mandatory_limitations():
    text = card_text().lower()
    for phrase in REQUIRED_LIMITATION_PHRASES:
        assert phrase.lower() in text, f"card missing limitation phrase {phrase!r}"


def test_card_states_trained_on_fixture_or_data():
    text = card_text()
    assert "fixture" in text.lower() or "real data" in text.lower()


def run_publish(dry_run: bool = True) -> subprocess.CompletedProcess:
    cmd = [
        sys.executable,
        str(ML_DIR / "scripts" / "publish_hf.py"),
        "--model",
        "hyper-kvasir-baseline",
    ]
    if dry_run:
        cmd.append("--dry-run")
    return subprocess.run(cmd, check=False, capture_output=True, text=True, cwd=ML_DIR)


def test_publish_dry_run_validates_without_network(tmp_path):
    proc = run_publish(dry_run=True)
    assert proc.returncode == 0, proc.stderr
    assert "shagunmistry/ucml-hyper-kvasir-baseline" in proc.stdout
    assert "dry-run" in proc.stdout.lower()


def test_publish_fails_cleanly_without_token(monkeypatch, tmp_path):
    monkeypatch.delenv("HF_TOKEN", raising=False)
    monkeypatch.delenv("HUGGING_FACE_TOKEN", raising=False)
    proc = run_publish(dry_run=False)
    assert proc.returncode == 2
    assert "HF_TOKEN" in (proc.stdout + proc.stderr)


def test_model_json_schema():
    model_path = ML_DIR / "models" / "hyper-kvasir-baseline" / "model.json"
    if not model_path.exists():
        import pytest

        pytest.skip("model.json not produced yet (fixture-only training may skip it)")
    model = json.loads(model_path.read_text())
    assert model["datasetCitation"]
    assert model["trainedOn"] in ("fixture", "data")
    if "featureNames" in model:
        assert model["featureNames"]
    if "coefficients" in model:
        assert isinstance(model["coefficients"], list)


def test_report_matches_card_training_claim():
    report_path = ML_DIR / "models" / "hyper-kvasir-baseline" / "report.json"
    if not report_path.exists():
        import pytest

        pytest.skip("report.json not produced yet")
    report = json.loads(report_path.read_text())
    text = card_text().lower()
    if report["trainedOn"] == "fixture":
        assert "fixture" in text
    else:
        assert "real data" in text
