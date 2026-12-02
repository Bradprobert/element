<div align="center">

# element

### Sub-10ms, Zero-Token Local UI Vision for Mobile Agents

*Clean-room **Apache-2.0** detector (`YOLOv8n · 384×640 ONNX`) + Python `stdio` MCP server — trained purely on open-source UI libraries & Figma.*

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-10b981?style=for-the-badge)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3b82f6?style=for-the-badge&logo=python&logoColor=white)](element-mcp/pyproject.toml)
[![MCP stdio](https://img.shields.io/badge/MCP-stdio%20server-8b5cf6?style=for-the-badge)](element-mcp/src/element_mcp/server.py)
[![Release v0.1.0](https://img.shields.io/github/v/release/Bradprobert/element?style=for-the-badge&color=06b6d4)](https://github.com/Bradprobert/element/releases/tag/v0.1.0)
[![CI](https://img.shields.io/github/actions/workflow/status/Bradprobert/element/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/Bradprobert/element/actions/workflows/ci.yml)
[![CPU Latency](https://img.shields.io/badge/CPU%20p50-7.4%20ms-22d3ee?style=for-the-badge)](#measured-v010-benchmarks)
[![Model Size](https://img.shields.io/badge/INT8%20ONNX-5.8%20MB-6366f1?style=for-the-badge)](#measured-v010-benchmarks)

<br />

[Quickstart](#quickstart) • [MCP Tools](#mcp-tools) • [Benchmarks](#measured-v010-benchmarks) • [14-System Data Factory](#14-clean-room-design-systems--data-factory) • [Training](#training-apple-silicon-mps--modal-a10g) • [Watch Demo Video (`v0.1.0`)](https://github.com/Bradprobert/element/releases/download/v0.1.0/element_demo.mp4)

<br />

<img src="docs/assets/hero.jpg" alt="element 3D spatial UI detection layers over mobile screen" width="100%" />

</div>

---

## Why `element`?

Mobile automation agents typically send full screenshots to multimodal cloud VLMs on every step — paying ~2 seconds of latency and thousands of vision tokens per turn just to locate tap coordinates.

`element` replaces screenshot VLM grounding with a **`5.8 MB` INT8 ONNX model** running locally inside an open-source Python `stdio` MCP server (`element-mcp`). No PyTorch at runtime, no ADB coupling, zero cloud vision API cost.

| Metric | Cloud Multimodal VLM Prompt | `element-mcp` (`fast_path_int8.onnx`) | Impact |
| :--- | :--- | :--- | :--- |
| **Inference Latency** | ~1,800 – 2,400 ms (network + VLM) | **`7.4 ms`** CPU model (`27.0 ms` e2e PNG) | **~75× – 250× faster** |
| **Prompt Payload Size** | `1,545` resized – `3,456` native tok/turn | **`215` tok/turn** (`compact` coordinates) | **-86.1% tokens** |
| **Runtime Memory / Footprint** | Remote API | **`5.8 MB`** INT8 ONNX (`12.0 MB` FP32) | Runs offline |
| **Per-Screen API Cost** | \$0.002 – \$0.01+ / turn | **`$0.00`** | Zero marginal cost |
| **Data Provenance** | Mixed / opaque | **100% Apache-2.0 / MIT** (zero legacy scraped datasets) | Clean-room commercial-safe |

---

## Zero-Shot Unseen Design System Preview

Live `element-mcp` detection running `fast_path_int8.onnx` on a **held-out OOD** Android screen (`Neubrutal Pop · Light` — excluded completely from training), returning all **61 elements across 13 UI classes**:

<div align="center">
  <img src="docs/assets/live_mcp_ood.jpg" alt="Live element-mcp detection on unseen held-out Neubrutal Pop mobile screen" width="100%" />
</div>

Example compact output returned by `find_interactable_elements`:

```text
# 61 elements (android, 31.01ms, CoreMLExecutionProvider)
[0] card @(394,986) 711x227 0.98
[1] list_item @(394,709) 707x101 0.98
[2] card @(393,1485) 734x469 0.98
[3] dropdown @(393,1425) 664x73 0.98
[4] button @(483,1688) 432x68 0.97
[5] text_input @(305,309) 539x73 0.97
```

---

## Quickstart

### 1. Drop into any MCP Client (`uvx`)

`element-mcp` automatically downloads and SHA-256 verifies [`fast_path_int8.onnx`](https://github.com/Bradprobert/element/releases/download/v0.1.0/fast_path_int8.onnx) and [`manifest.json`](https://github.com/Bradprobert/element/releases/download/v0.1.0/manifest.json) from GitHub Releases on first launch into `~/.cache/element-mcp/`.

```json
{
  "mcpServers": {
    "element": {
      "command": "uvx",
      "args": ["element-mcp"]
    }
  }
}
```

### 2. Run Locally from Source

```bash
cd element-mcp
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .

# Auto-download v0.1.0 INT8 weights from GitHub Releases (optional pre-fetch)
element-mcp --download-weights

# Or point at locally exported weights and start the stdio server
element-mcp --model-dir ../figma-ui-trainer/artifacts/v0.1.0
```

> [!TIP]
> You can override the weights repository or cache path anytime via `ELEMENT_MCP_RELEASE_REPO`, `ELEMENT_MCP_MODEL_VERSION`, `ELEMENT_MCP_MODEL_DIR`, or `ELEMENT_MCP_CACHE_DIR`.

---

## MCP Tools

Implemented in [`element-mcp/src/element_mcp/server.py`](element-mcp/src/element_mcp/server.py) over standard `stdio` transport:

| Tool | Inputs | Outputs |
| :--- | :--- | :--- |
| **`find_interactable_elements`** | `image_path` / `image_base64`, optional `device_width`, `device_height`, `platform` (`android`/`ios`), `scale_factor`, `min_confidence`, `merge`, `output_format` (`compact`/`tap_only`/`json`) | Device-scaled bounding boxes, tap center `@(x,y)`, confidence, and latency stats |
| **`get_model_info`** | — | Active ONNX filename, `manifest.json` contract, and ONNX Runtime Execution Providers (`CoreML`, `CUDA`, `DirectML`, `CPU`) |
| **`render_wireframe_svg`** | `image_path` / `image_base64`, `min_confidence` | Annotated color-coded SVG overlay of detected UI elements for visual debugging |

---

## Measured `v0.1.0` Benchmarks

Measured on **Apple M5 Pro** after training `YOLOv8n` (`3.01M` params, `384×640` portrait static ONNX) for 80 epochs on **6,356** augmented training images (`631` val, `191` calibration, **0 QA errors**):

| Artifact | Size | Precision Strategy | Val mAP@50 (`631` imgs) | Unseen OOD mAP@50 (`300` imgs) | CPU Model p50 | CPU e2e PNG (`1080×2400`) | CoreML Model p50 |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| [`fast_path_int8.onnx`](https://github.com/Bradprobert/element/releases/download/v0.1.0/fast_path_int8.onnx) | **5.8 MB** | QDQ INT8 backbone/neck · FP32 `/model.22/` decode head | **1.000** (`android: 1.0`, `ios: 1.0`) | **0.891** (`neubrutal: 1.0`, `antd-real: 0.664`) | **7.4 ms** | **27.0 ms** (~37 FPS) | 20.8 ms |
| [`fast_path.onnx`](https://github.com/Bradprobert/element/releases/download/v0.1.0/fast_path.onnx) | **12.0 MB** | ORT extended-optimized FP32 | **1.000** (`android: 1.0`, `ios: 1.0`) | **0.896** (`neubrutal: 1.0`, `antd-real: 0.687`) | **7.5 ms** | **27.4 ms** (~37 FPS) | **13.5 ms** |

<details>
<summary><strong>Why keeping <code>/model.22/</code> in FP32 matters for YOLOv8 INT8</strong></summary>

Naive `MinMax` static quantization of YOLOv8's `/model.22/` DFL/box-decoding head collapsed ONNX mAP@50 to `0.000`. Running `quant_pre_process` and excluding `/model.22/` nodes while quantizing backbone & neck `Conv`/`MatMul` layers (`op_types_to_quantize=["Conv", "MatMul"]`) shrinks the artifact to **5.8 MB** with **0.000 validation mAP drop** and **0.004 OOD mAP difference** vs FP32 ([`quantize_int8.py`](figma-ui-trainer/src/figma_ui_trainer/export/quantize_int8.py)).

</details>

---

## 14 Clean-Room Design Systems & Data Factory

Every synthetic screen and Figma export strictly avoids legacy datasets (RICO, CLAY, etc.). [`data-factory/dom-synth/`](data-factory/dom-synth/) renders mobile screens in headless Chromium across **14 design systems** + orthogonal style treatments (`flat-bordered`, `elevated-shadow`, `glass-frosted`, `neubrutal-offset`, `borderless-tonal`, `neon-glow`), 7 typography stacks, 4 hard-negative screen archetypes, and pixel-exact `getBoundingClientRect()` labels at **~12.2 screens/sec**.

| Category | Included Systems (`14 Total`) | Source / License |
| :--- | :--- | :--- |
| **Real UI Libraries (`2`)** | `mui-material3` (`@mui/material`), `antd-mobile-real` (`antd-mobile`) | MIT |
| **Standard Mobile Systems (`6`)** | `material3-android`, `cupertino-ios`, `ionic-md`, `ionic-ios`, `shadcn-mobile`, `antd-mobile` | Apache-2.0 / MIT |
| **Custom Styled Systems (`6`)** | `glass-aurora`, `neubrutal-pop`, `warm-editorial`, `cyber-neon`, `pastel-wellness`, `high-contrast-mono` | Apache-2.0 |

<details>
<summary><strong>Preview all 14 design systems (screenshot) & launch the live interactive gallery</strong></summary>

<br />
<img src="docs/assets/design_systems_gallery.jpg" alt="All 14 Clean-Room Design Systems Live Gallery" width="100%" />

Launch the live 14-system gallery locally (toggle Dark/Light/Mixed modes, archetypes, live GT bounding boxes, and full-size inspector):

```bash
cd data-factory/dom-synth
npm install
npm run dev -- --host 127.0.0.1 --port 5175
# Open http://127.0.0.1:5175/?gallery=1
```

Or generate a fresh scaled batch + held-out OOD split:

```bash
npm --prefix data-factory/dom-synth run generate -- \
  --count 4000 --workers 10 \
  --exclude-engines antd-mobile-real,neubrutal-pop \
  --out /abs/path/to/figma-ui-trainer/data/raw/oss_dom/batch_001
```

You can also mix in real Figma Community kits via the Desktop plugin ([`figma-data-plugin/`](figma-data-plugin/manifest.json)) or REST ingestion ([`figma_kits.yaml`](figma-ui-trainer/configs/figma_kits.yaml)).

</details>

---

## 13-Class Taxonomy

All synthetic generators, Figma kit mappers, trained weights, and MCP outputs share the canonical taxonomy defined in [`labels.yaml`](figma-ui-trainer/src/figma_ui_trainer/labels/labels.yaml):

`button` • `text_input` • `checkbox` • `radio` • `toggle` • `icon` • `text_label` • `image` • `tab` • `list_item` • `card` • `dropdown` • `spinner`

---

## Workspace Layout

| Directory | Stack | Purpose |
| :--- | :--- | :--- |
| [`element-mcp/`](element-mcp/) | Python (`mcp`, `onnxruntime`, `pillow`, `numpy`) | Open-source `stdio` MCP server (`uvx element-mcp`). Auto-downloads verified `v0.1.0` weights, auto-detects CoreML/CUDA/DirectML/CPU. |
| [`figma-ui-trainer/`](figma-ui-trainer/) | Python (`pydantic`, `ultralytics`, `onnxruntime`) | Ingestion (`oss_dom`, `figma_plugin`, `figma_rest`), YOLO split builder, QA leakage/box validator, Apple MPS & Modal A10G training, ONNX/INT8 export, and eval benchmarks. |
| [`data-factory/dom-synth/`](data-factory/dom-synth/) | React, Vite, Tailwind, MUI, AntD Mobile, Playwright | 14-engine headless mobile UI synthesizer + live interactive inspector gallery (`?gallery=1`). |
| [`figma-data-plugin/`](figma-data-plugin/) | TypeScript, Figma Plugin API, `esbuild` | Synthesizes & exports tagged `2×` PNG + JSON screen bundles directly from Figma Community UI kits. |
| [`site/`](site/) | React 18, Vite, Tailwind, Framer Motion | Interactive showcase site featuring CSS 3D spatial layers, wireframe explorer, latency arena, and LLM token/cost calculator. |
| [`docs/`](docs/) | HTML, SVG, Assets | Pipeline diagrams and visual assets. |

---

## Training (Apple Silicon MPS & Modal A10G)

```bash
# 1. Build YOLO splits + stratified calibration set from ingested sources
cd figma-ui-trainer
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e ".[train]"
python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom
python -m figma_ui_trainer.data.dataset_builder build --augment 1 --workers 8
python -m figma_ui_trainer.data.qa check

# 2A. Train locally on Apple Silicon (MPS) / CUDA
python -m figma_ui_trainer.models.fast_path.train_yolo --epochs 80 --batch 32 --device mps

# 2B. Or run end-to-end on a Modal A10G cloud GPU
modal volume put element-training-data data/processed /processed
modal run cloud/modal_train.py --epochs 100 --batch 32 --version v0.1.0

# 3. Export FP32 ONNX -> ORT Optimize -> Head-Safe INT8 QDQ -> Schema-Valid Manifest
python -m figma_ui_trainer.export.to_onnx --weights artifacts/runs/fast_path/weights/best.pt --out artifacts/v0.1.0/fast_path_raw.onnx
python -m figma_ui_trainer.export.graph_optimize --onnx artifacts/v0.1.0/fast_path_raw.onnx --out artifacts/v0.1.0/fast_path.onnx
python -m figma_ui_trainer.export.quantize_int8 --onnx artifacts/v0.1.0/fast_path_raw.onnx --out artifacts/v0.1.0/fast_path_int8.onnx
python -m figma_ui_trainer.export.manifest --version 0.1.0 --onnx artifacts/v0.1.0/fast_path_int8.onnx --quantization int8 --providers cpu coreml
```

---

## License

Apache License 2.0 — see [`LICENSE`](LICENSE).
