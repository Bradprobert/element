from .base import DataSource
from .figma_source import FigmaPluginSource, FigmaRestSource
from .oss_dom_source import OpenSourceDomSource

SOURCES = {
    "figma_rest": FigmaRestSource,
    "figma_plugin": FigmaPluginSource,
    "oss_dom": OpenSourceDomSource,
}

__all__ = [
    "DataSource",
    "FigmaRestSource",
    "FigmaPluginSource",
    "OpenSourceDomSource",
    "SOURCES",
]
