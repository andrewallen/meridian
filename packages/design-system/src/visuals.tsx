import { useConcealed } from "./portal";
import { chartReading, chartHover } from "./primitives";
import { ChartGradient, observation, observationLabel, seriesStroke } from "./chart-series";
import { chartGrid, chartAxis, chartReference } from "./primitives";
import { Button } from "./ui/button";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import {
  AreaChart,
  LineChart,
  Line,
  YAxis,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import type { KeyboardEvent } from "react";

// Leave buttons and links inside a row in charge of their own key events.
function activate(event: KeyboardEvent<Element>) {
  if (
    event.target !== event.currentTarget ||
    !["Enter", " "].includes(event.key)
  )
    return;
  event.preventDefault();
  if (!event.repeat)
    event.currentTarget.dispatchEvent(
      new MouseEvent("click", { bubbles: true }),
    );
}

export const rowKeys = { tabIndex: 0, onKeyDown: activate };
export const buttonKeys = { ...rowKeys, role: "button" };

export function moveTab(
  event: KeyboardEvent<HTMLButtonElement>,
  index: number,
  count: number,
  select: (next: number) => void,
) {
  const last = count - 1;
  const next = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  }[event.key];
  if (typeof next !== "number") return;
  event.preventDefault();
  event.currentTarget.parentElement
    ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    [next]?.focus();
  select(next);
}

import type { TrendPoint } from "./components";
import { flushSync } from "react-dom";
import React, { useId, useState } from "react";

export interface SeriesPoint {
  label: string;
  v: number;
  v2?: number;
  meta?: string;
}

export const ScrubAreaChart: React.FC<{
  series: (SeriesPoint | { label: string; v: null })[];
  interpolation?: "linear" | "monotone";
  fill?: boolean;
  cursor?: { index: number; move: (index: number) => void; guide: boolean };
  label?: string;
  height?: number;
  baseline?: number;
  formatTip: (pt: SeriesPoint) => string;
  xLabels?: [number, string][];
  colorVar?: string;
}> = ({
  series,
  cursor,
  label = "Observations",
  height = 168,
  baseline,
  formatTip,
  xLabels,
  colorVar = "var(--series-1)",
  interpolation = "monotone",
  fill = true,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, "");
  const data = React.useMemo(
    () => series.map(({ v }, index) => ({ v: observation(v), index })),
    [series],
  );

  if (!series.length) return null;
  const autoLabels: [number, string][] =
    xLabels ||
    (series.length <= 6
      ? series.map((s, i) => [i, s.label])
      : [
          0,
          Math.floor(series.length * 0.25),
          Math.floor(series.length * 0.5),
          Math.floor(series.length * 0.75),
          series.length - 1,
        ].map((i) => [i, series[i].label]));

  const active = Math.max(
    0,
    Math.min(Math.trunc(cursor?.index ?? hoverIdx ?? 0) || 0, series.length - 1),
  );
  function point(index: number) {
    setHoverIdx(index);
    cursor?.move(index);
  }
  function locate(event: React.MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const inset = 12;
    const fraction = (event.clientX - bounds.left - inset) / Math.max(1, bounds.width - 2 * inset);
    point(Math.round(Math.max(0, Math.min(1, fraction)) * (series.length - 1)));
  }
  const current = series[active];
  const pt = hoverIdx !== null ? current : null;
  const tipText = current.v === null || !Number.isFinite(current.v)
    ? "Missing"
    : formatTip(current);

  return (
    <div
      className="chart-wrap"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={series.length - 1}
      aria-valuenow={active}
      aria-valuetext={current.label + " · " + tipText}
      onFocus={() => setHoverIdx(active)}
      onBlur={() => setHoverIdx(null)}
      onKeyDown={(event) => {
        const last = series.length - 1;
        const keys: Record<string, number> = {
          Home: 0,
          End: last,
          ArrowLeft: active - 1,
          ArrowDown: active - 1,
          ArrowRight: active + 1,
          ArrowUp: active + 1,
        };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        point(Math.max(0, Math.min(last, keys[event.key])));
      }}
      style={{ height, touchAction:"pan-y" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        locate(e);
      }}
      onPointerMove={locate}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <ResponsiveContainer width="100%" height={height} minWidth={0}>
        <AreaChart
          data={data}
          accessibilityLayer={false}
          margin={{ top: 10, left: 12, right: 12 }}
        >
          <ChartGradient id={"m-scrub-fill-" + gradId} color={colorVar} />
          <CartesianGrid {...chartGrid} />
          <XAxis
            dataKey="index"
            ticks={autoLabels.map(([i]) => i)}
            tickFormatter={(i) => autoLabels.find(([n]) => n === i)?.[1] ?? ""}
            {...chartAxis}
          />
          <Area
            type={interpolation}
            dataKey="v"
            {...seriesStroke(colorVar)}
            dot={data.some(d => d.v === null) ? { r: 2, fill: colorVar } : false}
            fill={fill ? "url(#m-scrub-fill-" + gradId + ")" : "none"}
          />
          {baseline != null && Number.isFinite(baseline) && (
            <ReferenceLine pointerEvents="none"
              y={baseline}
              {...chartReference}
            />
          )}
          {(cursor?.guide || (pt && !cursor)) && (
            <ReferenceLine pointerEvents="none" x={active} stroke={colorVar} strokeDasharray="3 3" />
          )}
          {(pt || cursor?.guide) && current.v !== null && Number.isFinite(current.v) && (
            <ReferenceDot
              x={active}
              y={current.v}
              r={4.5}
              fill={colorVar}
              stroke="var(--paper)"
              strokeWidth={2}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
      {pt && !cursor?.guide && hoverIdx !== null && (
        <div
          className="chart-tip"
          style={{
            left: `${Math.max(12, Math.min(88, (active / Math.max(1, series.length - 1)) * 100))}%`,
          }}
        >
          <div className="chart-tip-k">{pt.label}</div>
          <div className="chart-tip-v">
            <span className="chart-tip-dot" style={{ background: colorVar }} />
            <span>{tipText}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export function Sparkline({
  values,
  label,
  reference,
  width = 96,
  height = 28,
  format = String,
}: {
  values: readonly (number | null)[];
  label: string;
  reference?: number;
  format?: (value: number) => string;
  width?: number;
  height?: number;
}) {
  const data = values.map((v) => ({ value: observation(v) }));
  const hasReference = reference != null && Number.isFinite(reference);
  const summary = data.some(({ value }) => value !== null)
    ? data.map(({ value }) => observationLabel(value, format)).join(", ")
    : "No observations";
  return (
    <div
      className="inline-block"
      role="img"
      aria-label={label}
      aria-description={
        summary + (hasReference ? " · Reference " + format(reference) : "")
      }
    >
      <LineChart
        width={width}
        height={height}
        data={data}
        accessibilityLayer={false}
        margin={{ top: 3, right: 3, bottom: 3, left: 3 }}
      >
        <YAxis hide domain={["dataMin", "dataMax"]} />
        {hasReference && (
          <ReferenceLine pointerEvents="none"
            y={reference}
            ifOverflow="extendDomain"
            stroke="var(--muted)"
            strokeDasharray="3 2"
          />
        )}
        <Line
          dataKey="value"
          type="linear"
          {...seriesStroke("var(--series-1)", 1.5)}
          dot={{ r: 1, fill: "var(--series-1)" }}
        />
      </LineChart>
    </div>
  );
}

export interface AllocItem {
  id: string;
  label: string;
  value: number;
  color: string;
  note?: string;
}

const allocationPercent = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});

export const AllocationBar: React.FC<{
  pointPreview?: (index:number,point:TrendPoint)=>React.ReactNode;
  items: AllocItem[];
  unavailableReason?: string;
  formatVal: (v: number) => string;
  onSelect?: (id: string) => void;
  concealed?: boolean;
}> = ({ items, formatVal, onSelect, pointPreview, unavailableReason, concealed: concealedProp }) => {
  const concealed = useConcealed(concealedProp);
  const origin = React.useRef<HTMLElement>(null), anchor=React.useRef<Element>(null);
  const control:TrendPoint["control"]=React.useRef(null);
  const [index,setIndex]=useState(0);
  function activate(it:AllocItem,target:HTMLElement){
    if(!pointPreview){onSelect?.(it.id);return}
    origin.current=target.closest(".m-allocation")?.querySelectorAll("button")[items.indexOf(it)] ?? target;
    anchor.current=target;
    flushSync(()=>{setIndex(items.indexOf(it));setHoverId(null)});
    control.current?.select();
  }
  const [hoverId, setHoverId] = useState<string | null>(null);
  const reading = React.useMemo(() => chartReading(() => setHoverId(null)), []);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const negative = items.some((item) => item.value < 0);
  const valid = !negative && Number.isFinite(total) && total > 0;
  const active = items.find((x) => x.id === hoverId) ?? items[0];
  // One neutral track replaces the shares. Shares, totals, the unavailable
  // reason, tooltips and selection would all reveal the hidden values.
  if (concealed)
    return (
      <div className="m-allocation">
        <div className="alloc-bar" aria-hidden="true">
          <div className="alloc-seg" style={{ width: "100%", background: "var(--well)", cursor: "default" }} />
        </div>
        <div className="alloc-legend" role="list" aria-label="Allocation">
          {items.map((it) => (
            <div key={it.id} role="listitem">
              <span className="alloc-leg-item">
                <span className="alloc-sw" style={{ background: it.color }} />
                <span>{it.label}</span>
                <strong className="mono">Hidden</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    );

  return (
    <div className="m-allocation" style={{position:"relative"}}>
      {pointPreview && items[index] && pointPreview(index,{origin,anchor,control})}
      {!valid && <p>{unavailableReason ?? (negative
        ? "Negative values cannot be plotted as part of a whole."
        : total === 0 ? "The total is zero. Shares are undefined."
        : "No finite total is available.")}</p>}
      {valid && (
        <div
          className={`alloc-bar ${hoverId ? "dim" : ""}`}
          aria-hidden="true"
          style={{ gap: 0 }}
          onMouseLeave={() => setHoverId(null)}
        >
          {items
            .filter((it) => it.value > 0)
            .map((it) => (
              <div
                key={it.id}
                className={`alloc-seg ${hoverId === it.id ? "active" : ""}`}
                style={{
                  width: `${(it.value / total) * 100}%`,
                  background: it.color,
                }}
                onMouseEnter={() => setHoverId(it.id)}
                onClick={e=>activate(it,e.currentTarget)}
              />
            ))}
        </div>
      )}
      {hoverId && valid && <span ref={reading} className="m-chart-tip" role="tooltip" style={{left:"50%",top:-32}}>{active.label} · {formatVal(active.value)} · {allocationPercent.format(active.value / total)}</span>}
      <div className="alloc-legend" role="list" aria-label="Allocation">
        {items.map((it) => {
          const content = (
            <>
              <span className="alloc-sw" style={{ background: it.color }} />
              <span>{it.label}</span>
              <strong className="mono">{formatVal(it.value)}</strong>
              {valid && <span>{allocationPercent.format(it.value / total)}</span>}
            </>
          );
          const className = `alloc-leg-item ${hoverId === it.id ? "active" : ""}`;
          return (
            <div
              key={it.id}
              role="listitem"
              onMouseEnter={() => setHoverId(it.id)}
              onMouseLeave={() => setHoverId(null)}
            >
              {onSelect || pointPreview ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={className}
                  onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setHoverId(it.id); }}
                  onKeyDown={event => { if (event.key === "Escape") setHoverId(null); }}
                  onBlur={() => setHoverId(null)}
                  onClick={e=>activate(it,e.currentTarget)}
                >
                  {content}
                </Button>
              ) : (
                <span className={className}>{content}</span>
              )}
            </div>
          );
        })}
      </div>
      {valid && active && items.some(item => item.note) && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: "1px solid var(--hair)",
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            fontSize: "var(--m-meta-size)",
            flexWrap: "wrap",
          }}
        >
          <span>
            <strong>{active.label}</strong>
            {active.note && (
              <span style={{ color: "var(--muted)" }}> · {active.note}</span>
            )}
          </span>
          <strong className="mono">{formatVal(active.value)}</strong>
        </div>
      )}
    </div>
  );
};

export interface SegTab {
  id: string;
  label: string;
  count?: number | string;
}

export const SegmentedTabs: React.FC<{
  tabs: SegTab[];
  active: string;
  onChange: (id: string) => void;
  groupId: string;
  panelId?: string;
}> = ({ tabs, active, onChange, groupId, panelId }) => (
  <Tabs value={active} onValueChange={(id) => onChange(String(id))}>
    <TabsList activateOnFocus className="seg-tabs" aria-label={groupId}>
      <BaseTabs.Indicator className="m-tab-selection" />
      {tabs.map((t) => (
        <TabsTrigger
          value={t.id}
          key={t.id}
          id={panelId && panelId + "-" + t.id}
          aria-controls={panelId}
          className={`seg-tab ${t.id === active ? "active" : ""}`}
        >
          <span className="seg-tab-lbl">
            {t.label}
            {t.count !== undefined && (
              <span className="nav-count">{t.count}</span>
            )}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);

const clampPercent = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(value, 100)) : 0;
export function IntervalBar({
  label,
  standalone = false,
  start,
  length,
  concealed: concealedProp,
}: {
  start: number;
  length: number;
  standalone?: boolean;
  label?: string;
  concealed?: boolean;
}) {
  const concealed = useConcealed(concealedProp);
  if (concealed) {
    // The fixed scale stays. The interval and its reading are withheld.
    const name = [label, "Hidden"].filter(Boolean).join(" · ");
    if (!standalone) return <span role="img" aria-label={name} />;
    return (
      <div className="m-interval">
        <div className="m-interval-track" role="img" aria-label={name} />
        <div aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
      </div>
    );
  }
  const left = clampPercent(start);
  const point = length === 0;
  const width = Math.min(100 - left, clampPercent(length));
  const reading = point ? `Point event at ${+left.toFixed(1)}%`
    : `${+left.toFixed(1)}% – ${+(left + width).toFixed(1)}%`;
  const bar = (
    <div
      className="tl-bar"
      role="img"
      data-point={point ? "true" : undefined}
      aria-label={label ? label + " · " + reading : point ? reading : `Interval from ${left}% to ${left + width}%`}
      style={{
        left: point ? `clamp(4px, ${left}%, 100% - 4px)` : left + "%",
        width: point ? 8 : width + "%",
        minWidth: 0,
        transform: point ? "translateX(-50%) rotate(45deg)" : undefined,
        borderRadius: point ? 1 : undefined,
      }}
    />
  );
  if (!standalone) return bar;
  return (
    <div className="m-interval">
      <div className="m-interval-track" ref={chartHover} data-chart-tip={[label, reading].filter(Boolean).join(" · ")}>{bar}</div>
      <div aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
    </div>
  );
}
export function ProportionalBar({
  label,
  value,
  maximum,
  color,
}: {
  value: number;
  maximum: number;
  label?: string;
  color: string;
}) {
  return (
    <span className="cost-track m-prop-bar m-prop-track"
      role={label ? "progressbar" : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      aria-valuenow={label && maximum > 0 && Number.isFinite(value) ? Math.max(0, Math.min(value, maximum)) : undefined}
      aria-valuemax={label && maximum > 0 ? maximum : undefined}
    >
      <i
        className="m-prop-fill"
        style={{
          background: color,
          width:
            (maximum > 0 ? clampPercent((value / maximum) * 100) : 0) + "%",
        }}
      />
    </span>
  );
}
export function ProgressRing({ percent }: { percent: number }) {
  const value = clampPercent(percent);
  return (
    <div
      aria-hidden="true"
      className="ring"
      style={{
        background:
          "conic-gradient(var(--series-1) " + value + "%, var(--line) 0)",
      }}
    >
      <b>{value}%</b>
    </div>
  );
}
