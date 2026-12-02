import React, { useEffect, useRef } from "react";
import { mulberry32, type Platform, type ThemeMode } from "../themes";

export type MediaKind = "photo_bokeh" | "street_map" | "candlestick" | "product_shot" | "landscape" | "avatar";

const KINDS: MediaKind[] = ["photo_bokeh", "street_map", "candlestick", "product_shot", "landscape"];

function drawMedia(canvas: HTMLCanvasElement, kind: MediaKind, seed: number, accent: string, dark: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const rng = mulberry32(seed * 4099 + kind.length * 131);

  if (kind === "avatar") {
    const hue = Math.floor(rng() * 360);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `hsl(${hue}, 65%, 52%)`);
    g.addColorStop(1, `hsl(${(hue + 55) % 360}, 70%, 36%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Soft portrait silhouette + rim light
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.25, w * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.38, w * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.85, w * 0.3, h * 0.24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === "street_map") {
    ctx.fillStyle = dark ? "#141d2e" : "#e8edf3";
    ctx.fillRect(0, 0, w, h);
    // Parks & water
    ctx.fillStyle = dark ? "#132a24" : "#cde8d5";
    ctx.fillRect(w * 0.08, h * 0.14, w * 0.28, h * 0.32);
    ctx.fillStyle = dark ? "#102844" : "#b8dcf8";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.bezierCurveTo(w * 0.35, h * 0.65, w * 0.65, h * 0.92, w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    // City street grid
    ctx.strokeStyle = dark ? "#2a3854" : "#ffffff";
    ctx.lineWidth = 4;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (h * i) / 6 + (rng() - 0.5) * 14);
      ctx.lineTo(w, (h * i) / 6 + (rng() - 0.5) * 14);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo((w * i) / 6 + (rng() - 0.5) * 14, 0);
      ctx.lineTo((w * i) / 6 + (rng() - 0.5) * 14, h);
      ctx.stroke();
    }
    // Route highlight & pin
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.72);
    ctx.quadraticCurveTo(w * 0.48, h * 0.36, w * 0.76, h * 0.32);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.32, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.32, 3.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === "candlestick") {
    ctx.fillStyle = dark ? "#0a1020" : "#f8fafc";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.08)";
    ctx.lineWidth = 1;
    for (let y = 1; y < 5; y++) {
      ctx.beginPath();
      ctx.moveTo(0, (h * y) / 5);
      ctx.lineTo(w, (h * y) / 5);
      ctx.stroke();
    }
    const bars = 18;
    const step = w / (bars + 2);
    let price = h * 0.62;
    for (let i = 0; i < bars; i++) {
      const x = (i + 1) * step;
      const delta = (rng() - 0.47) * (h * 0.16);
      const next = Math.max(h * 0.18, Math.min(h * 0.82, price - delta));
      const up = next < price;
      ctx.strokeStyle = up ? "#10b981" : "#ef4444";
      ctx.fillStyle = up ? "#10b981" : "#ef4444";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, Math.min(price, next) - rng() * 10);
      ctx.lineTo(x, Math.max(price, next) + rng() * 10);
      ctx.stroke();
      ctx.fillRect(x - step * 0.28, Math.min(price, next), step * 0.56, Math.max(3, Math.abs(next - price)));
      price = next;
    }
    return;
  }

  if (kind === "product_shot") {
    const hue = Math.floor(rng() * 360);
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, w * 0.75);
    g.addColorStop(0, dark ? `hsl(${hue}, 32%, 28%)` : "#ffffff");
    g.addColorStop(1, dark ? "#0b1120" : `hsl(${hue}, 26%, 88%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.78, w * 0.28, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stylized product silhouette
    const pg = ctx.createLinearGradient(w * 0.3, h * 0.2, w * 0.7, h * 0.75);
    pg.addColorStop(0, accent);
    pg.addColorStop(1, `hsl(${(hue + 40) % 360}, 70%, 42%)`);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.roundRect(w * 0.3, h * 0.2, w * 0.4, h * 0.54, 18);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(w * 0.43, h * 0.34, w * 0.06, h * 0.12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // photo_bokeh or landscape: layered sky/mountains + bokeh lights + subtle film grain
  const hue1 = Math.floor(rng() * 360);
  const hue2 = (hue1 + 48) % 360;
  const sky = ctx.createLinearGradient(0, 0, w, h);
  sky.addColorStop(0, `hsl(${hue1}, 62%, ${dark ? 22 : 42}%)`);
  sky.addColorStop(0.55, `hsl(${hue2}, 58%, ${dark ? 32 : 58}%)`);
  sky.addColorStop(1, `hsl(${(hue2 + 30) % 360}, 45%, ${dark ? 14 : 30}%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  if (kind === "landscape") {
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = `hsla(${hue1}, 32%, ${14 + layer * 8}%, 0.75)`;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const base = h * (0.52 + layer * 0.13);
      for (let x = 0; x <= w; x += w / 6) {
        ctx.lineTo(x, base + (rng() - 0.5) * h * 0.22);
      }
      ctx.lineTo(w, h);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = `hsla(${(hue1 + i * 25) % 360}, 85%, 75%, ${0.1 + rng() * 0.28})`;
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, 8 + rng() * (w * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Subtle photographic grain
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let i = 0; i < 160; i++) {
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }
}

export const RichMedia: React.FC<{
  seed: number;
  accent: string;
  dark: boolean;
  kind?: MediaKind;
  width?: number;
  height?: number;
  className?: string;
}> = ({ seed, accent, dark, kind, width = 320, height = 180, className = "w-full h-full object-cover" }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const resolvedKind = kind || KINDS[Math.abs(seed) % KINDS.length];

  useEffect(() => {
    if (ref.current) {
      drawMedia(ref.current, resolvedKind, seed, accent, dark);
    }
  }, [resolvedKind, seed, accent, dark]);

  return <canvas ref={ref} width={width} height={height} className={className} />;
};

/* -------------------------------------------------------------------------- */
/* Untagged OS Soft Keyboard (Hard-Negative Distractor for Real Devices)      */
/* -------------------------------------------------------------------------- */

const KEY_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["⇧", "z", "x", "c", "v", "b", "n", "m", "⌫"],
];

export const SoftKeyboard: React.FC<{ platform: Platform; mode: ThemeMode }> = ({ platform, mode }) => {
  const dark = mode === "dark";
  const bg = dark ? (platform === "ios" ? "#1c1c1e" : "#151922") : platform === "ios" ? "#d1d5db" : "#e5e9f0";
  const keyBg = dark ? "#3a3a3c" : "#ffffff";
  const fnBg = dark ? "#2c2c2e" : "#adb5bd";
  const fg = dark ? "#f8fafc" : "#111827";

  return (
    <div
      aria-hidden="true"
      className="w-full px-1.5 pt-2 pb-3 select-none shrink-0"
      style={{ background: bg, borderTop: `1px solid ${dark ? "#2c2c2e" : "#cbd5e1"}` }}
    >
      <div className="flex flex-col gap-1.5">
        {KEY_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-1 px-1">
            {row.map((k) => {
              const isFn = k === "⇧" || k === "⌫";
              return (
                <div
                  key={k}
                  className="h-9 flex items-center justify-center text-[13px] font-medium shadow-sm"
                  style={{
                    flex: isFn ? "1.35 1 0%" : "1 1 0%",
                    maxWidth: isFn ? "44px" : "34px",
                    background: isFn ? fnBg : keyBg,
                    color: fg,
                    borderRadius: platform === "ios" ? "6px" : "8px",
                  }}
                >
                  {k}
                </div>
              );
            })}
          </div>
        ))}
        <div className="flex items-center gap-1.5 px-1">
          <div
            className="h-9 px-3 flex items-center justify-center text-[11px] font-semibold"
            style={{ background: fnBg, color: fg, borderRadius: "6px", width: "22%" }}
          >
            123
          </div>
          <div
            className="h-9 flex-1 flex items-center justify-center text-[12px]"
            style={{ background: keyBg, color: fg, borderRadius: "6px" }}
          >
            space
          </div>
          <div
            className="h-9 px-3 flex items-center justify-center text-[11px] font-semibold"
            style={{ background: platform === "ios" ? "#0a84ff" : "#2563eb", color: "#fff", borderRadius: "6px", width: "22%" }}
          >
            Go
          </div>
        </div>
      </div>
    </div>
  );
};
