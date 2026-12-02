"""Graph-level ONNX optimization pass using ONNX Runtime offline graph optimization."""

from __future__ import annotations

import argparse
from pathlib import Path


def optimize(onnx_path: str | Path, out_path: str | Path | None = None) -> Path:
    """Optimize ONNX graph (constant folding, op fusion) via ORT and return output path."""
    import onnxruntime as ort

    src = Path(onnx_path)
    if not src.exists():
        raise FileNotFoundError(f"ONNX file not found: {src}")
    dst = Path(out_path) if out_path else src.with_name(f"{src.stem}_opt.onnx")
    dst.parent.mkdir(parents=True, exist_ok=True)

    opts = ort.SessionOptions()
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_EXTENDED
    opts.optimized_model_filepath = str(dst)
    ort.InferenceSession(str(src), sess_options=opts, providers=["CPUExecutionProvider"])
    return dst


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--onnx", type=Path, required=True)
    ap.add_argument("--out", type=Path)
    a = ap.parse_args()
    print(optimize(a.onnx, a.out))


if __name__ == "__main__":
    main()
