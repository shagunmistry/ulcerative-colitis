#!/usr/bin/env python
"""Fetch a public dataset listed in ml/data/manifest.json.

Usage:
    uv run python scripts/fetch_dataset.py --dry-run <id>
    uv run python scripts/fetch_dataset.py <id>          # real download

House rules:
- Public datasets only (Kaggle / Hugging Face), via kagglehub / huggingface_hub.
- If credentials for the required hub are missing, we fail loudly (non-zero exit)
  — we never silently fake data.
- Entries with `status: "blocked"` are never fetched; use --dry-run to inspect.

Downloaded files land in ml/data/<id>/ which is gitignored.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ML_DIR / "data" / "manifest.json"


def load_manifest() -> list[dict]:
    raw = json.loads(MANIFEST_PATH.read_text())
    entries = raw.get("datasets", raw) if isinstance(raw, dict) else raw
    return list(entries)


def find_entry(entries: list[dict], entry_id: str) -> dict | None:
    return next((e for e in entries if e["id"] == entry_id), None)


def kaggle_credentials_present() -> bool:
    return bool(os.environ.get("KAGGLE_USERNAME") and os.environ.get("KAGGLE_KEY")) or Path(
        Path.home() / ".kaggle" / "kaggle.json"
    ).exists()


def hf_token_present() -> bool:
    return bool(os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_TOKEN")) or (
        Path.home() / ".cache" / "huggingface" / "token"
    ).exists()


def fetch_kaggle(entry: dict, dest: Path) -> None:
    import kagglehub

    if not kaggle_credentials_present():
        print(
            f"error: no Kaggle credentials found (set KAGGLE_USERNAME/KAGGLE_KEY or "
            f"place ~/.kaggle/kaggle.json); cannot download {entry['ref']}",
            file=sys.stderr,
        )
        raise SystemExit(3)
    path = kagglehub.dataset_download(entry["ref"])
    _copy_tree(Path(path), dest)


def fetch_hf(entry: dict, dest: Path) -> None:
    from huggingface_hub import snapshot_download

    if not hf_token_present():
        print(
            f"error: no Hugging Face token found (set HF_TOKEN or `huggingface-cli login`); "
            f"cannot download {entry['ref']}",
            file=sys.stderr,
        )
        raise SystemExit(3)
    path = snapshot_download(repo_id=entry["ref"], repo_type="dataset")
    _copy_tree(Path(path), dest)


def _copy_tree(src: Path, dest: Path) -> None:
    import shutil

    dest.mkdir(parents=True, exist_ok=True)
    for item in src.rglob("*"):
        if item.is_file():
            target = dest / item.relative_to(src)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, target)
    print(f"downloaded to {dest}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("id", help="dataset id from data/manifest.json")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="print what would be fetched and exit 0 without touching the network",
    )
    args = parser.parse_args(argv)

    entries = load_manifest()
    entry = find_entry(entries, args.id)
    if entry is None:
        known = ", ".join(e["id"] for e in entries)
        print(f"error: unknown dataset id {args.id!r}; known ids: {known}", file=sys.stderr)
        return 2

    blocked = entry.get("status") == "blocked"
    line = (
        f"{entry['id']}: {entry['name']}\n"
        f"  source: {entry['source']}  ref: {entry['ref']}\n"
        f"  licence: {entry['licence']}\n"
        f"  status: {entry.get('status', 'ok')}"
    )
    if blocked:
        print(f"{line}\n  BLOCKED — this dataset would be skipped by the trainer and is never fetched.")
        if args.dry_run:
            return 0
        print("error: refusing to fetch a blocked dataset (no verifiable licence)", file=sys.stderr)
        return 4

    print(line)
    dest = ML_DIR / "data" / entry["id"]
    print(f"  target: {dest} (gitignored)")

    if args.dry_run:
        hub = "Kaggle (kagglehub)" if entry["source"] == "kaggle" else "Hugging Face (snapshot_download)"
        creds = kaggle_credentials_present() if entry["source"] == "kaggle" else hf_token_present()
        print(f"  would download via {hub} (credentials present: {creds}) — dry-run, no network")
        return 0

    if entry["source"] == "kaggle":
        fetch_kaggle(entry, dest)
    elif entry["source"] == "hf":
        fetch_hf(entry, dest)
    else:  # pragma: no cover - manifest gate prevents this
        print(f"error: unsupported source {entry['source']!r}", file=sys.stderr)
        return 5
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
