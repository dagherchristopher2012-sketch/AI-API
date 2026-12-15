import type { NextConfig } from "next";

// Static export: the whole site is plain HTML/CSS/JS served from a CDN.
// The only server code (fact-checker, coach) lives in a separate Worker (Stage 4).
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: { tsconfigPath: "tsconfig.build.json" },
};
export default config;
