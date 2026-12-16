/** Two thin water lines that close a tinted section. Decorative. */
export function WaveLine({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`wave-line pointer-events-none block h-[70px] w-full ${className}`} viewBox="0 0 1200 70" preserveAspectRatio="none">
      <path d="M0 40 C 100 10, 200 10, 300 38 S 500 66, 600 38 S 800 10, 900 38 S 1100 66, 1200 36" />
      <path d="M0 50 C 120 26, 220 26, 330 48 S 540 72, 650 48 S 860 24, 970 48 S 1130 66, 1200 50" />
    </svg>
  );
}
