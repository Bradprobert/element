import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { Check, Copy, Cpu, Layers, ScanLine, Terminal, Zap } from "lucide-react";
import { CLASS_COLORS, type SampleDetail, type UIElement } from "../types";

type HeroViewMode = "spatial" | "scanner" | "wireframe";

const STRUCTURAL_CLASSES = new Set(["card", "list_item", "image", "text_label"]);

const LayerSvg: React.FC<{
  elements: UIElement[];
  width: number;
  height: number;
  scanPct: number;
  showAll: boolean;
  showReticles: boolean;
}> = ({ elements, width, height, scanPct, showAll, showReticles }) => (
  <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
    {elements.map((el, idx) => {
      const color = CLASS_COLORS[el.class] || "#6ea8fe";
      const normY = el.y / height;
      const active = showAll || scanPct >= normY * 0.94;
      const bw = el.bbox.width;
      const bh = el.bbox.height;
      const bx = el.bbox.x;
      const by = el.bbox.y;
      const cLen = Math.min(18, bw * 0.25, bh * 0.25);

      return (
        <g
          key={`${el.class}_${idx}`}
          style={{
            opacity: active ? 1 : 0.14,
            transition: "opacity 220ms ease",
          }}
        >
          <rect
            x={bx}
            y={by}
            width={bw}
            height={bh}
            rx={10}
            fill={color}
            fillOpacity={active ? 0.12 : 0.02}
            stroke={color}
            strokeWidth={active ? 2.5 : 1.2}
          />
          {/* Crisp corner brackets on active elements */}
          {active && (
            <g stroke={color} strokeWidth={4} fill="none" strokeLinecap="round">
              <path d={`M ${bx} ${by + cLen} V ${by} H ${bx + cLen}`} />
              <path d={`M ${bx + bw - cLen} ${by} H ${bx + bw} V ${by + cLen}`} />
              <path d={`M ${bx} ${by + bh - cLen} V ${by + bh} H ${bx + cLen}`} />
              <path d={`M ${bx + bw - cLen} ${by + bh} H ${bx + bw} V ${by + bh - cLen}`} />
            </g>
          )}
          {showReticles && active && (
            <g>
              <circle cx={el.x} cy={el.y} r={10} fill="none" stroke={color} strokeWidth={2} strokeOpacity={0.75} />
              <circle cx={el.x} cy={el.y} r={4} fill={color} />
            </g>
          )}
        </g>
      );
    })}
  </svg>
);

export const Hero3D: React.FC<{ samples: SampleDetail[] }> = ({ samples }) => {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [viewMode, setViewMode] = useState<HeroViewMode>("spatial");
  const [scanPct, setScanPct] = useState(0.55);
  const [copied, setCopied] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltY = useSpring(pointerX, { stiffness: 140, damping: 22 });
  const tiltX = useSpring(pointerY, { stiffness: 140, damping: 22 });

  const activeSample = samples[sampleIdx] || null;

  useEffect(() => {
    if (reducedMotion) {
      setScanPct(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      setScanPct((elapsed * 0.24) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const sortedElements = useMemo(() => {
    if (!activeSample) return [];
    return [...activeSample.mergedDetections].sort((a, b) => a.y - b.y || a.x - b.x);
  }, [activeSample]);

  const structuralEls = useMemo(
    () => sortedElements.filter((e) => STRUCTURAL_CLASSES.has(e.class)),
    [sortedElements]
  );

  const interactiveEls = useMemo(
    () => sortedElements.filter((e) => !STRUCTURAL_CLASSES.has(e.class)),
    [sortedElements]
  );

  const visibleLines = useMemo(() => {
    if (!activeSample) return [];
    const h = activeSample.height || 1688;
    const scanned = sortedElements.filter(
      (el) => viewMode === "wireframe" || el.y / h <= scanPct + 0.08
    );
    return scanned.slice(0, 8);
  }, [activeSample, sortedElements, scanPct, viewMode]);

  const latestActive = visibleLines[visibleLines.length - 1] || sortedElements[0] || null;

  const copyInstall = () => {
    navigator.clipboard?.writeText("uvx element-mcp");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx * 10);
    pointerY.set(-ny * 8);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const pose =
    viewMode === "spatial"
      ? { rx: 14, ry: -24, rz: 1.5, z1: 48, z2: 96, z3: 130 }
      : viewMode === "wireframe"
        ? { rx: 12, ry: -20, rz: 1, z1: 40, z2: 80, z3: 112 }
        : { rx: 5, ry: -8, rz: 0, z1: 18, z2: 36, z3: 60 };

  const imgW = activeSample?.width || 780;
  const imgH = activeSample?.height || 1688;

  return (
    <section id="hero" className="relative pt-24 pb-16 overflow-hidden grid-backdrop">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left column: Headline, KPIs, install command, synced MCP stdio terminal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-6 flex flex-col gap-5"
        >
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-300 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Clean-Room Apache-2.0 · Trained on Figma &amp; Open-Source UI Kits
          </div>

          <h1 className="text-4xl sm:text-5xl xl:text-[3.55rem] font-extrabold tracking-[-0.03em] leading-[1.06] text-white">
            Sub-20ms{" "}
            <span className="bg-gradient-to-r from-sky-300 via-indigo-300 to-violet-300 bg-clip-text text-transparent">
              Local Vision
            </span>{" "}
            for Mobile Agents
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
            Replace 2-second multimodal LLM calls with a 3.0M-parameter ONNX detector exposed over an open-source
            Python <code className="text-sky-300 font-mono text-sm">stdio</code> MCP server — returning device-scaled tap
            coordinates across 13 Android &amp; iOS classes.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={copyInstall}
              className="group flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#090f23] border border-sky-400/35 hover:border-sky-300 transition shadow-lg shadow-sky-900/20"
            >
              <Terminal className="w-4 h-4 text-sky-400" />
              <span className="font-mono text-sm text-white">uvx element-mcp</span>
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400 group-hover:text-white" />}
            </button>
            <a
              href="#wireframe-lab"
              className="px-5 py-2.5 rounded-2xl font-semibold text-sm bg-gradient-to-r from-sky-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 transition"
            >
              Explore Wireframe Lab
            </a>
          </div>

          {/* 4 Metric Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "CoreML e2e", value: "14.7 ms", sub: "46.3 FPS stream", tone: "text-emerald-300" },
              { label: "Token Drop", value: "−86.1%", sub: "215 vs 1,545 tok", tone: "text-sky-300" },
              { label: "INT8 Size", value: "3.1 MB", sub: "384×640 static", tone: "text-violet-300" },
              { label: "Vision API", value: "$0.00", sub: "local ONNX stdio", tone: "text-amber-300" },
            ].map((k) => (
              <div key={k.label} className="glass-card rounded-2xl px-3.5 py-2.5">
                <div className={`text-xl font-bold font-mono ${k.tone}`}>{k.value}</div>
                <div className="text-xs font-semibold text-white mt-0.5">{k.label}</div>
                <div className="text-[11px] text-slate-400">{k.sub}</div>
              </div>
            ))}
          </div>

          {/* Live MCP stdio Output Terminal */}
          <div className="glass-card rounded-2xl p-4 font-mono text-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
              <div className="flex items-center gap-2 text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-sky-400" />
                <span>element-mcp · stdio response</span>
              </div>
              <span className="text-emerald-300 flex items-center gap-1">
                <Zap className="w-3 h-3" /> {activeSample?.platform || "android"} · 14.1 ms
              </span>
            </div>
            <div className="space-y-1 min-h-[154px]">
              {visibleLines.length === 0 ? (
                <div className="text-slate-500">Scanning frame buffer...</div>
              ) : (
                visibleLines.map((d, i) => (
                  <div key={`${d.class}_${i}`} className="flex items-center justify-between text-[11px] text-slate-200">
                    <span>
                      <span className="text-slate-500">[{i}]</span>{" "}
                      <span style={{ color: CLASS_COLORS[d.class] || "#6ea8fe" }} className="font-semibold">
                        {d.class}
                      </span>{" "}
                      <span className="text-slate-400">@({d.x},{d.y})</span>{" "}
                      <span className="text-slate-500">
                        {d.bbox.width}×{d.bbox.height}
                      </span>
                    </span>
                    <span className="text-emerald-300">{d.confidence.toFixed(2)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </motion.div>

        {/* Right column: Pure CSS 3D Layered Spatial Panels Stage */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="lg:col-span-6 relative"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.18),rgba(139,92,246,0.11)_46%,transparent_72%)] blur-2xl" />

          <div
            ref={stageRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative h-[580px] lg:h-[630px] w-full rounded-3xl overflow-hidden border border-sky-400/15 bg-gradient-to-b from-[#070c1f]/75 via-[#050816]/55 to-[#040712]/85 backdrop-blur-sm flex items-center justify-center"
            style={{ perspective: "1400px" }}
          >
            {/* Top floating stage badges */}
            <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
              <div className="px-3 py-1 rounded-full bg-[#070d20]/85 border border-white/10 text-[11px] font-mono text-slate-300 backdrop-blur-md">
                {activeSample ? `${activeSample.library} · ${activeSample.mergedDetections.length} detections` : "Loading..."}
              </div>
              <div className="px-3 py-1 rounded-full bg-[#070d20]/85 border border-sky-400/30 text-[11px] font-mono text-sky-200 backdrop-blur-md">
                384×640 · CoreML 14.1ms
              </div>
            </div>

            {/* Subtle perspective floor shadow */}
            <div
              className="pointer-events-none absolute bottom-20 w-[260px] h-[54px] rounded-full bg-sky-500/20 blur-2xl"
              style={{ transform: "rotateX(75deg)" }}
            />

            {/* CSS 3D Spatial Stack Container */}
            <motion.div
              animate={{
                rotateX: pose.rx,
                rotateY: pose.ry,
                rotateZ: pose.rz,
              }}
              transition={{ type: "spring", stiffness: 110, damping: 18 }}
              style={{
                transformStyle: "preserve-3d",
                rotateX: tiltX,
                rotateY: tiltY,
              }}
              className="relative -mt-4 -ml-8 sm:-ml-16 w-[216px] sm:w-[232px] aspect-[390/844]"
            >
              {/* LAYER 0: Base Titanium Smartphone Panel */}
              <div
                className="absolute inset-0 rounded-[36px] p-[7px] bg-gradient-to-br from-slate-700/80 via-slate-900 to-indigo-950/90 border border-sky-300/25 shadow-[0_32px_70px_rgba(0,0,0,0.85)]"
                style={{ transform: "translateZ(0px)", transformStyle: "preserve-3d" }}
              >
                <div className="relative w-full h-full rounded-[30px] overflow-hidden bg-[#060a17] border border-white/10">
                  {activeSample && (
                    <img
                      src={activeSample.image}
                      alt={activeSample.title}
                      className="w-full h-full object-cover transition-opacity duration-300"
                      style={{ opacity: viewMode === "wireframe" ? 0.14 : 1 }}
                    />
                  )}
                  {/* Dynamic Island notch */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-16 h-3.5 rounded-full bg-black/90 border border-white/10" />
                  {/* Subtle glass reflection */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.08]" />
                </div>
              </div>

              {/* LAYER 1: Floating Spatial Panel — Structural Layout (no blur so underlying phone stays razor-sharp) */}
              <motion.div
                animate={{ translateZ: pose.z1 }}
                transition={{ type: "spring", stiffness: 110, damping: 18 }}
                className="absolute inset-0 rounded-[34px] border border-sky-400/40 bg-sky-500/[0.03] shadow-[0_18px_40px_rgba(14,165,233,0.14)] pointer-events-none overflow-hidden"
                style={{ transformStyle: "preserve-3d" }}
              >
                <div className="absolute bottom-2.5 left-3.5 text-[9px] font-mono uppercase tracking-widest text-sky-300/85">
                  L1 · layout
                </div>
                <LayerSvg
                  elements={structuralEls}
                  width={imgW}
                  height={imgH}
                  scanPct={scanPct}
                  showAll={viewMode === "wireframe"}
                  showReticles={false}
                />
              </motion.div>

              {/* LAYER 2: Floating Spatial Panel — Interactive Tap Targets & Scan Laser */}
              <motion.div
                animate={{ translateZ: pose.z2 }}
                transition={{ type: "spring", stiffness: 110, damping: 18 }}
                className="absolute inset-0 rounded-[34px] border border-violet-400/50 bg-violet-500/[0.03] shadow-[0_22px_50px_rgba(139,92,246,0.2)] pointer-events-none overflow-hidden"
                style={{ transformStyle: "preserve-3d" }}
              >
                <div className="absolute bottom-2.5 right-3.5 text-[9px] font-mono uppercase tracking-widest text-violet-300/90">
                  L2 · tap targets
                </div>
                <LayerSvg
                  elements={interactiveEls}
                  width={imgW}
                  height={imgH}
                  scanPct={scanPct}
                  showAll={viewMode === "wireframe"}
                  showReticles={true}
                />
                {/* Sweeping Optical Laser Scan Bar */}
                {viewMode !== "wireframe" && (
                  <div
                    className="absolute left-0 right-0 pointer-events-none"
                    style={{ top: `${(scanPct * 100).toFixed(2)}%` }}
                  >
                    <div className="h-[2px] w-full bg-sky-300 shadow-[0_0_18px_4px_rgba(56,189,248,0.85)]" />
                    <div className="h-12 -mt-12 w-full bg-gradient-to-t from-sky-400/20 to-transparent" />
                  </div>
                )}
              </motion.div>

              {/* LAYER 3: Floating Spatial Telemetry Callout Chips beside the stack */}
              <motion.div
                animate={{ translateZ: pose.z3 }}
                transition={{ type: "spring", stiffness: 110, damping: 18 }}
                className="pointer-events-none absolute -right-40 sm:-right-44 top-16 hidden sm:flex flex-col gap-2.5 w-44"
              >
                <div className="glass-card rounded-xl px-3 py-2 text-[10px] font-mono border border-sky-400/35 shadow-xl">
                  <div className="text-sky-300 font-semibold mb-1">SPATIAL STACK</div>
                  <div className="text-slate-300">L2 · Interactive ({interactiveEls.length})</div>
                  <div className="text-slate-400">L1 · Layout ({structuralEls.length})</div>
                  <div className="text-slate-500">L0 · {activeSample?.platform.toUpperCase() || "UI"} Frame</div>
                </div>

                {latestActive && (
                  <div className="glass-card rounded-xl px-3 py-2 text-[10px] font-mono border border-emerald-400/35 shadow-xl">
                    <div className="text-emerald-300 font-semibold">ACTIVE TARGET</div>
                    <div className="text-white mt-0.5">
                      {latestActive.class} @({latestActive.x},{latestActive.y})
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>

            {/* Bottom single-row floating glass dock */}
            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#070d22]/90 border border-white/10 backdrop-blur-xl shadow-2xl w-max max-w-[96%]">
              <div className="flex items-center gap-1 pr-2 border-r border-white/10">
                {(
                  [
                    { id: "spatial", label: "Spatial Stack", Icon: Layers },
                    { id: "scanner", label: "Scanner", Icon: ScanLine },
                    { id: "wireframe", label: "Wireframe", Icon: Cpu },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setViewMode(id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium whitespace-nowrap transition ${
                      viewMode === id
                        ? "bg-sky-500/25 text-sky-200 border border-sky-400/50"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
              </div>

              {samples.length > 0 && (
                <div className="flex items-center gap-1">
                  {samples.slice(0, 4).map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => setSampleIdx(idx)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-mono uppercase whitespace-nowrap transition ${
                        idx === sampleIdx
                          ? "bg-violet-500/30 text-violet-200 border border-violet-400/50"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {s.platform === "ios" ? "iOS" : "AND"} {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
