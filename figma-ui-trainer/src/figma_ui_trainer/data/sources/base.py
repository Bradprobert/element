"""Abstract DataSource interface."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Iterator

from ..schema import Sample


class DataSource(ABC):
    """Yields Samples with *raw* labels; taxonomy mapping is `map_label` (applied at build time)."""

    name: str

    @abstractmethod
    def iter_samples(self) -> Iterator[Sample]:
        """Yield Sample objects (raw_label set, class_name None)."""

    @abstractmethod
    def map_label(self, raw_label: str) -> tuple[str | None, bool]:
        """Return (taxonomy class or None if dropped, recognized-in-table flag)."""
