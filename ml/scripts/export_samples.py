#!/usr/bin/env python
"""Export the lab page's sample images from HyperKvasir (hand-run, not CI).

The lab page never accepts a visitor's image. It runs the published model on a
handful of committed samples from the dataset it was trained on and shows the
result as a cohort-level illustration. This script produces those samples:

    apps/web/public/lab/samples/<id>.webp        display copy, downscaled for the web
    apps/web/public/lab/samples/<id>-32.png      the grayscale 32x32 image the model sees
    apps/web/public/lab/samples/ATTRIBUTION.md   licence and credit for each image
    apps/web/lib/lab/samples.json                the list the page renders
    apps/web/test/fixtures/lab-features.json     Python's features + probability, for parity tests

Why two copies: Pillow's resampler cannot be reproduced bit-for-bit in the
browser, so the small copy is exactly the grayscale image the trainer computed
(the same code path as `ucml/train.py`), stored as RGB gray so the browser runs
the same luma conversion the trainer ran. From that image onward the browser does
the same maths as `ucml/features.py`, and `apps/web/test/lab-samples.test.ts`
proves the two agree.

HyperKvasir is CC BY 4.0, which permits redistribution with attribution; the
attribution is written next to the images and repeated on the page.

Usage:
    uv run python scripts/export_samples.py
    uv run python scripts/export_samples.py --archive path/to/labeled-images.zip
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

ML_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = ML_DIR.parent
WEB_DIR = REPO_ROOT / "apps" / "web"
SAMPLES_DIR = WEB_DIR / "public" / "lab" / "samples"
WEB_MODEL = WEB_DIR / "lib" / "lab" / "model.json"
SAMPLES_JSON = WEB_DIR / "lib" / "lab" / "samples.json"
FIXTURE_JSON = WEB_DIR / "test" / "fixtures" / "lab-features.json"

DEFAULT_ARCHIVE = ML_DIR / "data" / "hyper-kvasir" / "hyper-kvasir-labeled-images.zip"

PIXEL_SIZE = 32
DISPLAY_MAX = 200
DISPLAY_QUALITY = 72
PRECISION = 6

CITATION = (
    "Borgli, H., Thambawita, V., Smedsrud, P.H. et al. HyperKvasir: A comprehensive "
    "multi-class image dataset for gastrointestinal abnormality classification. "
    "Sci Data 7, 83 (2020). https://doi.org/10.1038/s41597-020-00622-y"
)

# Picked by hand to show a spread of outputs, including two the model gets wrong:
# honest beats flattering. This order is the order the page shows them in.
SAMPLES = [
    {
        "id": "uc-grade-2",
        "datasetLabel": "ulcerative colitis, grade 2",
        "side": "pathological",
        "member": (
            "labeled-images/lower-gi-tract/pathological-findings/"
            "ulcerative-colitis-grade-2/8cf24faf-c690-45fd-ba30-85cb2fd85842.jpg"
        ),
    },
    {
        "id": "uc-grade-1",
        "datasetLabel": "ulcerative colitis, grade 1",
        "side": "pathological",
        "member": (
            "labeled-images/lower-gi-tract/pathological-findings/"
            "ulcerative-colitis-grade-1/1d08e05a-28de-4d61-8aee-47fec09f04c1.jpg"
        ),
    },
    {
        "id": "polyp",
        "datasetLabel": "polyp",
        "side": "pathological",
        "member": (
            "labeled-images/lower-gi-tract/pathological-findings/"
            "polyps/2bf7f8f3-5579-417a-8693-f44e86c6d81b.jpg"
        ),
    },
    {
        "id": "retroflex-1",
        "datasetLabel": "anatomical landmark: retroflex rectum",
        "side": "normal",
        "member": (
            "labeled-images/lower-gi-tract/anatomical-landmarks/"
            "retroflex-rectum/d8cc9e0f-3bc8-4304-93c5-48f3051d7bbf.jpg"
        ),
    },
    {
        "id": "retroflex-2",
        "datasetLabel": "anatomical landmark: retroflex rectum",
        "side": "normal",
        "member": (
            "labeled-images/lower-gi-tract/anatomical-landmarks/"
            "retroflex-rectum/e21d84ac-5b40-46af-a71a-24533f37e09c.jpg"
        ),
    },
    {
        "id": "ileum",
        "datasetLabel": "anatomical landmark: ileum",
        "side": "normal",
        "member": (
            "labeled-images/lower-gi-tract/anatomical-landmarks/"
            "ileum/aaf8bbb9-4e74-43b9-ac8b-3f1720022678.jpg"
        ),
    },
]


def load_weights() -> dict:
    if not WEB_MODEL.is_file():
        raise SystemExit(
            f"error: no {WEB_MODEL}. Run scripts/export_web.py first — the samples are "
            "scored with the same weights the page uses."
        )
    return json.loads(WEB_MODEL.read_text(encoding="utf-8"))


def to_gray(img) -> np.ndarray:
    """The trainer's own path: grayscale, then downscale to 32x32, scaled to [0, 1]."""
    return np.asarray(img.convert("L").resize((PIXEL_SIZE, PIXEL_SIZE)), dtype=float) / 255.0


def to_vector(gray: np.ndarray) -> np.ndarray:
    """Mirrors ucml.features.image_to_vector_arr: pixels, then row means, then row stds."""
    return np.concatenate([gray.flatten(), gray.mean(axis=1), gray.std(axis=1)])


def probability(model: dict, vector: np.ndarray) -> float:
    coefficients = np.asarray(model["coefficients"], dtype=float)
    z = float(model["intercept"]) + float(np.dot(coefficients, vector))
    return 1.0 / (1.0 + float(np.exp(-z)))


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def write_display(img, path: Path) -> None:
    display = img.convert("RGB")
    display.thumbnail((DISPLAY_MAX, DISPLAY_MAX))
    display.save(path, "WEBP", quality=DISPLAY_QUALITY, method=6)


def write_pixels(gray: np.ndarray, path: Path) -> bytes:
    """Save the 32x32 grayscale image as RGB gray, so the browser re-runs the luma step."""
    from PIL import Image

    values = np.clip(np.rint(gray * 255.0), 0, 255).astype(np.uint8)
    rgb = np.stack([values, values, values], axis=-1)
    Image.fromarray(rgb, "RGB").save(path, "PNG", optimize=True)
    return path.read_bytes()


def attribution(rows: list[tuple[str, str, str]]) -> str:
    lines = [
        "# Sample images on the model lab page",
        "",
        "These are a handful of images from **HyperKvasir**, committed so the model lab",
        "can show what the published model does without fetching anything at runtime.",
        "Each one is listed with where it came from in the published archive.",
        "",
        f"Citation: {CITATION}",
        "",
        "HyperKvasir is released under CC BY 4.0",
        "(https://creativecommons.org/licenses/by/4.0/), which permits redistribution with",
        "attribution. The authors' code repository asks for written permission for",
        "competition and commercial use; this site is educational and non-commercial.",
        "",
        "| File | Dataset category | Source in the archive |",
        "|---|---|---|",
    ]
    for name, category, member in rows:
        lines.append(f"| `{name}` | {category} | `{member}` |")
    lines += [
        "",
        "Files ending `-32.png` are the grayscale 32x32 image the model sees, stored as",
        "RGB gray; the others are display copies, downscaled for the web.",
        "",
    ]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=DEFAULT_ARCHIVE, help="labeled-images zip")
    args = parser.parse_args(argv)

    if not args.archive.is_file():
        print(
            f"error: no archive at {args.archive}. "
            "Run: uv run python scripts/fetch_dataset.py hyper-kvasir",
            file=sys.stderr,
        )
        return 2

    model = load_weights()
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    SAMPLES_JSON.parent.mkdir(parents=True, exist_ok=True)
    FIXTURE_JSON.parent.mkdir(parents=True, exist_ok=True)

    from PIL import Image

    entries: list[dict] = []
    features: dict[str, dict] = {}
    credits: list[tuple[str, str, str]] = []

    with zipfile.ZipFile(args.archive) as archive:
        for spec in SAMPLES:
            name = spec["id"]
            member = spec["member"]
            try:
                data = archive.read(member)
            except KeyError:
                print(f"error: {member} is not in {args.archive}", file=sys.stderr)
                return 2

            with Image.open(io.BytesIO(data)) as img:
                gray = to_gray(img)
                write_display(img, SAMPLES_DIR / f"{name}.webp")
                png = write_pixels(gray, SAMPLES_DIR / f"{name}-32.png")

            vec = to_vector(gray)
            p = probability(model, vec)
            digest = sha256(png)

            entries.append(
                {
                    "id": name,
                    "datasetLabel": spec["datasetLabel"],
                    "side": spec["side"],
                    "member": member,
                    "image": f"/lab/samples/{name}.webp",
                    "pixels": f"/lab/samples/{name}-32.png",
                    "pixelsSha256": digest,
                    "size": PIXEL_SIZE,
                }
            )
            features[name] = {
                "pixelsSha256": digest,
                "vector": [round(float(v), PRECISION) for v in vec],
                "probability": round(p, PRECISION),
                "percent": round(p * 100, 1),
            }
            credits.append((f"{name}.webp", spec["datasetLabel"], member))
            print(f"{name}: p={p:.4f} ({spec['datasetLabel']})")

    SAMPLES_JSON.write_text(
        json.dumps(entries, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    FIXTURE_JSON.write_text(
        json.dumps(
            {
                "generatedBy": (
                    "ml/scripts/export_samples.py (uv run python scripts/export_samples.py)"
                ),
                "note": (
                    "Python's features and probabilities for the committed lab samples. "
                    "The TS test must reproduce these from the same PNG files."
                ),
                "samples": features,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )
    (SAMPLES_DIR / "ATTRIBUTION.md").write_text(attribution(credits), encoding="utf-8")

    print(f"wrote {len(entries)} samples to {SAMPLES_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
