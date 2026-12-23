import { useConcealed } from "./portal";
import { useLinkedIndex } from "./linking";
import { chartReading, ChartActions, Disclosure, horizontalEdges } from "./primitives";
import type { TrendPoint } from "./components";
import { flushSync } from "react-dom";
import { useRef, useLayoutEffect, useMemo } from "react";
import { BarChart, LineChart, ScatterChart } from "echarts/charts";
import { engineAxis, engineBox, engineGuides, engineLine, EnginePlot, enginePoint, type Box } from "./engine";
import { ChartViewToggle, Picker } from "./primitives";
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
import { Skeleton } from "./ui/skeleton";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty";
import { useState, type ReactNode } from "react";
import { Sparkline } from "./visuals";
import { Status } from "./patterns";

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
  treatment = "ruled",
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
const barParts = [BarChart, LineChart, ScatterChart];
type Arrangement = "grouped" | "stacked" | "percentage";
export function ComparisonChart({
  pointPreview,
  data,
  aLabel,
  bLabel,
  formatVal,
  categoryLabel = "Period",
  onSelect,
  concealed: concealedProp,
  initialKey,
  selectedKey,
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
  /** Label the first column and its keyboard control in the caller’s terms. */
  categoryLabel?: string;
  onSelect?: (point: ComparisonPoint) => void;
  concealed?: boolean;
  initialKey?: string;
  /** Synchronise an external row selection without remounting the chart or resetting its settings. */
  selectedKey?: string;
  aColor?: string;
  bColor?: string;
  height?: number;
}) {
  const concealed = useConcealed(concealedProp);
  const [index, setIndex] = useState(() => Math.max(0,data.findIndex(point=>point.key===(selectedKey ?? initialKey))));
  const [lastSelection, remember] = useState(selectedKey);
  if(lastSelection !== selectedKey) {
    remember(selectedKey);
    const next = selectedKey === undefined ? -1 : data.findIndex(point=>point.key===selectedKey);
    if(next >= 0) setIndex(next);
  }
  const origin = useRef<HTMLInputElement>(null), anchor = useRef<Element>(null);
  const control:TrendPoint["control"] = useRef(null);
  const plot = useRef<HTMLDivElement>(null);
  const [choice, choose] = useState<Arrangement>();
  const [lineChoices, setLineChoices] = useState<Partial<Record<Arrangement, boolean>>>({});
  const [settingsOpen, showSettings] = useState(false);
  const [visible, show] = useState({a:true,b:true,legend:true,guide:true,grid:true,tips:true,labels:true});
  const [viewData,setViewData]=useState(false);
  const [seriesKey,setSeries] = useState<"a"|"b">("a");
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
    const marker = host.querySelector(`[data-bar="${seriesKey}-${active}"]`);
    if (!hover) return;
    const box = host.getBoundingClientRect(), rect = marker?.getBoundingClientRect();
    const left = rect?.width ? rect.x-box.x+rect.width/2 : box.width*(active+.5)/data.length;
    setTip({left:Math.max(0,Math.min(box.width-164,left-82)),top:rect?.height ? Math.max(0,rect.y-box.y-33) : 0});
  },[hover,seriesKey,active,data,concealed,visible,stacked,percent,showReference]);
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
  const keys = (["a","b"] as const).filter(key => visible[key]);
  const colours = {a:aColor,b:bColor};
  function draw({width}:{width:number}) {
    // Fix the bar width here, so the layer above can find each bar exactly.
    const columns = stacked ? 1 : keys.length;
    const thick = Math.min(20, Math.max(1, ((width - 10) / data.length * .8 - 4 * (columns - 1)) / columns));
    const series = keys.map(key => ({
      id:key, type:"bar", stack:stacked ? "parts" : undefined,
      barWidth:thick, barGap:4 / thick * 100 + "%",
      data:observations.map((d,n) => {
        const selected = hover && active===n && key===seriesKey;
        const value = d[key];
        return {
          value,
          itemStyle:{
            color:colours[key], opacity:hover && !selected ? .52 : 1,
            borderColor:"var(--ink)", borderWidth:selected ? 1 : 0,
            borderRadius:stacked || key==="b" ? 0 : value != null && value < 0 ? [0,0,4,4] : [4,4,0,0],
          },
        };
      }),
    }));
    return {
      option:{
        grid:engineBox(5,5,5,visible.labels ? 30 : 5),
        xAxis:{type:"category", data:data.map(d=>d.label), ...engineAxis(visible.labels,false)},
        yAxis:{type:"value", ...engineAxis(false,visible.grid), ...(percent ? {min:0,max:100} : {})},
        series:[
          ...series,
          ...(showReference ? [{
            id:"reference", data:observations.map(d=>d.reference), z:3,
            ...engineLine({color:"var(--series-3)", dots:{size:6,ring:2}}),
          }] : []),
          // A zero has no bar area. Give it a marker at the true baseline,
          // separating coincident zeros without changing the stack.
          ...keys.map((key, column) => ({
            type: "scatter", symbol: "rect", silent: true, clip: false, z: 5,
            data: observations.flatMap((d, n) => {
              if (d[key] !== 0) return [];
              const half = stacked && keys.length === 2;
              const offset = half ? (column - .5) * thick / 2 : (column - (columns - 1) / 2) * (thick + 4);
              return [{
                value: [n, 0], symbolOffset: [offset, 0], symbolSize: [half ? thick / 2 : thick, 4],
                itemStyle: { color: colours[key], opacity: 1, borderColor: "var(--ink)",
                  borderWidth: hover && active === n && key === seriesKey ? 1 : 0 },
              }];
            }),
          })),
          engineGuides([
            {yAxis:0, opacity:.65},
            visible.guide && link.index < 0 && { xAxis: active, dash: [3,3] },
            link.index >= 0 && { xAxis: link.index, color: "var(--accent)", opacity: .12, width: (width - 10) / data.length },
          ], [[0,0]]),
        ],
      },
      measure:(engine: Parameters<typeof enginePoint>[0]) => observations.flatMap((d,n) =>
        keys.flatMap((key,column) => {
          const value = d[key];
          if (value == null) return [];
          const other = key === "b" && stacked && visible.a ? d.a ?? 0 : 0;
          const from = other * value > 0 ? other : 0;
          const [centre,start] = enginePoint(engine,n,from), end = enginePoint(engine,n,from + value)[1];
          let x = centre + (column - columns / 2) * (thick + 4) + 2, width = thick;
          if (stacked) x = centre - thick / 2;
          // Keep zeroes clickable without covering the neighbouring segment.
          if (stacked && keys.length === 2 && (d.a === 0 || d.b === 0)) {
            width /= 2;
            if (key === "b") x += width;
          }
          // The top of a stack still shows a zero at the shared baseline.
          const y = value ? Math.min(start,end) : enginePoint(engine,n,0)[1];
          return [{key, n, zero:value === 0, x, y, width, height:Math.abs(end-start)}];
        })),
    };
  }
  function mark({key,n,zero,...box}:Box & {key:"a"|"b"; n:number; zero:boolean}){
    return <span key={key+n} data-bar={key+"-"+n}
      ref={active === n && key === seriesKey ? node => { anchor.current = node; } : undefined}
      style={{position:"absolute", left:box.x, top:zero ? box.y-12 : box.y,
        width:box.width, height:zero ? 24 : box.height, cursor:pointPreview || onSelect ? "pointer":"default"}}
      onMouseDown={event=>event.preventDefault()}
      // A reading can close under a stationary pointer, so listen for movement.
      onPointerMove={event => {
        if (event.pointerType !== "touch" && !event.buttons && !control.current?.open) {
          setSeries(key);
          setIndex(n);
          setHover(true);
        }
      }}
      onMouseLeave={()=>setHover(false)}
      onClick={()=>activate(n,key)} />;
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
            <TableHead scope="col">{categoryLabel}</TableHead>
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
        <Disclosure summary={"Values hidden · " + label}>
          {table}
        </Disclosure>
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
              onChange={value=>{show({...visible,[key]:value}); if(key===seriesKey && !value)setSeries(seriesKey==="a"?"b":"a")}}/>)}
          <Action emphasis="text" disabled={Object.values(visible).every(Boolean) && !Object.keys(lineChoices).length && mode===arrangement} onClick={()=>{
            show({a:true,b:true,legend:true,guide:true,grid:true,tips:true,labels:true});
            setLineChoices({});
            choose(undefined);
          }}>Restore defaults</Action>
        </PopoverPanel>
      </ChartActions>}
      {viewData ? table : <>
      <div ref={plot} aria-hidden="true" className="m-bars" style={{ height, position:"relative" }}>
        <EnginePlot parts={barParts} draw={draw}>
          {marks => marks.map(box => data[box.n] && mark(box))}
        </EnginePlot>
        {pointPreview && plotValue(current,seriesKey) == null && (
          <span
            aria-hidden="true"
            ref={node => { anchor.current = node; }}
            style={{position:"absolute", top:"50%", left:((active + .5) / data.length * 100) + "%"}}
          />
        )}
        {link.index >= 0 && link.reading && visible.tips && <span aria-hidden="true" data-linked-reading="" className="m-chart-tip" style={{
          top: 0,
          left: `clamp(min(50%, 110px), calc(5px + (100% - 10px) * ${(link.index + .5) / data.length}), max(50%, 100% - 110px))`,
          maxWidth: "min(220px, 100%)",
        }}>{summary(data[link.index])}</span>}
        {hover && visible.tips && <span role="tooltip" ref={dismissTip} className="m-chart-tip" style={{...tip,translate:"none",width:164,maxWidth:"100%",whiteSpace:"normal",textAlign:"center"}}>{current.label} · {seriesKey==="a"?aLabel:bLabel} · {reading(current,seriesKey)}</span>}
      </div>
      {configurable && legend}
      {pointPreview?.(active,seriesKey,{origin,anchor,control})}
      {gaps.length > 0 && <small>Missing · {gaps.join(", ")}</small>}
      <Field
        ref={origin}
        aria-label={label + " " + categoryLabel.toLocaleLowerCase()}
        aria-keyshortcuts={pointPreview || onSelect ? "Enter Space" : undefined}
        onFocus={e=>setHover(e.currentTarget.matches(":focus-visible"))}
        onBlur={()=>setHover(false)}
        onKeyDown={event=>{
          if(event.key==="ArrowUp"||event.key==="ArrowDown"){
            event.preventDefault();if(visible.a&&visible.b)setSeries(seriesKey==="a"?"b":"a");setHover(true);
          } else if(event.key==="Escape") {
            if (hover && visible.tips) event.stopPropagation();
            setHover(false);
          } else if (["ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"].includes(event.key)) {
            setHover(true);
          }
          else if((pointPreview || onSelect) && (event.key==="Enter" || event.key===" ")){
            event.preventDefault();if(!event.repeat)activate(active,seriesKey)
          }
        }}
        aria-valuetext={summary(current)+" · "+(seriesKey==="a"?aLabel:bLabel)+" selected"}
        type="range"
        min={0}
        max={data.length - 1}
        value={active}
        onChange={(e) => setIndex(Number(e.target.value))}
      />
      {configurable ? pointPreview && <>
        <div className="m-legend m-chart-guidance">
          <small className="m-key-hint">← → {categoryLabel}{visible.a && visible.b && " · ↑ ↓ Series"} · Enter for details</small>
          <small className="m-touch-hint">Tap a bar for details</small>
        </div>
      </> : <Disclosure summary={"Compare values · " + categoryLabel + " · a dash means unavailable"}>
        {table}
      </Disclosure>}
      </>}
      {percent && <small>Share of visible series · No percentage for incomplete data or zero totals.{reference && " Reference hidden in this view."}</small>}
    </div>
  );
}
