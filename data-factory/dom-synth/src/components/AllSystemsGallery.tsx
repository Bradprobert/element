import React, { useEffect, useMemo, useState } from "react";
import { Boxes, ChevronLeft, ChevronRight, Shuffle, Sparkles, X } from "lucide-react";
import {
  ARCHETYPES,
  DESIGN_SYSTEMS,
  resolveTheme,
  type Archetype,
  type DesignSystem,
  type ThemeMode,
} from "../themes";

type CategoryFilter = "all" | "custom" | "real" | "standard";
type ModeFilter = "mixed" | "dark" | "light";
type ArchetypeSelection = "auto" | Archetype;

const REAL_LIBRARY_IDS = new Set(["mui-material3", "antd-mobile-real"]);
const CUSTOM_STYLED_IDS = new Set([
  "glass-aurora",
  "neubrutal-pop",
  "warm-editorial",
  "cyber-neon",
  "pastel-wellness",
  "high-contrast-mono",
]);

const INTERACTIVE_ARCHETYPES = ARCHETYPES.filter((a) => !a.startsWith("hard_negative_"));

function getCategory(ds: DesignSystem): Exclude<CategoryFilter, "all"> {
  if (REAL_LIBRARY_IDS.has(ds.id)) return "real";
  if (CUSTOM_STYLED_IDS.has(ds.id)) return "custom";
  return "standard";
}

function formatCategoryBadge(cat: Exclude<CategoryFilter, "all">): { label: string; className: string } {
  switch (cat) {
    case "custom":
      return {
        label: "Custom Styled",
        className: "bg-violet-500/20 text-violet-200 border-violet-400/35",
      };
    case "real":
      return {
        label: "Real Library",
        className: "bg-emerald-500/20 text-emerald-200 border-emerald-400/35",
      };
    case "standard":
    default:
      return {
        label: "Standard DS",
        className: "bg-sky-500/20 text-sky-200 border-sky-400/35",
      };
  }
}

function formatArchetypeLabel(arch: string): string {
  return arch.replace(/_/g, " ");
}

interface SystemCardEntry {
  ds: DesignSystem;
  globalIndex: number;
  category: Exclude<CategoryFilter, "all">;
  mode: ThemeMode;
  archetype: Archetype;
  seed: number;
  styleId: string;
  typographyLabel: string;
  iframeUrl: string;
}

export function AllSystemsGallery() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("mixed");
  const [archetypeFilter, setArchetypeFilter] = useState<ArchetypeSelection>("auto");
  const [showBoxes, setShowBoxes] = useState(false);
  const [seedOffset, setSeedOffset] = useState(0);

  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<ThemeMode>("dark");
  const [modalArchetype, setModalArchetype] = useState<Archetype>("fintech_dashboard");
  const [modalSeed, setModalSeed] = useState(1);
  const [modalBoxes, setModalBoxes] = useState(false);
  const [inspectorScale, setInspectorScale] = useState<number>(() =>
    typeof window !== "undefined"
      ? Math.min(1, Math.max(0.55, (window.innerHeight - 120) / 844))
      : 1
  );

  useEffect(() => {
    const updateScale = () => {
      setInspectorScale(Math.min(1, Math.max(0.55, (window.innerHeight - 120) / 844)));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const entries = useMemo<SystemCardEntry[]>(() => {
    return DESIGN_SYSTEMS.map((ds, idx) => {
      const cat = getCategory(ds);
      const mode: ThemeMode = modeFilter === "mixed" ? (idx % 2 === 0 ? "dark" : "light") : modeFilter;
      const archetype: Archetype =
        archetypeFilter === "auto"
          ? INTERACTIVE_ARCHETYPES[idx % INTERACTIVE_ARCHETYPES.length]
          : archetypeFilter;
      const seed = seedOffset * 14 + idx + 1;
      const resolved = resolveTheme(ds, mode, seed);
      const params = new URLSearchParams({
        theme: ds.id,
        mode,
        archetype,
        seed: String(seed),
      });
      if (showBoxes) params.set("boxes", "1");

      return {
        ds,
        globalIndex: idx,
        category: cat,
        mode,
        archetype,
        seed,
        styleId: resolved.style.id,
        typographyLabel: resolved.typography.label,
        iframeUrl: `${window.location.pathname}?${params.toString()}`,
      };
    });
  }, [modeFilter, archetypeFilter, showBoxes, seedOffset]);

  const filteredEntries = useMemo(() => {
    if (category === "all") return entries;
    return entries.filter((entry) => entry.category === category);
  }, [entries, category]);

  const inspectedEntry = useMemo(
    () => entries.find((e) => e.ds.id === inspectedId) ?? null,
    [entries, inspectedId]
  );

  useEffect(() => {
    if (!inspectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectedId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectedId]);

  const openInspector = (entry: SystemCardEntry) => {
    setInspectedId(entry.ds.id);
    setModalMode(entry.mode);
    setModalArchetype(entry.archetype);
    setModalSeed(entry.seed);
    setModalBoxes(showBoxes);
  };

  const modalResolved = inspectedEntry
    ? resolveTheme(inspectedEntry.ds, modalMode, modalSeed)
    : null;

  const modalIframeUrl = useMemo(() => {
    if (!inspectedEntry) return "";
    const params = new URLSearchParams({
      theme: inspectedEntry.ds.id,
      mode: modalMode,
      archetype: modalArchetype,
      seed: String(modalSeed),
    });
    if (modalBoxes) params.set("boxes", "1");
    return `${window.location.pathname}?${params.toString()}`;
  }, [inspectedEntry, modalMode, modalArchetype, modalSeed, modalBoxes]);

  return (
    <div
      className="min-h-screen text-slate-100"
      style={{
        background:
          "radial-gradient(circle at 18% 0%, rgba(99, 102, 241, 0.22), transparent 42%), radial-gradient(circle at 86% 12%, rgba(56, 189, 248, 0.16), transparent 40%), #060913",
      }}
    >
      {/* Sticky Glassmorphic Control Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060913]/80 backdrop-blur-xl">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-sky-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    element · All 14 Design Systems Gallery
                  </h1>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-sky-300 border border-white/10">
                    Clean-Room OSS DOM Synth
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Live rendered mobile screens across Real UI Libraries, Standard Systems, and Custom Styled Treatments — click any phone to inspect full-size.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBoxes((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  showBoxes
                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-sm shadow-emerald-500/20"
                    : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>Show GT Boxes</span>
              </button>

              <button
                type="button"
                onClick={() => setSeedOffset((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/40 hover:bg-indigo-500/30 transition"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle Seeds ({seedOffset})</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All (14)" },
                  { id: "custom", label: "Custom Styled (6)" },
                  { id: "real", label: "Real Libraries (2)" },
                  { id: "standard", label: "Standard (6)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                    category === tab.id
                      ? "bg-white text-slate-950 border-white"
                      : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Mode Toggle & Archetype Selector */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10">
                {(["mixed", "dark", "light"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeFilter(m)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize transition ${
                      modeFilter === m
                        ? "bg-sky-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span>Archetype</span>
                <select
                  value={archetypeFilter}
                  onChange={(e) => setArchetypeFilter(e.target.value as ArchetypeSelection)}
                  className="bg-[#0d1324] text-slate-200 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-sky-400"
                >
                  <option value="auto">Varied (Auto)</option>
                  {ARCHETYPES.map((arch) => (
                    <option key={arch} value={arch}>
                      {formatArchetypeLabel(arch)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
      </header>

      {/* Gallery Grid */}
      <main className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredEntries.map((entry) => {
            const badge = formatCategoryBadge(entry.category);
            return (
              <div
                key={entry.ds.id}
                role="button"
                tabIndex={0}
                onClick={() => openInspector(entry)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openInspector(entry);
                  }
                }}
                className="group rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-sky-400/40 transition-all p-4 flex flex-col items-center gap-3.5 cursor-pointer shadow-xl shadow-black/30"
              >
                {/* Card Header Metadata */}
                <div className="w-full flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-white truncate group-hover:text-sky-300 transition">
                      {entry.ds.label}
                    </h2>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-slate-400">
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-200 uppercase">
                      {entry.ds.platform}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300">
                      {entry.ds.license}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300">
                      {entry.mode}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="truncate font-mono text-indigo-300">{entry.styleId}</span>
                    <span className="truncate">{entry.typographyLabel}</span>
                  </div>
                </div>

                {/* Scaled Phone Frame (242x524 container wrapping 390x844 @ scale(0.62)) */}
                <div className="p-1.5 rounded-[28px] bg-slate-900/90 border border-white/15 shadow-2xl shadow-black/60 group-hover:border-sky-400/50 transition">
                  <div
                    className="relative overflow-hidden rounded-[22px] bg-black"
                    style={{ width: "242px", height: "524px" }}
                  >
                    <iframe
                      title={`${entry.ds.label} preview`}
                      src={entry.iframeUrl}
                      loading="lazy"
                      style={{
                        width: "390px",
                        height: "844px",
                        transform: "scale(0.62)",
                        transformOrigin: "top left",
                        border: 0,
                        pointerEvents: "none",
                      }}
                    />
                  </div>
                </div>

                <div className="w-full flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                  <span className="truncate font-mono">{entry.archetype}</span>
                  <span className="text-sky-400 font-medium opacity-80 group-hover:opacity-100">
                    Inspect →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Full-Size Inspector Modal */}
      {inspectedEntry && modalResolved && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setInspectedId(null)}
        >
          <div
            className="w-full max-w-[920px] max-h-[94vh] overflow-y-auto rounded-3xl border border-white/15 bg-[#0b1020] p-5 sm:p-6 flex flex-col md:flex-row gap-6 items-center md:items-start shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Full 390x844 Mobile Frame (responsive height scale) */}
            <div className="shrink-0 p-2 rounded-[36px] bg-slate-950 border border-white/15 shadow-2xl">
              <div
                className="overflow-hidden rounded-[28px] bg-black"
                style={{
                  width: `${Math.round(390 * inspectorScale)}px`,
                  height: `${Math.round(844 * inspectorScale)}px`,
                }}
              >
                <iframe
                  title={`${inspectedEntry.ds.label} full inspector`}
                  src={modalIframeUrl}
                  style={{
                    width: "390px",
                    height: "844px",
                    border: 0,
                    transform: `scale(${inspectorScale})`,
                    transformOrigin: "top left",
                  }}
                />
              </div>
            </div>

            {/* Inspector Controls Panel */}
            <div className="flex-1 w-full flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-sky-400 uppercase tracking-wider">
                    {inspectedEntry.ds.id}
                  </div>
                  <h2 className="text-xl font-bold text-white">{inspectedEntry.ds.label}</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {inspectedEntry.ds.platform.toUpperCase()} · {inspectedEntry.ds.license} ·{" "}
                    <span className="text-indigo-300 font-mono">{modalResolved.style.id}</span> ·{" "}
                    {modalResolved.typography.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedId(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-300">Theme Mode</span>
                  <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10">
                    {(["dark", "light"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModalMode(m)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                          modalMode === m ? "bg-sky-500 text-slate-950" : "text-slate-300"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-300">Archetype</span>
                  <select
                    value={modalArchetype}
                    onChange={(e) => setModalArchetype(e.target.value as Archetype)}
                    className="bg-[#060913] text-slate-200 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-medium max-w-[230px]"
                  >
                    {ARCHETYPES.map((arch) => (
                      <option key={arch} value={arch}>
                        {formatArchetypeLabel(arch)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-300">Random Seed</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalSeed((s) => Math.max(1, s - 1))}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200"
                      aria-label="Previous seed"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-xs px-2 text-white">#{modalSeed}</span>
                    <button
                      type="button"
                      onClick={() => setModalSeed((s) => s + 1)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200"
                      aria-label="Next seed"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-300">GT Bounding Boxes</span>
                  <button
                    type="button"
                    onClick={() => setModalBoxes((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      modalBoxes
                        ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    <Boxes className="w-3.5 h-3.5" />
                    <span>{modalBoxes ? "Boxes On" : "Boxes Off"}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 space-y-1.5 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Treatment:</span>
                  <span className="text-indigo-300">{modalResolved.style.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Typography:</span>
                  <span>{modalResolved.typography.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Density:</span>
                  <span>{modalResolved.density.preset}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Accent:</span>
                  <span>{modalResolved.accentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Radii (card / btn):</span>
                  <span>
                    {modalResolved.radiusCard} / {modalResolved.radiusBtn}
                  </span>
                </div>
              </div>

              <a
                href={modalIframeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition"
              >
                Open Standalone Screen in New Tab ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
