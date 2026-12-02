const statusEl = document.getElementById("status")!;
const kitGrid = document.getElementById("kitGrid")!;

function post(msg: unknown) {
  parent.postMessage({ pluginMessage: msg }, "*");
}

document.getElementById("scanBtn")!.onclick = () => {
  statusEl.textContent = "Scanning document components...";
  post({ type: "scan-kit" });
};

document.getElementById("genBtn")!.onclick = () => {
  const count = Number((document.getElementById("count") as HTMLInputElement).value);
  const platform = (document.getElementById("platform") as HTMLSelectElement).value;
  const theme = (document.getElementById("theme") as HTMLSelectElement).value;
  statusEl.textContent = `Generating ${count} tagged screens...`;
  post({ type: "generate-screens", count, platform, theme });
};

document.getElementById("exportBtn")!.onclick = () => {
  statusEl.textContent = "Exporting 2x PNG + node trees...";
  post({ type: "export-bundle" });
};

document.getElementById("importFile")!.onchange = async (ev) => {
  const file = (ev.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const text = await file.text();
  const records = text.trim().startsWith("[")
    ? JSON.parse(text)
    : text.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  statusEl.textContent = `Importing ${records.length} OSS DOM frames into Figma...`;
  post({ type: "import-oss-json", records });
};

window.onmessage = (event) => {
  const msg = event.data.pluginMessage;
  if (!msg) return;
  if (msg.type === "kit-summary") {
    kitGrid.innerHTML = Object.entries(msg.summary)
      .map(([k, v]) => `<div class="chip"><span>${k}</span><b>${v}</b></div>`)
      .join("");
    statusEl.textContent = "Kit scan complete.";
  } else if (msg.type === "progress") {
    statusEl.textContent = `Progress: ${msg.done}/${msg.total}`;
  } else if (msg.type === "generated") {
    statusEl.textContent = `Created ${msg.count} tagged screens on "${msg.pageName}".`;
  } else if (msg.type === "imported") {
    statusEl.textContent = `Imported ${msg.count} OSS DOM layouts onto Figma canvas.`;
  } else if (msg.type === "bundle-ready") {
    const manifest = {
      kit_id: "figma_plugin_synth",
      file_key: msg.fileKey,
      license: "Apache-2.0",
      frames: msg.entries.map((e: { sample_id: string; platform: string }) => ({
        sample_id: e.sample_id,
        platform: e.platform,
        image: `${e.sample_id}.png`,
        tree: `${e.sample_id}.json`,
      })),
    };
    const blob = new Blob([JSON.stringify({ manifest, entries: msg.entries })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `element_figma_bundle_${Date.now()}.json`;
    a.click();
    statusEl.textContent = `Downloaded bundle (${msg.entries.length} screens). Unpack into data/raw/figma_plugin/.`;
  }
};
