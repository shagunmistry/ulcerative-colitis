"""Metrics computed on a held-out evaluation split."""

from __future__ import annotations

import numpy as np
from sklearn.metrics import accuracy_score, brier_score_loss, roc_auc_score


def compute_metrics(y_true: np.ndarray, y_proba: np.ndarray) -> dict:
    """ROC-AUC, accuracy and Brier score from predicted probabilities."""
    y_pred = (y_proba >= 0.5).astype(int)
    return {
        "rocAuc": float(roc_auc_score(y_true, y_proba)),
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "brier": float(brier_score_loss(y_true, y_proba)),
        "n": {"train": None, "test": len(y_true)},
    }
