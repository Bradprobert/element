# data-factory/dom-synth

Headless Playwright + React mobile UI synthesizer (Apache-2.0) producing pixel-exact Android & iOS screenshots + `getBoundingClientRect()` bounding boxes across Material 3, Cupertino iOS 18, Ionic, Ant Design Mobile, and shadcn design systems.

## Setup & Generate

```bash
npm install
npx playwright install chromium
npm run generate -- --count 200 --export-figma-json
```

Outputs `samples.jsonl` + `images/*.png` directly into `figma-ui-trainer/data/raw/oss_dom/batch_001/` (and optional `figma_import.json` for `figma-data-plugin`).
