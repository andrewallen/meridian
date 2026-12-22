import { useConcealed } from "./portal";
import { chartReading } from "./primitives";
import { echartTooltipBase } from "./echart-host";
import { flushSync } from "react-dom";
import { TitleComponent, TooltipComponent } from "echarts/components";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { SankeyChart } from "echarts/charts";
import { EnginePlot } from "./engine";
import type { TrendPoint } from "./components";
import { TableRow, TableHead, TableCell } from "./ui/table";
import { FlowFrame, short } from "./flow-shared";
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

const flowParts = [SankeyChart, TitleComponent, TooltipComponent];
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
  const origin = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const control: TrendPoint["control"] = useRef(null);
  const [inspecting, setInspecting] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [chosen, choose] = useState<string>();
  const reading = useMemo(() => chartReading(() => setKeyboard(false)), []);
  const point = useMemo(() => ({origin, anchor, control, onPreviewChange: setInspecting}), []);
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
  // A single keyboard cursor includes every forward link, even a zero-width flow.
  const items = [...nodes, ...drawn];
  // With no positive flow or only one depth, Sankey has no finite scale.
  // Keep every record readable without inventing a non-zero ribbon.
  const plottable = drawn.some(l => weight(l.value) > 0) ||
    (new Set(nodes.map(n => n.column)).size > 1 && nodes.some(n => weight(n.value) > 0));
  const index = Math.min(cursor, items.length - 1);
  const current = items[index];
  const id = (item: SankeyNode | SankeyLink) => ("source" in item ? "l" : "n") + item.id;
  const active = concealed ? undefined : inspecting ? chosen : keyboard && current ? id(current)
    : selectedNodeId != null ? "n" + selectedNodeId
    : selectedLinkId != null ? "l" + selectedLinkId : undefined;
  const node = nodes.find((n) => "n" + n.id === active);
  const link = drawn.find((l) => "l" + l.id === active);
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
  function read(next: number) {
    const host = origin.current;
    const item = items[next];
    if (!item || !host) return;
    const scroll = host.parentElement!;
    const column = "source" in item
      ? (byId.get(item.source)!.node.column + byId.get(item.target)!.node.column) / 2 : item.column;
    const left = scroll.scrollLeft;
    scroll.scrollLeft = 11 + (host.clientWidth - 182) * column / Math.max(1, columns.length - 1) - scroll.clientWidth / 2;
    setCursor(next);
    // Scrolling dismisses old readings. Claim the new one after this scroll.
    if (scroll.scrollLeft === left) setKeyboard(true);
    else requestAnimationFrame(() => {
      if (document.activeElement === host) setKeyboard(true);
    });
  }
  function activate(i: number, x?: number, y?: number) {
    const item = items[i];
    if (concealed || !item) return;
    setKeyboard(false);
    setCursor(i);
    if (!pointPreview) {
      if ("source" in item) onSelectLink?.(item);
      else onSelectNode?.(item);
      return;
    }
    if (anchor.current && origin.current) {
      const parent = origin.current.parentElement!;
      anchor.current.style.left = (x ?? parent.scrollLeft + parent.clientWidth / 2) + "px";
      anchor.current.style.top = (y ?? origin.current.clientHeight / 2) + "px";
    }
    flushSync(() => choose(id(item)));
    control.current?.select();
  }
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
  const description = (item: SankeyNode | SankeyLink) =>
    "source" in item ? describeLink(item) : describeNode(item);
  const draw = ({width}: {width: number}) => ({
    option: {
      title: columns.map((c, i) => ({
        text: short(c, 21), top: 2, padding: 0,
        left: 4 + (width - 182) * i / Math.max(1, columns.length - 1),
        textAlign: i && i < columns.length - 1 ? "center" : "left",
        textStyle: { fontFamily: "inherit", color: "var(--muted)", fontSize: 12, fontWeight: 400 },
      })),
      tooltip: {
        ...echartTooltipBase("inherit"), trigger: "item", show: tips && !concealed && !inspecting,
        position: ([x, y]: number[], _: unknown, el: HTMLElement) => {
          const scroll = origin.current!.parentElement!;
          const left = Math.max(scroll.scrollLeft, Math.min(x + 12, scroll.scrollLeft + scroll.clientWidth - el.offsetWidth));
          return [left, y > el.offsetHeight + 12 ? y - el.offsetHeight - 12 : y + 12];
        },
        formatter: ({dataType, dataIndex}: {dataType: string; dataIndex: number}) => {
          const item = dataType === "edge" ? drawn[dataIndex] : nodes[dataIndex];
          const tip = document.createElement("span");
          if (item && !concealed) {
            const label = "source" in item ? name(item.source) + " → " + name(item.target) : item.label;
            tip.textContent = label + " · " + [amount(item.value), unit].filter(Boolean).join(" ");
          }
          return tip;
        },
      },
      series: [{
        id: "flow", type: "sankey", left: 4, right: 168, top: 34, bottom: 8,
        // ECharts cannot lighten a CSS variable. Explicit emphasis fills keep
        // the highlighted shape painted and available for the following click.
        emphasis: {
          focus: highlight ? "trajectory" : "none",
          itemStyle: { color: "var(--accent)" },
          lineStyle: { color: "var(--accent)", opacity: 0.65 },
        },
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
            position: n.column > 0 && n.column < columns.length - 1 ? "top" : "right",
            formatter: short(n.label, 18) + (values ? "  {sub|" + short(amount(n.value), 19) + "}" : ""),
          },
        })),
        links: drawn.map((l) => ({
          source: l.source, target: l.target, value: weight(l.value),
          lineStyle: {
            color: colour(l.tone ?? byId.get(l.source)!.node.tone), curveness: 0.5,
            opacity: link === l ? 0.7 : lit.size ? (lit.has("l" + l.id) ? 0.5 : 0.12) : 0.36,
          },
        })),
      }],
    },
  });
  return (
    <FlowFrame
      label={tableLabel}
      reading={!concealed && keyboard && tips && !inspecting && current && (
        <span className="m-chart-tip" ref={reading} role="tooltip"
          style={{ left: "50%", whiteSpace: "normal", width: "max-content", maxWidth: "100%" }}>
          {description(current)}
        </span>
      )}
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
      <div
        ref={origin}
        className="m-flow-mark"
        style={{ position: "relative", minWidth: Math.max(612, columns.length * 221) }}
        role={concealed || !current ? "img" : "slider"}
        aria-label={concealed ? tableLabel + " · Hidden" : tableLabel}
        aria-valuemin={concealed || !current ? undefined : 1}
        aria-valuemax={concealed || !current ? undefined : items.length}
        aria-valuenow={concealed || !current ? undefined : index + 1}
        aria-valuetext={concealed || !current ? undefined : description(current)}
        aria-keyshortcuts={concealed || !current ? undefined : "Enter Space"}
        tabIndex={0}
        onFocus={e => { if (!concealed && e.currentTarget.matches(":focus-visible") && !inspecting) read(index); }}
        onBlur={() => setKeyboard(false)}
        onPointerDown={event => {
          // Escape may have returned keyboard focus to this same chart.
          if (event.currentTarget.matches(":focus-visible")) event.currentTarget.blur();
        }}
        onPointerMove={() => keyboard && setKeyboard(false)}
        onKeyDown={event => {
          if (concealed || !current) return;
          const moves: Record<string, number> = {
            ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
            Home: 0, End: items.length - 1, PageUp: index + 5, PageDown: index - 5,
          };
          if (event.key in moves) {
            read(Math.max(0, Math.min(items.length - 1, moves[event.key])));
          } else if (event.key === "Enter" || event.key === " ") {
            if (!event.repeat) activate(index);
          } else if (event.key === "Escape" && keyboard) {
            event.stopPropagation();
            setKeyboard(false);
          } else return;
          event.preventDefault();
        }}
      >
        {plottable ? <EnginePlot key={concealed ? "masked" : "visible"} parts={flowParts} draw={draw} style={{ height: h }}
          signature={concealed ? "hidden" : [unit, drawn.map(describeLink), nodes.map(describeNode)]}
          onItem={concealed ? undefined : event => activate(
            event.index + (event.dataType === "edge" ? nodes.length : 0), event.x, event.y,
          )}
        /> : <div className="m-flow-note">
          {concealed ? "Values are concealed." : "No flow to plot. Use the arrow keys or view the table for individual readings."}
        </div>}
        {!concealed && <span ref={anchor} style={{position:"absolute", pointerEvents:"none"}} />}
      </div>
      {left.length > 0 && (
        <small>In the table only · {left.map((l) => name(l.source) + " → " + name(l.target)).join(", ")}</small>
      )}
    </FlowFrame>
  );
}
