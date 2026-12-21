function escHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatDocument(
  src: string,
  approvedUrl: (path: string) => string | undefined,
): string {
  function inlineMd(s: string): string {
    // Mask stars are literal text, even inside bold or italic passages.
    let out = escHtml(s).replace(/\*{4}/g, "&#42;&#42;&#42;&#42;");
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, txt, href) => {
      const path = href.replace(/&amp;/g, "&");
      const url = approvedUrl(path);
      if (url)
        return `<a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path.trim())) return txt;
      return `<a href="#" data-md-path="${escHtml(path)}">${txt}</a>`;
    });
    return out;
  }

  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  let section = "";
  let tableNumber = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    // Code block
    if (line.trim().startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${escHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    // Headings
    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      const lvl = hm[1].length;
      section = hm[2];
      out.push(`<h${lvl}>${inlineMd(hm[2])}</h${lvl}>`);
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const bq: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        bq.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${bq.map(inlineMd).join("<br/>")}</blockquote>`);
      continue;
    }

    // Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const hdr = splitRow(line);
      const label = [
        section,
        hdr.slice(0, 2).join(" / "),
        "Table " + ++tableNumber,
      ]
        .filter(Boolean)
        .join(" · ");
      const sep = splitRow(lines[i + 1]);
      const aligns = sep.map((c) =>
        c.endsWith(":") && !c.startsWith(":")
          ? "right"
          : c.startsWith(":") && c.endsWith(":")
            ? "center"
            : "left",
      );
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        bodyRows.push(splitRow(lines[i]));
        i++;
      }
      out.push(
        `<div class="table-wrap"><table aria-label="${escHtml(label)}"><thead><tr>${hdr
          .map(
            (h, idx) =>
              `<th style="text-align:${aligns[idx] || "left"}">${inlineMd(h)}</th>`,
          )
          .join("")}</tr></thead><tbody>${bodyRows
          .map(
            (r) =>
              `<tr>${r.map((c, idx) => `<td style="text-align:${aligns[idx] || "left"}">${inlineMd(c)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody></table></div>`,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      out.push(
        `<ul>${items.map((it) => `<li>${inlineMd(it)}</li>`).join("")}</ul>`,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      out.push(
        `<ol>${items.map((it) => `<li>${inlineMd(it)}</li>`).join("")}</ol>`,
      );
      continue;
    }

    // Paragraph
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|>|```|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    out.push(`<p>${inlineMd(para.join(" "))}</p>`);
  }
  return out.join("\n");
}
