<div align="center">

# element

**Sub-10ms local UI vision for mobile agents — clean-room `YOLOv8n` ONNX + Python `stdio` MCP.**

[![Apache-2.0](https://img.shields.io/badge/Apache--2.0-10b981?style=for-the-badge)](LICENSE)
[![PyPI](https://img.shields.io/pypi/v/element-mcp?style=for-the-badge&color=3b82f6)](https://pypi.org/project/element-mcp/)
[![Release v0.1.0](https://img.shields.io/github/v/release/Bradprobert/element?style=for-the-badge&color=06b6d4)](https://github.com/Bradprobert/element/releases/tag/v0.1.0)
[![CPU p50](https://img.shields.io/badge/CPU%20p50-7.4%20ms-22d3ee?style=for-the-badge)](#benchmarks)
[![INT8 Size](https://img.shields.io/badge/INT8-5.8%20MB-6366f1?style=for-the-badge)](#benchmarks)

[Live Showcase](https://bradprobert.github.io/element/) • [Quickstart](#quickstart) • [Benchmarks](#benchmarks) • [Watch 30s Demo Video](https://github.com/Bradprobert/element/releases/download/v0.1.0/element_demo.mp4)

<br />

<img src="docs/assets/hero.jpg" alt="element 3D spatial UI detection" width="100%" />

</div>

## Quickstart

Add `element-mcp` to any MCP client (auto-downloads verified `v0.1.0` weights on first run):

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

Or install with `pip`:

```bash
pip install element-mcp && element-mcp
```

Tools: **`find_interactable_elements`** (compact tap coords `@(x,y)` across 13 classes), **`get_model_info`**, **`render_wireframe_svg`**.

## Live Preview (Unseen Design System)

<img src="docs/assets/live_mcp_ood.jpg" alt="Live element-mcp OOD detection" width="100%" />

*`fast_path_int8.onnx` on held-out `Neubrutal Pop · Light` — 61 elements detected across all 13 UI classes.*

## Benchmarks

Measured on **Apple M5 Pro** (`6,356` train · `631` val · `300` unseen-engine OOD images):

| Runtime | Size | Model p50 | e2e PNG | Val / OOD mAP@50 | Prompt Tokens |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **element INT8** | **5.8 MB** | **7.4 ms** | **27.0 ms** | **1.000 / 0.891** | **215** (`-86.1%`) |
| **element FP32** | 12.0 MB | 7.5 ms | 27.4 ms | **1.000 / 0.896** | **215** (`-86.1%`) |
| **Cloud VLM** | API | ~2,000 ms | ~2,000 ms | — | 1,545+ |

<details>
<summary><strong>14 Clean-Room Design Systems & Live Gallery</strong></summary>

<br />
<img src="docs/assets/design_systems_gallery.jpg" alt="14 Clean-Room Design Systems" width="100%" />

`button` · `text_input` · `checkbox` · `radio` · `toggle` · `icon` · `text_label` · `image` · `tab` · `list_item` · `card` · `dropdown` · `spinner`

```bash
cd data-factory/dom-synth && npm install && npm run dev -- --host 127.0.0.1 --port 5175
# Open http://127.0.0.1:5175/?gallery=1
```

</details>

<details>
<summary><strong>Workspace & Training</strong></summary>

- [`element-mcp/`](element-mcp/) — Open-source Python `stdio` MCP server (`mcp`, `onnxruntime`, `pillow`)
- [`figma-ui-trainer/`](figma-ui-trainer/) — Clean-room YOLO builder, QA checks, MPS / Modal A10G training, ONNX/INT8 export
- [`data-factory/dom-synth/`](data-factory/dom-synth/) — 14-engine Playwright UI synthesizer & gallery (`MUI`, `AntD`, 6 custom themes)
- [`figma-data-plugin/`](figma-data-plugin/) — Figma Desktop kit exporter · [`site/`](site/) — 3D showcase page

```bash
cd figma-ui-trainer && pip install -e ".[train]"
python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom
python -m figma_ui_trainer.data.dataset_builder build --augment 1
python -m figma_ui_trainer.models.fast_path.train_yolo --epochs 80 --batch 32 --device mps
python -m figma_ui_trainer.export.to_onnx --weights artifacts/runs/fast_path/weights/best.pt --out artifacts/v0.1.0/fast_path_raw.onnx
python -m figma_ui_trainer.export.quantize_int8 --onnx artifacts/v0.1.0/fast_path_raw.onnx --out artifacts/v0.1.0/fast_path_int8.onnx
```

</details>

## License

[Apache-2.0](LICENSE)
