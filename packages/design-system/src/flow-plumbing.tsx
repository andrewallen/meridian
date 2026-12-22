import { ChartActions, chartHover, ChartViewToggle, horizontalEdges } from "./primitives";
import { CustomChart } from "echarts/charts";
import { engineBox, EnginePlot, enginePoint, type Size } from "./engine";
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
  useState,
  type ReactElement,
  type ReactNode,
  type ComponentProps,
} from "react";
import { Button } from "./ui/button";
import { useConcealed } from "./portal";

function MatrixTable({
  label,
  concealed,
  focusable,
  children,
}: {
  label: string;
  concealed?: boolean;
  focusable: boolean;
  children: ReactNode;
}) {
  return (
    <div
      ref={horizontalEdges}
      className="m-flow-scroll"
      tabIndex={focusable ? 0 : undefined}
      role={focusable ? "region" : undefined}
      aria-label={focusable ? label + " scroll area" : undefined}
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
const matrixParts = [CustomChart];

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
  const [table, setTable] = useState(false);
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
  const cellFill = (cell?: MatrixCell) => {
    if (concealed) return "transparent";
    const v = cell?.value;
    const intensity =
      scale && scale[1] > scale[0] && v != null && Number.isFinite(v)
        ? Math.min(1, Math.max(0, (v - scale[0]) / (scale[1] - scale[0])))
        : undefined;
    const color = cell?.tone
      ? { ok: "var(--ok)", review: "var(--amber)", critical: "var(--red)" }[cell.tone]
      : "var(--accent)";
    const weight = intensity !== undefined ? 4 + intensity * 20 : cell?.tone ? 12 : 0;
    return weight ? `color-mix(in srgb, ${color} ${weight}%, transparent)` : "transparent";
  };
  const allRows = totals
    ? [...rows, { id: "__totals__", label: totals.label }]
    : rows;
  const rowH = 54;
  const topPad = 34;
  const labelW = Math.min(168, Math.max(108, Math.max(label.length, ...allRows.map((r) => r.label.length)) * 8 + 20));
  const minWidth = labelW + Math.max(1, columns.length) * 108 + 8;
  const plotHeight = topPad + allRows.length * rowH + 6;
  // Build a completely sanitised drawing when concealed: no original cell or
  // total values reach the ECharts option or signature.
  const cellVisuals = allRows.flatMap((r, ri) =>
    columns.map((c, ci) => {
      const isTotal = r.id === "__totals__";
      if (concealed) {
        return {
          ci,
          ri,
          isTotal,
          fill: isTotal ? "var(--m-group-surface)" : "transparent",
          main: "Hidden",
          sub: "",
        };
      }
      const cell = isTotal ? undefined : lookup.get(r.id)?.get(c.id);
      const value = isTotal ? totals?.values[c.id] : cell?.value;
      return {
        ci,
        ri,
        isTotal,
        fill: isTotal ? "var(--m-group-surface)" : cellFill(cell),
        main: display(value),
        sub: !isTotal && cell?.status ? cell.status : "",
      };
    }),
  );
  const drawMatrix = ({ width }: Size) => {
    const cellW = Math.max(60, (width - labelW - 6) / Math.max(1, columns.length));
    return {
      option: {
        grid: engineBox(labelW, 6, topPad, 6),
        xAxis: {
          type: "category", position: "top", data: columns.map((c) => c.label),
          axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false },
          axisLabel: { color: "var(--muted)", fontSize: 13, fontWeight: 600, fontFamily: "inherit", margin: 10 },
        },
        yAxis: {
          type: "category", inverse: true, data: allRows.map((r) => r.label),
          axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false },
          axisLabel: { color: "var(--ink)", fontSize: 13, fontWeight: 500, fontFamily: "inherit", margin: 12 },
        },
        series: [{
          id: "matrix", type: "custom", silent: true, clip: false,
          data: cellVisuals.map((_, i) => [i]),
          renderItem: (_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) => {
            const item = cellVisuals[api.value(0)];
            if (!item) return;
            const [cx, cy] = api.coord([item.ci, item.ri]);
            const x = cx - cellW / 2 + 2;
            const y = cy - rowH / 2 + 2;
            const w = Math.max(0, cellW - 4);
            const h = rowH - 4;
            const children: object[] = [
              {
                type: "rect",
                shape: { x, y, width: w, height: h, r: 6 },
                style: { fill: item.fill, stroke: "var(--line)", lineWidth: 1 },
              },
              {
                type: "text",
                style: {
                  text: item.main,
                  x: cx,
                  y: item.sub ? cy - 7 : cy,
                  textAlign: "center",
                  textVerticalAlign: "middle",
                  fill: "var(--ink)",
                  fontSize: 13,
                  fontWeight: item.isTotal ? 600 : 500,
                  fontFamily: "inherit",
                },
              },
            ];
            if (item.sub) {
              children.push({
                type: "text",
                style: {
                  text: item.sub,
                  x: cx,
                  y: cy + 10,
                  textAlign: "center",
                  textVerticalAlign: "middle",
                  fill: "var(--muted)",
                  fontSize: 12,
                  fontWeight: 400,
                  fontFamily: "inherit",
                },
              });
            }
            return { type: "group", children };
          },
        }],
      },
      measure: (engine: Parameters<typeof enginePoint>[0]) => ({
        cellW,
        cellH: rowH,
        cells: concealed
          ? []
          : rows.flatMap((r, ri) =>
              columns.map((c, ci) => {
                const [cx, cy] = enginePoint(engine, ci, ri);
                return { row: r, col: c, x: cx - cellW / 2, y: cy - rowH / 2, width: cellW, height: rowH };
              }),
            ),
      }),
    };
  };
  return (
    <div className="m-flow" data-chart="matrix">
      {!concealed && (
        <ChartActions>
          <ChartViewToggle chart="matrix" table={table} onToggle={() => setTable(!table)} />
        </ChartActions>
      )}
      {table && !concealed ? (
        <MatrixTable label={label} concealed={concealed} focusable={!preview}>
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
                  const bg = cellFill(cell);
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
                      style={bg !== "transparent" ? { backgroundColor: bg } : undefined}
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
      ) : (
        <div
          ref={horizontalEdges}
          className="m-flow-scroll"
          tabIndex={concealed || !preview ? 0 : undefined}
          role={concealed || !preview ? "region" : undefined}
          aria-label={concealed || !preview ? label + " scroll area" : undefined}
        >
          {concealed && <div className="m-flow-note">Values are concealed.</div>}
          <div
            ref={concealed ? undefined : chartHover}
            className="m-matrix-plot"
            role="group"
            aria-label={label}
            style={{ minWidth, height: plotHeight }}
          >
            <EnginePlot
              key={concealed ? "concealed" : "visible"}
              parts={matrixParts}
              draw={drawMatrix}
              signature={
                concealed
                  ? [rows.map((r) => r.label), columns.map((c) => c.label), totals?.label ?? null]
                  : cellVisuals
              }
              style={{ height: plotHeight }}
            >
              {(layout) => (
                <div className="m-matrix-overlay">
                  {!concealed && layout.cells.map(({ row: r, col: c, x, y, width: cw, height: ch }) => {
                    const cell = lookup.get(r.id)?.get(c.id);
                    if (!cell) return null;
                    const tip = [r.label, c.label, display(cell.value), cell.status]
                      .filter(Boolean)
                      .join(" · ");
                    const pos = { left: x + 2, top: y + 2, width: Math.max(0, cw - 4), height: Math.max(0, ch - 4) };
                    return preview ? (
                      <div key={r.id + "-" + c.id} className="m-matrix-cell" style={pos} data-chart-tip={tip}>
                        {preview(
                          cell,
                          <Button
                            type="button"
                            variant="ghost"
                            className="m-matrix-hit"
                            aria-label={tip}
                          />,
                        )}
                      </div>
                    ) : (
                      <div key={r.id + "-" + c.id} className="m-matrix-cell" style={pos} data-chart-tip={tip} />
                    );
                  })}
                </div>
              )}
            </EnginePlot>
          </div>
        </div>
      )}
    </div>
  );
}
