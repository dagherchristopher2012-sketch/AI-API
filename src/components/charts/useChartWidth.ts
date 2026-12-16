"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Measures the chart container so SVGs are drawn at their real pixel width. Text then stays
 * at its stated size on every screen instead of shrinking with a scaled viewBox.
 */
export function useChartWidth(initial = 760) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(Math.max(260, Math.round(el.clientWidth)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    // Draw the chart in the first time it scrolls into view (CSS in globals.css; off under reduced motion).
    el.classList.add("chart-draw");
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { el.dataset.seen = ""; io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  return { ref, width, narrow: width < 560 };
}

/** Rough width of monospace text at a given font size (Atkinson Hyperlegible Mono ≈ 0.6em). */
export const monoWidth = (text: string, size: number) => text.length * size * 0.6;

/** Place a value label right of a mark, or left of it when it would run off the chart. */
export function labelPlacement(markX: number, gap: number, text: string, size: number, width: number) {
  const w = monoWidth(text, size);
  return markX + gap + w <= width ? { x: markX + gap, anchor: "start" as const } : { x: markX - gap, anchor: "end" as const };
}
