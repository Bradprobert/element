# figma-ui-trainer

Clean-room Python training, export, INT8 quantization, and validation pipeline for [`element-mcp`](../element-mcp/), licensed under Apache-2.0.

All training data comes exclusively from open-source UI libraries and Figma:
- **`figma_rest`** — Figma REST API scraper (`GET /v1/files/:key`, `GET /v1/images/:key?scale=2`) targeting curated open-source Community UI kits in `configs/figma_kits.yaml`.
- **`figma_plugin`** — Exact-labeled screen bundles exported by [`figma-data-plugin`](../figma-data-plugin/).
- **`oss_dom`** — Headless Playwright mobile captures from [`data-factory/dom-synth`](../data-factory/dom-synth/) (Material 3 Android, Cupertino iOS, Ionic, AntD Mobile, shadcn).

## Quickstart

```bash
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .

# Ingest clean-room sources
python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom
python -m figma_ui_trainer.data.dataset_builder ingest --source figma_plugin
# Optional (requires FIGMA_API_TOKEN and kit keys in configs/figma_kits.yaml):
# python -m figma_ui_trainer.data.dataset_builder ingest --source figma_rest

# Build YOLO splits + 224^2 crops + stratified calibration set
python -m figma_ui_trainer.data.dataset_builder build --augment 1
python -m figma_ui_trainer.data.qa overlay && python -m figma_ui_trainer.data.qa check
pytest
```

## Export, Quantization & Showcase Data

```bash
pip install -e ".[train]"
python -m figma_ui_trainer.models.fast_path.train_yolo
python -m figma_ui_trainer.export.to_onnx --weights artifacts/runs/fast_path/weights/best.pt --out artifacts/v0.1.0/fast_path.onnx
python -m figma_ui_trainer.export.quantize_int8 --onnx artifacts/v0.1.0/fast_path.onnx --out artifacts/v0.1.0/fast_path_int8.onnx
python -m figma_ui_trainer.export.manifest --version 0.1.0 --onnx artifacts/v0.1.0/fast_path_int8.onnx
python -m figma_ui_trainer.eval.export_site_data
```
