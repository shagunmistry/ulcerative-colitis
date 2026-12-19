"""Smoke test: the ucml package imports and reports its version."""

import ucml


def test_ucml_version() -> None:
    assert isinstance(ucml.__version__, str)
    assert ucml.__version__ == "0.1.0"
