import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { useMemo, useState, type ReactNode } from "react";
import type { TrendPoint } from "./components";
import { TableRow, TableHead, TableCell } from "./ui/table";
import { FlowFrame, short, useInspection } from "./flow-shared";
export type SankeyTone = "ok" | "warn" | "bad" | "accent" | "purple" | "muted";
export interface SankeyNode {
  id: string;
  label: string;
  column: number;
  value: number;
  tone?: SankeyTone;
  sub?: string;
  group?: string;
}
export interface SankeyLink {
  id: string;
  source: string;
  target: string;
  value: number;
  tone?: SankeyTone;
  count?: number;
  note?: string;
}
export interface SankeyDiagramProps {
  columns: string[];
  nodes: SankeyNode[];
  links: SankeyLink[];
  concealed?: boolean;
  unit?: string;
  formatVal?: (v: number) => string;
  selectedNodeId?: string | null;
  selectedLinkId?: string | null;
  onSelectNode?: (node: SankeyNode) => void;
  pointPreview?: (
    item: SankeyNode | SankeyLink,
    point: TrendPoint,
  ) => ReactNode;
  onSelectLink?: (link: SankeyLink) => void;
  tableLabel?: string;
  height?: number;
}

const percent = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});
export function SankeyDiagram({
  columns,
  nodes,
  links,
  concealed: concealedProp,
  unit,
  formatVal = String,
  selectedNodeId,
  selectedLinkId,
  onSelectNode,
  pointPreview,
  onSelectLink,
  tableLabel = "Flows",
  height = 340,
}: SankeyDiagramProps) {
  const concealed = useConcealed(concealedProp);
  const [highlight, setHighlight] = useState(true);
  const [values, setValues] = useState(true);
  const [tips, setTips] = useState(true);
  const { active, inspect, chosen, point, inspecting } = useInspection(
    selectedNodeId != null
      ? "n" + selectedNodeId
      : selectedLinkId != null
        ? "l" + selectedLinkId
        : undefined,
    !!pointPreview && !concealed,
  );
  const selected =
    nodes.find((n) => "n" + n.id === chosen) ??
    links.find((l) => "l" + l.id === chosen);
  const amount = (v: number) => (concealed ? "Hidden" : formatVal(v));
  // Layout depends only on the figures and the concealment, not on hover.
  const { width, h, x, byId, weight, sum, scale, starts, ends } = useMemo(() => {
    const groups = columns.map((_, i) => nodes.filter((n) => n.column === i));
    const width = Math.max(720, columns.length * 260);
    const h = Math.max(height, ...groups.map((g) => 56 + g.length * 56));
    const x = (i: number) =>
      columns.length === 1
        ? width / 2
        : 92 + (i * (width - 184)) / Math.max(1, columns.length - 1);
    const byId = new Map(
      nodes.map((n) => [
        n.id,
        {
          node: n,
          x: x(n.column),
          y: 0,
          size: 0,
          incoming: [] as SankeyLink[],
          outgoing: [] as SankeyLink[],
        },
      ]),
    );
    for (const l of links) {
      const a = byId.get(l.source),
        b = byId.get(l.target);
      if (a && b) {
        a.outgoing.push(l);
        b.incoming.push(l);
      }
    }
    const weight = (v: number) => (concealed ? 1 : Math.max(0, v));
    const sum = (ls: SankeyLink[]) => ls.reduce((s, l) => s + weight(l.value), 0);
    const measured = (n: SankeyNode) => {
      const p = byId.get(n.id)!;
      return Math.max(weight(n.value), sum(p.incoming), sum(p.outgoing));
    };
    // Concealed links share one thickness and nodes share the largest size,
    // which depends only on how many links meet, never on their amounts.
    const uniform = Math.max(1, ...nodes.map(measured));
    const capacity = (n: SankeyNode) => (concealed ? uniform : measured(n));
    // Reserve label space first, then use one scale across all columns.
    const scale = Math.min(
      ...groups.map(
        (g) =>
          (h - 44 - g.length * 52) /
          (g.reduce((s, n) => s + capacity(n), 0) || 1),
      ),
    );
    for (const g of groups) {
      const used = g.reduce((s, n) => s + 52 + capacity(n) * scale, 0);
      let top = 38 + (h - 38 - used) / 2;
      for (const n of g) {
        const p = byId.get(n.id)!;
        p.size = 42 + capacity(n) * scale;
        p.y = top + p.size / 2;
        top += p.size + 10;
      }
    }
    const starts = new Map<string, number>(),
      ends = new Map<string, number>();
    for (const p of byId.values()) {
      for (const [list, other, ports] of [
        [p.incoming, "source", ends],
        [p.outgoing, "target", starts],
      ] as const) {
        let y = p.y - (sum(list) * scale) / 2;
        list.sort((a, b) => byId.get(a[other])!.y - byId.get(b[other])!.y);
        for (const l of list) {
          ports.set(l.id, y);
          y += weight(l.value) * scale;
        }
      }
    }
    return { width, h, x, byId, weight, sum, scale, starts, ends };
  }, [columns, nodes, links, concealed, height]);
  const node = nodes.find((n) => "n" + n.id === active),
    link = links.find((l) => "l" + l.id === active);
  const lit = new Set<string>();
  if (highlight && node) {
    // Traverse each direction separately so siblings do not join the path.
    for (const direction of ["incoming", "outgoing"] as const) {
      const queue = [node.id],
        seen = new Set(queue);
      for (const id of queue) {
        lit.add("n" + id);
        for (const l of byId.get(id)![direction]) {
          lit.add("l" + l.id);
          const next = direction === "incoming" ? l.source : l.target;
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }
    }
  } else if (highlight && link) {
    lit.add("l" + link.id);
    lit.add("n" + link.source);
    lit.add("n" + link.target);
  }
  const opacity = (key: string) => (!lit.size || lit.has(key) ? 1 : 0.3);
  const name = (id: string) => byId.get(id)?.node.label ?? "Unknown";
  const describeNode = (n: SankeyNode) =>
    [n.label, amount(n.value), !concealed && n.sub].filter(Boolean).join(" · ");
  const describeLink = (l: SankeyLink) =>
    [
      name(l.source) + " → " + name(l.target),
      amount(l.value),
      !concealed && l.count != null && String(l.count),
      !concealed && l.note,
    ]
      .filter(Boolean)
      .join(" · ");
  return (
    <FlowFrame
      label={tableLabel}
      concealed={concealed}
      detail={node ? describeNode(node) : link ? describeLink(link) : undefined}
      tools={
        pointPreview
          ? {
              chart: "sankey",
              options: [
                {
                  label: "Highlight paths",
                  checked: highlight,
                  change: setHighlight,
                },
                { label: "Tooltips", checked: tips, change: setTips },
                { label: "Value labels", checked: values, change: setValues },
              ],
            }
          : undefined
      }
      summary="View flow table"
      headers={["Source", "Target", "Amount", "Share"]}
      rows={links.map((l) => {
        const source = byId.get(l.source);
        const total = source ? sum(source.outgoing) : 0;
        return (
          <TableRow key={l.id}>
            <TableHead scope="row">{name(l.source)}</TableHead>
            <TableCell>{name(l.target)}</TableCell>
            <TableCell>{amount(l.value)}</TableCell>
            <TableCell title="Share of source outflow">
              {concealed
                ? "Hidden"
                : total
                  ? percent.format(l.value / total)
                  : "—"}
            </TableCell>
          </TableRow>
        );
      })}
    >
      {!concealed && selected && pointPreview?.(selected, point)}
      <svg
        ref={tips && !concealed && !inspecting ? chartHover : undefined}
        role="group"
        aria-label={tableLabel}
        viewBox={`0 0 ${width} ${h}`}
        style={{ minWidth: width * 0.85 }}
      >
        {columns.map((c, i) => (
          <text key={i} x={x(i)} y={21} textAnchor="middle">
            {short(c, 21)}
          </text>
        ))}
        {links.map((l) => {
          const a = byId.get(l.source),
            b = byId.get(l.target);
          if (!a || !b) return null;
          const left = a.x + 80,
            right = b.x - 80,
            mid = (left + right) / 2;
          const y = starts.get(l.id)!,
            z = ends.get(l.id)!,
            w = weight(l.value) * scale;
          const curve = (offset: number) =>
            `M${left},${y + offset} C${mid},${y + offset} ${mid},${z + offset} ${right},${z + offset}`;
          return (
            <g
              key={l.id}
              data-chart-tip={
                !concealed
                  ? [
                      name(l.source) + " → " + name(l.target),
                      [amount(l.value), unit].filter(Boolean).join(" "),
                    ].join(" · ")
                  : undefined
              }
              {...inspect("l" + l.id, l, describeLink(l), concealed ? undefined : onSelectLink)}
              opacity={opacity("l" + l.id)}
            >
              <path
                d={
                  curve(0) +
                  ` V${z + w} C${mid},${z + w} ${mid},${y + w} ${left},${y + w} Z`
                }
                fill={`var(--${l.tone ?? a.node.tone ?? "accent"})`}
                fillOpacity={
                  link === l ? 0.9 : lit.has("l" + l.id) ? 0.65 : 0.4
                }
              />
              <path
                d={curve(w / 2)}
                fill="none"
                stroke={link === l && w < 12 ? "var(--ink)" : "transparent"}
                strokeOpacity={0.1}
                strokeWidth={12}
              />
            </g>
          );
        })}
        {Array.from(byId.values()).map(({ node: n, x, y, size }) => (
          <g
            key={n.id}
            data-chart-tip={
              !concealed
                ? [
                    n.label,
                    [amount(n.value), unit].filter(Boolean).join(" "),
                  ].join(" · ")
                : undefined
            }
            {...inspect("n" + n.id, n, describeNode(n), concealed ? undefined : onSelectNode)}
          >
            <rect
              x={x - 80}
              y={y - size / 2}
              width={160}
              height={size}
              rx={6}
              fill="var(--surface)"
              stroke={
                node === n || lit.has("n" + n.id)
                  ? `var(--${n.tone ?? "accent"})`
                  : "var(--muted)"
              }
              strokeOpacity={node === n || lit.has("n" + n.id) ? 1 : 0.65}
              strokeWidth={node === n ? 1.75 : 1}
            />
            <text x={x} y={values ? y - 2 : y + 4} textAnchor="middle">
              {short(n.label, 18)}
            </text>
            {values && (
              <text className="m-flow-sub" x={x} y={y + 12} textAnchor="middle">
                {short(amount(n.value), 19)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </FlowFrame>
  );
}
