/**
 * Writes out/_headers (Cloudflare Pages format) after the build: security headers and caching.
 * The content security policy allows the Worker's origin only when NEXT_PUBLIC_API_URL is set.
 */
import { writeFileSync } from "node:fs";

// Next reads .env.production itself; this script runs outside Next, so read it here too.
import { existsSync, readFileSync } from "node:fs";
if (!process.env.NEXT_PUBLIC_API_URL && existsSync(".env.production")) {
  const m = readFileSync(".env.production", "utf8").match(/^NEXT_PUBLIC_API_URL=(.+)$/m);
  if (m?.[1]) process.env.NEXT_PUBLIC_API_URL = m[1].trim();
}
const api = process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).origin : "";
const csp = [
  "default-src 'self'",
  // Next.js static export inlines small bootstrap scripts; there is no server to add nonces.
  // Using a Spline scene (src/components/ui/splite.tsx) would also need 'wasm-unsafe-eval' here, and
  // https://prod.spline.design https://cdn.spline.design https://unpkg.com in connect-src.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self'${api ? ` ${api}` : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const headers = `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/data/*
  Cache-Control: public, max-age=86400
`;
writeFileSync("out/_headers", headers);
console.log(`Wrote out/_headers${api ? ` (API: ${api})` : " (no API configured)"}`);
