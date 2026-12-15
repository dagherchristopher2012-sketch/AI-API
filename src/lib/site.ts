/** Site-wide constants. The product name is a working title until the owner chooses one. */
export const SITE = {
  name: "AI Water Guide",
  tagline: "Less than you think. More than zero. Better by design.",
  description:
    "A free, evidence-based guide to how much water AI uses, why the numbers differ, and what you can do about it.",
} as const;

export const NAV = [
  { href: "/calculate/", label: "Calculate" },
  { href: "/optimize/", label: "Optimize" },
  { href: "/explore/", label: "Explore" },
  { href: "/fact-check/", label: "Fact-Check" },
  { href: "/learn/", label: "Learn" },
  { href: "/solutions/", label: "Solutions" },
  { href: "/research/", label: "Research" },
] as const;
