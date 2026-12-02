import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Database, Sparkles } from "lucide-react";
import { CLASS_COLORS, type ShowcaseData } from "../types";

export const PipelineShowcase: React.FC<{ data: ShowcaseData }> = ({ data }) => {
  const perClass = Object.entries(data.accuracy.per_class || {});
  const isVerified = data.status === "verified_run";

  return (
    <section id="pipeline" className="py-24 max-w-7xl mx-auto px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-10 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-sky-400 mb-2">
            04 · Clean-Room Data Factory &amp; Validation
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Zero Legacy Datasets. 100% Open UI Libraries &amp; Figma.
          </h2>
          <p className="text-slate-400 mt-2 max-w-2xl">
            Every training image and bounding box is manufactured cleanly under Apache-2.0 from Material 3, Cupertino iOS 18,
            Ionic, AntD Mobile, shadcn, and Community Figma kits.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono border ${
            isVerified
              ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
              : "bg-amber-500/15 border-amber-400/35 text-amber-200"
          }`}
        >
          {isVerified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
          {isVerified ? "Verified Checkpoint Eval" : "Target Architecture Baseline (awaiting full GPU checkpoint)"}
        </span>
      </motion.div>

      {/* Animated SVG Architecture Flow */}
      <div className="glass-card rounded-3xl p-6 mb-6 overflow-hidden">
        <svg viewBox="0 0 1000 220" className="w-full h-auto">
          <defs>
            <linearGradient id="pipeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0L10,5L0,10z" fill="#6ea8fe" />
            </marker>
          </defs>

          {[
            { x: 20, y: 20, w: 210, h: 78, title: "Figma Synthesizer Plugin", sub: "Community kits · sharedPluginData", col: "#38bdf8" },
            { x: 20, y: 120, w: 210, h: 78, title: "Playwright OSS DOM", sub: "M3 · iOS 18 · Ionic · shadcn", col: "#a78bfa" },
            { x: 280, y: 70, w: 200, h: 78, title: "Clean-Room Builder", sub: "Group-hash splits · 2x aug · calib", col: "#6ea8fe" },
            { x: 530, y: 70, w: 200, h: 78, title: "YOLOv8n (384×640)", sub: "Cloud GPU -> INT8 QDQ ONNX", col: "#fbbf24" },
            { x: 780, y: 70, w: 200, h: 78, title: "element-mcp (stdio)", sub: "CoreML/CPU · Tap coords · 14ms", col: "#34d399" },
          ].map((n) => (
            <g key={n.title}>
              <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="14" fill="#0b1228" stroke={n.col} strokeWidth="1.6" />
              <text x={n.x + 14} y={n.y + 34} fill="#ffffff" fontSize="13" fontWeight="700" fontFamily="Inter,sans-serif">
                {n.title}
              </text>
              <text x={n.x + 14} y={n.y + 56} fill="#94a3b8" fontSize="11" fontFamily="monospace">
                {n.sub}
              </text>
            </g>
          ))}

          <g fill="none" stroke="url(#pipeGrad)" strokeWidth="2" markerEnd="url(#arrow)">
            <path d="M230,59 C255,59 255,100 280,100" />
            <path d="M230,159 C255,159 255,118 280,118" />
            <path d="M480,109 H530" />
            <path d="M730,109 H780" />
          </g>
        </svg>
      </div>

      {/* 13-Class AP50 Breakdown + Platform Parity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" /> 13-Class AP50 Coverage
            </h3>
            <span className="text-sm font-mono text-emerald-300 font-bold">
              mAP50: {(data.accuracy.map50 * 100).toFixed(1)}%
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {perClass.map(([cls, metrics]) => (
              <div key={cls} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-200">{cls}</span>
                  <span className="text-slate-300">{(metrics.ap50 * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#060b1d] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${metrics.ap50 * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: CLASS_COLORS[cls] || "#6ea8fe" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 glass-card rounded-3xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white mb-4">Platform &amp; Scale Recall</h3>
            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between p-3 rounded-2xl bg-[#060b1d] border border-white/10">
                <span className="text-slate-400">Android mAP50</span>
                <span className="text-emerald-300 font-bold">
                  {((data.accuracy.by_platform_map50.android || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-2xl bg-[#060b1d] border border-white/10">
                <span className="text-slate-400">iOS mAP50</span>
                <span className="text-sky-300 font-bold">
                  {((data.accuracy.by_platform_map50.ios || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-2xl bg-[#060b1d] border border-white/10">
                <span className="text-slate-400">Large (&ge;32 px)</span>
                <span className="text-white font-bold">
                  {((data.accuracy.size_recall.large_ge32 || 0) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-2xl bg-[#060b1d] border border-white/10">
                <span className="text-slate-400">Medium (16–32 px)</span>
                <span className="text-white font-bold">
                  {((data.accuracy.size_recall.medium_16_32 || 0) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-2xl bg-[#060b1d] border border-white/10">
                <span className="text-slate-400">Small (&lt;16 px)</span>
                <span className="text-amber-300 font-bold">
                  {((data.accuracy.size_recall.small_lt16 || 0) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 leading-relaxed">
            Validation data is generated automatically via{" "}
            <code className="text-sky-300 font-mono">python -m figma_ui_trainer.eval.export_site_data</code>.
          </div>
        </div>
      </div>
    </section>
  );
};
