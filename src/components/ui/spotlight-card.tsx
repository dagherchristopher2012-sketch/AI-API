"use client";
import { useEffect, type HTMLAttributes, type ReactNode } from "react";

/**
 * A card whose border and surface catch a soft light where the pointer is. From the 21st.dev "Spotlight Card"
 * (GlowCard), adapted: the site's water blues (hue 195–225) instead of a rainbow sweep, the site's card surface and
 * border, one shared pointer listener for every card on the page instead of one each, the styles moved to
 * globals.css (`[data-glow]`), and no `touch-action: none`, which would stop phones scrolling over a card.
 * Under reduced motion it is a plain card.
 */
let listening = false;
/** Start the one shared pointer listener (safe to call many times). */
export function listenForGlow() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  const root = document.documentElement;
  document.addEventListener(
    "pointermove",
    (e) => {
      root.style.setProperty("--glow-x", e.clientX.toFixed(1));
      root.style.setProperty("--glow-xp", (e.clientX / window.innerWidth).toFixed(3));
      root.style.setProperty("--glow-y", e.clientY.toFixed(1));
    },
    { passive: true },
  );
}

export function GlowCard({
  children,
  className = "",
  as: Tag = "div",
  ...rest
}: { children: ReactNode; className?: string; as?: "div" | "article" | "li" | "section" } & Omit<HTMLAttributes<HTMLElement>, "children" | "className">) {
  useEffect(listenForGlow, []);
  return (
    <Tag {...rest} data-glow className={`glow-card glow ${className}`}>
      <div data-glow aria-hidden />
      {children}
    </Tag>
  );
}

/** Mount once (in the layout) so any element with the `glow` class lights up, not only <GlowCard>. */
export function GlowListener() {
  useEffect(listenForGlow, []);
  return null;
}
