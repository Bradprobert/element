import React, { useEffect, useState } from "react";
import { CostCalculator } from "./components/CostCalculator";
import { Hero3D } from "./components/Hero3D";
import { McpQuickstart } from "./components/McpQuickstart";
import { Navbar } from "./components/Navbar";
import { PerformanceArena } from "./components/PerformanceArena";
import { PipelineShowcase } from "./components/PipelineShowcase";
import { WireframeLab } from "./components/WireframeLab";
import type { SampleDetail, ShowcaseData } from "./types";

export function App() {
  const [data, setData] = useState<ShowcaseData | null>(null);
  const [samples, setSamples] = useState<SampleDetail[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("./data/showcase.json");
        if (!res.ok) throw new Error(`Failed to load showcase.json (${res.status})`);
        const json: ShowcaseData = await res.json();
        const details = await Promise.all(
          (json.samples || []).map(async (s) => {
            const r = await fetch(`./${s.metaFile}`);
            return (await r.json()) as SampleDetail;
          })
        );
        if (mounted) {
          setData(json);
          setSamples(details);
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Failed to load showcase data");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center text-slate-300">
        <div className="glass-card rounded-3xl p-8 max-w-md">
          <h1 className="text-xl font-bold text-white mb-2">Showcase data not generated yet</h1>
          <p className="text-sm text-slate-400 font-mono">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 font-mono text-sm">
        Initializing 3D UI Vision Showcase...
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero3D samples={samples} />
        <WireframeLab samples={samples} taxonomy={data.taxonomy} />
        <PerformanceArena data={data} />
        <CostCalculator data={data} />
        <PipelineShowcase data={data} />
        <McpQuickstart />
      </main>
    </div>
  );
}

export default App;
