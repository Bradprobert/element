"""Shared class taxonomy + source-label -> taxonomy mappings."""

from __future__ import annotations

import re
from functools import lru_cache
from pathlib import Path

import yaml

_HERE = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def load_labels(path: str | None = None) -> tuple[str, ...]:
    """Ordered class names; list index == class id (matches manifest labelMap)."""
    p = Path(path) if path else _HERE / "labels.yaml"
    names = yaml.safe_load(p.read_text())
    if not isinstance(names, list) or len(set(names)) != len(names):
        raise ValueError(f"{p}: expected a list of unique class names")
    return tuple(names)


def class_id(name: str) -> int:
    return load_labels().index(name)


class LabelMapper:
    """Maps raw source labels to taxonomy classes via an exact table plus ordered regexes.

    Mapping file schema (YAML):
        exact: {"Raw Label": class_name | null}   # null => explicitly dropped
        patterns: [{match: "<regex, case-insens>", to: class_name | null}, ...]  # first hit wins
    Unmapped labels return None; callers count them (never silently defaulted).
    """

    def __init__(self, path: Path):
        spec = yaml.safe_load(Path(path).read_text()) or {}
        self.exact: dict[str, str | None] = spec.get("exact", {}) or {}
        self.patterns = [
            (re.compile(p["match"], re.IGNORECASE), p.get("to")) for p in spec.get("patterns", []) or []
        ]
        valid = set(load_labels())
        targets = [v for v in self.exact.values() if v] + [t for _, t in self.patterns if t]
        bad = sorted({t for t in targets if t not in valid})
        if bad:
            raise ValueError(f"{path}: unknown target classes {bad}")

    def map(self, raw: str) -> tuple[str | None, bool]:
        """Return (class_or_None, recognized). recognized=False => label not in the table."""
        if raw in self.exact:
            return self.exact[raw], True
        for rx, to in self.patterns:
            if rx.search(raw):
                return to, True
        return None, False


def load_mapper(name: str, mappings_dir: Path | None = None) -> LabelMapper:
    return LabelMapper((mappings_dir or _HERE / "mappings") / f"{name}.yaml")
