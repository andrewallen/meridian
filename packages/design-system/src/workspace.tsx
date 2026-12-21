import { useConcealed } from "./portal";
import { useLinkedIndex } from "./linking";
import { chartReading, ChartActions, horizontalEdges } from "./primitives";
import type { TrendPoint } from "./components";
import { flushSync } from "react-dom";
import { useRef, useLayoutEffect, useMemo } from "react";
import { Rectangle, type BarShapeProps } from "recharts";
import { ChartViewToggle, chartGrid, chartAxis, Picker } from "./primitives";
import { BooleanField, PopoverPanel } from "./surfaces";
import { AlertCircle, Inbox, SlidersHorizontal } from "lucide-react";
import { Action, GridTable, Field, metricUnavailable, statusTone } from "./primitives";
import { Alert, AlertAction, AlertDescription } from "./ui/alert";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  YAxis,
  useYAxisScale,
  Bar,
  CartesianGrid,
  XAxis,
  ReferenceLine,
} from "recharts";
import { Skeleton } from "./ui/skeleton";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty";
import { useState, type ReactNode } from "react";
import { Sparkline } from "./visuals";
import { Status } from "./patterns";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="m-heading page-head">
      <div>
        <h1>{title}</h1>
        {description != null && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function Feedback({
  kind,
  children,
  retry,
}: {
  kind: "loading" | "empty" | "error";
  children: ReactNode;
  retry?: () => void;
}) {
  if (kind === "error") {
    return (
      <div className="m-feedback" data-kind="error">
        <Alert variant="destructive" role="alert" className="m-feedback-alert">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{children}</AlertDescription>
          {retry && (
            <AlertAction className="m-feedback-action">
              <Action emphasis="secondary" onClick={retry}>Retry</Action>
            </AlertAction>
          )}
        </Alert>
      </div>
    );
  }
  if (kind === "empty") {
    return (
      <div className="m-feedback" role="status" data-kind="empty">
        <Empty className="m-empty">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{children}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }
  return (
    <div className="m-feedback" role="status" data-kind="loading">
      <div className="m-skeleton-group" aria-hidden="true">
        <Skeleton className="m-skeleton" />
        <Skeleton className="m-skeleton-sub" />
      </div>
      <span>{children}</span>
    </div>
  );
}

import { EvidencePanel, type Evidence } from "./information";
export type Metric = {
  evidence?: Evidence;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  labelAction?: ReactNode;
  role?: "primary" | "supporting";
  change?: {
    value: string;
    direction?: "up" | "down" | "flat";
    desirability?: "favorable" | "adverse" | "neutral";
    basis?: string;
  };
  sparkline?: readonly (number | null)[];
  allowDeltaWhenUnavailable?: boolean;
  delta?: ReactNode;
  deltaTone?: "ok" | "warn" | "bad" | "accent" | "muted" | "purple";
  valTone?: "ok" | "warn" | "bad" | "";
  quality?: "partial" | "provisional" | "verified" | "unavailable";
};
const qualities = {
  partial: ["review", "Partial"],
  provisional: ["review", "Provisional"],
  verified: ["ok", "Verified"],
  unavailable: ["unknown", "Unavailable"],
} as const;

export function MetricBand({
  items,
  treatment = "contained",
}: {
  items: readonly Metric[];
  treatment?: "contained" | "ruled";
}) {
  return (
    <div
      className={`m-metrics hero-band${treatment === "ruled" ? " m-metrics-ruled" : ""}`}
    >
      {items.map((item) => {
        const unavailable = item.quality === "unavailable" || metricUnavailable(item.value);
        const showChange = !unavailable || item.allowDeltaWhenUnavailable;
        const change = showChange ? item.change : undefined;
        const quality = unavailable ? undefined : item.quality;
        return (
          <div
            className={
              item.role === "primary"
                ? "hero-cell m-metric-primary"
                : "hero-cell"
            }
            key={item.label}
          >
            <div className="hc-top">
              <span className="hc-label">{item.label}{item.labelAction}</span>
              {change ? (
                <Badge
                  variant="secondary"
                  className={`hc-delta ${change.desirability === "favorable" ? "ok" : change.desirability === "adverse" ? "bad" : "muted"}`}
                >
                  {change.direction && (
                    <>
                      <span aria-hidden="true">
                        {{ up: "↑", down: "↓", flat: "→" }[change.direction]}
                      </span>
                      <span className="sr-only">{change.direction} </span>
                    </>
                  )}
                  {change.value}
                  {change.desirability && (
                    <span className="sr-only"> · {change.desirability}</span>
                  )}
                </Badge>
              ) : (
                showChange &&
                item.delta != null && (
                  <Badge
                    variant="secondary"
                    className={`hc-delta ${item.deltaTone || ""}`}
                  >
                    {item.delta}
                  </Badge>
                )
              )}
            </div>
            <div data-severity={unavailable ? "unknown" : statusTone(item.valTone)} className={`hc-val ${unavailable ? "" : item.valTone || ""}`}>
              {unavailable ? "Unavailable" : item.value}
            </div>
            {change?.basis && <div className="hc-sub">{change.basis}</div>}
            {!unavailable && !!item.sparkline?.length && (
              <div className="m-metric-spark">
                <Sparkline
                  values={item.sparkline}
                  label={item.label + " trend"}
                  width={84}
                  height={22}
                />
              </div>
            )}
            {quality && (
              <Status tone={qualities[quality][0]}>
                {qualities[quality][1]}
              </Status>
            )}
            {item.evidence && <EvidencePanel evidence={item.evidence} />}
            {item.sub != null && <div className="hc-sub">{item.sub}</div>}
          </div>
        );
      })}
    </div>
  );
}

export type ComparisonPoint = {
  label: string;
  key?: string;
  a: number | null;
  b: number | null;
  reference?: number | null;
};
// Plotted values depend only on their explicit inputs, so a memo can key on them.
type Shown = { a: boolean; b: boolean };
function shareOf(d:ComparisonPoint, key:"a"|"b", shown:Shown){
  const a = shown.a ? d.a : 0, b = shown.b ? d.b : 0;
  if (a == null || b == null || !Number.isFinite(a + b) || a + b === 0) return null;
  return 100 * (key === "a" ? a : b) / (a + b);
}
function plotted(d:ComparisonPoint, key:"a"|"b", percent:boolean, shown:Shown){
  const n = d[key];
  return percent ? shareOf(d,key,shown) : Number.isFinite(n) ? n : null;
}
const referenceOf = (d:ComparisonPoint, value?:number) => value ?? d.reference ?? null;
function ZeroMark({x, width, color, selected, fallback}: {
  x:number; width:number; color:string; selected:boolean; fallback:number;
}) {
  // The top segment of a stack still represents a zero at the shared baseline.
  const y = useYAxisScale()?.(0) ?? fallback;
  return <>
    <rect x={x} y={y-12} width={width} height={24} fill="transparent" />
    <rect x={x} y={y-2} width={width} height={4} fill={color} stroke={selected?"var(--ink)":"none"} />
  </>;
}

type Arrangement = "grouped" | "stacked" | "percentage";
export function ComparisonChart({
  pointPreview,
  data,
  aLabel,
  bLabel,
  formatVal,
  onSelect,
  concealed: concealedProp,
  initialKey,
  aColor = "var(--series-1)",
  bColor = "var(--series-2)",
  height = 175,
  arrangement,
  reference,
}: {
  pointPreview?: (index:number, series:"a"|"b", point:TrendPoint)=>ReactNode;
  data: ComparisonPoint[];
  /** Opt in when both series are additive parts of a whole. */
  arrangement?: Arrangement;
  /** Omit value to use the reference field on each point. */
  reference?: {
    label: string;
    value?: number;
    /** A combined target applies to the whole stack, not individual bars. */
    combined?: boolean;
  };
  aLabel: string;
  bLabel: string;
  formatVal: (value: number) => string;
  onSelect?: (point: ComparisonPoint) => void;
  concealed?: boolean;
  initialKey?: string;
  aColor?: string;
  bColor?: string;
  height?: number;
}) {
  const concealed = useConcealed(concealedProp);
  const [index, setIndex] = useState(() => Math.max(0,data.findIndex(point=>point.key===initialKey)));
  const origin = useRef<HTMLInputElement>(null), anchor = useRef<Element>(null);
  const control:TrendPoint["control"] = useRef(null);
  const plot = useRef<HTMLDivElement>(null);
  const [choice, choose] = useState<Arrangement>();
  const [lineChoices, setLineChoices] = useState<Partial<Record<Arrangement, boolean>>>({});
  const [settingsOpen, showSettings] = useState(false);
  const [visible, show] = useState({a:true,b:true,legend:true,guide:true,grid:true,tips:true,labels:true});
  const [viewData,setViewData]=useState(false);
  const [series,setSeries] = useState<"a"|"b">("a");
  const [hover,setHover] = useState(false);
  const [tip,setTip] = useState({left:0,top:0});
  const active = Math.min(index, data.length - 1);
  const linkKeys = useMemo(() => data.map((point) => point.key), [data]);
  const link = useLinkedIndex(linkKeys, hover && !viewData ? active : undefined, !!concealed);
  const configurable = !!(pointPreview || reference || arrangement);
  const nonnegative = !concealed && data.every(({a,b}) => (a ?? 0) >= 0 && (b ?? 0) >= 0);
  const mode = arrangement && (choice ?? arrangement);
  const percent = mode === "percentage" && nonnegative;
  const stacked = mode === "stacked" || percent;
  const lineMode = stacked ? "stacked" : "grouped";
  const defaultLine = !reference?.combined || stacked;
  const showLine = lineChoices[lineMode] ?? defaultLine;
  const showReference = !concealed && !!reference && showLine && !percent;
  const lineValue = (point:ComparisonPoint) => referenceOf(point, reference?.value);
  const share = (d:ComparisonPoint, key:"a"|"b") => shareOf(d, key, visible);
  const plotValue = (d:ComparisonPoint, key:"a"|"b") => plotted(d, key, percent, visible);
  useLayoutEffect(()=>{
    const host = plot.current;
    if (!host) return;
    const marker = host.querySelector(`[data-bar="${series}-${active}"]`);
    if (!hover) return;
    const box = host.getBoundingClientRect(), rect = marker?.getBoundingClientRect();
    const left = rect?.width ? rect.x-box.x+rect.width/2 : box.width*(active+.5)/data.length;
    setTip({left:Math.max(0,Math.min(box.width-164,left-82)),top:rect?.height ? Math.max(0,rect.y-box.y-33) : 0});
  },[hover,series,active,data,concealed,visible,stacked,percent,showReference]);
  // Concealed charts plot nothing, so no hidden value reaches the chart scales.
  const observations = useMemo(() => {
    const shown = { a: visible.a, b: visible.b };
    return concealed ? [] : data.map(d => {
      const line = referenceOf(d, reference?.value);
      return {
        label:d.label,
        a: plotted(d,"a",percent,shown),
        b: plotted(d,"b",percent,shown),
        reference: showReference && Number.isFinite(line) ? line : null,
      };
    });
  }, [data, concealed, percent, visible.a, visible.b, showReference, reference?.value]);
  const dismissTip = useMemo(() => chartReading(() => setHover(false)), []);
  if (!data.length) return <Feedback kind="empty">No observations.</Feedback>;
  const label = [visible.a && aLabel, visible.b && bLabel].filter(Boolean).join(" and ");
  const render = (n: number | null) =>
    concealed
      ? "Hidden"
      : n == null || !Number.isFinite(n)
        ? "—"
        : formatVal(n);
  function reading(d:ComparisonPoint, key:"a"|"b"){
    if (!Number.isFinite(d[key])) return pointPreview ? "Missing" : render(d[key]);
    const ratio = percent ? share(d,key) : null;
    return render(d[key]) + (ratio == null ? "" : " (" + Number(ratio.toFixed(1)) + "%)");
  }
  function activate(n:number,key:"a"|"b"){
    flushSync(()=>{setIndex(n);setSeries(key);setHover(false)});
    if (pointPreview) control.current?.select();
    else onSelect?.(data[n]);
  }
  function shape(key:"a"|"b",color:string){
    return ({x,y,width,height,originalDataIndex:n}:BarShapeProps) => {
      if (plotValue(data[n],key) == null) return <g />;
      const selected = hover && active===n && key===series;
      // Keep zeroes clickable without covering the neighbouring segment.
      const split = stacked && visible.a && visible.b && (data[n].a === 0 || data[n].b === 0);
      const markWidth = split ? width / 2 : width;
      const markX = x + (split && key === "b" ? markWidth : 0);
      // Recharts can replace the SVG group without rerendering ComparisonChart.
      // Bind the preview to the live bar on every SVG commit.
      return <g data-bar={key+"-"+n}
        ref={active === n && key === series && data[n]?.[key] != null ? node => { anchor.current = node; } : undefined}
        style={{cursor:pointPreview || onSelect ? "pointer":"default"}}
        onMouseDown={event=>event.preventDefault()}
        // Recharts can remount a mark under a stationary pointer after Escape.
        onPointerMove={event => {
          if (event.pointerType !== "touch" && !event.buttons && !control.current?.open) {
            setSeries(key);
            setIndex(n);
            setHover(true);
          }
        }}
        onMouseLeave={()=>setHover(false)}
        onClick={()=>activate(n,key)}>
        {data[n]?.[key] === 0 ?
          <ZeroMark x={markX} width={markWidth} color={color} selected={selected} fallback={y} />
          : <Rectangle x={markX} y={y} width={markWidth} height={height} radius={stacked || key==="b" ? 0 : height<0?[0,0,4,4]:[4,4,0,0]}
          opacity={hover && !selected ? .52 : 1} fill={color} stroke={selected?"var(--ink)":"none"}/>}
      </g>
    }
  }
  const current = data[active];
  const summary = (d: ComparisonPoint) =>
    [d.label, visible.a && aLabel + " " + reading(d,"a"), visible.b && bLabel + " " + reading(d,"b"),
      showReference && reference.label + " " + render(lineValue(d))].filter(Boolean).join(" · ");
  const table = (
    <div
      ref={horizontalEdges} className="m-scroll"
      tabIndex={0}
      role="region"
      aria-label={label + " scroll area"}
    >
      <GridTable aria-label={label}>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Period</TableHead>
            {visible.a && <TableHead scope="col" data-number>
              {aLabel}
            </TableHead>}
            {visible.b && <TableHead scope="col" data-number>
              {bLabel}
            </TableHead>}
            {showReference && <TableHead scope="col" data-number>{reference.label}</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((d) => (
            <TableRow key={d.key ?? d.label}>
              <TableHead scope="row">
                {onSelect && !concealed ? (
                  <Action type="button" onClick={() => onSelect(d)}>
                    {d.label}
                  </Action>
                ) : (
                  d.label
                )}
              </TableHead>
              {visible.a && <TableCell data-number>{percent ? reading(d,"a") : render(d.a)}</TableCell>}
              {visible.b && <TableCell data-number>{percent ? reading(d,"b") : render(d.b)}</TableCell>}
              {showReference && <TableCell data-number>{render(lineValue(d))}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </GridTable>
    </div>
  );
  if (concealed)
    return (
      <div className="m-comparison">
        <details>
          <summary>Values hidden · {label}</summary>
          {table}
        </details>
      </div>
    );
  const gaps = data.flatMap(d =>
    [visible.a && !Number.isFinite(d.a) ? aLabel : "", visible.b && !Number.isFinite(d.b) ? bLabel : "",
      showReference && !Number.isFinite(lineValue(d)) ? reference.label : ""]
      .filter(Boolean)
      .map((series) => d.label + " " + series),
  );
  // Standalone legacy comparisons retain their inline value readout.
  const legend = (visible.legend || onSelect) && (
    <div className="m-legend">
      <div className="m-comparison-reading">
        {!configurable && !onSelect && <strong>{current.label}</strong>}
        {visible.legend && visible.a && <span>
          <i style={{ background: aColor, borderRadius: "50%" }} />
          {aLabel}{!configurable && <> · <strong>{reading(current,"a")}</strong></>}
        </span>}
        {visible.legend && visible.b && <span>
          <i style={{ background: bColor, borderRadius: 0 }} />
          {bLabel}{!configurable && <> · <strong>{reading(current,"b")}</strong></>}
        </span>}
        {visible.legend && showReference && <span>
          <i style={{ background:"var(--series-3)", height:2, width:14 }} />
          {reference.label}{reference.value != null && " · " + render(reference.value)}
        </span>}
        {onSelect && (
          <Action type="button" onClick={() => onSelect(current)}>
            Select {current.label}
          </Action>
        )}
      </div>
    </div>
  );
  return (
    <div className="m-comparison">
      {!configurable && legend}
      {configurable && <ChartActions>
          <ChartViewToggle chart="bar" table={viewData} onToggle={() => {
            setHover(false);
            setViewData(!viewData);
          }} />
          <PopoverPanel title="Bar chart settings" triggerHint="Bar chart settings" open={settingsOpen} onOpenChange={showSettings} closable side="bottom" align="end"
          trigger={<Button className="icon" variant="ghost" aria-label="Bar chart settings"><SlidersHorizontal size={16}/></Button>}>
          {arrangement && <label className="m-bar-arrangement">Arrangement
            <Picker value={stacked ? mode : "grouped"} onChange={e=>choose(e.target.value as Arrangement)}>
              <option value="grouped">Grouped</option>
              <option value="stacked">Stacked</option>
              <option value="percentage" disabled={!nonnegative}>Percentage</option>
            </Picker>
          </label>}
          {reference && <BooleanField kind="switch" label={reference.label} checked={showReference} disabled={percent} onChange={value => {
            const next = {...lineChoices};
            if (value === defaultLine) delete next[lineMode];
            else next[lineMode] = value;
            setLineChoices(next);
          }} />}
          {(["a","b","legend","guide","grid","tips","labels"] as const).map(key=>
            <BooleanField key={key} kind="switch" label={{a:aLabel,b:bLabel,legend:"Legend",guide:"Guide",grid:"Gridlines",tips:"Tooltips",labels:"Axis labels"}[key]}
              checked={visible[key]} disabled={(key==="a"&&!visible.b)||(key==="b"&&!visible.a)}
              onChange={value=>{show({...visible,[key]:value}); if(key===series && !value)setSeries(series==="a"?"b":"a")}}/>)}
          <Action emphasis="text" disabled={Object.values(visible).every(Boolean) && !Object.keys(lineChoices).length && mode===arrangement} onClick={()=>{
            show({a:true,b:true,legend:true,guide:true,grid:true,tips:true,labels:true});
            setLineChoices({});
            choose(undefined);
          }}>Restore defaults</Action>
        </PopoverPanel>
      </ChartActions>}
      {viewData ? table : <>
      <div ref={plot} aria-hidden="true" className="m-bars" style={{ height, position:"relative" }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart stackOffset="sign"
            accessibilityLayer={false}
            data={observations}
          >
            {percent && <YAxis hide domain={[0,100]} />}
            {visible.grid && <CartesianGrid {...chartGrid} />}
            <XAxis hide={!visible.labels}
              dataKey="label"
              {...chartAxis}
            />
            {visible.guide && link.index < 0 && <ReferenceLine pointerEvents="none" x={current.label} stroke="var(--muted)" strokeDasharray="3 3" />}
            <ReferenceLine pointerEvents="none" y={0} stroke="var(--muted)" strokeOpacity={0.65} />
            <Bar
              dataKey="a" stackId={stacked ? "parts" : undefined} hide={!visible.a}
              shape={shape("a",aColor)}
              fill={aColor}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
              isAnimationActive={false}
            />
            <Bar
              dataKey="b" stackId={stacked ? "parts" : undefined} hide={!visible.b}
              shape={shape("b",bColor)}
              fill={bColor}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
              isAnimationActive={false}
            />
            {showReference && <Line dataKey="reference" type="linear" pointerEvents="none" stroke="var(--series-3)"
              strokeWidth={2} dot={{r:3, pointerEvents:"none"}} connectNulls={false} activeDot={false} isAnimationActive={false} />}
          </ComposedChart>
        </ResponsiveContainer>
        {pointPreview && plotValue(current,series) == null && (
          <span
            aria-hidden="true"
            ref={node => { anchor.current = node; }}
            style={{position:"absolute", top:"50%", left:((active + .5) / data.length * 100) + "%"}}
          />
        )}
        {link.index >= 0 && <span aria-hidden="true" className="m-linked-band" style={{
          left: `calc(5px + (100% - 10px) * ${link.index / data.length})`,
          width: `calc((100% - 10px) / ${data.length})`,
        }} />}
        {link.index >= 0 && link.reading && visible.tips && <span aria-hidden="true" data-linked-reading="" className="m-chart-tip" style={{
          top: 0,
          left: `clamp(min(50%, 110px), calc(5px + (100% - 10px) * ${(link.index + .5) / data.length}), max(50%, 100% - 110px))`,
          maxWidth: "min(220px, 100%)",
        }}>{summary(data[link.index])}</span>}
        {hover && visible.tips && <span role="tooltip" ref={dismissTip} className="m-chart-tip" style={{...tip,translate:"none",width:164,maxWidth:"100%",whiteSpace:"normal",textAlign:"center"}}>{current.label} · {series==="a"?aLabel:bLabel} · {reading(current,series)}</span>}
      </div>
      {configurable && legend}
      {pointPreview?.(active,series,{origin,anchor,control})}
      {gaps.length > 0 && <small>Missing · {gaps.join(", ")}</small>}
      <Field
        ref={origin}
        aria-label={label + " period"}
        aria-keyshortcuts={pointPreview || onSelect ? "Enter Space" : undefined}
        onFocus={e=>setHover(e.currentTarget.matches(":focus-visible"))}
        onBlur={()=>setHover(false)}
        onKeyDown={event=>{
          if(event.key==="ArrowUp"||event.key==="ArrowDown"){
            event.preventDefault();if(visible.a&&visible.b)setSeries(series==="a"?"b":"a");setHover(true);
          } else if(event.key==="Escape") {
            if (hover && visible.tips) event.stopPropagation();
            setHover(false);
          } else if (["ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"].includes(event.key)) {
            setHover(true);
          }
          else if((pointPreview || onSelect) && (event.key==="Enter" || event.key===" ")){
            event.preventDefault();if(!event.repeat)activate(active,series)
          }
        }}
        aria-valuetext={summary(current)+" · "+(series==="a"?aLabel:bLabel)+" selected"}
        type="range"
        min={0}
        max={data.length - 1}
        value={active}
        onChange={(e) => setIndex(Number(e.target.value))}
      />
      {configurable ? pointPreview && <>
        <div className="m-legend m-chart-guidance">
          <small className="m-key-hint">← → Period{visible.a && visible.b && " · ↑ ↓ Series"} · Enter for details</small>
          <small className="m-touch-hint">Tap a bar for details</small>
        </div>
      </> : <details>
        <summary>Compare periods · a dash means unavailable</summary>
        {table}
      </details>}
      </>}
      {percent && <small>Share of visible series · No percentage for incomplete periods or zero totals.{reference && " Reference hidden in this view."}</small>}
    </div>
  );
}
