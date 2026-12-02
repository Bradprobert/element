# figma-data-plugin

Clean-room Figma Desktop plugin for manufacturing exact-labeled Android & iOS UI training screens from open-source Community kits (Apache-2.0).

## Build
```bash
npm install
npm run build   # outputs dist/code.js and dist/ui.html
```

## Load in Figma Desktop
1. Open a duplicate of any permissive Community UI kit (Material 3, iOS 18, Ionic, AntD Mobile, shadcn).
2. In Figma Desktop: **Plugins → Development → Import plugin from manifest...** and select `figma-data-plugin/manifest.json`.
3. Click **Scan Open-Source Kit Components**, choose screen count / platform / theme, and click **Generate Tagged Mobile Screens**.
4. Either scrape the file via `FigmaRestSource` (every node has `sharedPluginData.element.class`) or click **Export Current Page Bundle** and place files under `figma-ui-trainer/data/raw/figma_plugin/`.
