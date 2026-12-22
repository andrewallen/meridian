import Fuse from "fuse.js";
import { IconButton } from "./components";
import { useDismiss } from "./interaction";
import { Input } from "@base-ui/react/input";
import { Badge } from "./ui/badge";
import React, { useId, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";

export interface CmdEntry {
  id: string;
  label: string;
  sub?: string;
  tag: string;
  aliases?: string;
  run: () => void;
}

/**
 * Ranked local search over command entries combining exact identifier/name
 * matching, multi-word substring matching and Fuse.js typo-tolerant fuzzy
 * ranking (exact id → exact label → word/alias matches → Fuse.js fuzzy).
 * Consumers must supply only disclosure-approved entries.
 */
export function searchEntries<T extends CmdEntry>(
  entries: readonly T[],
  query: string,
  options?: { limit?: number },
): T[] {
  const limit = options?.limit;
  const trimmed = query.trim();
  if (!trimmed) return limit ? entries.slice(0, limit) : [...entries];

  const needle = trimmed.toLowerCase();
  const words = needle.split(/\s+/).filter(Boolean);

  const exactId: T[] = [];
  const exactLabel: T[] = [];
  const prefixLabel: T[] = [];
  const exactAlias: T[] = [];
  const substringLabel: T[] = [];
  const wordMatches: T[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const id = entry.id.toLowerCase();
    const label = entry.label.toLowerCase();
    if (id === needle) {
      exactId.push(entry);
      seen.add(entry.id);
      continue;
    }
    if (label === needle) {
      exactLabel.push(entry);
      seen.add(entry.id);
      continue;
    }
    const haystack = [entry.label, entry.tag, entry.aliases, entry.sub, entry.id]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (words.every((w) => haystack.includes(w))) {
      const aliasTokens = (entry.aliases ?? "").toLowerCase().split(/[\s,·/|]+/).filter(Boolean);
      const labelTokens = label.split(/[\s,·/|-]+/).filter(Boolean);
      if (label.startsWith(needle)) {
        prefixLabel.push(entry);
      } else if (aliasTokens.includes(needle) || labelTokens.includes(needle)) {
        exactAlias.push(entry);
      } else if (label.includes(needle)) {
        substringLabel.push(entry);
      } else {
        wordMatches.push(entry);
      }
      seen.add(entry.id);
    }
  }

  const ordered = [
    ...exactId,
    ...exactLabel,
    ...prefixLabel,
    ...exactAlias,
    ...substringLabel,
    ...wordMatches,
  ];

  // Supplement with Fuse.js typo-tolerant matches for queries of 2+ characters.
  if (trimmed.length >= 2 && (!limit || ordered.length < limit)) {
    const remaining = entries.filter((e) => !seen.has(e.id));
    if (remaining.length) {
      const fuse = new Fuse(remaining, {
        includeScore: true,
        ignoreLocation: true,
        threshold: 0.32,
        minMatchCharLength: 2,
        keys: [
          { name: "label", weight: 0.45 },
          { name: "aliases", weight: 0.25 },
          { name: "sub", weight: 0.15 },
          { name: "tag", weight: 0.1 },
          { name: "id", weight: 0.05 },
        ],
      });
      for (const hit of fuse.search(trimmed)) {
        ordered.push(hit.item);
        if (limit && ordered.length >= limit) break;
      }
    }
  }

  return limit ? ordered.slice(0, limit) : ordered;
}

// Keys move the active option from the field or list, never from Close.
const step: Record<string, (i: number, last: number, e: React.KeyboardEvent) => number> = {
  ArrowDown: (i, last, e) => (e.metaKey ? last : Math.min(i + 1, last)),
  ArrowUp: (i, _, e) => (e.metaKey ? 0 : Math.max(i - 1, 0)),
  Home: () => 0,
  End: (_, last) => last,
};
const chord: Record<string, string> = { n: "ArrowDown", j: "ArrowDown", p: "ArrowUp", k: "ArrowUp" };
const optionId = (list: string, i: number) => (i < 0 ? undefined : list + "-" + i);

export function CommandSearch({
  label,
  placeholder,
  empty,
  items: suppliedItems,
  q,
  setQ,
  close,
  filter = false,
  limit,
}: {
  label: string;
  placeholder: string;
  empty: string;
  items: CmdEntry[];
  q: string;
  setQ: (query: string) => void;
  close: () => void;
  /** Filter and rank `items` internally via Meridian's Fuse.js-backed `searchEntries`. */
  filter?: boolean;
  /** Maximum results to show when `filter` is enabled. */
  limit?: number;
}) {
  const items = useMemo(
    () => (filter ? searchEntries(suppliedItems, q, { limit }) : suppliedItems),
    [filter, suppliedItems, q, limit],
  );
  const inpRef = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useDismiss(dialog, close);
  const list = useId();
  const [activeId, setActiveId] = useState<string>();
  // The first option is active until a key or the pointer chooses another.
  const active = items.length ? Math.max(0, items.findIndex((it) => it.id === activeId)) : -1;
  const option = (i: number) => optionId(list, i);
  const pointer = useRef(false);
  // Open once with an empty query, whichever setQ the caller passes.
  const clearRef = useRef(setQ);
  clearRef.current = setQ;
  React.useLayoutEffect(() => {
    const el = dialog.current!;
    clearRef.current("");
    el.showModal();
    inpRef.current?.focus();
    return () => el.close();
  }, []);
  React.useLayoutEffect(() => {
    if (!pointer.current) document.getElementById(optionId(list, active) ?? "")?.scrollIntoView({ block: "nearest" });
    pointer.current = false;
  }, [active, items, list]);

  const exec = (entry?: CmdEntry) => {
    if (!entry) return;
    close();
    entry.run();
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if ((e.target as Element).closest("button")) return;
    const key = e.ctrlKey && !e.metaKey ? (chord[e.key] ?? e.key) : e.key;
    if (key === "Enter") {
      e.preventDefault();
      return exec(items[active]);
    }
    if (!step[key]) return;
    e.preventDefault();
    if (items.length) setActiveId(items[step[key](active, items.length - 1, e)].id);
  };

  return (
    <dialog
      ref={dialog}
      className="cmd-backdrop"
      aria-label={label}
      onKeyDownCapture={(e) => {
        // A hover tooltip must not consume the search dialog's Escape.
        if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={dismiss}
    >
      <div className="cmd-modal" tabIndex={-1} onKeyDown={keys} onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={16} />
          <Input
            ref={inpRef}
            className="cmd-input"
            role="combobox"
            aria-label={label}
            aria-autocomplete="list"
            aria-expanded
            aria-controls={list}
            aria-activedescendant={option(active)}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            type="text"
            placeholder={placeholder}
            value={q}
            onChange={(e) => {
              setActiveId(undefined);
              setQ(e.currentTarget.value);
            }}
          />
          <IconButton label="Close search" action={dismiss}>
            <X size={16} />
          </IconButton>
        </div>
        {/* An empty listbox is invalid, so the empty state replaces its role. */}
        <div id={list} className="cmd-results" tabIndex={-1} {...(items.length && { role: "listbox", "aria-label": "Matches" })}>
          {!items.length && <div className="cmd-empty">{empty}</div>}
          {items.map((it, i) => (
            <div
              key={it.id}
              id={option(i)}
              role="option"
              aria-selected={i === active}
              data-selected={i === active}
              className="cmd-item"
              onPointerMove={() => {
                if (i === active) return;
                pointer.current = true;
                setActiveId(it.id);
              }}
              onClick={() => exec(it)}
            >
              <div>
                <strong>{it.label}</strong>
                {it.sub && <div className="cmd-item-sub">{it.sub}</div>}
              </div>
              <Badge variant="secondary" className="cmd-item-tag">
                {it.tag}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}

export { Action as Button } from "./primitives";
