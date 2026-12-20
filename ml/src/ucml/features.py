"""Deliberately simple image features: grayscale, downscale, flatten, row stats."""

from __future__ import annotations

from pathlib import Path

import numpy as np


def load_grayscale(image_path: Path | str, size: int) -> np.ndarray:
    """Load an image, convert to grayscale, downscale to size x size. Returns float [0,1]."""
    from PIL import Image

    with Image.open(image_path) as img:
        gray = img.convert("L").resize((size, size))
    return np.asarray(gray, dtype=float) / 255.0


def row_summary_stats(gray: np.ndarray) -> tuple[list[float], list[float]]:
    """Per-row mean and std — a crude texture/brightness summary."""
    means = [float(m) for m in gray.mean(axis=1)]
    stds = [float(s) for s in gray.std(axis=1)]
    return means, stds


def feature_names(size: int) -> list[str]:
    names = [f"px_{i}" for i in range(size * size)]
    names += [f"rowmean_{i}" for i in range(size)]
    names += [f"rowstd_{i}" for i in range(size)]
    return names


def image_to_vector_arr(gray: np.ndarray) -> np.ndarray:
    """Pre-loaded grayscale image array -> 1-D feature vector (pixels + row mean/std)."""
    means, stds = row_summary_stats(gray)
    return np.concatenate([gray.flatten(), np.asarray(means), np.asarray(stds)])


def image_to_vector(image_path: Path | str, size: int = 32) -> tuple[np.ndarray, list[str]]:
    """Image -> 1-D feature vector: flattened pixels + per-row mean/std.

    Length: size*size + 2*size.
    """
    gray = load_grayscale(image_path, size)
    means, stds = row_summary_stats(gray)
    vec = np.concatenate([gray.flatten(), np.asarray(means), np.asarray(stds)])
    return vec, feature_names(size)
