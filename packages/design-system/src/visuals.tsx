import { useConcealed } from "./portal";
import { chartReading, chartHover } from "./primitives";
import { observation, observationLabel } from "./chart-series";
import { BarChart, LineChart, ScatterChart } from "echarts/charts";
import { engineBox, engineGuides, engineLine, EnginePlot, enginePoint } from "./engine";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { ProgressIndicator, ProgressTrack } from "./ui/progress";
import { Button } from "./ui/button";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import type { TrendPoint } from "./components";
import { flushSync } from "react-dom";
import React, { useState } from "react";

const lineParts = [LineChart];
const barParts = [BarChart];
const intervalParts = [BarChart, ScatterChart];

const stripAxes = (max: number) => ({
  grid: engineBox(0, 0, 0, 0),
  xAxis: { type: "value", min: 0, max, show: false },
  yAxis: { type: "category", data: [""], show: false },
});
const strip = { type: "bar", silent: true, barWidth: 12, barGap: "-100%" };
const track = (width: number, color: string) => ({
  ...strip, id: "track", data: [width], itemStyle: { color, borderRadius: 6 },
});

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
  const data = values.map(observation);
  const hasReference = reference != null && Number.isFinite(reference);
  const summary = data.some((value) => value !== null)
    ? data.map((value) => observationLabel(value, format)).join(", ")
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
      <EnginePlot
        parts={lineParts}
        style={{ width, height }}
        draw={() => ({
          option: {
            grid: engineBox(3, 3, 3, 3),
            xAxis: { type: "category", boundaryGap: false, show: false, data: data.map((_, i) => i) },
            yAxis: {
              type: "value", show: false,
              min: hasReference ? (v: { min: number }) => Math.min(v.min, reference) : "dataMin",
              max: hasReference ? (v: { max: number }) => Math.max(v.max, reference) : "dataMax",
            },
            series: [
              { id: "value", data, ...engineLine({ width: 1.5, dots: { size: 2 } }) },
              engineGuides(hasReference ? [{ yAxis: reference, dash: [3, 2] }] : []),
            ],
          },
        })}
      />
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
  function activate(it:AllocItem,target:Element){
    if(!pointPreview){onSelect?.(it.id);return}
    origin.current=target.closest(".m-allocation")?.querySelectorAll("button")[items.indexOf(it)] ?? (target instanceof HTMLElement ? target : null);
    anchor.current=target;
    flushSync(()=>{setIndex(items.indexOf(it));setHoverId(null)});
    control.current?.select();
  }
  const [hoverId, setHoverId] = useState<string | null>(null);
  const reading = React.useMemo(() => chartReading(() => setHoverId(null)), []);
  // One neutral track replaces the shares. Shares, totals, the unavailable
  // reason, tooltips and selection would all reveal the hidden values.
  if (concealed)
    return (
      <div className="m-allocation">
        <div className="alloc-bar" aria-hidden="true">
          <EnginePlot
            key="concealed"
            parts={barParts}
            draw={() => ({
              option: { ...stripAxes(1), series: [track(1, "var(--well)")] },
            })}
          />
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
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const negative = items.some((item) => item.value < 0);
  const valid = !negative && Number.isFinite(total) && total > 0;
  const active = items.find((x) => x.id === hoverId) ?? items[0];
  const positive = items.filter((it) => it.value > 0);
  let cursor = 0;
  const segments = positive.map((it) => {
    const from = cursor;
    cursor += it.value;
    return { item: it, from, to: cursor };
  });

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
          onMouseLeave={() => setHoverId(null)}
        >
          <EnginePlot
            key="visible"
            parts={barParts}
            draw={() => ({
              option: {
                ...stripAxes(total),
                series: segments.map(({ item }, i) => {
                  const left = i === 0 ? 6 : 0;
                  const right = i === segments.length - 1 ? 6 : 0;
                  return {
                    ...strip, stack: "allocation", data: [item.value],
                    itemStyle: {
                      color: item.color, borderRadius: [left, right, right, left],
                      opacity: hoverId && hoverId !== item.id ? 0.32 : 1,
                    },
                  };
                }),
              },
              measure: (engine) => segments.map((s) => {
                const x1 = enginePoint(engine, s.from, 0)[0], x2 = enginePoint(engine, s.to, 0)[0];
                return { x: x1, width: Math.max(1, x2 - x1) };
              }),
            })}
          >
            {(places) => segments.map(({ item: it }, i) => places[i] && (
              <span
                key={it.id}
                className={`alloc-seg ${hoverId === it.id ? "active" : ""}`}
                style={{ position: "absolute", top: 0, bottom: 0, left: places[i].x, width: places[i].width }}
                onMouseEnter={() => setHoverId(it.id)}
                onClick={(e) => activate(it, e.currentTarget)}
              />
            ))}
          </EnginePlot>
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
  const [keyboardTip, showKeyboardTip] = useState(false);
  const readingClaim = React.useMemo(() => chartReading(() => showKeyboardTip(false)), []);
  if (concealed || !Number.isFinite(start) || !Number.isFinite(length)) {
    // The fixed scale stays. The interval and its reading are withheld.
    const name = [label, concealed ? "Hidden" : "Missing"].filter(Boolean).join(" · ");
    if (!standalone) return <span role="img" aria-label={name} />;
    return (
      <div className="m-interval">
        <div className="m-interval-track" role="img" aria-label={name}>
          <EnginePlot
            key="concealed"
            parts={barParts}
            draw={() => ({
              option: { ...stripAxes(100), series: [track(100, "var(--m-selected)")] },
            })}
          />
        </div>
        <div aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
      </div>
    );
  }
  const point = length === 0;
  const left = clampPercent(start);
  const right = clampPercent(start + Math.max(0, length));
  const width = point ? 0 : Math.max(0, right - left);
  const reading = point ? `Point event at ${+left.toFixed(1)}%`
    : `${+left.toFixed(1)}% – ${+(left + width).toFixed(1)}%`;
  const tipText = [label, reading].filter(Boolean).join(" · ");
  const ariaLabel = label
    ? label + " · " + reading
    : point
      ? reading
      : `Interval from ${left}% to ${left + width}%`;
  const color = standalone ? "var(--series-1)" : "var(--accent)";
  const drawInterval = ({ width: pixels }: { width: number }) => {
    // Keep the whole symbol and its target inside the track at either end.
    const x = pixels * left / 100;
    const cx = Math.max(6, Math.min(pixels - 6, x));
    return {
      option: {
        ...stripAxes(100),
        series: [
          ...(standalone ? [track(100, "var(--m-selected)")] : []),
          ...(point ? [{
            id: "event", type: "scatter", silent: true, symbol: "diamond", symbolSize: 11,
            data: [[left, 0]], z: 3, itemStyle: { color, opacity: 1 },
            symbolOffset: [cx - x, 0],
          }] : [
            { ...strip, stack: "window", data: [left], itemStyle: { color: "transparent" } },
            { ...strip, stack: "window", data: [width], itemStyle: { color, borderRadius: 6 } },
          ]),
        ],
      },
      measure: () => point
        ? { left: cx - 6, width: 12 }
        : { left: x, width: Math.max(1, pixels * width / 100) },
    };
  };
  const plot = (
    <EnginePlot key="visible" parts={intervalParts} draw={drawInterval}>
      {(bounds) => (
        <span
          className="tl-bar"
          role="img"
          data-point={point ? "true" : undefined}
          aria-label={ariaLabel}
          style={{ position: "absolute", top: 0, height: 12, ...bounds }}
        />
      )}
    </EnginePlot>
  );
  if (!standalone) return <div className="m-interval-inline">{plot}</div>;
  return (
    <div className="m-interval" style={{ position: "relative" }}>
      <div
        className="m-interval-track"
        ref={chartHover}
        data-chart-tip={tipText}
        role="group"
        tabIndex={0}
        aria-label={ariaLabel}
        onFocus={(e) => showKeyboardTip(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => showKeyboardTip(false)}
        onPointerMove={() => keyboardTip && showKeyboardTip(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && keyboardTip) {
            e.stopPropagation();
            showKeyboardTip(false);
          }
        }}
      >
        {plot}
      </div>
      {keyboardTip && (
        <span ref={readingClaim} className="m-chart-tip" role="tooltip" style={{ left: "50%", top: -32 }}>
          {tipText}
        </span>
      )}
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
  const validMax = maximum > 0 && Number.isFinite(maximum);
  const clamped =
    validMax && Number.isFinite(value)
      ? Math.max(0, Math.min(value, maximum))
      : 0;
  const pct = validMax ? clampPercent((clamped / maximum) * 100) : 0;
  if (!label) {
    return (
      <span className="m-prop-bar m-prop-track" aria-hidden="true">
        <i className="m-prop-fill" style={{ background: color, width: pct + "%" }} />
      </span>
    );
  }
  return (
    <ProgressPrimitive.Root
      value={validMax && Number.isFinite(value) ? clamped : null}
      min={0}
      max={validMax ? maximum : 100}
      aria-label={label}
      data-slot="progress"
      className="m-prop-bar"
    >
      <ProgressTrack className="m-prop-track">
        <ProgressIndicator
          className="m-prop-fill"
          style={{ background: color }}
        />
      </ProgressTrack>
    </ProgressPrimitive.Root>
  );
}
