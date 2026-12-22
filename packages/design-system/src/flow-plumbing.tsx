import { ChartActions, chartHover, ChartViewToggle, horizontalEdges } from "./primitives";
import { HeatmapChart } from "echarts/charts";
import { VisualMapContinuousComponent } from "echarts/components";
import { engineBox, EnginePlot } from "./engine";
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
const matrixParts = [HeatmapChart, VisualMapContinuousComponent];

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
  const edge = 6;
  const topPad = 34;
  const labelW = Math.min(168, Math.max(108, Math.max(label.length, ...allRows.map((r) => r.label.length)) * 8 + 20));
  const minWidth = labelW + Math.max(1, columns.length) * 108 + 8;
  const plotHeight = topPad + allRows.length * rowH + edge;
  // A heatmap skips null values. Encode presence in the third dimension
  // so a zero stays recorded and an absent reading still has a labelled cell.
  // As in the table, the approved scale and tone determine the actual fill.
  const data = allRows.flatMap((r, ri) =>
    columns.map((c, ci) => {
      const total = ri === rows.length;
      const cell = total ? undefined : lookup.get(r.id)?.get(c.id);
      const value = concealed ? undefined : total ? totals?.values[c.id] : cell?.value;
      return {
        value: [ci, ri, Number.isFinite(value) ? 1 : 0],
        itemStyle: { color: total ? "var(--m-group-surface)" : cellFill(cell) },
        label: {
          formatter: display(value) + (cell?.status ? `\n{sub|${cell.status}}` : ""),
          fontWeight: total ? 600 : 500,
        },
      };
    }),
  );
  const grid = engineBox(labelW, edge, topPad, edge);
  const drawMatrix = () => ({
    option: {
      grid,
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
      visualMap: { show: false, min: 0, max: 1, dimension: 2, inRange: {} },
      series: [{
        id: "matrix", type: "heatmap", silent: true,
        itemStyle: { borderWidth: 2, borderColor: "var(--paper)", borderRadius: 6 },
        label: {
          show: true, color: "var(--ink)", fontFamily: "inherit", fontSize: 13,
          lineHeight: 18, textBorderWidth: 0,
          rich: { sub: { fontSize: 12, fontWeight: 400, color: "var(--muted)" } },
        },
        data,
      }],
    },
  });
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
            />
            {!concealed && columns.length > 0 && (
              <div
                className="m-matrix-overlay"
                style={{
                  left: grid.left, right: grid.right, top: grid.top,
                  gridTemplateColumns: `repeat(${columns.length}, 1fr)`,
                  gridAutoRows: rowH,
                }}
              >
                {rows.flatMap((r, ri) => columns.map((c, ci) => {
                  const cell = lookup.get(r.id)?.get(c.id);
                  if (!cell) return null;
                  const tip = [r.label, c.label, display(cell.value), cell.status]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <div
                      key={r.id + "-" + c.id}
                      className="m-matrix-cell"
                      style={{ gridColumn: ci + 1, gridRow: ri + 1 }}
                      data-chart-tip={tip}
                    >
                      {preview?.(
                        cell,
                        <Button
                          type="button"
                          variant="ghost"
                          className="m-matrix-hit"
                          aria-label={tip}
                        />,
                      )}
                    </div>
                  );
                }))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
