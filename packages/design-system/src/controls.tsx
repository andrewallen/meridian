import { IconButton } from "./components";
import { useDismiss } from "./interaction";
import { Input } from "@base-ui/react/input";
import { Badge } from "./ui/badge";
import React, { useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";

export interface CmdEntry {
  id: string;
  label: string;
  sub?: string;
  tag: string;
  aliases?: string;
  run: () => void;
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
  items,
  q,
  setQ,
  close,
}: {
  label: string;
  placeholder: string;
  empty: string;
  items: CmdEntry[];
  q: string;
  setQ: (query: string) => void;
  close: () => void;
}) {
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
