"""TDD tests for the baseline train pipeline (fixture / dry-run mode)."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest

ML_DIR = Path(__file__).resolve().parents[1]


def run_fixture_train(tmp_path: Path, seed: int = 42, extra: list[str] | None = None) -> dict:
    out = tmp_path / "report.json"
    cmd = [
        sys.executable,
        str(ML_DIR / "src" / "ucml" / "train.py"),
        "--fixture",
        f"--seed={seed}",
        f"--out={out}",
    ]
    if extra:
        cmd += extra
    proc = subprocess.run(cmd, check=False, capture_output=True, text=True, cwd=ML_DIR)
    assert proc.returncode == 0, f"train failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
    return json.loads(out.read_text())


def test_fixture_report_required_keys(tmp_path):
    report = run_fixture_train(tmp_path)
    assert report["datasetId"] == "hyper-kvasir"
    assert report["trainedOn"] == "fixture"
    metrics = report["metrics"]
    assert 0.0 <= metrics["rocAuc"] <= 1.0
    assert 0.0 <= metrics["accuracy"] <= 1.0
    assert isinstance(metrics["n"], dict)
    assert metrics["n"]["train"] > 0
    assert metrics["n"]["test"] > 0
    assert metrics["n"]["train"] + metrics["n"]["test"] == report["nTotal"]
    assert isinstance(report["datasetCitation"], str) and report["datasetCitation"]
    assert report["featureNames"], "featureNames must be non-empty"
    assert report["featureShape"] == len(report["featureNames"])
    assert isinstance(report["limitations"], list) and report["limitations"]


def test_fixture_report_is_deterministic(tmp_path):
    a = run_fixture_train(tmp_path / "a", seed=7)
    b = run_fixture_train(tmp_path / "b", seed=7)
    assert a == b, "same seed must produce an identical report"

def test_fixture_seed_changes_data(tmp_path):
    a = run_fixture_train(tmp_path / "a", seed=7)
    b = run_fixture_train(tmp_path / "b", seed=8)
    assert a["metrics"] != b["metrics"] or a["nTotal"] != b["nTotal"]


def test_evaluation_is_on_held_out_split(tmp_path):
    """Metrics must come from the test split, not the training data."""
    from ucml import train as train_mod

    X, y = train_mod.make_fixture_data(seed=42, n=200)
    split = train_mod.stratified_split(X, y, seed=42)
    assert split["X_train"].shape[0] + split["X_test"].shape[0] == len(y)
    # 80/20
    assert abs(split["X_test"].shape[0] / len(y) - 0.2) < 0.05
    # stratified: both classes in both splits
    assert set(np.unique(split["y_train"])) == {0, 1}
    assert set(np.unique(split["y_test"])) == {0, 1}
    # train and test rows must not overlap
    train_rows = {tuple(r) for r in split["X_train"]}
    test_rows = {tuple(r) for r in split["X_test"]}
    assert not (train_rows & test_rows)


def test_fixture_data_is_seeded_synthetic():
    from ucml import train as train_mod

    X1, y1 = train_mod.make_fixture_data(seed=123, n=50)
    X2, y2 = train_mod.make_fixture_data(seed=123, n=50)
    assert np.array_equal(X1, X2)
    assert np.array_equal(y1, y2)
    assert set(np.unique(y1)) == {0, 1}


def test_metrics_computed_on_real_predictions():
    from ucml.evaluate import compute_metrics

    y_true = np.array([0, 0, 1, 1, 0, 1])
    proba = np.array([0.2, 0.1, 0.9, 0.8, 0.4, 0.7])
    m = compute_metrics(y_true, proba)
    assert 0.0 <= m["rocAuc"] <= 1.0
    assert 0.0 <= m["accuracy"] <= 1.0
    assert 0.0 <= m["brier"] <= 1.0
    assert m["n"]["test"] == 6


def test_features_image_to_vector(tmp_path):
    from PIL import Image

    from ucml.features import image_to_vector

    img_path = tmp_path / "img.png"
    Image.new("RGB", (100, 60), (200, 10, 10)).save(img_path)
    vec, names = image_to_vector(img_path, size=8)
    assert vec.shape[0] == len(names)
    assert vec.shape[0] == 8 * 8 + 8 + 8  # pixels + row means + row stds
    assert all(isinstance(n, str) for n in names)
    # deterministic
    vec2, _ = image_to_vector(img_path, size=8)
    assert np.array_equal(vec, vec2)


def test_features_summary_stats():
    from ucml.features import row_summary_stats

    img = np.arange(16, dtype=float).reshape(4, 4)
    means, stds = row_summary_stats(img)
    assert len(means) == 4 and len(stds) == 4
    assert means[0] == pytest.approx(1.5)


def test_load_real_dataset_from_zip(tmp_path):
    """Real-mode loading must work streaming from a zip archive without extraction."""
    import io
    import zipfile

    from PIL import Image

    from ucml.train import FEATURE_SIZE, load_real_dataset

    archive = tmp_path / "a.zip"
    with zipfile.ZipFile(archive, "w") as zf:
        for name in [
            "x/hyper-kvasir/labeled-images/lower-gi-tract/anatomical-landmarks/cecum/n1.jpg",
            "x/hyper-kvasir/labeled-images/lower-gi-tract/quality-of-mucosal-views/bbps-0-1/q1.jpg",
            "x/hyper-kvasir/labeled-images/lower-gi-tract/pathological-findings/polyps/p1.jpg",
            "x/hyper-kvasir/labeled-images/lower-gi-tract/therapeutic-interventions/dyed-lifted-polyps/t1.jpg",  # skipped
            "x/hyper-kvasir/labeled-images/upper-gi-tract/pathological-findings/esophagitis-a/u1.jpg",  # skipped
            "x/hyper-kvasir/labeled-images/lower-gi-tract/other/landmarks/l1.jpg",  # skipped
        ]:
            buf = io.BytesIO()
            Image.new("RGB", (40, 40), (10, 200, 10)).save(buf, format="JPEG")
            zf.writestr(name, buf.getvalue())
    X, y = load_real_dataset(None, archive)
    assert X.shape == (3, FEATURE_SIZE * FEATURE_SIZE + 2 * FEATURE_SIZE)
    assert sorted(y.tolist()) == [0, 0, 1]


def test_train_writes_model_json(tmp_path):
    run_fixture_train(tmp_path, extra=["--with-model"])
    model = json.loads((tmp_path / "model.json").read_text())
    assert model["datasetCitation"]
    assert model["trainedOn"] == "fixture"
    assert "coefficients" in model and "intercept" in model
    assert model["featureNames"]
