"""TDD tests for the web export bridge (fixtures only, no network, no trained artifact)."""

from __future__ import annotations

import hashlib
import json
import subprocess
import sys
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
SCRIPT = ML_DIR / "scripts" / "export_web.py"

CITATION = (
    "Borgli et al. HyperKvasir, Sci Data 7, 83 (2020). https://doi.org/10.1038/s41597-020-00622-y"
)


def write_fixtures(tmp_path: Path, n_features: int = 3) -> tuple[Path, Path]:
    model = {
        "featureNames": [f"px_{i}" for i in range(n_features)],
        "coefficients": [0.1234567891 + i for i in range(n_features)],
        "intercept": 1.7453068357078172,
        "datasetCitation": CITATION,
        "trainedOn": "data",
        "limitations": ["Cohort-level only.", "Not a medical device."],
    }
    report = {
        "datasetId": "hyper-kvasir",
        "trainedOn": "data",
        "metrics": {
            "rocAuc": 0.9534834704663583,
            "accuracy": 0.8898467432950191,
            "brier": 0.081756144730842,
            "n": {"train": 4175, "test": 1044},
        },
        "nTotal": 5219,
    }
    model_path = tmp_path / "model.json"
    report_path = tmp_path / "report.json"
    model_path.write_text(json.dumps(model, indent=2) + "\n")
    report_path.write_text(json.dumps(report, indent=2) + "\n")
    return model_path, report_path


def run_export(model: Path, report: Path, out: Path) -> subprocess.CompletedProcess:
    return subprocess.run(
        [
            sys.executable,
            str(SCRIPT),
            f"--model={model}",
            f"--report={report}",
            f"--out={out}",
        ],
        check=False,
        capture_output=True,
        text=True,
        cwd=ML_DIR,
    )


def export(tmp_path: Path, n_features: int = 3) -> tuple[dict, Path]:
    model, report = write_fixtures(tmp_path, n_features)
    out = tmp_path / "web" / "model.json"
    proc = run_export(model, report, out)
    assert proc.returncode == 0, proc.stderr
    return json.loads(out.read_text()), out


def test_writes_the_shape_the_web_page_reads(tmp_path):
    payload, _ = export(tmp_path)
    assert list(payload) == [
        "featureNames",
        "coefficients",
        "intercept",
        "datasetCitation",
        "trainedOn",
        "limitations",
        "sourceArtifactHash",
        "metrics",
    ]
    assert payload["featureNames"] == ["px_0", "px_1", "px_2"]
    assert payload["datasetCitation"] == CITATION
    assert payload["trainedOn"] == "data"
    assert payload["limitations"] == ["Cohort-level only.", "Not a medical device."]


def test_rounds_every_weight_to_six_decimals(tmp_path):
    payload, _ = export(tmp_path)
    assert payload["coefficients"] == [0.123457, 1.123457, 2.123457]
    assert payload["intercept"] == 1.745307


def test_carries_the_published_cohort_metrics(tmp_path):
    payload, _ = export(tmp_path)
    assert payload["metrics"] == {
        "rocAuc": 0.953483,
        "accuracy": 0.889847,
        "brier": 0.081756,
        "n": {"train": 4175, "test": 1044},
    }


def test_hashes_the_artifact_it_read(tmp_path):
    model, report = write_fixtures(tmp_path)
    out = tmp_path / "model-web.json"
    assert run_export(model, report, out).returncode == 0
    payload = json.loads(out.read_text())
    assert payload["sourceArtifactHash"] == hashlib.sha256(model.read_bytes()).hexdigest()
    assert len(payload["sourceArtifactHash"]) == 64


def test_is_deterministic(tmp_path):
    model, report = write_fixtures(tmp_path)
    first = tmp_path / "first.json"
    second = tmp_path / "second.json"
    assert run_export(model, report, first).returncode == 0
    assert run_export(model, report, second).returncode == 0
    assert first.read_bytes() == second.read_bytes()


def test_refuses_a_missing_artifact(tmp_path):
    model, report = write_fixtures(tmp_path)
    proc = run_export(tmp_path / "absent.json", report, tmp_path / "out.json")
    assert proc.returncode == 2
    assert "no model at" in proc.stderr
    assert not (tmp_path / "out.json").exists()
    assert model.exists()


def test_refuses_mismatched_lengths(tmp_path):
    model_path, report = write_fixtures(tmp_path)
    model = json.loads(model_path.read_text())
    model["coefficients"] = model["coefficients"][:2]
    model_path.write_text(json.dumps(model))
    proc = run_export(model_path, report, tmp_path / "out.json")
    assert proc.returncode != 0
    assert "differ in length" in proc.stderr


def test_refuses_a_model_without_limitations(tmp_path):
    model_path, report = write_fixtures(tmp_path)
    model = json.loads(model_path.read_text())
    model["limitations"] = []
    model_path.write_text(json.dumps(model))
    proc = run_export(model_path, report, tmp_path / "out.json")
    assert proc.returncode != 0
    assert "limitations" in proc.stderr


def test_refuses_a_report_without_metrics(tmp_path):
    model_path, report_path = write_fixtures(tmp_path)
    report = json.loads(report_path.read_text())
    del report["metrics"]["rocAuc"]
    report_path.write_text(json.dumps(report))
    proc = run_export(model_path, report_path, tmp_path / "out.json")
    assert proc.returncode != 0
    assert "rocAuc" in proc.stderr
