import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { diffLines, diffWordsWithSpace, structuredPatch } from "diff";
import { CheckSquare, Download, ExternalLink as ExternalIcon, Square } from "lucide-react";
import { Button } from "./controls";
import { useConcealed } from "./portal";
import { readerInset } from "./interaction";
import { SearchInput, ToggleChoice } from "./surfaces";
import { Modal } from "./components";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";

function safeExternalHref(href: string | null | undefined, allowHttp: boolean): string | undefined {
  if (!href) return undefined;
  try {
    const url = new URL(href);
    if (url.username || url.password) return undefined;
    if (url.protocol === "https:") return url.href;
    if (allowHttp && url.protocol === "http:") return url.href;
    return undefined;
  } catch {
    return undefined;
  }
}

function safeDownloadHref(href: string | null | undefined): string | undefined {
  if (!href || /[\s\\]/.test(href) || /[\u0000-\u001F\u007F]/.test(href)) return undefined;
  const loc = typeof window !== "undefined" ? window.location : undefined;
  if (/^blob:/i.test(href)) {
    try {
      const url = new URL(href);
      if (url.protocol !== "blob:") return undefined;
      if (loc && (loc.protocol === "http:" || loc.protocol === "https:")) {
        if (url.origin !== loc.origin) return undefined;
      } else if (loc && loc.protocol === "file:") {
        if (url.origin !== "null" && url.origin !== loc.origin) return undefined;
      }
      return url.href;
    } catch {
      return undefined;
    }
  }
  if (/^\/(?!\/)/.test(href)) {
    if (loc && (loc.protocol === "http:" || loc.protocol === "https:")) {
      try {
        const resolved = new URL(href, loc.href);
        if (resolved.origin !== loc.origin) return undefined;
        return resolved.pathname + resolved.search + resolved.hash;
      } catch {
        return undefined;
      }
    }
    return href;
  }
  return undefined;
}

function safeFragmentHref(href: string): string | undefined {
  if (!href.startsWith("#") || href.length < 2) return undefined;
  if (/[\s\u0000-\u001F\u007F]/.test(href)) return undefined;
  return href;
}

export interface ExternalLinkProps {
  /** Destination URL. External links require https: (or http: with allowHttp); downloads require a same-origin path or blob: URL. */
  href?: string | null;
  /** Render as a native file download link (boolean or suggested filename). */
  download?: boolean | string;
  /** Explicitly opt in to http: URLs validated by the consumer. Defaults to https: only. */
  allowHttp?: boolean;
  /** Show a trailing external-link or download icon. Defaults to true. */
  icon?: boolean;
  /** Conceal the link target and render plain concealed text without an anchor in the DOM. Inherits PrivacyScope when omitted. */
  concealed?: boolean;
  children: ReactNode;
}

/**
 * Governed external navigation and file download link. Validates protocols
 * centrally so consuming applications never author raw anchor elements.
 */
export function ExternalLink({
  href,
  download,
  allowHttp = false,
  icon = true,
  concealed: concealedProp,
  children,
}: ExternalLinkProps) {
  const concealed = useConcealed(concealedProp);
  if (concealed) return <span className="m-ext-link-plain">Concealed</span>;
  const isDownload = download !== undefined && download !== false;
  const safe = isDownload ? safeDownloadHref(href) : safeExternalHref(href, allowHttp);
  if (!safe) return <span className="m-ext-link-plain">{children}</span>;
  if (isDownload) {
    return (
      <a
        className="m-ext-link"
        href={safe}
        download={download === true ? "" : download}
        referrerPolicy="no-referrer"
      >
        {children}
        {icon && <Download size={14} aria-hidden="true" />}
      </a>
    );
  }
  return (
    <a
      className="m-ext-link"
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
    >
      {children}
      {icon && <ExternalIcon size={14} aria-hidden="true" />}
    </a>
  );
}

export type DocumentLinkTarget =
  | { kind: "external"; href: string; allowHttp?: boolean }
  | { kind: "source"; path: string }
  | { kind: "ignore" };

export interface DocumentViewProps {
  /** Markdown text supplied by the consumer (already masked where required). */
  markdown: string;
  /** Accessible label for the document landmark when standalone. */
  label?: string;
  /** Resolve Markdown links into governed external links or local source actions. Defaults to https:-only external links. */
  resolveLink?: (href: string) => DocumentLinkTarget | null | undefined;
  /** Called when the reader activates a resolved local source link. */
  onReveal?: (path: string) => void;
  /** Conceal the document body without rendering its text in the DOM. Inherits PrivacyScope when omitted. */
  concealed?: boolean;
}

function defaultResolveLink(href: string): DocumentLinkTarget | null {
  const safe = safeExternalHref(href, false);
  return safe ? { kind: "external", href: safe } : null;
}

function cellAlign(style: React.CSSProperties | undefined): "left" | "center" | "right" | undefined {
  const align = style?.textAlign;
  if (align === "left" || align === "center" || align === "right") return align;
  return undefined;
}

// Keep link components mounted when a consumer supplies inline callbacks.
// Replacing them on every render drops keyboard focus and breaks Back.
const DocumentLinks = createContext<{
  articleRef: RefObject<HTMLElement | null>;
  resolveLink: NonNullable<DocumentViewProps["resolveLink"]>;
  onReveal: DocumentViewProps["onReveal"];
} | null>(null);
const DocumentLink: Components["a"] = ({ href, children, id, "aria-label": ariaLabel, "aria-describedby": ariaDescribedBy }) => {
  const { articleRef, resolveLink, onReveal } = useContext(DocumentLinks)!;
  const trimmed = href?.trim() ?? "";
  // Preserve in-document fragment anchors (including GFM footnotes and backlinks)
  // without mutating window.location.hash in hash-routed applications.
  const fragment = safeFragmentHref(trimmed);
  if (fragment) {
    const targetId = decodeURIComponent(fragment.slice(1));
    return (
      <a
        id={id}
        className="m-doc-anchor"
        href={fragment}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onClick={(event) => {
          event.preventDefault();
          const root = articleRef.current;
          if (!root) return;
          const found = Array.from(root.querySelectorAll<HTMLElement>("[id]")).find(
            (el) => el.id === targetId,
          );
          if (!found) return;
          found.scrollIntoView({ block: "nearest" });
          if (!found.hasAttribute("tabindex")) found.setAttribute("tabindex", "-1");
          found.focus({ preventScroll: true });
        }}
      >
        {children}
      </a>
    );
  }
  const target = trimmed ? resolveLink(trimmed) : null;
  if (target?.kind === "external") {
    return (
      <ExternalLink href={target.href} allowHttp={target.allowHttp} concealed={false}>
        {children}
      </ExternalLink>
    );
  }
  if (target?.kind === "source" && onReveal) {
    return (
      <Button
        emphasis="text"
        className="m-doc-source"
        data-md-path={target.path}
        onClick={event => {
          // WebKit may leave focus on the body for a pointer activation.
          // Give an inspector or the host history a stable return target.
          event.currentTarget.focus({ preventScroll: true });
          onReveal(target.path);
        }}
      >
        {children}
      </Button>
    );
  }
  return <>{children}</>;
};

const gfmPlugins = [remarkGfm];
const passthroughUrl = (url: string) => url;

/**
 * Governed offline Markdown viewer powered by react-markdown and remark-gfm,
 * rendered strictly as React elements in Meridian typography and Meridian
 * Table primitives (zero raw HTML injection, zero remote images).
 */
export function DocumentView({
  markdown,
  label,
  resolveLink = defaultResolveLink,
  onReveal,
  concealed: concealedProp,
}: DocumentViewProps) {
  const concealed = useConcealed(concealedProp);
  const articleRef = useRef<HTMLElement>(null);

  const components = useMemo<Components>(
    () => ({
      // Shift Markdown headings down one level so page <h1> remains unique.
      h1: ({ children, id }) => <h2 id={id}>{children}</h2>,
      h2: ({ children, id }) => <h3 id={id}>{children}</h3>,
      h3: ({ children, id }) => <h4 id={id}>{children}</h4>,
      h4: ({ children, id }) => <h5 id={id}>{children}</h5>,
      h5: ({ children, id }) => <h6 id={id}>{children}</h6>,
      h6: ({ children, id }) => <h6 id={id}>{children}</h6>,
      pre: ({ children }) => (
        <pre className="m-doc-code" tabIndex={0}>
          {children}
        </pre>
      ),
      table: ({ children }) => (
        <div
          className="m-doc-table"
          tabIndex={0}
          role="region"
          aria-label={label ? label + " table" : "Document table"}
        >
          <Table>{children}</Table>
        </div>
      ),
      thead: ({ children }) => <TableHeader>{children}</TableHeader>,
      tbody: ({ children }) => <TableBody>{children}</TableBody>,
      tr: ({ children }) => <TableRow>{children}</TableRow>,
      th: ({ children, style }) => (
        <TableHead scope="col" data-align={cellAlign(style)}>
          {children}
        </TableHead>
      ),
      td: ({ children, style }) => (
        <TableCell data-align={cellAlign(style)}>{children}</TableCell>
      ),
      a: DocumentLink,
      // Never load external images in offline/strict-CSP documents.
      img: ({ alt }) => (alt ? <span className="m-doc-img-alt">{alt}</span> : null),
      // Render GFM task-list checkboxes as accessible read-only icons.
      input: ({ type, checked }) => {
        if (type !== "checkbox") return null;
        return (
          <span
            className="m-doc-task"
            role="img"
            aria-label={checked ? "Completed" : "Not completed"}
          >
            {checked ? (
              <CheckSquare size={15} aria-hidden="true" />
            ) : (
              <Square size={15} aria-hidden="true" />
            )}
          </span>
        );
      },
    }),
    [label],
  );

  if (concealed) {
    return (
      <div className="m-doc m-doc-concealed" role="region" aria-label={label}>
        <p>Document concealed.</p>
      </div>
    );
  }

  return (
    <article ref={articleRef} className="m-doc" aria-label={label}>
      <DocumentLinks.Provider value={{ articleRef, resolveLink, onReveal }}>
        <Markdown
          remarkPlugins={gfmPlugins}
          skipHtml
          urlTransform={passthroughUrl}
          components={components}
        >
          {markdown || ""}
        </Markdown>
      </DocumentLinks.Provider>
    </article>
  );
}

type RevisionPassage = {
  id: string;
  title: string;
  original: string;
  revised: string;
  evidence?: ReactNode;
};

export interface DiffViewProps {
  /** Technical retains unified patch output. Document compares named, plain-text revisions. */
  presentation?: "technical" | "document";
  /** Optional individually navigable clauses for document presentation, in reading order. */
  passages?: readonly RevisionPassage[];
  /** Pre-computed unified diff lines (+ added, - removed, @@ hunk header, or context). */
  lines?: readonly string[];
  /** Original document text to compare client-side via jsdiff when `lines` is omitted. */
  original?: string;
  /** Revised document text to compare client-side via jsdiff when `lines` is omitted. */
  revised?: string;
  /** Optional label for the original document header when comparing `original` vs `revised`. */
  originalLabel?: string;
  /** Optional label for the revised document header when comparing `original` vs `revised`. */
  revisedLabel?: string;
  /** Initial display mode when comparing `original` vs `revised`. Defaults to `"unified"`. */
  mode?: "unified" | "changes";
  /** Accessible label for the scrollable diff region. */
  label?: string;
  /** Optional concise heading or line-count summary above the diff. */
  summary?: ReactNode;
  /** Conceal diff lines and summary without rendering them in the DOM. Inherits PrivacyScope when omitted. */
  concealed?: boolean;
}

type DiffRow = {
  kind: "add" | "del" | "hdr" | "ctx";
  text: string;
};

function computeDiff(
  original: string,
  revised: string,
  originalLabel: string,
  revisedLabel: string,
  mode: "unified" | "changes",
): { rows: DiffRow[]; added: number; removed: number } {
  const patch = structuredPatch(
    originalLabel,
    revisedLabel,
    original,
    revised,
    "",
    "",
    { context: 3 },
  );
  let added = 0;
  let removed = 0;
  const rows: DiffRow[] = [];

  for (const hunk of patch.hunks) {
    if (mode === "unified") {
      rows.push({
        kind: "hdr",
        text: `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`,
      });
    }
    for (const line of hunk.lines) {
      if (line.startsWith("+")) {
        added += 1;
        rows.push({ kind: "add", text: line });
      } else if (line.startsWith("-")) {
        removed += 1;
        rows.push({ kind: "del", text: line });
      } else if (mode === "unified") {
        rows.push({ kind: "ctx", text: line });
      }
    }
  }
  return { rows, added, removed };
}

function parseSuppliedLines(lines: readonly string[]): DiffRow[] {
  let seenHunk = false;
  return lines.map((line) => {
    if (line.startsWith("@@")) {
      seenHunk = true;
      return { kind: "hdr", text: line };
    }
    if (!seenHunk && (line.startsWith("+++") || line.startsWith("---"))) {
      return { kind: "ctx", text: line };
    }
    if (line.startsWith("+")) return { kind: "add", text: line };
    if (line.startsWith("-")) return { kind: "del", text: line };
    return { kind: "ctx", text: line };
  });
}

function compareWording(original: string, revised: string, changesOnly: boolean) {
  // Keep the sentence around every edit. Suppress only entire unchanged lines.
  const before: ReactNode[] = [], after: ReactNode[] = [];
  let oldText = "", newText = "";
  function flush() {
    if (!oldText && !newText) return;
    for (const word of diffWordsWithSpace(oldText, newText)) {
      if (!word.added) before.push(word.removed
        ? <del key={before.length}><span className="sr-only">Removed </span>{word.value}</del> : word.value);
      if (!word.removed) after.push(word.added
        ? <ins key={after.length}><span className="sr-only">Added </span>{word.value}</ins> : word.value);
    }
    oldText = newText = "";
  }
  for (const line of diffLines(original, revised)) {
    if (line.removed) oldText += line.value;
    else if (line.added) newText += line.value;
    else {
      flush();
      if (!changesOnly) {
        before.push(line.value);
        after.push(line.value);
      }
    }
  }
  flush();
  // A pure insertion leaves the original wording intact. Label only the
  // sides that actually contain marks, including in monochrome print.
  return [before, after].map(words => ({ words, changed: words.some(word => typeof word !== "string") }));
}

function DocumentComparison({
  passages, original, revised, originalLabel = "Original", revisedLabel = "Revised",
  summary, label, mode, onMode,
}: DiffViewProps & { onMode: (mode: "unified" | "changes") => void }) {
  const [active, select] = useState<string>();
  const edits = passages?.filter(part => part.original !== part.revised);
  const index = Math.max(0, edits?.findIndex(part => part.id === active) ?? 0);
  const passage = edits?.[index];
  const oldText = passages ? passage?.original : original;
  const newText = passages ? passage?.revised : revised;
  const comparison = useMemo(() => {
    if (oldText === undefined || newText === undefined || oldText === newText) return null;
    return compareWording(oldText, newText, mode === "changes");
  }, [oldText, newText, mode]);

  if (!comparison) return <div role="status">{!passages && (original === undefined || revised === undefined)
    ? "Provide both revisions to compare their wording." : "No differences."}</div>;

  return <div className="m-diff-wrap m-revisions" role="region" aria-label={label}>
    {summary && <div className="m-diff-summary">{summary}</div>}
    {passage && edits && <div className="m-diff-head">
      <div role="status"><strong>{passage.title} · {index + 1} of {edits.length}</strong></div>
      {edits.length === 2 && <Button emphasis="text" onClick={() => select(edits[index ? 0 : 1].id)}>
        {index ? "Previous change" : "Next change"}
      </Button>}
      {edits.length > 2 && <div className="m-context-actions">
        <Button emphasis="text" disabled={!index} onClick={() => select(edits[index - 1].id)}>Previous change</Button>
        <Button emphasis="text" disabled={index === edits.length - 1} onClick={() => select(edits[index + 1].id)}>Next change</Button>
      </div>}
    </div>}
    <div className="m-diff-head">
      <ToggleChoice label="Comparison detail" value={mode ?? "unified"}
        onChange={next => onMode(next === "changes" ? "changes" : "unified")}
        options={[{ value: "unified", label: "Full text" }, { value: "changes", label: "Changes only" }]} />
    </div>
    <div className="m-revision-pair">
      {[originalLabel, revisedLabel].map((name, i) => <div key={i}>
        <strong>{name}{comparison[i].changed && (i ? " · Added text" : " · Removed text")}</strong>
        <div>{comparison[i].words.length ? comparison[i].words : <em>No matching text</em>}</div>
      </div>)}
    </div>
    {passage?.evidence}
  </div>;
}

/** Both comparison presentations inherit the surrounding disclosure policy. */
export function DiffView({
  presentation = "technical",
  passages,
  lines: suppliedLines,
  original,
  revised,
  originalLabel,
  revisedLabel,
  mode: initialMode = "unified",
  label = "Document differences",
  summary,
  concealed: concealedProp,
}: DiffViewProps) {
  const concealed = useConcealed(concealedProp);
  const [mode, setMode] = useState<"unified" | "changes">(initialMode);
  // An Activity reconnection re-runs effects. Only an actual change of
  // caller preference should replace the reader's current comparison.
  const [previousMode, rememberMode] = useState(initialMode);
  if (previousMode !== initialMode) {
    rememberMode(initialMode);
    setMode(initialMode);
  }

  const canCompare = presentation === "technical" && suppliedLines === undefined && original !== undefined && revised !== undefined;

  const computed = useMemo(() => {
    if (concealed || !canCompare) return null;
    return computeDiff(
      original,
      revised,
      originalLabel ?? "Original",
      revisedLabel ?? "Revised",
      mode,
    );
  }, [concealed, canCompare, original, revised, originalLabel, revisedLabel, mode]);

  const displayRows = useMemo<DiffRow[]>(() => {
    if (concealed || presentation === "document") return [];
    if (suppliedLines !== undefined) return parseSuppliedLines(suppliedLines);
    return computed?.rows ?? [];
  }, [concealed, presentation, suppliedLines, computed]);

  if (concealed) {
    return (
      <div className="m-diff-wrap">
        <div className="m-diff m-doc-concealed" role="region" aria-label={label}>
          Differences concealed.
        </div>
      </div>
    );
  }

  if (presentation === "document") {
    return <DocumentComparison {...{ passages, original, revised, originalLabel, revisedLabel, summary, label, mode }}
      onMode={setMode}/>;
  }

  const comparisonLabels =
    canCompare && (originalLabel || revisedLabel)
      ? `${originalLabel ?? "Original"} → ${revisedLabel ?? "Revised"}`
      : undefined;

  const counts = computed
    ? computed.added === 0 && computed.removed === 0
      ? "No line differences"
      : `+${computed.added} added · −${computed.removed} removed`
    : undefined;

  const autoSummary =
    summary ??
    (comparisonLabels && counts
      ? `${comparisonLabels} · ${counts}`
      : counts ?? comparisonLabels);

  return (
    <div className="m-diff-wrap">
      {(autoSummary || canCompare) && (
        <div className="m-diff-head">
          {autoSummary && <div className="m-diff-summary">{autoSummary}</div>}
          {canCompare && (
            <ToggleChoice
              label="Diff display mode"
              value={mode}
              onChange={(next) => {
                if (next === "unified" || next === "changes") setMode(next);
              }}
              options={[
                { value: "unified", label: "Unified" },
                { value: "changes", label: "Changes only" },
              ]}
            />
          )}
        </div>
      )}
      <div className="m-diff" tabIndex={0} role="region" aria-label={label}>
        {displayRows.length === 0 ? (
          <div className="m-diff-line" data-diff="ctx">
            No differences.
          </div>
        ) : (
          displayRows.map((row, i) => (
            <div key={i} className="m-diff-line" data-diff={row.kind}>
              {row.text || " "}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export type DocumentSection = { id: string; title: string; markdown: string; level?: 2 | 3 };

type ReaderProps = Pick<DocumentViewProps, "resolveLink" | "onReveal" | "concealed"> & {
  label: string;
  /** Stable section keys are local to this reader. */
  sections: readonly DocumentSection[];
  details?: ReactNode;
};

/** Gate the whole reader, including navigation, search, links and metadata. */
export function DocumentReader(props: ReaderProps) {
  const hidden = useConcealed(props.concealed);
  return hidden
    ? <p role="status">Document hidden</p>
    : <ReadingPane {...props} />;
}

function ReadingPane({ label, sections, details, resolveLink, onReveal }: ReaderProps) {
  const body = useRef<HTMLDivElement>(null);
  const [active, select] = useState(sections[0]?.id);
  const location = useRef<string | undefined>(undefined);
  const [drawer, openDrawer] = useState(false);
  const outline = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!drawer) return;
    // Opening at a deep passage should not require scrolling the index again.
    const current = outline.current?.querySelector<HTMLElement>('[aria-current="location"]');
    if (current?.previousElementSibling) {
      current.focus({ preventScroll: true });
      current.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [drawer]);
  const [query, search] = useState("");
  const [tab, changeTab] = useState("Contents");
  const term = query.trim().toLocaleLowerCase();
  const matching = sections.filter(section =>
    !term || (section.title + " " + section.markdown).toLocaleLowerCase().includes(term),
  );
  useEffect(() => {
    const root = body.current;
    const page = root?.closest("main");
    if (!root || !page) return;
    const track = () => {
      if (!page.getClientRects().length) return;
      const bounds = page.getBoundingClientRect();
      const parts = Array.from(root.querySelectorAll<HTMLElement>("[data-part]"));
      const target = parts.find(part => part.dataset.part === location.current);
      if (target) {
        const start = target.getBoundingClientRect().top;
        if (start >= bounds.top - 6 && start < bounds.bottom) return;
        location.current = undefined;
      }
      let current = sections[0]?.id;
      for (const section of parts) {
        if (section.getBoundingClientRect().top > bounds.top + readerInset + 1) break;
        current = section.dataset.part ?? current;
      }
      if (current) select(current);
    };
    track();
    page.addEventListener("scroll", track, { passive: true });
    return () => page.removeEventListener("scroll", track);
  }, [sections]);
  function jump(id: string) {
    openDrawer(false);
    location.current = id;
    select(id);
    requestAnimationFrame(() => {
      const target = Array.from(body.current?.querySelectorAll<HTMLElement>("[data-part]") ?? [])
        .find(section => section.dataset.part === id);
      target?.scrollIntoView({ block: "start", behavior: "instant" });
      target?.focus({ preventScroll: true });
    });
  }
  const navigation = (
    <div className="m-reader-controls">
      {details ? (
        <ToggleChoice label="Document panel" options={["Contents", "Details"]} value={tab} onChange={changeTab} />
      ) : <h3>Contents</h3>}
      {details && tab === "Details" ? details : (
        <>
          <SearchInput label="Find in document" placeholder="Find in document" value={query} onChange={search} />
          {term && <small role="status">{matching.length === 1 ? "1 section" : matching.length + " sections"}</small>}
          <nav aria-label="Document sections">
            {matching.map(part => (
              <Button key={part.id} data-level={part.level} emphasis="text" onClick={() => jump(part.id)}
                aria-current={active === part.id ? "location" : undefined}>
                {part.title}
              </Button>
            ))}
          </nav>
        </>
      )}
    </div>
  );
  return (
    <div className="m-reader" role="region" aria-label={label}>
      <div className="m-reader-trigger">
        <Button emphasis="secondary" onClick={() => openDrawer(true)}>Document contents</Button>
      </div>
      <div ref={body} className="m-reader-body">
        {sections.map(({ id, title, markdown, level }) => (
          <section key={id} data-part={id} tabIndex={-1} aria-label={title}>
            {level === 3 ? <h3>{title}</h3> : <h2>{title}</h2>}
            <DocumentView markdown={markdown} resolveLink={resolveLink} onReveal={onReveal} concealed={false} />
          </section>
        ))}
      </div>
      <aside aria-label="Document navigation">{navigation}</aside>
      {drawer && <Modal title="Document contents" initialFocus="input" close={() => openDrawer(false)}>
        <div ref={outline}>{navigation}</div>
      </Modal>}
    </div>
  );
}
