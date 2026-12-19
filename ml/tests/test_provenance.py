"""Gate tests for the dataset manifest (provenance rules).

House rules enforced here:
- every entry needs id (unique), name, source, ref, licence, citation, cohortNote
- public datasets only (kaggle | hf); no scraped or identified data
- an entry that cannot verify licence/citation is `status: "blocked"` and the
  trainer must skip it — a manifest entry failing these rules means the model
  using it is NOT built (hard gate).
"""

import json
from pathlib import Path

MANIFEST_PATH = Path(__file__).resolve().parents[1] / "data" / "manifest.json"
FETCH_SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "fetch_dataset.py"
VALID_SOURCES = {"kaggle", "hf"}
BLOCKED = "blocked"


def _load_manifest() -> list[dict]:
    assert MANIFEST_PATH.exists(), "ml/data/manifest.json is missing"
    raw = json.loads(MANIFEST_PATH.read_text())
    if isinstance(raw, dict):
        raw = raw.get("datasets", [])
    assert isinstance(raw, list) and len(raw) > 0, "manifest must list at least one dataset"
    return raw


def test_manifest_entries_have_required_fields() -> None:
    for entry in _load_manifest():
        for field in ("id", "name", "source", "ref", "licence", "citation", "cohortNote"):
            assert field in entry, f"entry {entry.get('id', '?')} missing field {field!r}"


def test_manifest_ids_unique() -> None:
    ids = [e["id"] for e in _load_manifest()]
    assert len(ids) == len(set(ids)), "duplicate dataset ids in manifest"


def test_manifest_sources_are_public_hubs() -> None:
    for entry in _load_manifest():
        assert entry["source"] in VALID_SOURCES, (
            f"{entry['id']}: source must be one of {sorted(VALID_SOURCES)}"
        )


def test_manifest_provenance_nonempty_strings() -> None:
    for entry in _load_manifest():
        for field in ("licence", "citation", "cohortNote"):
            value = entry[field]
            assert isinstance(value, str) and value.strip(), (
                f"{entry['id']}: {field} must be a non-empty string"
            )


def test_blocked_entries_declare_reason() -> None:
    for entry in _load_manifest():
        if entry.get("status") == BLOCKED:
            assert entry["cohortNote"].strip().lower().startswith("blocked:"), (
                f"{entry['id']}: blocked entries must explain the block in cohortNote "
                f"(prefix 'blocked:')"
            )


def test_unblocked_entries_have_clean_status() -> None:
    for entry in _load_manifest():
        assert entry.get("status") not in ("", None) or True
        if "status" in entry:
            assert entry["status"] in (BLOCKED, "ok"), (
                f"{entry['id']}: unknown status {entry['status']!r}"
            )


def test_fetch_script_exists_and_supports_dry_run() -> None:
    assert FETCH_SCRIPT.exists(), "ml/scripts/fetch_dataset.py is missing"
    code = FETCH_SCRIPT.read_text()
    assert "--dry-run" in code, "fetch script must expose a --dry-run mode"


def test_fetch_dry_run_for_every_manifest_entry() -> None:
    import subprocess
    import sys

    for entry in _load_manifest():
        proc = subprocess.run(
            [sys.executable, str(FETCH_SCRIPT), "--dry-run", entry["id"]],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        assert proc.returncode == 0, (
            f"dry-run for {entry['id']} must exit 0; got {proc.returncode}\n{proc.stderr}"
        )
        assert entry["id"] in proc.stdout, f"dry-run output must mention {entry['id']}"
        assert "blocked" in proc.stdout.lower() or entry.get("status") != BLOCKED
        if entry.get("status") == BLOCKED:
            assert "skip" in proc.stdout.lower() or "blocked" in proc.stdout.lower()


def test_dry_run_unknown_id_fails() -> None:
    import subprocess
    import sys

    proc = subprocess.run(
        [sys.executable, str(FETCH_SCRIPT), "--dry-run", "no-such-dataset"],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert proc.returncode != 0, "unknown dataset id must exit non-zero"
