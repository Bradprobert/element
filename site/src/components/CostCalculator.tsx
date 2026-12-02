import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Coins, Clock, Sparkles } from "lucide-react";
import type { ShowcaseData } from "../types";

export const CostCalculator: React.FC<{ data: ShowcaseData }> = ({ data }) => {
  const models = data.llmComparison.models;
  const [selectedId, setSelectedId] = useState(models[0]?.id || "claude-sonnet-4");
  const [dailyRuns, setDailyRuns] = useState(250);
  const [stepsPerRun, setStepsPerRun] = useState(20);

  const baseline = useMemo(
    () => models.find((m) => m.id === selectedId) || models[0],
    [models, selectedId]
  );

  const monthlyScreens = dailyRuns * stepsPerRun * 30;
  const rawMonthlyCost = (monthlyScreens / 1000) * baseline.raw_cost_per_1k_usd;
  const hybridMonthlyCost = (monthlyScreens / 1000) * baseline.hybrid_cost_per_1k_usd;
  const savedHybridMonthly = Math.max(0, rawMonthlyCost - hybridMonthlyCost);
  const savedLocalMonthly = rawMonthlyCost;
  const hoursSavedMonthly =
    ((baseline.latency_p50_ms - data.llmComparison.local_runtime.coreml_p50_ms) * monthlyScreens) / 1000 / 3600;

  return (
    <section id="cost-calculator" className="py-24 max-w-7xl mx-auto px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-10"
      >
        <div className="text-xs font-mono uppercase tracking-[0.2em] text-violet-400 mb-2">
          03 · Economics &amp; Token Savings
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Cut Vision Token Spend by {baseline.token_reduction_pct}% — or Run 100% Free Locally
        </h2>
        <p className="text-slate-400 mt-2 max-w-2xl">
          Compare sending raw mobile screenshots to frontier Vision LLMs vs streaming{" "}
          <code className="text-sky-300">element-mcp</code> compact element lists (215 tok/screen) or pure local execution.
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-6">
          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-slate-400 block mb-2.5">
              Baseline Multimodal LLM
            </label>
            <div className="grid grid-cols-2 gap-2">
              {models.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    m.id === baseline.id
                      ? "bg-violet-500/20 border-violet-400/60 text-white"
                      : "bg-white/[0.03] border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{m.name}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    ${m.raw_cost_per_1k_usd.toFixed(2)} / 1k · {m.latency_p50_ms}ms
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className="text-slate-300">Daily Agent Runs</span>
                <span className="text-sky-300 font-bold">{dailyRuns.toLocaleString()} / day</span>
              </div>
              <input
                type="range"
                min="25"
                max="2500"
                step="25"
                value={dailyRuns}
                onChange={(e) => setDailyRuns(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className="text-slate-300">Screens per Run</span>
                <span className="text-sky-300 font-bold">{stepsPerRun} screens</span>
              </div>
              <input
                type="range"
                min="5"
                max="60"
                step="1"
                value={stepsPerRun}
                onChange={(e) => setStepsPerRun(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-200/90">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>{data.llmComparison.caveat}</span>
          </div>
        </div>

        {/* Live Savings Dashboard */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <Coins className="w-4 h-4 text-emerald-400" /> Monthly Saved (Pure Local)
              </div>
              <div className="text-3xl font-extrabold font-mono text-emerald-300">
                ${savedLocalMonthly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                ${(savedLocalMonthly * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })} / yr vs {baseline.name}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <Sparkles className="w-4 h-4 text-sky-400" /> Monthly Saved (Hybrid Text)
              </div>
              <div className="text-3xl font-extrabold font-mono text-sky-300">
                ${savedHybridMonthly.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                {baseline.token_reduction_pct}% fewer input tokens
              </div>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <Clock className="w-4 h-4 text-violet-400" /> Wait Eliminated
              </div>
              <div className="text-3xl font-extrabold font-mono text-violet-300">
                {hoursSavedMonthly.toFixed(0)} hrs/mo
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                {baseline.speedup_vs_coreml}× faster per step
              </div>
            </div>
          </div>

          {/* All-model Comparison Table */}
          <div className="glass-card rounded-3xl p-6 overflow-x-auto">
            <h3 className="text-sm font-bold text-white mb-4">
              Cost &amp; Speed Matrix ({monthlyScreens.toLocaleString()} screens / month)
            </h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 border-b border-white/10 font-mono uppercase">
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 px-3 text-right">Raw Image / 1k</th>
                  <th className="py-2 px-3 text-right">Hybrid Compact / 1k</th>
                  <th className="py-2 px-3 text-right">Token Drop</th>
                  <th className="py-2 pl-3 text-right">Speedup (CoreML)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {models.map((m) => (
                  <tr key={m.id} className={m.id === baseline.id ? "bg-sky-500/10 text-white" : "text-slate-300"}>
                    <td className="py-2.5 pr-3 font-sans font-semibold">{m.name}</td>
                    <td className="py-2.5 px-3 text-right text-rose-300">${m.raw_cost_per_1k_usd.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right text-sky-300">${m.hybrid_cost_per_1k_usd.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-300">−{m.token_reduction_pct}%</td>
                    <td className="py-2.5 pl-3 text-right text-violet-300">{m.speedup_vs_coreml}×</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
