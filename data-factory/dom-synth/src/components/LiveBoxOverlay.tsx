import React, { useEffect, useState } from "react";
import type { UiClass } from "./ScreenBlocks";

interface OverlayBox {
  id: number;
  label: UiClass;
  left: number;
  top: number;
  width: number;
  height: number;
  color: string;
}

const CLASS_COLORS: Record<UiClass, string> = {
  button: "#fb7185",
  text_input: "#4ade80",
  checkbox: "#38bdf8",
  radio: "#fb923c",
  toggle: "#c084fc",
  icon: "#22d3ee",
  text_label: "#f472b6",
  image: "#a3e635",
  tab: "#2dd4bf",
  list_item: "#fbbf24",
  card: "#f87171",
  dropdown: "#60a5fa",
  spinner: "#34d399",
};

function collectVisibleBoxes(): OverlayBox[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (vw <= 0 || vh <= 0) return [];

  const overlayEls = Array.from(document.querySelectorAll<HTMLElement>('[data-overlay-surface="true"]'));
  const overlayRects = overlayEls
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0);

  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-ui-class]"));
  const boxes: OverlayBox[] = [];
  let nextId = 0;

  for (const el of nodes) {
    const rawLabel = el.getAttribute("data-ui-class") as UiClass | null;
    if (!rawLabel || !(rawLabel in CLASS_COLORS)) continue;

    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
      continue;
    }

    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue;

    const x1 = Math.max(0, r.left);
    const y1 = Math.max(0, r.top);
    const x2 = Math.min(vw, r.right);
    const y2 = Math.min(vh, r.bottom);
    const width = x2 - x1;
    const height = y2 - y1;
    if (width <= 1 || height <= 1) continue;

    if (overlayRects.length > 0) {
      const cx = (x1 + x2) * 0.5;
      const cy = (y1 + y2) * 0.5;
      let occluded = false;
      for (const { el: overlayEl, rect: or } of overlayRects) {
        if (overlayEl.contains(el)) continue;
        if (cx >= or.left && cx <= or.right && cy >= or.top && cy <= or.bottom) {
          occluded = true;
          break;
        }
      }
      if (occluded) continue;
    }

    boxes.push({
      id: nextId++,
      label: rawLabel,
      left: x1,
      top: y1,
      width,
      height,
      color: CLASS_COLORS[rawLabel],
    });
  }

  return boxes;
}

export function LiveBoxOverlay() {
  const [boxes, setBoxes] = useState<OverlayBox[]>([]);

  useEffect(() => {
    let rafId = 0;
    let timerId = 0;

    const measure = () => {
      setBoxes(collectVisibleBoxes());
    };

    const schedule = () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      rafId = requestAnimationFrame(() => {
        measure();
        // Wait for AntdScreen DOM-tagging useEffect and CSS transitions
        timerId = window.setTimeout(measure, 180);
      });
    };

    schedule();
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
      {boxes.map((box) => (
        <div
          key={box.id}
          style={{
            position: "fixed",
            left: `${box.left}px`,
            top: `${box.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
            border: `1.5px solid ${box.color}`,
            boxSizing: "border-box",
          }}
        >
          <span
            style={{
              position: "absolute",
              left: "-1px",
              top: box.top >= 14 ? "-13px" : "0px",
              background: box.color,
              color: "#060913",
              fontSize: "9px",
              lineHeight: "12px",
              fontWeight: 700,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              padding: "0 3px",
              borderRadius: "2px",
              whiteSpace: "nowrap",
            }}
          >
            {box.label}
          </span>
        </div>
      ))}
    </div>
  );
}
