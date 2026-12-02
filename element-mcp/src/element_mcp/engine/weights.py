"""Model resolution, local caching, and configurable GitHub Releases weight download."""

from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path

import httpx

DEFAULT_CACHE_DIR = Path.home() / ".cache" / "element-mcp"
DEFAULT_RELEASE_REPO = "bradprobert/element"
DEFAULT_MODEL_VERSION = "v0.1.0"


def get_release_repo(repo: str | None = None) -> str:
    return repo or os.environ.get("ELEMENT_MCP_RELEASE_REPO") or DEFAULT_RELEASE_REPO


def get_model_version(version: str | None = None) -> str:
    return version or os.environ.get("ELEMENT_MCP_MODEL_VERSION") or DEFAULT_MODEL_VERSION


def get_cache_dir(cache_dir: str | Path | None = None) -> Path:
    if cache_dir is not None:
        return Path(cache_dir)
    env_cache = os.environ.get("ELEMENT_MCP_CACHE_DIR")
    return Path(env_cache) if env_cache else DEFAULT_CACHE_DIR


def release_base_url(repo: str | None = None, version: str | None = None) -> str:
    resolved_repo = get_release_repo(repo).strip("/")
    resolved_ver = get_model_version(version)
    if resolved_ver == "latest":
        return f"https://github.com/{resolved_repo}/releases/latest/download"
    return f"https://github.com/{resolved_repo}/releases/download/{resolved_ver}"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _verify_sha256(onnx_path: Path, manifest: dict) -> None:
    expected = manifest.get("sha256")
    if expected:
        actual = sha256_file(onnx_path)
        if actual != expected:
            onnx_path.unlink(missing_ok=True)
            raise ValueError(f"SHA-256 mismatch for {onnx_path}: expected {expected}, got {actual}")


def _update_current_link(cache_root: Path, target_dir: Path) -> None:
    link = cache_root / "current"
    try:
        if link.is_symlink() or link.exists():
            if link.is_symlink():
                link.unlink()
            else:
                return
        link.symlink_to(target_dir)
    except OSError:
        pass


def download_release_artifact(
    manifest_url: str | None = None,
    onnx_url: str | None = None,
    version: str | None = None,
    cache_dir: Path | None = None,
    repo: str | None = None,
    onnx_filename: str | None = None,
    dest_dir: Path | None = None,
    timeout: float = 120.0,
) -> Path:
    """Download `manifest.json` + `fast_path_int8.onnx` (or `fast_path.onnx`) and verify SHA-256."""
    resolved_ver = get_model_version(version)
    cache_root = get_cache_dir(cache_dir)
    dest = Path(dest_dir) if dest_dir else (cache_root / resolved_ver)
    dest.mkdir(parents=True, exist_ok=True)
    m_path = dest / "manifest.json"

    base = release_base_url(repo=repo, version=resolved_ver)
    m_url = manifest_url or f"{base}/manifest.json"

    with httpx.Client(follow_redirects=True, timeout=timeout) as client:
        m_resp = client.get(m_url)
        m_resp.raise_for_status()
        m_path.write_bytes(m_resp.content)
        manifest = json.loads(m_path.read_text())

        o_path: Path | None = None
        if onnx_url is not None:
            fname = onnx_filename or Path(onnx_url.split("?", 1)[0]).name or "fast_path.onnx"
            o_resp = client.get(onnx_url)
            o_resp.raise_for_status()
            o_path = dest / fname
            o_path.write_bytes(o_resp.content)
        else:
            preferred = (
                ("fast_path.onnx", "fast_path_int8.onnx")
                if manifest.get("quantization") == "fp32"
                else ("fast_path_int8.onnx", "fast_path.onnx")
            )
            last_exc: Exception | None = None
            for fname in preferred:
                candidate_url = f"{base}/{fname}"
                try:
                    o_resp = client.get(candidate_url)
                    if o_resp.status_code == 404:
                        continue
                    o_resp.raise_for_status()
                    o_path = dest / fname
                    o_path.write_bytes(o_resp.content)
                    break
                except httpx.HTTPError as exc:
                    last_exc = exc
            if o_path is None:
                if last_exc is not None:
                    raise last_exc
                raise FileNotFoundError(
                    f"Neither fast_path_int8.onnx nor fast_path.onnx found in release {base}"
                )

    _verify_sha256(o_path, manifest)
    if dest_dir is None:
        _update_current_link(cache_root, dest)
    return dest


def resolve_model_dir(
    model_dir: str | Path | None = None,
    auto_download: bool | None = None,
) -> Path:
    """Resolve model artifact directory containing `manifest.json` + ONNX graph."""
    candidates: list[Path] = []
    if model_dir:
        candidates.append(Path(model_dir))
    env_dir = os.environ.get("ELEMENT_MCP_MODEL_DIR")
    if env_dir:
        candidates.append(Path(env_dir))
    # Workspace convenience fallback
    repo_artifacts = Path(__file__).resolve().parents[4] / "figma-ui-trainer" / "artifacts"
    if repo_artifacts.exists():
        for sub in sorted(repo_artifacts.iterdir(), reverse=True):
            if sub.is_dir() and (sub / "manifest.json").exists():
                candidates.append(sub)
    cache_root = get_cache_dir()
    ver_dir = cache_root / get_model_version()
    if (ver_dir / "manifest.json").exists():
        candidates.append(ver_dir)
    if (cache_root / "current" / "manifest.json").exists():
        candidates.append(cache_root / "current")

    for c in candidates:
        if (c / "manifest.json").exists():
            return c

    should_download = (
        auto_download
        if auto_download is not None
        else os.environ.get("ELEMENT_MCP_AUTO_DOWNLOAD", "1").lower() not in {"0", "false", "no", "off"}
    )
    if should_download and model_dir is None and not env_dir:
        try:
            return download_release_artifact(timeout=30.0)
        except (httpx.HTTPError, ValueError, OSError) as exc:
            raise FileNotFoundError(
                "No local element-mcp model directory found and release auto-download failed "
                f"({release_base_url()}): {exc}"
            ) from exc

    raise FileNotFoundError(
        "No element-mcp model directory found. Pass --model-dir, set ELEMENT_MCP_MODEL_DIR, "
        "run `element-mcp --download-weights`, or export a trained artifact from figma-ui-trainer."
    )
