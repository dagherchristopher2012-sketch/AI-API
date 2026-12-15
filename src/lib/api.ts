/**
 * Address of the optional Worker (worker/), set at build time with NEXT_PUBLIC_API_URL.
 * Public by design: it is an address, never a key. Without it, the site works fully offline
 * from its own data; only the AI claim check and the shared learning totals are unavailable.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || null;
