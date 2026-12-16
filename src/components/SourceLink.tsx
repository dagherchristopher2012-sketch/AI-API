"use client";
import { createContext, useContext } from "react";
import Link from "next/link";

/** Readable names for sources ("Google, 2025"), built on the server from data/sources.json and passed down once. */
const Labels = createContext<Record<string, string>>({});

export function SourceLabels({ value, children }: { value: Record<string, string>; children: React.ReactNode }) {
  return <Labels.Provider value={value}>{children}</Labels.Provider>;
}

export function useSourceLabel(id: string) {
  return useContext(Labels)[id] ?? id;
}

/** A link to a source in the library, named the way a person would cite it. */
export function SourceLink({ id, className }: { id: string; className?: string }) {
  const label = useSourceLabel(id);
  return (
    <Link className={className} href={`/research/#${id}`}>
      {label}
    </Link>
  );
}
