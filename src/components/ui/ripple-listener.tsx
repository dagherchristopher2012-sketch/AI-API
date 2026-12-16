"use client";
import { useEffect } from "react";

/**
 * Water rings on every button. A lighter cousin of WaterRippleButton (which draws real refraction with WebGL and is kept
 * for the two main actions: browsers allow only about 16 WebGL canvases a page, so it can't go on every button).
 * Pressing any button or button-styled link sends two or three thin rings out from the press point, like a drop on water,
 * clipped to the button's shape. Mounted once in the layout; it listens on the document, so new buttons need nothing.
 * With reduced motion it shows a soft glow that fades, with no movement. Keyboard presses ripple from the centre.
 */
const SELECTOR = [
  "button:not(.ui-water-btn):not(:disabled)",
  ".btn",
  ".textbtn",
  ".chip",
  ".pill-white",
  ".pill-glass",
  ".choice",
  "[role='option']",
  "details.fold > summary",
].join(",");

function ripple(el: HTMLElement, x: number, y: number) {
  if (el.closest("[data-no-ripple]")) return;
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { width: w, height: h } = el.getBoundingClientRect();
  const layer = document.createElement("span");
  layer.className = "water-ripple";
  layer.setAttribute("aria-hidden", "true");
  el.appendChild(layer);

  if (reduce) {
    layer.style.setProperty("--x", `${x}px`);
    layer.style.setProperty("--y", `${y}px`);
    layer.classList.add("water-ripple--still");
    layer.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 650, easing: "ease-out" });
    setTimeout(() => layer.remove(), 700);
    return;
  }

  const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 2;
  const rings = 3;
  let last = 0;
  for (let i = 0; i < rings; i++) {
    const ring = document.createElement("span");
    ring.className = i === 0 ? "water-ripple__ring water-ripple__ring--first" : "water-ripple__ring";
    Object.assign(ring.style, { left: `${x - reach / 2}px`, top: `${y - reach / 2}px`, width: `${reach}px`, height: `${reach}px` });
    layer.appendChild(ring);
    const duration = 900 + i * 120;
    const delay = i * 110;
    last = Math.max(last, duration + delay);
    ring.animate?.(
      [
        { transform: "scale(0.04)", opacity: 0.75 * 0.62 ** i },
        { transform: "scale(1)", opacity: 0 },
      ],
      { duration, delay, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "both" },
    );
  }
  // Finish on a timer: animations pause in background tabs.
  setTimeout(() => layer.remove(), last + 80);
}

export function RippleListener() {
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(SELECTOR);
      if (!el) return;
      const r = el.getBoundingClientRect();
      ripple(el, e.clientX - r.left, e.clientY - r.top);
    };
    const key = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
      const el = document.activeElement as HTMLElement | null;
      if (!el?.matches?.(SELECTOR)) return;
      const r = el.getBoundingClientRect();
      ripple(el, r.width / 2, r.height / 2);
    };
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, []);
  return null;
}
