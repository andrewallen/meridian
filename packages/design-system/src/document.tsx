import { Fragment, type ReactNode } from "react";
import { Download, ExternalLink as ExternalIcon } from "lucide-react";
import { Button } from "./controls";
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

type Align = "left" | "center" | "right" | undefined;
type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; text: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; headers: string[]; align: Align[]; rows: string[][] }
  | { type: "hr" };

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let cur = "";
  let escaped = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (escaped) {
      cur += ch;
      escaped = false;
    } else if (ch === "\\") {
      escaped = true;
    } else if (ch === "|") {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseTableAlign(line: string): Align[] | null {
  if (!line.includes("|")) return null;
  const cells = splitTableRow(line);
  if (!cells.length) return null;
  const result: Align[] = [];
  for (const cell of cells) {
    if (!/^:?-{2,}:?$/.test(cell)) return null;
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    result.push(left && right ? "center" : right ? "right" : left ? "left" : undefined);
  }
  return result;
}

function parseMarkdown(input: string): Block[] {
  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(/^(`{3,}|~{3,})\s*([^\s`~]*)\s*$/);
    if (fence) {
      const marker = fence[1][0];
      const len = fence[1].length;
      const lang = fence[2] || "";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length) {
        if (new RegExp(`^${marker}{${len},}\\s*$`).test(lines[i])) {
          i++;
          break;
        }
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: "code", lang, text: codeLines.join("\n") });
      continue;
    }

    if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
      i++;
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length) {
      const align = parseTableAlign(lines[i + 1]);
      if (align) {
        const headers = splitTableRow(line);
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        blocks.push({ type: "table", headers, align, rows });
        continue;
      }
    }

    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const pattern = ordered ? /^\s*\d+\.\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
      const items: string[] = [];
      while (i < lines.length) {
        const match = lines[i].match(pattern);
        if (match) {
          items.push(match[1]);
          i++;
        } else if (lines[i].startsWith("  ") && items.length) {
          items[items.length - 1] += " " + lines[i].trim();
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(`{3,}|~{3,})/.test(lines[i]) &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^\s*(?:[-*_]\s*){3,}$/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && parseTableAlign(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    } else {
      i++;
    }
  }
  return blocks;
}

function defaultResolveLink(href: string): DocumentLinkTarget | null {
  const safe = safeExternalHref(href, false);
  return safe ? { kind: "external", href: safe } : null;
}

const inlinePattern =
  /(`[^`]+`|\*\*[^*\n]+\*\*|(?<![A-Za-z0-9])__[^_\n]+__(?![A-Za-z0-9])|~~[^~\n]+~~|\*[^*\n]+\*|(?<![A-Za-z0-9])_[^_\n]+_(?![A-Za-z0-9])|\[([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))+)\))/g;

function renderInline(
  text: string,
  resolveLink: (href: string) => DocumentLinkTarget | null | undefined,
  onReveal?: (path: string) => void,
  prefix = "i",
): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let seq = 0;
  for (const match of text.matchAll(inlinePattern)) {
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    const token = match[0];
    const key = prefix + "-" + seq++;
    if (token.startsWith("`")) {
      out.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("**") || token.startsWith("__")) {
      out.push(
        <strong key={key}>
          {renderInline(token.slice(2, -2), resolveLink, onReveal, key)}
        </strong>,
      );
    } else if (token.startsWith("~~")) {
      out.push(
        <del key={key}>
          {renderInline(token.slice(2, -2), resolveLink, onReveal, key)}
        </del>,
      );
    } else if (token.startsWith("*") || token.startsWith("_")) {
      out.push(
        <em key={key}>
          {renderInline(token.slice(1, -1), resolveLink, onReveal, key)}
        </em>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const rawHref = match[3].trim();
      const target = resolveLink(rawHref);
      if (target?.kind === "external") {
        out.push(
          <ExternalLink key={key} href={target.href} allowHttp={target.allowHttp}>
            {label}
          </ExternalLink>,
        );
      } else if (target?.kind === "source" && onReveal) {
        out.push(
          <Button
            key={key}
            emphasis="text"
            className="m-doc-source"
            data-md-path={target.path}
            onClick={() => onReveal(target.path)}
          >
            {label}
          </Button>,
        );
      } else {
        out.push(<Fragment key={key}>{label}</Fragment>);
      }
    }
    last = start + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Governed offline Markdown viewer rendered strictly as React elements in
 * Meridian typography and Meridian Table primitives (zero raw HTML injection).
 */
export function DocumentView({
  markdown,
  label,
  resolveLink = defaultResolveLink,
  onReveal,
  concealed = false,
}: DocumentViewProps) {
  if (concealed) {
    return (
      <div className="m-doc m-doc-concealed" aria-label={label}>
        <p>Document concealed.</p>
      </div>
    );
  }
  const blocks = parseMarkdown(markdown || "");
  return (
    <article className="m-doc" aria-label={label}>
      {blocks.map((block, index) => {
        const key = "b-" + index;
        if (block.type === "hr") return <hr key={key} />;
        if (block.type === "code") {
          return (
            <pre key={key} className="m-doc-code" tabIndex={0}>
              <code data-lang={block.lang || undefined}>{block.text}</code>
            </pre>
          );
        }
        if (block.type === "heading") {
          const content = renderInline(block.text, resolveLink, onReveal, key);
          const level = Math.min(6, Math.max(2, block.level + 1));
          if (level === 2) return <h2 key={key}>{content}</h2>;
          if (level === 3) return <h3 key={key}>{content}</h3>;
          if (level === 4) return <h4 key={key}>{content}</h4>;
          if (level === 5) return <h5 key={key}>{content}</h5>;
          return <h6 key={key}>{content}</h6>;
        }
        if (block.type === "blockquote") {
          return (
            <blockquote key={key}>
              {block.lines.map((line, idx) => (
                <p key={idx}>{renderInline(line, resolveLink, onReveal, key + "-" + idx)}</p>
              ))}
            </blockquote>
          );
        }
        if (block.type === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag key={key}>
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInline(item, resolveLink, onReveal, key + "-" + idx)}</li>
              ))}
            </Tag>
          );
        }
        if (block.type === "table") {
          return (
            <div key={key} className="m-doc-table" tabIndex={0} role="region" aria-label={label ? label + " table" : "Document table"}>
              <Table>
                <TableHeader>
                  <TableRow>
                    {block.headers.map((h, col) => (
                      <TableHead
                        key={col}
                        scope="col"
                        data-align={block.align[col]}
                      >
                        {renderInline(h, resolveLink, onReveal, key + "-h" + col)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {block.rows.map((row, r) => (
                    <TableRow key={r}>
                      {block.headers.map((_, col) => (
                        <TableCell key={col} data-align={block.align[col]}>
                          {renderInline(row[col] ?? "", resolveLink, onReveal, key + "-r" + r + "-" + col)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          );
        }
        return <p key={key}>{renderInline(block.text, resolveLink, onReveal, key)}</p>;
      })}
    </article>
  );
}

export interface DiffViewProps {
  /** Unified diff lines (+ added, - removed, @@ hunk header, or context). */
  lines: readonly string[];
  /** Accessible label for the scrollable diff region. */
  label?: string;
  /** Optional concise heading or line-count summary above the diff. */
  summary?: ReactNode;
  /** Explicitly conceal diff lines without rendering them in the DOM. */
  concealed?: boolean;
}

/**
 * Governed line-level document comparison view with high-contrast semantic
 * row treatments and explicit prefix markers.
 */
export function DiffView({
  lines,
  label = "Document differences",
  summary,
  concealed = false,
}: DiffViewProps) {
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
      {summary && <div className="m-diff-summary">{summary}</div>}
      <div className="m-diff" tabIndex={0} role="region" aria-label={label}>
        {lines.map((line, i) => {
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
        })}
      </div>
    </div>
  );
}
