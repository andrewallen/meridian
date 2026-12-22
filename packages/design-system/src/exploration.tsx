import { useConcealed } from "./portal";
import { chartReading, chartHover } from "./primitives";
import { horizontalEdges } from "./primitives";
import { useState, useRef, useMemo, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { CustomChart, ScatterChart } from "echarts/charts";
import { engineAxis, engineBox, engineGuides, EngineMarks, EnginePlot, enginePoint } from "./engine";
import { ChartTools } from "./chart-tools";
import {
  Field,
  GridTable,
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
const targetParts = [CustomChart];
const bandTone = (tone?: TargetBand["tone"]) =>
  tone === "ok"
    ? "var(--ok)"
    : tone === "review"
      ? "var(--amber)"
      : tone === "critical"
        ? "var(--red)"
        : "var(--muted)";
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
  const anchor = useRef<Element>(null);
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
          <div className="m-target-track" aria-hidden="true">
            <EnginePlot
              key="concealed"
              parts={targetParts}
              draw={() => ({
                option: {
                  grid: engineBox(9, 9, 0, 0),
                  xAxis: { type: "value", min: 0, max: 1, show: false },
                  yAxis: { type: "value", min: 0, max: 44, show: false },
                  series: [{
                    id: "track", type: "custom", silent: true, data: [[0, 1]],
                    renderItem: (_: unknown, api: { coord: (v: number[]) => number[] }) => {
                      const left = api.coord([0, 0])[0], right = api.coord([1, 0])[0];
                      return {
                        type: "rect",
                        shape: { x: left, y: 10, width: Math.max(0, right - left), height: 24, r: 5 },
                        style: { fill: "var(--m-selected)" },
                      };
                    },
                  }],
                },
                measure: () => null,
              })}
            />
          </div>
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
  const zeroVal = Math.max(lo, Math.min(0, top));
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
  const drawTrack = () => ({
    option: {
      grid: engineBox(9, 9, 0, 0),
      xAxis: { type: "value", min: lo, max: top, show: false },
      yAxis: { type: "value", min: 0, max: 44, show: false },
      series: [{
        id: "target", type: "custom", silent: true, clip: false,
        data: [[lo, top, actual ?? zeroVal, target, showForecast && finite(forecast) ? forecast : zeroVal]],
        renderItem: (_: unknown, api: { coord: (v: number[]) => number[] }) => {
          const px = (n: number) => api.coord([n, 0])[0];
          const xLo = px(lo), xTop = px(top);
          const children: object[] = [{
            type: "rect",
            shape: { x: xLo, y: 10, width: Math.max(0, xTop - xLo), height: 24, r: 5 },
            style: { fill: "var(--m-selected)" },
          }];
          if (showBands) {
            zones.forEach((b, i) => {
              const bx = px(b.from), bw = Math.max(0, px(b.to) - bx);
              children.push({
                type: "rect",
                shape: {
                  x: bx, y: 10, width: bw, height: 24,
                  r: [i === 0 ? 5 : 0, i === zones.length - 1 ? 5 : 0, i === zones.length - 1 ? 5 : 0, i === 0 ? 5 : 0],
                },
                style: { fill: bandTone(b.tone), fillOpacity: 0.18 },
              });
            });
          }
          if (finite(actual)) {
            const z = px(zeroVal), a = px(actual);
            children.push({
              type: "rect",
              shape: { x: Math.min(z, a), y: 17, width: Math.max(3, Math.abs(a - z)), height: 10, r: 3 },
              style: { fill: "var(--series-1)" },
            });
          }
          if (finite(target)) {
            const tx = px(target);
            children.push({
              type: "rect",
              shape: { x: tx - 1.5, y: 6, width: 3, height: 32, r: 2 },
              style: { fill: "var(--ink)" },
            });
          }
          if (showForecast && finite(forecast)) {
            const fx = px(forecast), cy = 22, half = 7.5;
            children.push({
              type: "polygon",
              shape: { points: [[fx, cy - half], [fx + half, cy], [fx, cy + half], [fx - half, cy]] },
              style: { fill: "var(--paper)", stroke: "var(--ink)", lineWidth: 2 },
            });
          }
          return { type: "group", children };
        },
      }],
    },
    measure: (engine: Parameters<typeof enginePoint>[0]) => {
      const px = (n: number) => enginePoint(engine, n, 0)[0];
      return {
        lo: px(lo),
        top: px(top),
        zero: px(zeroVal),
        actual: finite(actual) ? px(actual) : null,
        target: finite(target) ? px(target) : null,
        forecast: showForecast && finite(forecast) ? px(forecast) : null,
        bands: showBands ? zones.map((b) => [px(b.from), px(b.to)] as [number, number]) : [],
      };
    },
  });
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
      <EnginePlot
        key="visible"
        parts={targetParts}
        draw={drawTrack}
        signature={[lo, top, actual, target, forecast, showBands, showForecast, zones]}
      >
        {(m) => m && (
          <EngineMarks>
            {showBands &&
              zones.map((b, i) => m.bands[i] && (
                <rect
                  key={i}
                  className="m-target-zone"
                  data-severity={b.tone}
                  data-chart-tip={
                    b.label + " · " + formatVal(b.from) + " – " + formatVal(b.to)
                  }
                  x={m.bands[i][0]}
                  y={10}
                  width={Math.max(0, m.bands[i][1] - m.bands[i][0])}
                  height={24}
                  fill="transparent"
                />
              ))}
            {m.actual !== null && (
              <rect
                className="m-target-fill"
                data-chart-tip={
                  label +
                  " · " +
                  display(actual, formatVal) +
                  " · Target " +
                  display(target, formatVal)
                }
                x={Math.min(m.zero, m.actual)}
                y={14}
                width={Math.max(8, Math.abs(m.actual - m.zero))}
                height={16}
                fill="transparent"
              />
            )}
            {m.target !== null && (
              <rect
                className="m-target-mark"
                data-chart-tip={"Target · " + display(target, formatVal)}
                x={m.target - 6}
                y={4}
                width={12}
                height={36}
                fill="transparent"
              />
            )}
            {m.forecast !== null && (
              <rect
                className="m-target-projection"
                data-chart-tip={"Forecast · " + display(forecast, formatVal)}
                x={m.forecast - 9}
                y={13}
                width={18}
                height={18}
                fill="transparent"
              />
            )}
            <line
              className="m-target-anchor"
              ref={(node) => { anchor.current = node; }}
              x1={m.actual ?? (m.lo + m.top) / 2}
              x2={m.actual ?? (m.lo + m.top) / 2}
              y1={10}
              y2={34}
              stroke="transparent"
            />
          </EngineMarks>
        )}
      </EnginePlot>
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
const scatterParts = [ScatterChart];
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
          <EnginePlot parts={scatterParts} draw={() => ({
            option: {
              grid: engineBox(4, 18, 14, 4),
              xAxis: { type: "value", min: 0, max: 1, ...engineAxis(false, true) },
              yAxis: { type: "value", min: 0, max: 1, ...engineAxis(false, true) },
              series: [],
            },
            measure: () => null,
          })} />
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
  const lines = !hidden.includes("Reference lines");
  const axes = !hidden.includes("Axis labels");
  const grid = !hidden.includes("Gridlines");
  const shown = valid.map((p) => {
    const group = groups.indexOf(p.group || "Other");
    const missingSize = sized && (!finite(p.size) || p.size < 0);
    const r = sized && finite(p.size) && p.size >= 0
      ? Math.sqrt(16 + (128 * p.size) / biggest)
      : 6;
    return { group, missingSize, r };
  });
  const ys = valid.map((p) => p.y as number);
  const left = axes
    ? Math.min(110, Math.max(36, Math.max(...[Math.min(...ys), Math.max(...ys)].map((v) => formatY(v).length)) * 7 + 16))
    : 4;
  const draw = () => {
    const axis = (format: Format) => ({
      type: "value", scale: true, splitNumber: 5, boundaryGap: ["7%", "7%"], ...engineAxis(axes, grid),
      axisLabel: { ...engineAxis(axes, grid).axisLabel, formatter: format },
    });
    return {
      option: {
        grid: engineBox(left, 18, 14, axes ? 30 : 4),
        xAxis: axis(formatX), yAxis: axis(formatY),
        series: [
          {
            id: "points", type: "scatter",
            data: valid.map((p, i) => ({
              value: [p.x, p.y], symbolSize: shown[i].r * 2,
              itemStyle: {
                color: shown[i].missingSize ? "var(--paper)" : colour(shown[i].group), opacity: 0.82,
                borderColor: colour(shown[i].group), borderWidth: 1.5,
                borderType: shown[i].missingSize ? [2, 2] : "solid",
              },
            })),
          },
          engineGuides(lines ? [
            finite(xTarget) && { xAxis: xTarget, dash: [5, 5] },
            finite(yTarget) && { yAxis: yTarget, dash: [5, 5] },
          ] : [], lines && reference
            ? [[finite(xTarget) ? xTarget : current!.x!, finite(yTarget) ? yTarget : current!.y!]] : []),
        ],
      },
      measure: (engine: Parameters<typeof enginePoint>[0]) =>
        valid.map((p) => enginePoint(engine, p.x!, p.y!)),
    };
  };
  const mark = ([cx, cy]: [number, number], i: number) => {
    const p = valid[i];
    if (!p) return null;
    const { group, r } = shown[i];
    return (
      <g
        key={p.id}
        ref={i === active ? (node) => { anchor.current = node; } : undefined}
        data-scatter={p.source}
        data-chart-tip={describe(p)}
        style={{ cursor: pointPreview ? "pointer" : "crosshair" }}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => activate(i)}
        onMouseEnter={() => {
          if (!control.current?.open) setIndex(i);
        }}
      >
        <circle cx={cx} cy={cy} r={Math.max(12, r)} fill="transparent" />
        {i === active && (
          <circle cx={cx} cy={cy} r={r + 3} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
        )}
        {group % 2 === 1 && <circle cx={cx} cy={cy} r={2} fill="var(--paper)" />}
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
            <EnginePlot parts={scatterParts} draw={draw}
              signature={[formatX(current.x!), formatY(current.y!)]}>
              {(marks) => (
                <>
                  <EngineMarks>{marks.map(mark)}</EngineMarks>
                  {keyboardTip && !hidden.includes("Tooltips") && marks[active] && (
                    <span ref={reading} className="m-chart-tip" role="tooltip" style={{
                      "--point-x": marks[active][0] + "px",
                      "--point-y": marks[active][1] + "px",
                      "--tip-shift": marks[active][1] < 116 ? "0%" : "-100%",
                      "--tip-gap": marks[active][1] < 116 ? "18px" : "-18px",
                    } as CSSProperties}>
                      {describe(current)}
                    </span>
                  )}
                </>
              )}
            </EnginePlot>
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
