"use client";
/**
 * Site-wide impact counts (worker/src/impact.ts). The page sends only the kind of event, e.g. {"event":"estimate"}:
 * no answers, no AI choice, no prompts a day, no identifiers. Each kind is sent at most once a day from a browser
 * (the dates are remembered in this browser only), and nothing is sent when the browser asks sites not to track it
 * (Global Privacy Control or Do Not Track). Without an API address (NEXT_PUBLIC_API_URL) nothing is sent or shown.
 */
import { useEffect, useRef } from "react";
import { API_URL } from "@/lib/api";

const SENT_KEY = "impact-sent";
type Event = { event: "estimate" } | { event: "change"; change: string };

function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || navigator.doNotTrack === "1";
}

export function sendImpact(e: Event) {
  if (!API_URL || typeof window === "undefined" || optedOut()) return;
  const key = e.event === "change" ? `change:${e.change}` : e.event;
  const today = new Date().toISOString().slice(0, 10);
  let sent: Record<string, string> = {};
  try {
    sent = JSON.parse(localStorage.getItem(SENT_KEY) ?? "{}") as Record<string, string>;
  } catch {}
  if (sent[key] === today) return;
  sent[key] = today;
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(sent));
  } catch {}
  fetch(`${API_URL}/api/impact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(e),
    keepalive: true,
    credentials: "omit",
  }).catch(() => {});
}

/**
 * Count "worked out their own estimate" once the person has changed an input and left it for a few seconds.
 * Changes in the first second are the page restoring this browser's earlier answers, not the person, so they don't count.
 */
export function useEstimateSignal(deps: unknown[]) {
  const mounted = useRef(0);
  useEffect(() => {
    mounted.current = Date.now();
  }, []);
  useEffect(() => {
    if (!mounted.current || Date.now() - mounted.current < 1000) return;
    const t = setTimeout(() => sendImpact({ event: "estimate" }), 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export interface PublishedImpact {
  since: string;
  all: { estimate: number; change: number; claim: number };
  thisMonth: { month: string; estimate: number; change: number; claim: number };
  topChanges: { id: string; n: number }[] | null;
  minForBreakdown: number;
}

export async function loadImpact(signal?: AbortSignal): Promise<PublishedImpact | null> {
  if (!API_URL) return null;
  try {
    const r = await fetch(`${API_URL}/api/impact`, { signal, credentials: "omit" });
    if (!r.ok) return null;
    return (await r.json()) as PublishedImpact;
  } catch {
    return null;
  }
}
