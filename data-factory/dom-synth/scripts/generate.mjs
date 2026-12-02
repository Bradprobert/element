#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

function parseArgs(argv) {
  const args = {
    count: 24,
    workers: 6,
    out: path.resolve(ROOT, "../../figma-ui-trainer/data/raw/oss_dom/batch_001"),
    dpr: 2,
    seedOffset: 0,
    exportFigmaJson: false,
    onlyEngines: null,
    excludeEngines: new Set(),
  };

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    const eqIdx = raw.indexOf("=");
    const flag = eqIdx === -1 ? raw : raw.slice(0, eqIdx);
    const inlineVal = eqIdx === -1 ? null : raw.slice(eqIdx + 1);
    const nextVal = () => (inlineVal !== null ? inlineVal : argv[++i]);

    if (flag === "--count") args.count = Math.max(1, Number(nextVal()));
    else if (flag === "--workers") args.workers = Math.max(1, Number(nextVal()));
    else if (flag === "--out") args.out = path.resolve(nextVal());
    else if (flag === "--dpr") args.dpr = Math.max(1, Number(nextVal()));
    else if (flag === "--seed-offset") args.seedOffset = Number(nextVal()) || 0;
    else if (flag === "--export-figma-json") args.exportFigmaJson = true;
    else if (flag === "--only-engines") args.onlyEngines = new Set(nextVal().split(",").map((s) => s.trim()).filter(Boolean));
    else if (flag === "--exclude-engines") args.excludeEngines = new Set(nextVal().split(",").map((s) => s.trim()).filter(Boolean));
  }

  return args;
}

const MATRIX = [
  { theme: "mui-material3", platform: "android", license: "MIT", width: 412, height: 915 },
  { theme: "cupertino-ios", platform: "ios", license: "Apache-2.0", width: 390, height: 844 },
  { theme: "antd-mobile-real", platform: "ios", license: "MIT", width: 375, height: 812 },
  { theme: "material3-android", platform: "android", license: "Apache-2.0", width: 393, height: 873 },
  { theme: "ionic-ios", platform: "ios", license: "MIT", width: 430, height: 932 },
  { theme: "ionic-md", platform: "android", license: "MIT", width: 360, height: 800 },
  { theme: "shadcn-mobile", platform: "android", license: "MIT", width: 412, height: 915 },
  { theme: "antd-mobile", platform: "ios", license: "MIT", width: 390, height: 844 },
  { theme: "glass-aurora", platform: "ios", license: "Apache-2.0", width: 430, height: 932 },
  { theme: "neubrutal-pop", platform: "android", license: "Apache-2.0", width: 393, height: 873 },
  { theme: "warm-editorial", platform: "ios", license: "Apache-2.0", width: 390, height: 844 },
  { theme: "cyber-neon", platform: "android", license: "Apache-2.0", width: 412, height: 915 },
  { theme: "pastel-wellness", platform: "ios", license: "Apache-2.0", width: 375, height: 812 },
  { theme: "high-contrast-mono", platform: "android", license: "Apache-2.0", width: 360, height: 800 },
];

const STANDARD_ARCHETYPES = [
  "fintech_dashboard",
  "settings_toggles",
  "auth_otp",
  "ecommerce_checkout",
  "search_filters",
  "survey_controls",
  "social_feed",
  "loading_queue",
];

const HARD_NEGATIVE_ARCHETYPES = [
  "hard_negative_photo",
  "hard_negative_map",
  "hard_negative_article",
  "hard_negative_splash",
];

function extractVisibleElements({ vw, vh, dpr }) {
  const overlays = Array.from(document.querySelectorAll('[data-overlay-surface="true"]')).map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
  }));

  const nodes = Array.from(document.querySelectorAll("[data-ui-class]"));
  const out = [];

  for (const el of nodes) {
    const cls = el.getAttribute("data-ui-class");
    if (!cls) continue;

    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number.parseFloat(style.opacity) === 0) {
      continue;
    }

    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) continue;

    let x1 = Math.max(0, r.left);
    let y1 = Math.max(0, r.top);
    let x2 = Math.min(vw, r.right);
    let y2 = Math.min(vh, r.bottom);

    // Clip against any ancestor overflow container
    let parent = el.parentElement;
    let ancestorClipped = false;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      const pStyle = window.getComputedStyle(parent);
      const clips =
        pStyle.overflow === "hidden" ||
        pStyle.overflow === "clip" ||
        pStyle.overflowX === "hidden" ||
        pStyle.overflowX === "clip" ||
        pStyle.overflowY === "hidden" ||
        pStyle.overflowY === "clip";
      if (clips) {
        const pr = parent.getBoundingClientRect();
        x1 = Math.max(x1, pr.left);
        y1 = Math.max(y1, pr.top);
        x2 = Math.min(x2, pr.right);
        y2 = Math.min(y2, pr.bottom);
        if (x2 - x1 < 2 || y2 - y1 < 2) {
          ancestorClipped = true;
          break;
        }
      }
      parent = parent.parentElement;
    }
    if (ancestorClipped) continue;

    const visW = x2 - x1;
    const visH = y2 - y1;
    if (visW < 2 || visH < 2) continue;

    const rawArea = r.width * r.height;
    const visArea = visW * visH;
    // Filter out boxes heavily clipped by viewport or scroll/overflow bounds
    if (visArea / rawArea < 0.45) continue;

    // Filter out boxes occluded behind an opaque overlay surface (modal/sheet/HUD)
    let occluded = false;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    for (const ov of overlays) {
      if (ov.el === el || ov.el.contains(el)) continue;
      const or = ov.rect;
      const ox1 = Math.max(x1, or.left);
      const oy1 = Math.max(y1, or.top);
      const ox2 = Math.min(x2, or.right);
      const oy2 = Math.min(y2, or.bottom);
      if (ox2 > ox1 && oy2 > oy1) {
        const overlapRatio = ((ox2 - ox1) * (oy2 - oy1)) / visArea;
        const centerCovered = cx >= or.left && cx <= or.right && cy >= or.top && cy <= or.bottom;
        if (overlapRatio > 0.5 || (centerCovered && overlapRatio > 0.3)) {
          occluded = true;
          break;
        }
      }
    }
    if (occluded) continue;

    out.push({
      raw_label: cls,
      aria_role: el.getAttribute("role") || cls,
      bbox: [
        Math.round(x1 * dpr * 100) / 100,
        Math.round(y1 * dpr * 100) / 100,
        Math.round(visW * dpr * 100) / 100,
        Math.round(visH * dpr * 100) / 100,
      ],
    });
  }

  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.out, { recursive: true });
  const imgDir = path.join(opts.out, "images");
  fs.mkdirSync(imgDir, { recursive: true });

  const tStart = performance.now();
  const vite = await createServer({
    root: ROOT,
    server: { port: 0, strictPort: false, host: "127.0.0.1" },
    logLevel: "silent",
  });
  await vite.listen();
  const port = vite.httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const activeMatrix = MATRIX.filter(
    (m) => (!opts.onlyEngines || opts.onlyEngines.has(m.theme)) && !opts.excludeEngines.has(m.theme)
  );
  if (activeMatrix.length === 0) {
    throw new Error("No engines left after --only-engines / --exclude-engines filtering");
  }

  const browser = await chromium.launch({ headless: true });
  const jobs = Array.from({ length: opts.count }, (_, i) => {
    const cfg = activeMatrix[i % activeMatrix.length];
    const mode = (i + Math.floor(i / activeMatrix.length)) % 2 === 0 ? "dark" : "light";
    const isCustomEngine = cfg.theme !== "mui-material3" && cfg.theme !== "antd-mobile-real";
    const useHardNeg = isCustomEngine && i % 13 === 11;
    const archetype = useHardNeg
      ? HARD_NEGATIVE_ARCHETYPES[Math.floor(i / 13) % HARD_NEGATIVE_ARCHETYPES.length]
      : STANDARD_ARCHETYPES[Math.floor(i / activeMatrix.length) % STANDARD_ARCHETYPES.length];
    const seed = opts.seedOffset + i + 1;
    return { index: i, cfg, mode, archetype, seed };
  });

  const records = new Array(opts.count);
  let nextJobIdx = 0;
  let completed = 0;

  async function worker() {
    const context = await browser.newContext({
      viewport: { width: MATRIX[0].width, height: MATRIX[0].height },
      deviceScaleFactor: opts.dpr,
    });
    const page = await context.newPage();

    try {
      while (true) {
        const idx = nextJobIdx++;
        if (idx >= jobs.length) break;

        const { index, cfg, mode, archetype, seed } = jobs[idx];
        await page.setViewportSize({ width: cfg.width, height: cfg.height });

        const url = `${baseUrl}/?theme=${cfg.theme}&mode=${mode}&archetype=${archetype}&seed=${seed}`;
        await page.goto(url, { waitUntil: "networkidle" });
        await page.waitForSelector('[data-screen-ready="true"]');

        const elements = await page.evaluate(extractVisibleElements, {
          vw: cfg.width,
          vh: cfg.height,
          dpr: opts.dpr,
        });

        const sid = `oss_dom_${cfg.platform}_${cfg.theme}_${mode}_${String(seed - 1).padStart(4, "0")}`;
        const relImg = path.join("images", `${sid}.png`);
        await page.screenshot({ path: path.join(opts.out, relImg), fullPage: false });

        records[index] = {
          sample_id: sid,
          group_id: `${cfg.theme}_${archetype}_${mode}`,
          image_path: relImg,
          width: cfg.width * opts.dpr,
          height: cfg.height * opts.dpr,
          platform: cfg.platform,
          library: cfg.theme,
          theme: mode,
          archetype,
          seed,
          license: cfg.license,
          elements,
        };

        completed++;
        if (completed % 20 === 0 || completed === opts.count) {
          const elapsed = (performance.now() - tStart) / 1000;
          console.log(`[${completed}/${opts.count}] ${(completed / elapsed).toFixed(2)} screens/sec`);
        }
      }
    } finally {
      await context.close();
    }
  }

  try {
    const numWorkers = Math.min(opts.workers, opts.count);
    await Promise.all(Array.from({ length: numWorkers }, () => worker()));
  } finally {
    await browser.close();
    await vite.close();
  }

  const totalSec = (performance.now() - tStart) / 1000;
  const throughput = records.length / Math.max(0.001, totalSec);

  const jsonlPath = path.join(opts.out, "samples.jsonl");
  fs.writeFileSync(jsonlPath, records.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
  if (opts.exportFigmaJson) {
    fs.writeFileSync(path.join(opts.out, "figma_import.json"), JSON.stringify(records, null, 2), "utf8");
  }

  const classCounts = {};
  for (const r of records) {
    for (const el of r.elements) {
      classCounts[el.raw_label] = (classCounts[el.raw_label] || 0) + 1;
    }
  }

  console.log(
    `Generated ${records.length} OSS DOM screens in ${totalSec.toFixed(2)}s (${throughput.toFixed(2)} screens/sec) using ${Math.min(opts.workers, opts.count)} workers -> ${jsonlPath}`
  );
  console.log("Class counts:", JSON.stringify(classCounts));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
