# element-mcp

**Sub-20ms, zero-token local UI element vision over MCP `stdio` for Android & iOS agents.**

`element-mcp` locates 13 mobile UI element classes (`button`, `text_input`, `checkbox`, `radio`, `toggle`, `icon`, `text_label`, `image`, `tab`, `list_item`, `card`, `dropdown`, `spinner`) and returns device-scaled `(x, y)` tap coordinates plus token-minimal compact prompt lists — replacing slow multimodal LLM vision calls.

- **Apache-2.0 clean-room**: Trained exclusively on open-source UI libraries & Figma designs.
- **Zero PyTorch at runtime**: Lightweight `onnxruntime` + `pillow` + `numpy` engine with automatic `CoreML` / `CUDA` / `DirectML` / `CPU` execution provider selection.
- **No ADB coupling**: Returns coordinates only; your agent or device tool decides how to tap.

## Install & Run

```bash
uvx element-mcp
# or
pip install element-mcp
element-mcp --model-dir /path/to/artifacts/v0.1.0
```

## Client Configuration (Claude Desktop / Cursor / Windsurf / Antigravity)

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

Or using a local model directory:

```json
{
  "mcpServers": {
    "element": {
      "command": "element-mcp",
      "args": ["--model-dir", "/path/to/element/figma-ui-trainer/artifacts/v0.1.0"]
    }
  }
}
```

## Exposed MCP Tools

- `find_interactable_elements`: Accepts `image_path` or `image_base64`, optional `device_width`/`device_height`, `platform` (`android` | `ios`), `scale_factor` (`3.0` for `@3x` iOS pt), `min_confidence`, `merge`, and `output_format` (`compact` | `tap_only` | `json`).
- `get_model_info`: Reports loaded `manifest.json`, active ONNX Runtime execution provider, input shape, and latency profile.
- `render_wireframe_svg`: Returns an annotated SVG wireframe overlay of detected elements for debugging or UI visualization.
