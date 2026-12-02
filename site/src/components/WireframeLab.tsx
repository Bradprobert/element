import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Eye, Layers, SlidersHorizontal } from "lucide-react";
import { CLASS_COLORS, type SampleDetail, type UIElement } from "../types";

export const WireframeLab: React.FC<{ samples: SampleDetail[]; taxonomy: string[] }> = ({ samples, taxonomy }) => {
  const [selectedId, setSelectedId] = useState<string>(samples[0]?.id || "");
  const [minConf, setMinConf] = useState(0.25);
  const [useMerged, setUseMerged] = useState(true);
  const [showGroundTruth, setShowGroundTruth] = useState(false);
  const [coordMode, setCoordMode] = useState<"px" | "ios_pt">("px");
  const [outputTab, setOutputTab] = useState<"compact" | "tap_only" | "json">("compact");
  const [activeClasses, setActiveClasses] = useState<Set<string>>(() => new Set(taxonomy));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sample = useMemo(
    () => samples.find((s) => s.id === selectedId) || samples[0] || null,
    [samples, selectedId]
  );

  const detections = useMemo(() => {
    if (!sample) return [];
    const base = showGroundTruth
      ? sample.groundTruth
      : useMerged
        ? sample.mergedDetections
        : sample.rawDetections;
    return base
      .filter((d) => d.confidence >= minConf && activeClasses.has(d.class))
      .sort((a, b) => a.y - b.y || a.x - b.x);
  }, [sample, showGroundTruth, useMerged, minConf, activeClasses]);

  const toggleClass = (cls: string) => {
    setActiveClasses((prev) => {
      const next = new Set(prev);
      if (next.has(cls)) next.delete(cls);
      else next.add(cls);
      return next;
    });
  };

  const scaleDiv = coordMode === "ios_pt" ? 2 : 1;
  const formatLine = (d: UIElement, i: number) => {
    const x = Math.round(d.x / scaleDiv);
    const y = Math.round(d.y / scaleDiv);
    const w = Math.round(d.bbox.width / scaleDiv);
    const h = Math.round(d.bbox.height / scaleDiv);
    if (outputTab === "tap_only") return `[${i}] ${d.class} @(${x},${y})`;
    return `[${i}] ${d.class} @(${x},${y}) ${w}x${h} ${d.confidence.toFixed(2)}`;
  };

  if (!sample) return null;

  const duplicateCount = Math.max(0, sample.rawDetections.length - sample.mergedDetections.length);
  const approxTokens =
    outputTab === "json"
      ? Math.round(detections.length * 36)
      : outputTab === "compact"
        ? Math.round(detections.length * 10.5)
        : Math.round(detections.length * 6.8);

  return (
    <section id="wireframe-lab" className="py-24 max-w-7xl mx-auto px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-10 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-sky-400 mb-2">01 · Interactive Wireframe Lab</div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">Inspect Every Box, Tap Target &amp; Token</h2>
          <p className="text-slate-400 mt-2 max-w-2xl">
            Scrub confidence, compare raw post-NMS detections vs overlap-merged clusters, and hover elements to see
            device-scaled coordinates streamed by <code className="text-sky-300">element-mcp</code>.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
            {detections.length} elements active
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-400/25">
            ~{approxTokens} tokens vs 1,545 image tok
          </span>
        </div>
      </motion.div>

      {/* Screen picker strip */}
      <div className="flex gap-3 overflow-x-auto pb-3 mb-6">
        {samples.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setSelectedId(s.id);
              setHoveredIdx(null);
            }}
            className={`shrink-0 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border transition text-left ${
              s.id === sample.id
                ? "bg-sky-500/15 border-sky-400/60 text-white shadow-lg shadow-sky-900/25"
                : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <img src={s.image} alt={s.title} className="w-8 h-14 object-cover rounded-lg border border-white/10" />
            <div>
              <div className="text-xs font-semibold">{s.title}</div>
              <div className="text-[11px] font-mono text-slate-400">
                {s.platform.toUpperCase()} · {s.width}×{s.height} · {s.mergedDetections.length} boxes
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Phone Wireframe Viewport */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-xs text-slate-400 mb-3 font-mono">
            <span>{sample.library}</span>
            <span>{coordMode === "ios_pt" ? "logical pt (@2x)" : "device px"}</span>
          </div>

          <div className="relative w-[min(340px,100%)] rounded-[28px] overflow-hidden border border-sky-400/30 shadow-2xl bg-black">
            <img src={sample.image} alt={sample.title} className="w-full h-auto block" />
            <svg
              viewBox={`0 0 ${sample.width} ${sample.height}`}
              className="absolute inset-0 w-full h-full"
            >
              {detections.map((d, i) => {
                const col = CLASS_COLORS[d.class] || "#6ea8fe";
                const isHover = hoveredIdx === i;
                return (
                  <g
                    key={`${d.class}_${i}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={d.bbox.x}
                      y={d.bbox.y}
                      width={d.bbox.width}
                      height={d.bbox.height}
                      rx={8}
                      fill={col}
                      fillOpacity={isHover ? 0.28 : 0.08}
                      stroke={col}
                      strokeWidth={isHover ? 5 : 2.5}
                    />
                    <circle cx={d.x} cy={d.y} r={isHover ? 9 : 5} fill={col} />
                    {isHover && (
                      <g>
                        <rect
                          x={d.bbox.x}
                          y={Math.max(4, d.bbox.y - 34)}
                          width={Math.max(150, d.class.length * 16 + 110)}
                          height={28}
                          rx={6}
                          fill="#040712"
                          fillOpacity={0.92}
                          stroke={col}
                          strokeWidth={2}
                        />
                        <text
                          x={d.bbox.x + 8}
                          y={Math.max(23, d.bbox.y - 15)}
                          fill="#ffffff"
                          fontSize="20"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          [{i}] {d.class} {d.confidence.toFixed(2)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Controls + Live MCP Output */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Controls Panel */}
          <div className="glass-card rounded-3xl p-5 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center justify-between text-xs font-mono text-slate-300 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" /> Confidence Threshold
                  </span>
                  <span className="text-sky-300 font-bold">{minConf.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.95"
                  step="0.05"
                  value={minConf}
                  onChange={(e) => setMinConf(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setShowGroundTruth(false);
                    setUseMerged((v) => !v);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${
                    !showGroundTruth && useMerged
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                      : "bg-white/5 border-white/10 text-slate-300"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {useMerged ? `Merged (−${duplicateCount} dups)` : "Raw NMS"}
                </button>

                <button
                  onClick={() => setShowGroundTruth((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition inline-flex items-center gap-1.5 ${
                    showGroundTruth
                      ? "bg-violet-500/20 border-violet-400/40 text-violet-200"
                      : "bg-white/5 border-white/10 text-slate-300"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Ground Truth
                </button>

                <button
                  onClick={() => setCoordMode((m) => (m === "px" ? "ios_pt" : "px"))}
                  className="px-3 py-2 rounded-xl text-xs font-mono bg-white/5 border border-white/10 text-slate-300 hover:text-white inline-flex items-center gap-1.5"
                >
                  <Crosshair className="w-3.5 h-3.5 text-sky-400" />
                  {coordMode === "px" ? "px" : "pt (@2x)"}
                </button>
              </div>
            </div>

            {/* 13-Class Filter Chips */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Filter 13-Class Taxonomy</span>
                <button
                  onClick={() =>
                    setActiveClasses(activeClasses.size === taxonomy.length ? new Set() : new Set(taxonomy))
                  }
                  className="text-sky-400 hover:underline font-mono"
                >
                  {activeClasses.size === taxonomy.length ? "Clear all" : "Select all"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {taxonomy.map((cls) => {
                  const on = activeClasses.has(cls);
                  const col = CLASS_COLORS[cls] || "#6ea8fe";
                  return (
                    <button
                      key={cls}
                      onClick={() => toggleClass(cls)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition ${
                        on ? "text-white" : "opacity-35 text-slate-400 border-white/10"
                      }`}
                      style={
                        on
                          ? { backgroundColor: `${col}22`, borderColor: `${col}88` }
                          : undefined
                      }
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Synchronized Output Serializer Viewer */}
          <div className="glass-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                {(["compact", "tap_only", "json"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setOutputTab(tab)}
                    className={`px-3 py-1 rounded-xl text-xs font-mono transition ${
                      outputTab === tab
                        ? "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-mono text-slate-400">Hover any line to highlight on screen</span>
            </div>

            {outputTab === "json" ? (
              <pre className="bg-[#050917] border border-white/10 rounded-2xl p-4 text-[11px] font-mono text-sky-100 max-h-[360px] overflow-auto">
                {JSON.stringify(detections, null, 2)}
              </pre>
            ) : (
              <div className="bg-[#050917] border border-white/10 rounded-2xl p-3 max-h-[360px] overflow-auto space-y-1 font-mono text-xs">
                {detections.map((d, i) => (
                  <div
                    key={`${d.class}_${i}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition flex items-center justify-between ${
                      hoveredIdx === i ? "bg-sky-500/20 text-white" : "text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    <span>{formatLine(d, i)}</span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: CLASS_COLORS[d.class] || "#6ea8fe" }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
