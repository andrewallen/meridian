import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { useState, type ReactNode } from "react";
import { SankeyChart } from "echarts/charts";
import { EngineMarks, EnginePlot, engineFlow } from "./engine";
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

const flowParts = [SankeyChart];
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
  const h = Math.max(height, ...columns.map((_, i) => 56 + nodes.filter((n) => n.column === i).length * 56));
  const byId = new Map(nodes.map((n) => [n.id, {
    node: n,
    incoming: links.filter((l) => l.target === n.id),
    outgoing: links.filter((l) => l.source === n.id),
  }]));
  // Concealed links share one thickness and concealed nodes share the largest
  // size, which depends only on how many links meet, never on their amounts.
  const weight = (v: number) => (concealed ? 1 : Number.isFinite(v) ? Math.max(0, v) : 0);
  const sum = (ls: SankeyLink[]) => ls.reduce((s, l) => s + weight(l.value), 0);
  // The layout runs left to right and rejects a loop. Name any other link.
  const forward = (l: SankeyLink) => {
    const from = byId.get(l.source)?.node.column, to = byId.get(l.target)?.node.column;
    return from !== undefined && to !== undefined && from < to;
  };
  const drawn = links.filter(forward), left = links.filter((l) => !forward(l));
  const uniform = Math.max(1, ...[...byId.values()].map((n) => Math.max(n.incoming.length, n.outgoing.length)));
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
        for (const l of byId.get(id)?.[direction] ?? []) {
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
  const colour = (tone?: SankeyTone) => `var(--${tone ?? "accent"})`;
  const draw = () => ({
    option: {
      series: [{
        id: "flow", type: "sankey", left: 4, right: 168, top: 34, bottom: 8,
        nodeWidth: 14, nodeGap: 30, draggable: false,
        label: {
          color: "var(--text)", fontSize: 13, fontWeight: 500, fontFamily: "inherit", distance: 7,
          textBorderColor: "var(--surface)", textBorderWidth: 3,
          rich: { sub: { color: "var(--muted)", fontSize: 12, fontFamily: "inherit" } },
        },
        data: nodes.map((n) => ({
          id: n.id, name: n.id, depth: n.column, value: concealed ? uniform : weight(n.value),
          itemStyle: {
            color: colour(n.tone), opacity: opacity("n" + n.id), borderRadius: 3,
            borderColor: "var(--ink)", borderWidth: node === n ? 1.5 : 0,
          },
          label: {
            opacity: Math.max(0.65, opacity("n" + n.id)),
            position: n.column > 0 && n.column < columns.length - 1 ? "top" : "right",
            formatter: short(n.label, 18) + (values ? "  {sub|" + short(amount(n.value), 19) + "}" : ""),
          },
        })),
        links: drawn.map((l) => ({
          source: l.source, target: l.target, value: weight(l.value),
          lineStyle: {
            color: colour(l.tone ?? byId.get(l.source)!.node.tone), curveness: 0.5,
            opacity: link === l ? 0.55 : lit.size ? (lit.has("l" + l.id) ? 0.5 : 0.12) : 0.36,
          },
        })),
      }],
    },
    measure: engineFlow,
  });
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
      <EnginePlot parts={flowParts} draw={draw}
        style={{ height: h, minWidth: Math.max(612, columns.length * 221) }}>
        {(place) => (
          <EngineMarks
            ref={tips && !concealed && !inspecting ? chartHover : undefined}
            role="group"
            aria-label={tableLabel}
          >
            {columns.map((c, i) => {
              const box = place.nodes[nodes.findIndex((n) => n.column === i)];
              const middle = i > 0 && i < columns.length - 1;
              return box && (
                <text key={i} x={middle ? box.x + box.width / 2 : box.x} y={16} className="m-flow-sub"
                  textAnchor={middle ? "middle" : "start"}>
                  {short(c, 21)}
                </text>
              );
            })}
            {drawn.map((l, i) => place.links[i] && (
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
              >
                <path d={place.links[i].path} fill="transparent" stroke="transparent"
                  strokeWidth={Math.max(0, 12 - place.links[i].size)} />
              </g>
            ))}
            {nodes.map((n, i) => place.nodes[i] && (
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
                <rect x={place.nodes[i].x - 5} y={place.nodes[i].y - Math.max(0, 24 - place.nodes[i].height) / 2}
                  width={place.nodes[i].width + 10} height={Math.max(24, place.nodes[i].height)} fill="transparent" />
              </g>
            ))}
          </EngineMarks>
        )}
      </EnginePlot>
      {left.length > 0 && (
        <small>In the table only · {left.map((l) => name(l.source) + " → " + name(l.target)).join(", ")}</small>
      )}
    </FlowFrame>
  );
}
