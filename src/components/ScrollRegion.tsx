import type { ReactNode } from "react";

/**
 * A container that may scroll (a wide table on a phone, a long list). It is focusable and
 * labelled so keyboard users can scroll it with the arrow keys (WCAG 2.1.1).
 */
export function ScrollRegion({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={className}>
      {children}
    </div>
  );
}
