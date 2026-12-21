import { IconButton, type SectionTreatment } from "./components";
import { useDismiss } from "./interaction";
import { Status } from "./patterns";
import { sectionClass, GridTable, Picker } from "./primitives";
import { PageNav, SearchInput } from "./surfaces";
import { Input } from "@base-ui/react/input";
import { Badge } from "./ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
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

export function PagedList<T>({
  title,
  rows,
  total = rows.length,
  fields,
  hint,
  children,
  query,
  setQuery,
  page,
  setPage,
  size,
  setSize,
}: {
  title: string;
  rows: T[];
  total?: number;
  fields: (row: T) => string[];
  hint: string;
  children: (rows: T[]) => React.ReactNode;
  query: string;
  setQuery: (next: string) => void;
  page: number;
  setPage: (next: number) => void;
  size: number;
  setSize: (next: number) => void;
}) {
  const searchId = React.useId();
  const term = query.trim().toLowerCase();
  const matches = term
    ? rows.filter((row) =>
        fields(row).some((value) => value.toLowerCase().includes(term)),
      )
    : rows;
  const last = Math.max(0, Math.ceil(matches.length / size) - 1);
  const current = Math.min(page, last);
  const start = current * size;
  const end = Math.min(start + size, matches.length);
  return (
    <section className="record-list" aria-label={title}>
      <div className="record-filters">
        <div className="record-search-field">
          <label htmlFor={searchId}>Search {title}</label>
          <SearchInput
            id={searchId}
            placeholder={hint}
            value={query}
            onChange={(next) => {
              setQuery(next);
              setPage(0);
            }}
          />
        </div>
        <label>
          Rows per page
          <Picker
            className="input"
            aria-label={`Rows per page for ${title}`}
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(0);
            }}
          >
            {[25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </Picker>
        </label>
      </div>
      <div className="record-pager">
        <Badge variant="secondary" role="status">
          {matches.length
            ? `${start + 1}–${end} of ${matches.length}`
            : "0 matches"}
          {matches.length !== total && ` · ${total} total`}
        </Badge>
        {last > 0 && (
          <PageNav
            label={title + " pages"}
            page={current}
            totalPages={last + 1}
            showBounds
            onPageChange={setPage}
          />
        )}
      </div>
      {matches.length ? (
        <React.Fragment key={start + ":" + size + ":" + query}>
          {children(matches.slice(start, end))}
        </React.Fragment>
      ) : (
        <p>
          {!total
            ? "No records available."
            : "No matching records. Try clearing the filters."}
        </p>
      )}
    </section>
  );
}
const PanelTitle = React.createContext<string | undefined>(undefined);

export function PanelTable({ children, "aria-label": label }: React.PropsWithChildren<{ "aria-label"?: string }>) {
  const heading = React.useContext(PanelTitle);
  return (
    <GridTable className="m-table" aria-label={label} aria-labelledby={label ? undefined : heading}>
      {children}
    </GridTable>
  );
}

export const DetailPanel: React.FC<{
  id?: string;
  tabIndex?: number;
  title?: string;
  sub?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  treatment?: SectionTreatment;
}> = ({
  id,
  tabIndex,
  title,
  sub,
  actions,
  children,
  className,
  treatment = "contained",
}) => {
  const heading = React.useId();
  return (
    <Card
      id={id}
      tabIndex={tabIndex}
      aria-labelledby={title ? heading : undefined}
      className={sectionClass("panel", treatment, className)}
    >
      {(title || actions) && (
        <CardHeader className="panel-head">
          <div>
            {title && (
              <CardTitle>
                <h2 id={heading} className="panel-title">
                  {title}
                </h2>
              </CardTitle>
            )}
            {sub && (
              <CardDescription className="panel-sub">{sub}</CardDescription>
            )}
          </div>
          {actions && (
            <CardAction className="head-actions">{actions}</CardAction>
          )}
        </CardHeader>
      )}
      <CardContent className="m-detail-body">
        <PanelTitle.Provider value={title ? heading : undefined}>
          {children}
        </PanelTitle.Provider>
      </CardContent>
    </Card>
  );
};

export {
  Action as Button,
  Field as TextField,
  Picker as SelectField,
  GridTable as Table,
} from "./primitives";
export { Textarea as TextArea } from "./ui/textarea";

import { rowKeys, buttonKeys } from "./visuals";
export function ActionRow(props: ComponentPropsWithoutRef<"tr">) {
  return <tr className="clickable" {...rowKeys} {...props} onClick={(event)=>{
    event.currentTarget.focus({preventScroll:true});
    props.onClick?.(event);
  }} />;
}
export function LedgerAction(props: ComponentPropsWithoutRef<"div">) {
  return <div className="ledger-row" {...buttonKeys} {...props} />;
}
export function DownloadLink(props: ComponentPropsWithoutRef<"a">) {
  return <a className="btn primary" {...props} />;
}
const swipeExclusions = '.table-wrap, .m-scroll, .m-flow-scroll, input[type="range"], [role="slider"]';

export function SwipePanel({
  stepLayer,
  ...props
}: ComponentPropsWithoutRef<"div"> & { stepLayer: (delta: -1 | 1) => void }) {
  const swipeRef = useRef<HTMLDivElement>(null);
  const swipeLockRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = swipeRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest(swipeExclusions) || e.ctrlKey) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18)
        return;
      e.preventDefault();
      const now = Date.now();
      if (now < swipeLockRef.current) return;
      swipeLockRef.current = now + 420;
      stepLayer(e.deltaX > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [stepLayer]);

  return (
    <div
      role="tabpanel"
      ref={swipeRef}
      {...props}
      onTouchStart={(e) => {
        touchStartRef.current = null;
        if (
          (e.target as Element).closest(swipeExclusions) ||
          e.touches.length !== 1
        )
          return;
        const t = e.touches[0];
        touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          stepLayer(dx < 0 ? 1 : -1);
        }
      }}
    />
  );
}

export function DisplayValue({
  whole,
  frac,
  suffix,
  className,
}: {
  whole: React.ReactNode;
  frac?: React.ReactNode;
  suffix?: string;
  className?: string;
}) {
  return (
    <span className={className}>
      {whole}
      {frac && <span className="hc-cents">{frac}</span>}
      {suffix && <span className="hc-cents">{suffix}</span>}
    </span>
  );
}

export function StatusMarker({ tone, label }: { tone: string; label: string }) {
  return <Status compact tone={tone}>{label}</Status>;
}

// The consumer must supply sanitised HTML and handle all source access.
export function DocumentBody({
  html,
  reveal,
}: {
  html: string;
  reveal: (path: string) => void;
}) {
  return (
    <div
      className="md"
      dangerouslySetInnerHTML={{ __html: html }}
      onClick={(event) => {
        const path = (event.target as Element)
          .closest("a[data-md-path]")
          ?.getAttribute("data-md-path");
        if (path) {
          event.preventDefault();
          reveal(path);
        }
      }}
    />
  );
}
