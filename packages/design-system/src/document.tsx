import { useMemo, useState, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { createTwoFilesPatch, diffLines } from "diff";
import { CheckSquare, Download, ExternalLink as ExternalIcon, Square } from "lucide-react";
import { Button } from "./controls";
import { ToggleChoice } from "./surfaces";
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

export interface ExternalLinkProps {
  /** Destination URL. External links require https: (or http: with allowHttp); downloads require a same-origin path or blob: URL. */
  href?: string | null;
  /** Render as a native file download link (boolean or suggested filename). */
  download?: boolean | string;
  /** Explicitly opt in to http: URLs validated by the consumer. Defaults to https: only. */
  allowHttp?: boolean;
  /** Show a trailing external-link or download icon. Defaults to true. */
  icon?: boolean;
  /** Conceal the link target and render plain concealed text without an anchor in the DOM. */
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
  concealed = false,
  children,
}: ExternalLinkProps) {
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
  /** Explicitly conceal the document body without rendering its text in the DOM. */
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
  concealed = false,
}: DocumentViewProps) {
  const components = useMemo<Components>(
    () => ({
      // Shift Markdown headings down one level so page <h1> remains unique.
      h1: ({ children }) => <h2>{children}</h2>,
      h2: ({ children }) => <h3>{children}</h3>,
      h3: ({ children }) => <h4>{children}</h4>,
      h4: ({ children }) => <h5>{children}</h5>,
      h5: ({ children }) => <h6>{children}</h6>,
      h6: ({ children }) => <h6>{children}</h6>,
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
      a: ({ href, children }) => {
        const target = href ? resolveLink(href.trim()) : null;
        if (target?.kind === "external") {
          return (
            <ExternalLink href={target.href} allowHttp={target.allowHttp}>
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
              onClick={() => onReveal(target.path)}
            >
              {children}
            </Button>
          );
        }
        return <>{children}</>;
      },
      // Never load external images in offline/strict-CSP documents.
      img: ({ alt }) => (alt ? <span>{alt}</span> : null),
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
    [label, resolveLink, onReveal],
  );

  if (concealed) {
    return (
      <div className="m-doc m-doc-concealed" aria-label={label}>
        <p>Document concealed.</p>
      </div>
    );
  }

  return (
    <article className="m-doc" aria-label={label}>
      <Markdown
        remarkPlugins={gfmPlugins}
        skipHtml
        urlTransform={passthroughUrl}
        components={components}
      >
        {markdown || ""}
      </Markdown>
    </article>
  );
}

export interface DiffViewProps {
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
  /** Explicitly conceal diff lines without rendering them in the DOM. */
  concealed?: boolean;
}

function computeDiff(
  original: string,
  revised: string,
  originalLabel: string,
  revisedLabel: string,
  mode: "unified" | "changes",
): { lines: string[]; added: number; removed: number } {
  const parts = diffLines(original, revised);
  let added = 0;
  let removed = 0;
  for (const part of parts) {
    const count = part.count ?? 0;
    if (part.added) added += count;
    else if (part.removed) removed += count;
  }
  if (mode === "changes") {
    const lines: string[] = [];
    for (const part of parts) {
      if (!part.added && !part.removed) continue;
      const prefix = part.added ? "+" : "-";
      const split = part.value.replace(/\r?\n$/, "").split(/\r?\n/);
      for (const line of split) lines.push(prefix + line);
    }
    return { lines, added, removed };
  }
  const patch = createTwoFilesPatch(
    originalLabel,
    revisedLabel,
    original,
    revised,
    "",
    "",
    { context: 3 },
  );
  const raw = patch.split(/\r?\n/);
  // Strip leading file header/index lines down to the first @@ hunk.
  const firstHunk = raw.findIndex((line) => line.startsWith("@@"));
  const lines = firstHunk >= 0 ? raw.slice(firstHunk).filter((l, i, arr) => i < arr.length - 1 || l !== "") : [];
  return { lines, added, removed };
}

/**
 * Governed line-level document comparison view powered by jsdiff with
 * high-contrast semantic row treatments and explicit prefix markers.
 */
export function DiffView({
  lines: suppliedLines,
  original,
  revised,
  originalLabel = "Original",
  revisedLabel = "Revised",
  mode: initialMode = "unified",
  label = "Document differences",
  summary,
  concealed = false,
}: DiffViewProps) {
  const [mode, setMode] = useState<"unified" | "changes">(initialMode);
  const canCompare = suppliedLines === undefined && original !== undefined && revised !== undefined;

  const computed = useMemo(() => {
    if (concealed || !canCompare) return null;
    return computeDiff(original, revised, originalLabel, revisedLabel, mode);
  }, [concealed, canCompare, original, revised, originalLabel, revisedLabel, mode]);

  const displayLines = suppliedLines ?? computed?.lines ?? [];
  const autoSummary =
    summary ??
    (computed
      ? computed.added === 0 && computed.removed === 0
        ? "No line differences"
        : `+${computed.added} added · −${computed.removed} removed`
      : undefined);

  if (concealed) {
    return (
      <div className="m-diff-wrap">
        {summary && <div className="m-diff-summary">{summary}</div>}
        <div className="m-diff m-doc-concealed" role="region" aria-label={label}>
          Differences concealed.
        </div>
      </div>
    );
  }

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
        {displayLines.length === 0 ? (
          <div className="m-diff-line" data-diff="ctx">
            No differences.
          </div>
        ) : (
          displayLines.map((line, i) => {
            const kind =
              line.startsWith("+") && !line.startsWith("+++")
                ? "add"
                : line.startsWith("-") && !line.startsWith("---")
                  ? "del"
                  : line.startsWith("@@")
                    ? "hdr"
                    : "ctx";
            return (
              <div key={i} className="m-diff-line" data-diff={kind}>
                {line || " "}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
