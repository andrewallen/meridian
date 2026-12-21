import { useConcealed } from "./portal";
import { chartReading, chartHover } from "./primitives";
import { horizontalEdges } from "./primitives";
import { useState, useRef, useMemo, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  type ScatterShapeProps,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTools } from "./chart-tools";
import {
  Field,
  GridTable,
  chartGrid,
  chartAxis,
  chartReference,
} from "./primitives";
import {
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  TableHeader,
} from "./ui/table";
import { Button } from "./ui/button";
import type { TrendPoint } from "./components";

type Format = (n: number) => string;
const finite = (n?: number | null): n is number =>
  typeof n === "number" && Number.isFinite(n);
const display = (n: number | null | undefined, format: Format) =>
  finite(n) ? format(n) : "Missing";
function usePreview() {
  const origin = useRef<HTMLInputElement>(null);
  const anchor = useRef<Element>(null);
  const control: TrendPoint["control"] = useRef(null);
  return { origin, anchor, control };
}

export type TargetBand = {
  from: number;
  to: number;
  label: string;
  tone?: "ok" | "review" | "critical" | "muted";
};
export function TargetBar({
  label,
  actual,
  target,
  min,
  max,
  forecast,
  bands = [],
  status,
  formatVal = String,
  pointPreview,
  concealed: concealedProp,
}: {
  label: string;
  actual: number | null;
  target: number;
  min?: number;
  max?: number;
  forecast?: number | null;
  bands?: TargetBand[];
  status?: string;
  formatVal?: Format;
  pointPreview?: (point: TrendPoint) => ReactNode;
  concealed?: boolean;
}) {
  const concealed = useConcealed(concealedProp);
  const [table, setTable] = useState(false);
  const [hidden, hide] = useState<string[]>([]);
  const origin = useRef<HTMLButtonElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const control: TrendPoint["control"] = useRef(null);
  // The concealed form keeps the label and an empty track. Status, bands and
  // scale labels can all be derived from the hidden values.
  if (concealed)
    return (
      <div className="m-explore">
        <div className="m-explore-header">
          <div className="m-explore-reading">
            <strong>{label}</strong>
            <span>Hidden</span>
          </div>
        </div>
        <div role="img" aria-label={label + " · Hidden"}>
          <span className="m-target-track" aria-hidden="true" />
        </div>
        <div className="m-flow-note">Values are concealed.</div>
      </div>
    );
  const zones = bands.filter(
    (b) => finite(b.from) && finite(b.to) && b.to > b.from,
  );
  const showBands = zones.length > 0 && !hidden.includes("Bands");
  const showForecast = forecast !== undefined && !hidden.includes("Forecast");
  const values = [
    actual,
    target,
    showForecast ? forecast : null,
    ...(showBands ? zones.flatMap((b) => [b.from, b.to]) : []),
  ].filter(finite);
  const lo = Math.min(finite(min) ? min : 0, ...values);
  const hi = Math.max(finite(max) ? max : 0, ...values);
  const top = hi === lo ? lo + 1 : hi;
  const position = (n: number) => (100 * (n - lo)) / (top - lo);
  const zero = position(Math.max(lo, Math.min(0, top)));
  const end = finite(actual) ? position(actual) : zero;
  const rows = [
    ["Actual", display(actual, formatVal)],
    ["Target", display(target, formatVal)],
    ...(showForecast ? [["Forecast", display(forecast, formatVal)]] : []),
    ...(showBands
      ? zones.map((b) => [b.label, formatVal(b.from) + " – " + formatVal(b.to)])
      : []),
  ];
  const name = [label, ...rows.map((row) => row.join(" ")), status]
    .filter(Boolean)
    .join(" · ");
  const track = (
    <span
      data-chart-tip={
        label +
        " · " +
        display(actual, formatVal) +
        " · Target " +
        display(target, formatVal)
      }
      className="m-target-track"
      aria-hidden="true"
    >
      {showBands &&
        zones.map((b, i) => (
          <span
            key={i}
            data-chart-tip={
              b.label + " · " + formatVal(b.from) + " – " + formatVal(b.to)
            }
            className="m-target-zone"
            data-severity={b.tone}
            style={{
              left: position(b.from) + "%",
              width: position(b.to) - position(b.from) + "%",
            }}
          />
        ))}
      {finite(actual) && (
        <span
          data-chart-tip={
            label +
            " · " +
            display(actual, formatVal) +
            " · Target " +
            display(target, formatVal)
          }
          className="m-target-fill"
          style={{
            left: Math.min(zero, end) + "%",
            width: Math.abs(end - zero) + "%",
          }}
        />
      )}
      {finite(target) && (
        <span
          data-chart-tip={"Target · " + display(target, formatVal)}
          className="m-target-mark"
          style={{ left: position(target) + "%" }}
        />
      )}
      {showForecast && finite(forecast) && (
        <span
          data-chart-tip={"Forecast · " + display(forecast, formatVal)}
          className="m-target-projection"
          style={{ left: position(forecast) + "%" }}
        />
      )}
      <span
        className="m-target-anchor"
        ref={anchor}
        style={{ left: (finite(actual) ? end : 50) + "%" }}
      />
    </span>
  );
  return (
    <div
      className="m-explore"
      ref={!table && !hidden.includes("Tooltips") ? chartHover : undefined}
    >
      <div className="m-explore-header">
        <div className="m-explore-reading">
          <strong>{label}</strong>
          <span>
            {display(actual, formatVal)}
            {status && " · " + status}
          </span>
        </div>
        <ChartTools
          chart="target"
          options={[
            "Tooltips",
            "Scale labels",
            ...(zones.length ? ["Bands"] : []),
            ...(forecast !== undefined ? ["Forecast"] : []),
          ]}
          hidden={hidden}
          setHidden={hide}
          table={table}
          toggle={() => setTable(!table)}
        />
      </div>
      {table ? (
        <GridTable aria-label={label}>
          <TableBody>
            {rows.map(([k, v], i) => (
              <TableRow key={i}>
                <TableHead scope="row">{k}</TableHead>
                <TableCell data-number>{v}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </GridTable>
      ) : (
        <>
          {pointPreview ? (
            <Button
              ref={origin}
              className="m-target-control"
              variant="ghost"
              aria-label={name}
              onClick={() => control.current?.select()}
            >
              {track}
            </Button>
          ) : (
            <div role="img" aria-label={name}>
              {track}
            </div>
          )}
          {pointPreview?.({ origin, anchor, control })}
          {!hidden.includes("Scale labels") && (
            <div className="m-target-scale">
              <span>{formatVal(lo)}</span>
              <span>{formatVal(top)}</span>
            </div>
          )}
          <div className="m-explore-key">
            <span>
              <i className="m-target-rule" />
              Target {display(target, formatVal)}
            </span>
            {showForecast && (
              <span>
                <i className="m-target-diamond" />
                Forecast {display(forecast, formatVal)}
              </span>
            )}
            {showBands &&
              zones.map((b, i) => (
                <span key={i}>
                  <i data-severity={b.tone} />
                  {b.label} {formatVal(b.from)} – {formatVal(b.to)}
                </span>
              ))}
          </div>
        </>
      )}
    </div>
  );
}

export type ScatterPoint = {
  id: string;
  label: string;
  x: number | null;
  y: number | null;
  size?: number | null;
  group?: string;
};
const scatterMargin = { top: 14, right: 18, bottom: 4, left: 4 };
export function ScatterPlot({
  label,
  points,
  xLabel,
  yLabel,
  xTarget,
  yTarget,
  sizeLabel,
  missingNote,
  formatX = String,
  formatY = String,
  formatSize = String,
  pointPreview,
  concealed: concealedProp,
}: {
  label: string;
  points: ScatterPoint[];
  xLabel: string;
  yLabel: string;
  xTarget?: number;
  yTarget?: number;
  sizeLabel?: string;
  missingNote?: ReactNode;
  formatX?: Format;
  formatY?: Format;
  formatSize?: Format;
  pointPreview?: (index: number, point: TrendPoint) => ReactNode;
  concealed?: boolean;
}) {
  const concealed = useConcealed(concealedProp);
  const [table, setTable] = useState(false);
  const [hidden, hide] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [keyboardTip, showKeyboardTip] = useState(false);
  const { origin, anchor, control } = usePreview();
  const valid = useMemo(
    () =>
      concealed
        ? []
        : points
            .map((p, i) => ({ ...p, source: i }))
            .filter((p) => finite(p.x) && finite(p.y)),
    [points, concealed],
  );
  const reading = useMemo(() => chartReading(() => showKeyboardTip(false)), []);
  // An empty grid on a fixed domain keeps the axes without any ticks, points,
  // references or missing-value notes that depend on the hidden values.
  if (concealed)
    return (
      <div className="m-explore m-comparison" role="group" aria-label={label}>
        <span className="m-explore-axis">{yLabel}</span>
        <div className="m-scatter-plot" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ScatterChart
              accessibilityLayer={false}
              margin={scatterMargin}
            >
              <CartesianGrid {...chartGrid} vertical />
              <XAxis type="number" dataKey="x" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} hide />
              <YAxis type="number" dataKey="y" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} hide />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <span className="m-explore-axis m-scatter-x">{xLabel}</span>
        <div className="m-flow-note">Values are concealed.</div>
      </div>
    );
  if (!points.length) return <span>No observations.</span>;
  const groups = Array.from(new Set(valid.map((p) => p.group || "Other")));
  const grouped = points.some((p) => p.group);
  const reference = finite(xTarget) || finite(yTarget);
  const sized = !!sizeLabel && !hidden.includes("Bubble size");
  const colour = (i: number) => "var(--series-" + ((i % 6) + 1) + ")";
  const biggest = Math.max(
    1,
    ...valid.map((p) => (finite(p.size) ? p.size : 0)),
  );
  const active = Math.min(index, valid.length - 1);
  const current = valid[active];
  const sizeValue = (p: ScatterPoint) =>
    finite(p.size) && p.size >= 0 ? formatSize(p.size) : "Missing";
  const describe = (p: ScatterPoint) =>
    [
      p.label,
      grouped && (p.group || "Other"),
      xLabel + " " + display(p.x, formatX),
      yLabel + " " + display(p.y, formatY),
      sizeLabel && sizeLabel + " " + sizeValue(p),
    ]
      .filter(Boolean)
      .join(" · ");
  const activate = (i: number) => {
    flushSync(() => {
      showKeyboardTip(false);
      setIndex(i);
    });
    if (pointPreview) control.current?.select();
  };
  const shape = ({ cx, cy, index: i }: ScatterShapeProps) => {
    const p = valid[i];
    if (!p || !finite(cx) || !finite(cy)) return <g />;
    const group = groups.indexOf(p.group || "Other");
    const missingSize = sized && (!finite(p.size) || p.size < 0);
    const r =
      sized && finite(p.size) && p.size >= 0
        ? Math.sqrt(16 + (128 * p.size) / biggest)
        : 6;
    return (
      <g
        ref={
          i === active
            ? (node) => {
                anchor.current = node;
                // Recharts supplies fresh point coordinates on layout changes.
                const plot = node?.closest<HTMLElement>(".m-scatter-plot");
                if (plot) {
                  plot.style.setProperty("--point-x", cx + "px");
                  plot.style.setProperty("--point-y", cy + "px");
                  plot.style.setProperty(
                    "--tip-shift",
                    cy < 116 ? "0%" : "-100%",
                  );
                  plot.style.setProperty(
                    "--tip-gap",
                    cy < 116 ? "18px" : "-18px",
                  );
                }
              }
            : undefined
        }
        data-scatter={p.source}
        data-chart-tip={describe(p)}
        style={{ cursor: pointPreview ? "pointer" : "crosshair" }}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => activate(i)}
        onMouseEnter={() => {
          if (!control.current?.open) {
            setIndex(i);
          }
        }}
      >
        <circle cx={cx} cy={cy} r={Math.max(12, r)} fill="transparent" />
        {i === active && (
          <circle
            cx={cx}
            cy={cy}
            r={r + 3}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={1.5}
          />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={missingSize ? "var(--paper)" : colour(group)}
          fillOpacity={0.82}
          stroke={colour(group)}
          strokeWidth={1.5}
          strokeDasharray={missingSize ? "2 2" : undefined}
        />
        {group % 2 === 1 && (
          <circle cx={cx} cy={cy} r={2} fill="var(--paper)" />
        )}
      </g>
    );
  };
  return (
    <div className="m-explore m-comparison" role="group" aria-label={label}>
      <ChartTools
        chart="scatter"
        options={[
          "Gridlines",
          "Axis labels",
          "Tooltips",
          ...(reference ? ["Reference lines"] : []),
          ...(sizeLabel ? ["Bubble size"] : []),
        ]}
        hidden={hidden}
        setHidden={hide}
        table={table}
        toggle={() => setTable(!table)}
      />
      {table ? (
        <div
          ref={horizontalEdges}
          className="m-scroll"
          role="region"
          aria-label={label + " scroll area"}
          tabIndex={0}
        >
          <GridTable aria-label={label}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Observation</TableHead>
                {grouped && <TableHead scope="col">Group</TableHead>}
                <TableHead data-number scope="col">
                  {xLabel}
                </TableHead>
                <TableHead data-number scope="col">
                  {yLabel}
                </TableHead>
                {sizeLabel && (
                  <TableHead data-number scope="col">
                    {sizeLabel}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {points.map((p) => (
                <TableRow key={p.id}>
                  <TableHead scope="row">{p.label}</TableHead>
                  {grouped && <TableCell>{p.group || "Other"}</TableCell>}
                  <TableCell data-number>{display(p.x, formatX)}</TableCell>
                  <TableCell data-number>{display(p.y, formatY)}</TableCell>
                  {sizeLabel && (
                    <TableCell data-number>{sizeValue(p)}</TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </GridTable>
        </div>
      ) : !current ? (
        <span>
          {missingNote ?? "No observations to plot. View data for all records."}
        </span>
      ) : (
        <>
          {!hidden.includes("Axis labels") && (
            <span className="m-explore-axis">{yLabel}</span>
          )}
          <div
            ref={hidden.includes("Tooltips") ? undefined : chartHover}
            className="m-scatter-plot"
            onPointerMove={() => showKeyboardTip(false)}
            aria-hidden="true"
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart
                accessibilityLayer={false}
                margin={scatterMargin}
              >
                {!hidden.includes("Gridlines") && (
                  <CartesianGrid {...chartGrid} vertical />
                )}
                <XAxis
                  {...chartAxis}
                  type="number"
                  dataKey="x"
                  tickFormatter={formatX}
                  domain={["auto", "auto"]}
                  hide={hidden.includes("Axis labels")}
                  padding={{ left: 16, right: 16 }}
                />
                <YAxis
                  {...chartAxis}
                  type="number"
                  dataKey="y"
                  niceTicks="snap125"
                  tickCount={6}
                  tickFormatter={formatY}
                  domain={["auto", "auto"]}
                  hide={hidden.includes("Axis labels")}
                  width="auto"
                  padding={{ top: 16, bottom: 16 }}
                />
                {!hidden.includes("Reference lines") && finite(xTarget) && (
                  <ReferenceLine
                    {...chartReference}
                    pointerEvents="none"
                    x={xTarget}
                  />
                )}
                {!hidden.includes("Reference lines") && finite(yTarget) && (
                  <ReferenceLine
                    {...chartReference}
                    pointerEvents="none"
                    y={yTarget}
                  />
                )}
                <Scatter data={valid} shape={shape} isAnimationActive={false} />
              </ScatterChart>
            </ResponsiveContainer>
            {keyboardTip && !hidden.includes("Tooltips") && (
              <span ref={reading} className="m-chart-tip" role="tooltip">
                {describe(current)}
              </span>
            )}
          </div>
          {!hidden.includes("Axis labels") && (
            <span className="m-explore-axis m-scatter-x">{xLabel}</span>
          )}
          <div className="m-explore-key">
            {reference && !hidden.includes("Reference lines") && (
              <span>
                <i className="m-reference-line" />
                Reference ·{" "}
                {[
                  finite(xTarget) && xLabel + " " + formatX(xTarget),
                  finite(yTarget) && yLabel + " " + formatY(yTarget),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
            {valid.some((p) => p.group) &&
              groups.map((g, i) => (
                <span key={g}>
                  <i
                    style={{ background: colour(i) }}
                    data-ring={i % 2 === 1}
                  />
                  {g}
                </span>
              ))}
            {sized && <span>Size · {sizeLabel}</span>}
            {sized && valid.some((p) => !finite(p.size) || p.size < 0) && (
              <span>Dashed ring · Size missing</span>
            )}
          </div>
          <Field
            type="range"
            aria-label={label + " observation"}
            ref={origin}
            min={0}
            max={valid.length - 1}
            value={active}
            aria-valuetext={describe(current)}
            aria-keyshortcuts={pointPreview ? "Enter Space" : undefined}
            onFocus={(e) =>
              showKeyboardTip(e.currentTarget.matches(":focus-visible"))
            }
            onBlur={() => showKeyboardTip(false)}
            onPointerDown={() => showKeyboardTip(false)}
            onChange={(e) => {
              setIndex(Number(e.target.value));
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Escape" &&
                keyboardTip &&
                !hidden.includes("Tooltips")
              ) {
                event.stopPropagation();
                showKeyboardTip(false);
              } else if (/^(Arrow|Page|Home|End)/.test(event.key)) {
                showKeyboardTip(true);
              }
              if (
                pointPreview &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault();
                if (!event.repeat) activate(active);
              }
            }}
          />
          {pointPreview?.(current.source, { origin, anchor, control })}
          {pointPreview && (
            <div className="m-legend m-chart-guidance">
              <small className="m-key-hint">
                ← → Observation · Enter for details
              </small>
              <small className="m-touch-hint">Tap a point for details</small>
            </div>
          )}
          {valid.length !== points.length && (
            <span className="m-explore-axis">
              {missingNote ??
                "Missing values · " +
                  points
                    .filter((p) => !finite(p.x) || !finite(p.y))
                    .map((p) => p.label)
                    .join(", ")}
            </span>
          )}
        </>
      )}
    </div>
  );
}
