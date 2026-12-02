import React from "react";
import { motion } from "framer-motion";
import { Cpu, Github, Sparkles, Terminal } from "lucide-react";

const LINKS = [
  { href: "#hero", label: "3D Vision" },
  { href: "#wireframe-lab", label: "Wireframe Lab" },
  { href: "#benchmarks", label: "Speed Arena" },
  { href: "#cost-calculator", label: "Cost vs LLMs" },
  { href: "#pipeline", label: "Data Factory" },
  { href: "#quickstart", label: "MCP Setup" },
];

export const Navbar: React.FC = () => {
  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 pointer-events-none">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-7xl mx-auto glass-card rounded-2xl px-4 py-2.5 flex items-center justify-between gap-4 pointer-events-auto"
      >
        <a href="#hero" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-sky-500/25">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div className="leading-none flex items-center">
            <span className="font-bold tracking-tight text-white text-base">element</span>
            <span className="ml-2 text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
              Apache-2.0
            </span>
          </div>
        </a>

        <nav className="hidden lg:flex items-center gap-1 text-xs font-medium text-slate-300">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="px-3 py-1.5 rounded-lg hover:text-white hover:bg-white/5 transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="#quickstart"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono bg-sky-500/15 text-sky-300 border border-sky-400/30 hover:bg-sky-500/25 transition"
          >
            <Terminal className="w-3.5 h-3.5" />
            uvx element-mcp
          </a>
          <a
            href="https://github.com/bradprobert/element"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition"
          >
            <Github className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">GitHub</span>
            <Sparkles className="w-3 h-3 text-amber-300 sm:hidden" />
          </a>
        </div>
      </motion.div>
    </header>
  );
};
