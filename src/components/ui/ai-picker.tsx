"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface AiPickerOption {
  id: string;
  name: string;
  maker: string;
  /** True when the maker publishes its own per-prompt water figure. */
  published: boolean;
}

/**
 * Pick the AI you use. Structure after the "AI Model Selector" (paceui) and "Model Picker" (chatcn) components on
 * 21st.dev: a button showing the current AI, and a panel with a search box and one row per AI (mark, name, maker,
 * a tick on the chosen one). Rewritten without extra packages and in the site's tokens. AIs are grouped by whether
 * their maker publishes a water figure, so nobody mistakes the study range for a measured number.
 *
 * Keyboard: Enter, Space or the arrow keys open it; type to filter; arrows move; Enter picks; Escape closes.
 */
export function AiPicker({
  options,
  value,
  onChange,
  labelledBy,
  className = "",
}: {
  options: AiPickerOption[];
  value: string;
  onChange: (id: string) => void;
  labelledBy?: string;
  className?: string;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const current = options.find((o) => o.id === value) ?? options[0]!;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits = q ? options.filter((o) => `${o.name} ${o.maker}`.toLowerCase().includes(q)) : options;
    // Published first, then the rest, keeping the given order inside each group.
    return [...hits.filter((o) => o.published), ...hits.filter((o) => !o.published)];
  }, [options, query]);
  const firstUnpublished = shown.findIndex((o) => !o.published);

  const openList = () => {
    setQuery("");
    setActive(Math.max(0, [...options.filter((o) => o.published), ...options.filter((o) => !o.published)].findIndex((o) => o.id === value)));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  const pick = (id: string) => {
    onChange(id);
    close();
  };

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(shown.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = shown[active];
      if (o) pick(o.id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-labelledby={labelledBy ? `${labelledBy} ${uid}-value` : undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            openList();
          }
        }}
        className="field flex h-auto min-h-[56px] items-center gap-3 py-2 text-left"
      >
        <Mark option={current} />
        <span id={`${uid}-value`} className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold text-ink">{current.name}</span>
          <span className="block truncate text-[13px] text-ink-muted">{current.maker}</span>
        </span>
        <ChevronDown size={18} aria-hidden className={`shrink-0 text-ink-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="ai-picker-pop card-pop absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden !rounded-2xl p-2">
          <div className="flex items-center gap-2 rounded-xl bg-surface-alt px-3">
            <Search size={16} aria-hidden className="shrink-0 text-ink-muted" />
            <input
              ref={search}
              type="text"
              role="combobox"
              aria-label="Search AIs"
              aria-expanded
              aria-controls={`${uid}-list`}
              aria-activedescendant={shown[active] ? `${uid}-o-${shown[active].id}` : undefined}
              aria-autocomplete="list"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKey}
              placeholder="Search AIs"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-muted"
            />
          </div>
          <ul ref={list} id={`${uid}-list`} role="listbox" aria-label="AIs" className="mt-2 max-h-[min(360px,55vh)] overflow-y-auto overscroll-contain">
            {shown.length === 0 && <li className="px-3 py-4 text-[15px] text-ink-muted">No AI matches “{query}”. Pick “Another AI, or not sure”.</li>}
            {shown.map((o, i) => (
              <li key={o.id} role="presentation">
                {(i === 0 || i === firstUnpublished) && (
                  <p aria-hidden className="px-3 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    {o.published ? "Publishes its own figure" : "No figure of its own: uses the study range"}
                  </p>
                )}
                <div
                  id={`${uid}-o-${o.id}`}
                  role="option"
                  data-i={i}
                  aria-selected={o.id === value}
                  onPointerMove={() => setActive(i)}
                  onClick={() => pick(o.id)}
                  className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors ${i === active ? "bg-surface-tint" : ""}`}
                >
                  <Mark option={o} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{o.name}</span>
                    <span className="block truncate text-[13px] text-ink-muted">
                      {o.maker}
                      {!o.published && <span className="sr-only">, no figure of its own, uses the study range</span>}
                    </span>
                  </span>
                  {o.id === value && <Check size={18} strokeWidth={2.5} aria-hidden className="shrink-0 text-accent" />}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** A small rounded tile with the AI's initials: blue when the maker publishes a figure, grey when it doesn't. */
function Mark({ option }: { option: AiPickerOption }) {
  const letters = option.id === "other" ? "?" : option.name.replace(/^Microsoft /, "").slice(0, 2);
  return (
    <span
      aria-hidden
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-[14px] font-bold ${
        option.published ? "bg-accent-tint text-accent-text" : "bg-surface-tint text-ink-secondary"
      }`}
    >
      {letters}
    </span>
  );
}
