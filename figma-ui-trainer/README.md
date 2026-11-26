# figma-ui-trainer

Python training pipeline (managed with [uv](https://docs.astral.sh/uv/)) for
the models behind `@element/ui-vision`. See the repo root `ARCHITECTURE.md`
for the full contract.

## What this produces

- **Fast path**: a YOLOv8-nano detector (static 640x640 input) trained on a
  mix of public-dataset seed data and Figma-derived fine-tuning data.
- **Precision path**: a MobileSAM region-proposal model + a
  MobileNetV3-Small classifier, for higher-fidelity (but slower) detection,
  with an embedding-cache-friendly design.
- Exported, optimized, and INT8-quantized ONNX artifacts plus a
  `manifest.json` (validated against the root `manifest.schema.json`) under
  `artifacts/<version>/`.

## Data sources

Data collection is pluggable via the `DataSource` interface
(`src/figma_ui_trainer/data/sources/base.py`):

| Source | Status | Notes |
|---|---|---|
| `public_dataset_source` | stub | Loader for a pre-labeled public Android UI dataset (RICO/Enrico-style). Real bboxes already present; used as pretrain seed data. |
| `figma_source` | stub | Pulls internal Figma files via the Figma REST API (`FIGMA_API_TOKEN`). Derives *exact* bboxes/classes from Figma node geometry — no manual labeling needed. Used for fine-tuning. |
| `web_scraper_source` | stub, **experimental/TODO** | Scrapes generic web UI screenshots with no ground truth. Must be paired with `data/labeling/weak_labeler.py` for heuristic/OCR-assisted pseudo-labels. Lower priority. |

`data/dataset_builder.py` merges sources into YOLO-format train/val/
calibration splits under `data/processed/`.

## Quickstart (once implemented — not functional yet)

```bash
uv sync
uv run python -m figma_ui_trainer.data.dataset_builder   # TODO
uv run python -m figma_ui_trainer.models.fast_path.train_yolo   # TODO
uv run pytest
```

No commands above are expected to work yet — this module is currently a
scaffold of stubs with TODOs, not a working pipeline.

## Layout

```
src/figma_ui_trainer/
  config.py              # pydantic Settings: paths, hyperparams, static input sizes
  data/
    schema.py            # canonical BBox / Annotation / Sample models
    sources/             # pluggable DataSource implementations (see table above)
    labeling/            # weak_labeler.py for web_scraper_source
    synthetic.py          # resolution/theme/DPI variation generator for Figma exports
    dataset_builder.py    # merges sources -> YOLO-format splits
  models/
    fast_path/            # YOLOv8-nano training
    precision_path/        # MobileSAM + MobileNetV3-Small classifier training
  export/                  # ONNX export, graph optimization, INT8 quantization, manifest.json writer
  eval/                    # accuracy (mAP) + latency benchmarking
  labels/labels.yaml       # shared class taxonomy
data/                      # raw/interim/processed datasets (gitignored, see data/.gitkeep notes)
artifacts/                 # versioned export outputs (gitignored; see artifacts/README note)
```
