# element

**Sub-10ms, zero-token local UI vision for mobile agents — trained purely on open-source UI libraries & Figma, shipped as an Apache-2.0 Python `stdio` MCP server.**

`element` replaces slow, expensive multimodal vision LLM calls in Android & iOS agent loops with a tiny local YOLOv8-nano ONNX detector (`384×640` portrait static shape) and exposes it through `element-mcp` over standard MCP `stdio`.

## Workspace layout

| Directory | Stack | Role |
|---|---|---|
| [`element-mcp/`](element-mcp/) | Python (`mcp`, `onnxruntime`, `pillow`, `numpy`) | Open-source `stdio` MCP server (`uvx element-mcp`). Auto-detects CoreML/CUDA/DirectML/CPU, returns tap coordinates and compact prompt lists. Zero ADB coupling, zero PyTorch at runtime. |
| [`figma-ui-trainer/`](figma-ui-trainer/) | Python (`pydantic`, `ultralytics`, `onnxruntime`) | Clean-room dataset builder (`figma_rest`, `figma_plugin`, `oss_dom`), synthetic augmentation, cloud GPU YOLOv8n training, ONNX export, INT8 quantization, validation & LLM benchmark suite, and realtime dashboard. |
| [`figma-data-plugin/`](figma-data-plugin/) | TypeScript (Figma Plugin API, `esbuild`) | Figma Desktop plugin that turns Community UI kits into thousands of procedurally composed Android/iOS screens with exact `sharedPluginData` class tags and exports 2× PNG + JSON bundles. |
| [`data-factory/dom-synth/`](data-factory/dom-synth/) | React, Vite, Tailwind, Playwright | Headless mobile DOM synthesizer across **14 design systems** (Material 3, Cupertino, Ionic, AntD Mobile, shadcn, real MUI & AntD Mobile, and 6 custom-styled themes) plus an interactive 14-system live gallery (`?gallery=1`) and pixel-exact `getBoundingClientRect()` ground truth. |
| [`site/`](site/) | Vite, React, Tailwind CSS, Framer Motion (CSS 3D spatial UI) | Cinematic GitHub Pages showcase featuring layered spatial wireframe panels, speed/latency arena, LLM cost calculator, and live validation telemetry. |
| [`docs/`](docs/) | Static HTML/SVG | Engineering deep-dives on data dimensions, training budgets, and measured inference waterfalls. |

## Measured `v0.1.0` Results (Apple M5 Pro)

- **Model**: Clean-room `YOLOv8n` (`384×640` portrait static ONNX, backbone/neck QDQ INT8 with `/model.22/` detection head preserved in FP32) — **`5.8 MB` INT8** (`12.0 MB` FP32).
- **Speed**: **`7.4 ms`** ONNX Runtime CPU model p50 (`27.0 ms` end-to-end 1080×2400 PNG decode → infer → NMS, `~37 FPS`).
- **Accuracy**: **`1.000` mAP@50** on `val` (`631` images, `0.000` drop vs FP32) and **`0.891` mAP@50** (`0.896` FP32) on `300` held-out unseen-engine OOD screens across `neubrutal-pop` (`1.000`) & `antd-mobile-real` (`0.664`).
- **Dataset & Tokens**: **4,000** train + **300** unseen OOD screens (**7,178** augmented YOLO images across 14 design systems) · **-86.1%** agent prompt token reduction (`215` vs `1,545` tokens/turn).

## Clean-room 13-class taxonomy

All synthetic generators, Figma mappings, trained weights, and MCP outputs share the same 13-class taxonomy (`figma-ui-trainer/src/figma_ui_trainer/labels/labels.yaml`):

`button` · `text_input` · `checkbox` · `radio` · `toggle` · `icon` · `text_label` · `image` · `tab` · `list_item` · `card` · `dropdown` · `spinner`

## Quickstart

### 1. Run the Python `stdio` MCP server (`element-mcp`)
```bash
cd element-mcp
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .
element-mcp --model-dir ../figma-ui-trainer/artifacts/v0.1.0
```

### 2. Manufacture clean-room training data
```bash
# Headless open-source UI DOM factory (Android + iOS)
cd data-factory/dom-synth && npm install && npm run generate -- --count 200

# Ingest & build YOLO dataset + stratified INT8 calibration set
cd ../../figma-ui-trainer
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .
python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom
python -m figma_ui_trainer.data.dataset_builder build
python -m figma_ui_trainer.data.qa check
```

### 3. Run validation & preview the 3D GitHub Pages showcase
```bash
python -m figma_ui_trainer.eval.export_site_data
cd ../site && npm install && npm run dev
```

## License

Apache License 2.0 — see [`LICENSE`](LICENSE).
