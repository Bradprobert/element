import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

const TABS = [
  {
    id: "claude",
    label: "Claude Desktop / Cursor",
    hint: "claude_desktop_config.json · .cursor/mcp.json",
    code: `{
  "mcpServers": {
    "element": {
      "command": "uvx",
      "args": ["element-mcp"]
    }
  }
}`,
  },
  {
    id: "windsurf",
    label: "Windsurf",
    hint: "~/.codeium/windsurf/mcp_config.json",
    code: `{
  "mcpServers": {
    "element": {
      "command": "uvx",
      "args": ["element-mcp"],
      "env": {
        "ELEMENT_MCP_MODEL_DIR": "/path/to/element/figma-ui-trainer/artifacts/v0.1.0"
      }
    }
  }
}`,
  },
  {
    id: "antigravity",
    label: "Antigravity",
    hint: "~/.gemini/antigravity/mcp_config.json",
    code: `{
  "mcpServers": {
    "element": {
      "command": "element-mcp",
      "args": [
        "--model-dir",
        "/path/to/element/figma-ui-trainer/artifacts/v0.1.0"
      ]
    }
  }
}`,
  },
  {
    id: "python",
    label: "Python Client",
    hint: "pip install mcp",
    code: `import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main() -> None:
    server = StdioServerParameters(command="uvx", args=["element-mcp"])
    async with stdio_client(server) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            res = await session.call_tool(
                "find_interactable_elements",
                {"image_path": "screen.png", "platform": "ios", "scale_factor": 3.0},
            )
            print(res.content[0].text)

asyncio.run(main())`,
  },
  {
    id: "local",
    label: "Local Artifacts",
    hint: "Local Python venv",
    code: `cd element-mcp
python3.13 -m venv .venv && source .venv/bin/activate
pip install -e .
element-mcp --model-dir ../figma-ui-trainer/artifacts/v0.1.0`,
  },
  {
    id: "factory",
    label: "Data Factory",
    hint: "Clean-room training & export",
    code: `# 1. Render clean-room Android & iOS screens
cd data-factory/dom-synth && npm install && npm run generate -- --count 500

# 2. Ingest, build & export showcase telemetry
cd ../../figma-ui-trainer
python -m figma_ui_trainer.data.dataset_builder ingest --source oss_dom
python -m figma_ui_trainer.data.dataset_builder build --augment 1`,
  },
];

export const McpQuickstart: React.FC = () => {
  const [tab, setTab] = useState(TABS[0].id);
  const [copied, setCopied] = useState(false);
  const current = TABS.find((t) => t.id === tab) || TABS[0];

  const copy = () => {
    navigator.clipboard?.writeText(current.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="quickstart" className="py-24 max-w-5xl mx-auto px-4 sm:px-6">
      <div className="glass-card rounded-3xl p-8">
        <div className="flex flex-col gap-4 mb-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.2em] text-sky-400 mb-1">05 · Quickstart</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Drop into Any MCP Agent in 10 Seconds</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#060b1d] p-1 rounded-xl border border-white/10 w-fit">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  tab === t.id ? "bg-sky-500/25 text-sky-200" : "text-slate-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative rounded-2xl bg-[#050917] border border-white/10 p-5">
          <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-white/5">
            <span className="text-[11px] font-mono text-slate-400">{current.hint}</span>
            <button
              onClick={copy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-300"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="font-mono text-xs sm:text-sm text-sky-100 overflow-x-auto leading-relaxed">
            {current.code}
          </pre>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2 font-mono">
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            element-mcp · Python stdio MCP server · Zero ADB coupling
          </span>
          <span>Apache-2.0 Open Source · Clean-Room Figma &amp; OSS UI Data</span>
        </div>
      </div>
    </section>
  );
};
