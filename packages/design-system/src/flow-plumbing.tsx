import { chartHover } from "./primitives";
import { horizontalEdges } from "./primitives";
import {
  TableRow,
  TableHead,
  TableCell,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
} from "./ui/table";
import {
  useId,
  type ReactElement,
  type ReactNode,
  type ComponentProps,
} from "react";
import { Button } from "./ui/button";
import { useConcealed } from "./portal";
import { FlowFrame, short, useInspection } from "./flow-shared";
import type { SankeyTone } from "./sankey";

export interface RoutingNode {
  id: string;
  label: string;
  role: string;
  roleLabel: string;
  sub?: string;
  value?: number;
  tone?: SankeyTone;
  alert?: string;
  badge?: string;
}
export interface RoutingEdge {
  id: string;
  from: string;
  to: string;
  value: number;
  count: number;
  label?: string;
  tone?: SankeyTone;
}
export interface RoutingMapProps {
  nodes: RoutingNode[];
  edges: RoutingEdge[];
  concealed?: boolean;
  formatVal?: (v: number) => string;
  selectedNodeId?: string | null;
  selectedEdgeId?: string | null;
  onSelectNode?: (node: RoutingNode) => void;
  onSelectEdge?: (edge: RoutingEdge) => void;
  tableLabel?: string;
}
type Pair = { fromId: string; toId: string };
type Cell = Pair & { value: number; count: number };
export interface FlowMatrixProps {
  accounts: { id: string; label: string; role?: string }[];
  cells: Cell[];
  concealed?: boolean;
  formatVal?: (v: number) => string;
  selectedPair?: Pair | null;
  onSelectCell?: (cell: Cell) => void;
  tableLabel?: string;
}

function column(role: string) {
  if (role === "hub" || role === "current") return 0;
  if (role === "card" || role === "mortgage") return 1;
  return 2;
}

export function RoutingMap({
  nodes,
  edges,
  concealed,
  formatVal = String,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  tableLabel = "Transfers",
}: RoutingMapProps) {
  const marker = useId();
  const { active, inspect } = useInspection(
    selectedNodeId != null
      ? "n" + selectedNodeId
      : selectedEdgeId != null
        ? "e" + selectedEdgeId
        : undefined,
  );
  const amount = (v: number) => (concealed ? "Hidden" : formatVal(v));
  const groups = [0, 1, 2].map((c) =>
    nodes.filter((n) => column(n.role) === c),
  );
  const h = Math.max(2, ...groups.map((g) => g.length)) * 112 + 36;
  const points = new Map(
    groups.flatMap((g, c) =>
      g.map(
        (n, i) =>
          [
            n.id,
            { n, x: 144 + c * 310, y: 18 + ((i + 0.5) * (h - 18)) / g.length },
          ] as const,
      ),
    ),
  );
  const name = (id: string) => points.get(id)?.n.label ?? "Unknown";
  const peak = Math.max(0, ...edges.map((e) => Math.abs(e.value))) || 1;
  const node = nodes.find((n) => "n" + n.id === active),
    edge = edges.find((e) => "e" + e.id === active);
  const connected = edges.filter((e) =>
    node ? e.from === node.id || e.to === node.id : e === edge,
  );
  const neighbours = new Set(connected.flatMap((e) => [e.from, e.to]));
  const nodeText = (n: RoutingNode) =>
    [
      n.label,
      n.roleLabel,
      n.value != null && amount(n.value),
      !concealed && n.sub,
      !concealed && n.alert,
      !concealed && n.badge,
    ]
      .filter(Boolean)
      .join(" · ");
  const edgeText = (e: RoutingEdge) =>
    [
      name(e.from) + " → " + name(e.to),
      amount(e.value),
      !concealed && e.count + " transfers",
      !concealed && e.label,
    ]
      .filter(Boolean)
      .join(" · ");
  return (
    <FlowFrame
      label={tableLabel}
      concealed={concealed}
      detail={node ? nodeText(node) : edge ? edgeText(edge) : undefined}
      summary="View transfer table"
      headers={["Source", "Target", "Amount", "Transfers"]}
      rows={edges.map((e) => (
        <TableRow key={e.id}>
          <TableHead scope="row">{name(e.from)}</TableHead>
          <TableCell>{name(e.to)}</TableCell>
          <TableCell>{amount(e.value)}</TableCell>
          <TableCell>{concealed ? "Hidden" : e.count}</TableCell>
        </TableRow>
      ))}
    >
      <svg
        role="group"
        aria-label={tableLabel}
        viewBox={`0 0 908 ${h}`}
        style={{ minWidth: 760 }}
      >
        <defs>
          <marker
            id={marker}
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="5"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path d="M0 0 L10 5 L0 10 Z" fill="context-stroke" />
          </marker>
        </defs>
        {edges.map((e) => {
          const a = points.get(e.from),
            b = points.get(e.to);
          if (!a || !b) return null;
          const dir = Math.sign(b.x - a.x),
            side = dir || Math.sign(b.y - a.y) || 1;
          const x = a.x + side * 96,
            z = b.x - (dir || -side) * 99;
          const y = a.y + side * 9,
            t = b.y + side * 9;
          // Bypass the middle column along the upper margin.
          const d =
            Math.abs(b.x - a.x) > 310
              ? `M${x} ${y} C${x + side * 65} ${y} ${x + side * 22} 10 ${x + side * 94} 10 H${z - side * 94} C${z - side * 22} 10 ${z - side * 65} ${t} ${z} ${t}`
              : `M${x} ${y} C${x + side * 56} ${y} ${z - (dir || -side) * 56} ${t} ${z} ${t}`;
          return (
            <g
              key={e.id}
              {...inspect("e" + e.id, e, edgeText(e), onSelectEdge)}
              opacity={(!node && !edge) || connected.includes(e) ? 1 : 0.14}
            >
              <path d={d} stroke="transparent" strokeWidth={15} fill="none" />
              <path
                d={d}
                fill="none"
                stroke={`var(--${e.tone ?? "accent"})`}
                strokeWidth={
                  concealed ? 2 : 1.5 + 6 * Math.sqrt(Math.abs(e.value) / peak)
                }
                markerEnd={`url(#${marker})`}
              />
            </g>
          );
        })}
        {Array.from(points.values()).map(({ n, x, y }) => (
          <g
            key={n.id}
            {...inspect("n" + n.id, n, nodeText(n), onSelectNode)}
            opacity={
              (!node && !edge) || node === n || neighbours.has(n.id) ? 1 : 0.3
            }
          >
            <rect
              x={x - 96}
              y={y - 46}
              width={192}
              height={92}
              rx={10}
              fill="var(--surface)"
              stroke={`var(--${n.tone ?? "muted"})`}
            />
            <text x={x - 84} y={y - 26} className="m-flow-sub">
              {short(
                [n.roleLabel, !concealed && n.badge]
                  .filter(Boolean)
                  .join(" · "),
                23,
              )}
            </text>
            <text x={x - 84} y={y - 6}>
              {short(n.label, 21)}
            </text>
            <text x={x - 84} y={y + 13}>
              {n.value != null && short(amount(n.value), 21)}
            </text>
            {!concealed && (
              <text
                x={x - 84}
                y={y + 32}
                className={n.alert ? "m-flow-alert" : "m-flow-sub"}
              >
                {short(n.alert ?? n.sub ?? "", 23)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </FlowFrame>
  );
}

export function FlowMatrix({
  accounts,
  cells,
  concealed,
  formatVal = String,
  selectedPair,
  onSelectCell,
  tableLabel = "Transfer matrix",
}: FlowMatrixProps) {
  const amount = (v: number) => (concealed ? "Hidden" : formatVal(v));
  const rows = new Map(accounts.map((a) => [a.id, new Map<string, Cell>()]));
  const totals = new Map(accounts.map((a) => [a.id, 0]));
  let peak = 0,
    grand = 0;
  for (const cell of cells) {
    const { fromId, toId, value, count } = cell;
    const row = rows.get(fromId);
    if (!row || !rows.has(toId) || fromId === toId) continue;
    const prior = row.get(toId);
    row.set(
      toId,
      prior
        ? {
            fromId,
            toId,
            value: prior.value + value,
            count: prior.count + count,
          }
        : cell,
    );
    totals.set(toId, totals.get(toId)! + value);
    grand += value;
    peak = Math.max(peak, Math.abs(row.get(toId)!.value));
  }
  return (
    <MatrixTable label={tableLabel} concealed={concealed}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">From ↓ / To →</TableHead>
          {accounts.map((a) => (
            <TableHead scope="col" key={a.id}>
              {a.label}
            </TableHead>
          ))}
          <TableHead scope="col">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((from) => {
          const row = rows.get(from.id)!;
          return (
            <TableRow key={from.id}>
              <TableHead scope="row">{from.label}</TableHead>
              {accounts.map((to) => {
                const cell = row.get(to.id);
                if (!cell?.value)
                  return (
                    <TableCell key={to.id} className="m-flow-empty">
                      {from.id === to.id ? "—" : ""}
                    </TableCell>
                  );
                const selected =
                  selectedPair?.fromId === from.id &&
                  selectedPair.toId === to.id;
                const content = (
                  <>
                    {amount(cell.value)}
                    <small>
                      {concealed ? "Hidden" : cell.count + " transfers"}
                    </small>
                  </>
                );
                return (
                  <TableCell
                    key={to.id}
                    style={
                      concealed
                        ? undefined
                        : {
                            backgroundColor: `color-mix(in srgb,var(--accent) ${4 + (18 * Math.abs(cell.value)) / peak}%,transparent)`,
                          }
                    }
                  >
                    {onSelectCell ? (
                      <Button
                        variant="ghost"
                        type="button"
                        aria-pressed={selected}
                        aria-label={
                          from.label +
                          " → " +
                          to.label +
                          " · " +
                          amount(cell.value) +
                          (concealed ? "" : " · " + cell.count + " transfers")
                        }
                        onClick={() => onSelectCell(cell)}
                      >
                        {content}
                      </Button>
                    ) : (
                      content
                    )}
                  </TableCell>
                );
              })}
              <TableCell>
                {amount([...row.values()].reduce((s, c) => s + c.value, 0))}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row">Total</TableHead>
          {accounts.map((a) => (
            <TableCell key={a.id}>{amount(totals.get(a.id)!)}</TableCell>
          ))}
          <TableCell>{amount(grand)}</TableCell>
        </TableRow>
      </TableFooter>
    </MatrixTable>
  );
}

function MatrixTable({
  label,
  concealed,
  focusable = false,
  children,
}: {
  label: string;
  concealed?: boolean;
  focusable?: boolean;
  children: ReactNode;
}) {
  // Without cell actions, keyboard users scroll a narrow matrix by its region.
  return (
    <div
      ref={horizontalEdges}
      className="m-flow m-flow-scroll"
      {...(focusable
        ? { tabIndex: 0, role: "region", "aria-label": label + " scroll area" }
        : {})}
    >
      {concealed && <div className="m-flow-note">Values are concealed.</div>}
      <Table
        ref={concealed ? undefined : chartHover}
        className="m-flow-matrix"
        aria-label={label}
      >
        {children}
      </Table>
    </div>
  );
}

type MatrixAxis = { id: string; label: string };
export type MatrixCell = {
  rowId: string;
  columnId: string;
  value: number | null;
  status?: string;
  tone?: "ok" | "review" | "critical";
};
export function Matrix({
  label,
  rows,
  columns,
  cells,
  formatVal = String,
  scale,
  concealed: concealedProp,
  preview,
  totals,
}: {
  label: string;
  rows: MatrixAxis[];
  columns: MatrixAxis[];
  cells: MatrixCell[];
  formatVal?: (value: number) => string;
  scale?: [number, number];
  concealed?: boolean;
  preview?: (
    cell: MatrixCell,
    action: ReactElement<ComponentProps<"button">>,
  ) => ReactNode;
  totals?: { label: string; values: Record<string, number | null> };
}) {
  const concealed = useConcealed(concealedProp);
  const lookup = new Map(
    rows.map((r) => [r.id, new Map<string, MatrixCell>()]),
  );
  if (!concealed)
    for (const cell of cells) lookup.get(cell.rowId)?.set(cell.columnId, cell);
  const display = (v: number | null | undefined) =>
    concealed
      ? "Hidden"
      : v == null || !Number.isFinite(v)
        ? "—"
        : formatVal(v);
  return (
    <MatrixTable label={label} concealed={concealed} focusable={concealed || !preview}>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{label}</TableHead>
          {columns.map((c) => (
            <TableHead scope="col" key={c.id}>
              {c.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableHead scope="row">{r.label}</TableHead>
            {columns.map((c) => {
              const cell = lookup.get(r.id)?.get(c.id);
              const v = cell?.value;
              const intensity =
                scale && scale[1] > scale[0] && v != null && Number.isFinite(v)
                  ? Math.min(
                      1,
                      Math.max(0, (v - scale[0]) / (scale[1] - scale[0])),
                    )
                  : undefined;
              const color = cell?.tone
                ? {
                    ok: "var(--ok)",
                    review: "var(--amber)",
                    critical: "var(--red)",
                  }[cell.tone]
                : "var(--accent)";
              const fill =
                intensity !== undefined
                  ? 4 + intensity * 20
                  : cell?.tone
                    ? 12
                    : 0;
              const content = (
                <>
                  {display(v)}
                  {cell?.status && <small>{cell.status}</small>}
                </>
              );
              return (
                <TableCell
                  key={c.id}
                  data-chart-tip={
                    cell
                      ? [r.label, c.label, display(v), cell.status]
                          .filter(Boolean)
                          .join(" · ")
                      : undefined
                  }
                  style={
                    fill
                      ? {
                          backgroundColor:
                            "color-mix(in srgb, " +
                            color +
                            " " +
                            fill +
                            "%, transparent)",
                        }
                      : undefined
                  }
                >
                  {cell && preview
                    ? preview(
                        cell,
                        <Button
                          type="button"
                          variant="ghost"
                          aria-label={[
                            r.label,
                            c.label,
                            display(v),
                            cell.status,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        >
                          {content}
                        </Button>,
                      )
                    : content}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
      {totals && (
        <TableFooter>
          <TableRow>
            <TableHead scope="row">{totals.label}</TableHead>
            {columns.map((c) => (
              <TableCell key={c.id}>{display(totals.values[c.id])}</TableCell>
            ))}
          </TableRow>
        </TableFooter>
      )}
    </MatrixTable>
  );
}
