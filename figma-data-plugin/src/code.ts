import {
  ARCHETYPES,
  DEVICE_PRESETS,
  getPalette,
  tagNode,
  type Archetype,
  type Platform,
  type ThemeMode,
} from "./screenTemplates";
import { inferClassFromName, TAXONOMY, type ElementClass } from "./taxonomy";

type KitCatalog = Record<ElementClass, ComponentNode[]>;

function makeRng(seed: number): () => number {
  let s = (seed || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function scanDocumentKit(): Promise<KitCatalog> {
  await figma.loadAllPagesAsync();
  const catalog = Object.fromEntries(TAXONOMY.map((c) => [c, [] as ComponentNode[]])) as KitCatalog;
  for (const page of figma.root.children) {
    const comps = page.findAllWithCriteria({ types: ["COMPONENT"] });
    for (const c of comps) {
      const parentName = c.parent?.type === "COMPONENT_SET" ? c.parent.name : "";
      const cls = inferClassFromName(`${parentName}/${c.name}`);
      if (cls) catalog[cls].push(c);
    }
  }
  return catalog;
}

function summarizeCatalog(cat: KitCatalog): Record<string, number> {
  return Object.fromEntries(TAXONOMY.map((k) => [k, cat[k].length]));
}

function createSolid(color: RGB, opacity = 1): SolidPaint {
  return { type: "SOLID", color, opacity };
}

function makeText(label: string, size: number, color: RGB, x: number, y: number, w?: number): TextNode {
  const t = figma.createText();
  t.characters = label;
  t.fontSize = size;
  t.fills = [createSolid(color)];
  t.x = x;
  t.y = y;
  if (w) t.resize(w, Math.max(size + 6, t.height));
  tagNode(t, "text_label");
  return t;
}

function makeRect(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: RGB,
  radius: number,
  cls: ElementClass | null,
  stroke?: RGB
): RectangleNode {
  const r = figma.createRectangle();
  r.name = name;
  r.x = x;
  r.y = y;
  r.resize(Math.max(4, w), Math.max(4, h));
  r.cornerRadius = radius;
  r.fills = [createSolid(fill)];
  if (stroke) {
    r.strokes = [createSolid(stroke)];
    r.strokeWeight = 1;
  }
  if (cls) tagNode(r, cls);
  return r;
}

function placeOrFallback(
  parent: FrameNode,
  catalog: KitCatalog,
  cls: ElementClass,
  rng: () => number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: ReturnType<typeof getPalette>,
  labelText: string
): SceneNode {
  const pool = catalog[cls];
  if (pool.length > 0 && rng() < 0.7) {
    const comp = pool[Math.floor(rng() * pool.length)];
    const inst = comp.createInstance();
    inst.x = x;
    inst.y = y;
    if (inst.width > 0 && inst.height > 0) {
      const sx = Math.min(w / inst.width, h / inst.height);
      if (sx > 0.2 && sx < 3.0) {
        inst.resize(Math.max(8, inst.width * sx), Math.max(8, inst.height * sx));
      }
    }
    tagNode(inst, cls);
    parent.appendChild(inst);
    return inst;
  }

  const f = figma.createFrame();
  f.name = `Synth_${cls}`;
  f.x = x;
  f.y = y;
  f.resize(w, h);
  f.clipsContent = true;

  if (cls === "button") {
    f.fills = [createSolid(pal.accent)];
    f.cornerRadius = Math.min(14, h / 2);
    f.appendChild(makeText(labelText, 14, pal.accentInk, 16, Math.max(6, h / 2 - 9), w - 32));
  } else if (cls === "text_input") {
    f.fills = [createSolid(pal.surface)];
    f.strokes = [createSolid(pal.border)];
    f.strokeWeight = 1.2;
    f.cornerRadius = 10;
    f.appendChild(makeText(labelText, 13, pal.muted, 14, Math.max(6, h / 2 - 8), w - 28));
  } else if (cls === "dropdown") {
    f.fills = [createSolid(pal.surface)];
    f.strokes = [createSolid(pal.border)];
    f.strokeWeight = 1.2;
    f.cornerRadius = 10;
    f.appendChild(makeText(labelText, 13, pal.ink, 14, Math.max(6, h / 2 - 8), w - 44));
    const chev = makeRect("DropdownIcon", w - 28, h / 2 - 7, 14, 14, pal.muted, 3, "icon");
    f.appendChild(chev);
  } else if (cls === "toggle") {
    const on = rng() > 0.4;
    f.fills = [createSolid(on ? pal.ok : pal.border)];
    f.cornerRadius = h / 2;
    const knob = figma.createEllipse();
    knob.resize(h - 6, h - 6);
    knob.x = on ? w - h + 3 : 3;
    knob.y = 3;
    knob.fills = [createSolid({ r: 1, g: 1, b: 1 })];
    f.appendChild(knob);
  } else if (cls === "checkbox") {
    const on = rng() > 0.4;
    f.fills = [createSolid(on ? pal.accent : pal.surface)];
    f.strokes = [createSolid(on ? pal.accent : pal.border)];
    f.strokeWeight = 1.5;
    f.cornerRadius = 6;
  } else if (cls === "radio") {
    const on = rng() > 0.4;
    f.fills = [createSolid(pal.surface)];
    f.strokes = [createSolid(on ? pal.accent : pal.border)];
    f.strokeWeight = 2;
    f.cornerRadius = h / 2;
    if (on) {
      const dot = figma.createEllipse();
      dot.resize(w * 0.5, h * 0.5);
      dot.x = w * 0.25;
      dot.y = h * 0.25;
      dot.fills = [createSolid(pal.accent)];
      f.appendChild(dot);
    }
  } else if (cls === "spinner") {
    f.fills = [];
    const ring = figma.createEllipse();
    ring.resize(w - 4, h - 4);
    ring.x = 2;
    ring.y = 2;
    ring.fills = [];
    ring.strokes = [createSolid(pal.accent)];
    ring.strokeWeight = 3;
    ring.arcData = { startingAngle: 0, endingAngle: Math.PI * 1.4, innerRadius: 0.72 };
    f.appendChild(ring);
  } else if (cls === "tab") {
    const active = rng() > 0.5;
    f.fills = [createSolid(active ? pal.surface2 : pal.surface)];
    f.cornerRadius = 10;
    f.appendChild(makeText(labelText, 12, active ? pal.accent : pal.muted, 10, Math.max(4, h / 2 - 7), w - 20));
  } else if (cls === "card") {
    f.fills = [createSolid(pal.surface)];
    f.strokes = [createSolid(pal.border)];
    f.strokeWeight = 1;
    f.cornerRadius = 16;
  } else if (cls === "list_item") {
    f.fills = [createSolid(pal.surface)];
    f.strokes = [createSolid(pal.border)];
    f.strokeWeight = 0.75;
    f.cornerRadius = 12;
  } else if (cls === "image") {
    f.fills = [createSolid(pal.surface2)];
    f.cornerRadius = 12;
  } else if (cls === "icon") {
    f.fills = [createSolid(pal.accent, 0.16)];
    f.cornerRadius = w / 2;
  }
  tagNode(f, cls);
  parent.appendChild(f);
  return f;
}

async function buildSyntheticFrame(
  index: number,
  platform: Platform,
  theme: ThemeMode,
  archetype: Archetype,
  catalog: KitCatalog,
  offsetX: number,
  offsetY: number
): Promise<FrameNode> {
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  const rng = makeRng(index * 9973 + (theme === "dark" ? 31 : 7));
  const candidates = DEVICE_PRESETS.filter((p) => p.platform === platform);
  const preset = candidates[index % candidates.length];
  const pal = getPalette(theme, platform, index);

  const frame = figma.createFrame();
  frame.name = `element_${platform}_${theme}_${archetype}_${index}`;
  frame.resize(preset.width, preset.height);
  frame.x = offsetX;
  frame.y = offsetY;
  frame.fills = [createSolid(pal.bg)];
  frame.clipsContent = true;

  const pad = 20;
  const cw = preset.width - pad * 2;
  // OS status bar (dropped by SKIP_SUBTREE during training)
  const sb = makeRect("Status Bar", 0, 0, preset.width, 44, pal.bg, 0, null);
  frame.appendChild(sb);

  // Top app bar
  placeOrFallback(frame, catalog, "icon", rng, pad, 56, 36, 36, pal, "");
  frame.appendChild(makeText(`${archetype.replace("_", " ").toUpperCase()}`, 18, pal.ink, pad + 48, 63, cw - 96));
  placeOrFallback(frame, catalog, "icon", rng, preset.width - pad - 36, 56, 36, 36, pal, "");

  // Segmented tabs (ensures strong tab representation)
  const tabW = Math.floor((cw - 16) / 3);
  ["Overview", "Activity", "Settings"].forEach((lbl, i) => {
    placeOrFallback(frame, catalog, "tab", rng, pad + i * (tabW + 8), 108, tabW, 36, pal, lbl);
  });

  let y = 160;
  if (archetype === "auth_otp" || archetype === "checkout_form" || archetype === "dropdown_survey") {
    placeOrFallback(frame, catalog, "card", rng, pad, y, cw, 310, pal, "");
    frame.appendChild(makeText("Account Verification", 16, pal.ink, pad + 16, y + 18, cw - 32));
    placeOrFallback(frame, catalog, "text_input", rng, pad + 16, y + 54, cw - 32, 46, pal, "Email or phone");
    placeOrFallback(frame, catalog, "dropdown", rng, pad + 16, y + 114, cw - 32, 46, pal, "Region / Currency");
    placeOrFallback(frame, catalog, "checkbox", rng, pad + 16, y + 178, 22, 22, pal, "");
    frame.appendChild(makeText("Remember this device", 13, pal.ink, pad + 48, y + 180, cw - 68));
    placeOrFallback(frame, catalog, "radio", rng, pad + 16, y + 216, 22, 22, pal, "");
    frame.appendChild(makeText("Express shipping", 13, pal.ink, pad + 48, y + 218, cw - 68));
    placeOrFallback(frame, catalog, "button", rng, pad + 16, y + 252, cw - 32, 44, pal, "Continue");
    y += 330;
  } else {
    placeOrFallback(frame, catalog, "text_input", rng, pad, y, cw, 44, pal, "Search UI components...");
    y += 60;
    placeOrFallback(frame, catalog, "card", rng, pad, y, cw, 168, pal, "");
    placeOrFallback(frame, catalog, "image", rng, pad + 14, y + 14, 110, 140, pal, "");
    frame.appendChild(makeText("Featured Collection", 16, pal.ink, pad + 138, y + 20, cw - 154));
    frame.appendChild(makeText("Clean-room open UI primitives", 12, pal.muted, pad + 138, y + 48, cw - 154));
    placeOrFallback(frame, catalog, "button", rng, pad + 138, y + 106, cw - 154, 40, pal, "Inspect");
    y += 186;
  }

  // Settings / list items with toggles, dropdowns, checkboxes, and spinners
  const rows = [
    { label: "Biometric Lock", ctrl: "toggle" as ElementClass },
    { label: "Sync Interval", ctrl: "dropdown" as ElementClass },
    { label: "Auto-Annotate", ctrl: "checkbox" as ElementClass },
    { label: "Syncing State", ctrl: "spinner" as ElementClass },
  ];
  for (const row of rows) {
    if (y + 62 > preset.height - 86) break;
    placeOrFallback(frame, catalog, "list_item", rng, pad, y, cw, 54, pal, "");
    placeOrFallback(frame, catalog, "icon", rng, pad + 12, y + 13, 28, 28, pal, "");
    frame.appendChild(makeText(row.label, 14, pal.ink, pad + 52, y + 18, cw - 140));
    const ctrlW = row.ctrl === "toggle" ? 48 : row.ctrl === "dropdown" ? 96 : 26;
    const ctrlH = row.ctrl === "toggle" ? 28 : row.ctrl === "dropdown" ? 30 : 26;
    placeOrFallback(
      frame,
      catalog,
      row.ctrl,
      rng,
      preset.width - pad - 12 - ctrlW,
      y + (54 - ctrlH) / 2,
      ctrlW,
      ctrlH,
      pal,
      row.ctrl === "dropdown" ? "15s" : ""
    );
    y += 62;
  }

  // Bottom navigation tabs
  const navY = preset.height - 76;
  const navW = Math.floor((cw - 24) / 4);
  ["Home", "Explore", "Queue", "Profile"].forEach((lbl, i) => {
    placeOrFallback(frame, catalog, "tab", rng, pad + i * (navW + 8), navY, navW, 44, pal, lbl);
  });

  figma.currentPage.appendChild(frame);
  return frame;
}

function serializeNode(node: SceneNode): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: node.id,
    name: node.name,
    type: node.type,
    visible: node.visible,
  };
  if ("opacity" in node) out.opacity = node.opacity;
  if ("clipsContent" in node) out.clipsContent = node.clipsContent;
  if ("absoluteBoundingBox" in node && node.absoluteBoundingBox) {
    out.absoluteBoundingBox = node.absoluteBoundingBox;
  }
  const cls = node.getSharedPluginData("element", "class");
  if (cls) {
    out.sharedPluginData = { element: { class: cls } };
  }
  if ("children" in node) {
    out.children = node.children.map(serializeNode);
  }
  return out;
}

figma.showUI(__html__, { width: 420, height: 580, themeColors: true });

figma.ui.onmessage = async (msg) => {
  if (msg.type === "scan-kit") {
    const cat = await scanDocumentKit();
    figma.ui.postMessage({ type: "kit-summary", summary: summarizeCatalog(cat) });
  } else if (msg.type === "generate-screens") {
    const count = Math.max(1, Math.min(100, Number(msg.count || 10)));
    const platformMode: "android" | "ios" | "both" = msg.platform || "both";
    const themeMode: "light" | "dark" | "both" = msg.theme || "both";
    const cat = await scanDocumentKit();

    const page = figma.createPage();
    page.name = `element_synth_${Date.now()}`;
    await figma.setCurrentPageAsync(page);

    const createdIds: string[] = [];
    for (let i = 0; i < count; i++) {
      const plat: Platform = platformMode === "both" ? (i % 2 === 0 ? "android" : "ios") : platformMode;
      const th: ThemeMode = themeMode === "both" ? (i % 3 === 0 ? "dark" : "light") : themeMode;
      const arch = ARCHETYPES[i % ARCHETYPES.length];
      const col = i % 5;
      const row = Math.floor(i / 5);
      const fr = await buildSyntheticFrame(i + 1, plat, th, arch, cat, col * 480, row * 1000);
      createdIds.push(fr.id);
      figma.ui.postMessage({ type: "progress", done: i + 1, total: count });
    }
    figma.viewport.scrollAndZoomIntoView(page.children);
    figma.ui.postMessage({ type: "generated", count: createdIds.length, pageName: page.name });
  } else if (msg.type === "import-oss-json") {
    const records = msg.records as Array<{
      sample_id: string;
      width: number;
      height: number;
      platform: Platform;
      theme: ThemeMode;
      elements: Array<{ bbox: [number, number, number, number]; raw_label: ElementClass }>;
    }>;
    const page = figma.createPage();
    page.name = `oss_dom_import_${Date.now()}`;
    await figma.setCurrentPageAsync(page);
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });

    records.forEach((rec, idx) => {
      const pal = getPalette(rec.theme || "dark", rec.platform || "android", idx);
      const scale = 2; // DOM records are 2x DPR
      const fw = Math.round(rec.width / scale);
      const fh = Math.round(rec.height / scale);
      const fr = figma.createFrame();
      fr.name = rec.sample_id;
      fr.resize(fw, fh);
      fr.x = (idx % 5) * (fw + 60);
      fr.y = Math.floor(idx / 5) * (fh + 80);
      fr.fills = [createSolid(pal.bg)];
      fr.clipsContent = true;
      for (const el of rec.elements || []) {
        const [bx, by, bw, bh] = el.bbox;
        const r = makeRect(
          `DOM_${el.raw_label}`,
          bx / scale,
          by / scale,
          bw / scale,
          bh / scale,
          pal.surface2,
          8,
          el.raw_label,
          pal.accent
        );
        fr.appendChild(r);
      }
      page.appendChild(fr);
    });
    figma.viewport.scrollAndZoomIntoView(page.children);
    figma.ui.postMessage({ type: "imported", count: records.length });
  } else if (msg.type === "export-bundle") {
    const frames = figma.currentPage.children.filter(
      (n): n is FrameNode => n.type === "FRAME" && n.width <= 520 && n.height / n.width >= 1.4
    );
    const entries: Array<{
      sample_id: string;
      platform: string;
      tree: Record<string, unknown>;
      pngBytes: number[];
    }> = [];
    for (let i = 0; i < frames.length; i++) {
      const fr = frames[i];
      const png = await fr.exportAsync({ format: "PNG", constraint: { type: "SCALE", value: 2 } });
      entries.push({
        sample_id: fr.name.replace(/[^a-zA-Z0-9_-]/g, "_"),
        platform: fr.name.includes("ios") ? "ios" : "android",
        tree: serializeNode(fr),
        pngBytes: Array.from(png),
      });
      figma.ui.postMessage({ type: "progress", done: i + 1, total: frames.length });
    }
    figma.ui.postMessage({
      type: "bundle-ready",
      fileKey: figma.fileKey || "local_figma_file",
      entries,
    });
  }
};
