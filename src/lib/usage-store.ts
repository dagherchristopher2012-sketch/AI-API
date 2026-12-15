import type { CalcBoundary, ProfileId } from "./calculator-types";

/**
 * Optional, anonymous preferences kept only in this browser (localStorage), so the Optimizer can
 * start from the Calculator's answers. Nothing here is sent anywhere.
 */
export interface StoredUsage {
  providerId: string;
  prompts: number;
  profile: ProfileId;
  boundary: CalcBoundary;
}

const KEY = "aiwg.usage.v1";

export function loadUsage(): Partial<StoredUsage> {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    if (!raw) return {};
    const v = JSON.parse(raw) as Partial<StoredUsage>;
    const out: Partial<StoredUsage> = {};
    if (typeof v.providerId === "string") out.providerId = v.providerId;
    if (typeof v.prompts === "number" && Number.isFinite(v.prompts)) out.prompts = Math.max(0, Math.min(1000, Math.round(v.prompts)));
    if (v.profile === "everyday" || v.profile === "mixed") out.profile = v.profile;
    if (v.boundary === "on-site" || v.boundary === "on-site-plus-electricity" || v.boundary === "lifecycle") out.boundary = v.boundary;
    return out;
  } catch {
    return {};
  }
}

export function saveUsage(u: StoredUsage) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(u));
  } catch {
    /* storage blocked: the tools still work, they just don't remember */
  }
}
