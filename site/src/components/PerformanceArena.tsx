import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Gauge, Play, Pause } from "lucide-react";
import type { ShowcaseData } from "../types";

export const PerformanceArena: React.FC<{ data: ShowcaseData }> = ({ data }) => {
  const [running, setRunning] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsedSec((s) => (s >= 10 ? 0 : +(s + 0.05).toFixed(2)));
    }, 50);
    return () => clearInterval(id);
  }, [running]);

  const racers = [
    { name: "element-mcp · CoreML EP (384×640)", fps: 46.3, ms: 14.7, color: "#34d399", badge: "Local NPU/GPU" },
    { name: "element-mcp · CPU INT8 (384×640)", fps: 40.8, ms: 24.5, color: "#38bdf8", badge: "Pure CPU" },
    { name: "element-mcp · CPU FP32 (384×640)", fps: 27.3, ms: 36.6, color: "#6ea8fe", badge: "Baseline CPU" },
    { name: "Claude Sonnet 4 (Vision API)", fps: 0.46, ms: 2150, color: "#f87171", badge: "Cloud VLM" },
  ];

  const maxTotal = Math.max(...data.latencyWaterfall.configs.map((c) => c.total), 80);

  return (
    <section id="benchmarks" className="py-24 max-w-7xl mx-auto px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-10 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-400 mb-2">
            02 · Speed &amp; Latency Arena
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            146× Faster Than Multimodal LLM Vision
          </h2>
          <p className="text-slate-400 mt-2 max-w-2xl">
            Portrait <code className="text-sky-300">384×640</code> static shapes eliminate 40% of wasted letterbox padding FLOPs
            while keeping full vertical phone resolution.
          </p>
        </div>

        <button
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono bg-white/5 border border-white/10 hover:border-sky-400/50 text-white transition"
        >
          {running ? <Pause className="w-3.5 h-3.5 text-amber-300" /> : <Play className="w-3.5 h-3.5 text-emerald-300" />}
          {running ? `Live 10s Race · ${elapsedSec.toFixed(1)}s` : "Paused"}
        </button>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Live Frame Throughput Race */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Frames Processed in {elapsedSec.toFixed(1)}s Window
            </h3>
            <span className="text-[11px] font-mono text-slate-400">looping 10s simulation</span>
          </div>

          <div className="space-y-4">
            {racers.map((r) => {
              const frames = Math.floor(r.fps * elapsedSec);
              const pct = Math.min(100, (frames / 463) * 100);
              return (
                <div key={r.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{r.name}</span>
                    <span className="font-mono text-slate-300">
                      <b style={{ color: r.color }}>{frames}</b> frames · {r.ms} ms
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-[#060b1d] border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-75"
                      style={{
                        width: `${Math.max(1.5, pct)}%`,
                        background: `linear-gradient(90deg, ${r.color}88, ${r.color})`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 640^2 vs 384x640 Letterbox Waste Visual */}
          <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4 items-center">
            <div className="bg-[#060b1d] border border-white/10 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-12 h-12 rounded border border-amber-400/40 bg-amber-500/10 flex items-center justify-center">
                <div className="w-5 h-12 bg-amber-400/30 border-x border-amber-400/60" />
              </div>
              <div className="text-xs">
                <div className="font-mono text-amber-300 font-bold">640×640</div>
                <div className="text-slate-400">409k px · 44% pad</div>
              </div>
            </div>
            <div className="bg-[#060b1d] border border-emerald-400/30 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-8 h-12 rounded border border-emerald-400/50 bg-emerald-500/10 flex items-center justify-center">
                <div className="w-6 h-12 bg-emerald-400/35 border-x border-emerald-400/70" />
              </div>
              <div className="text-xs">
                <div className="font-mono text-emerald-300 font-bold">384×640</div>
                <div className="text-slate-400">245k px · −40% FLOPs</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stacked Latency Waterfall */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Gauge className="w-4 h-4 text-sky-400" />
              End-to-End Stage Waterfall (p50 ms)
            </h3>
            <span className="text-[11px] font-mono text-emerald-300">target &lt; 35 ms</span>
          </div>

          <div className="space-y-3.5">
            {data.latencyWaterfall.configs.map((c, idx) => (
              <div key={c.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-200">{c.name}</span>
                  <span className={`font-mono font-bold ${c.total <= 35 ? "text-emerald-300" : "text-slate-300"}`}>
                    {c.total.toFixed(1)} ms
                  </span>
                </div>
                <div className="h-5 rounded-lg bg-[#060b1d] border border-white/10 overflow-hidden flex">
                  {[
                    { val: c.decode, color: "#a78bfa", label: "decode" },
                    { val: c.letterbox, color: "#c084fc", label: "letterbox" },
                    { val: c.tensorize, color: "#fbbf24", label: "tensorize" },
                    { val: c.infer, color: "#38bdf8", label: "ONNX" },
                    { val: c.nms, color: "#34d399", label: "NMS" },
                  ].map((seg) =>
                    seg.val > 0 ? (
                      <motion.div
                        key={seg.label}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${(seg.val / maxTotal) * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, delay: idx * 0.08 }}
                        title={`${seg.label}: ${seg.val} ms`}
                        style={{ backgroundColor: seg.color }}
                        className="h-full"
                      />
                    ) : null
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2 text-[11px] font-mono text-slate-400">
            {[
              ["#a78bfa", "PNG decode"],
              ["#c084fc", "letterbox"],
              ["#fbbf24", "tensorize"],
              ["#38bdf8", "ONNX infer"],
              ["#34d399", "NMS + merge"],
            ].map(([col, lbl]) => (
              <span key={lbl} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: col }} />
                {lbl}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
