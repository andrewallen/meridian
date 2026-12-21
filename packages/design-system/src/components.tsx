import { useLinkedIndex } from "./linking";
import { useConcealed } from "./portal";
import { flushSync } from "react-dom";
import { ChartGradient, observation, observationLabel, seriesStroke } from "./chart-series";
import { ScrubAreaChart, Sparkline } from "./visuals";
import { chartReading, ChartDestination, ChartActions, ChartViewToggle, chartGrid, chartAxis, chartReference } from "./primitives";
import { scrollBehindOverlay, useDismiss, useOverlayMove, useUnfold, type Unfold } from "./interaction";
import { consumePendingFocusOrigin, PortalContainerContext } from "./portal";
import { HelpTip, OverlayActions, sectionClass, Action, GridTable, Picker, Field } from "./primitives";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  YAxis,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BooleanField, PopoverPanel } from "./surfaces";
import { ArrowUpRight, X, SlidersHorizontal } from "lucide-react";
export function IconButton({
  label,
  action,
  children,
  disabled = false,
}: {
  label: string;
  action: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <HelpTip label={label} delay={400}>
      <Action className="icon" aria-label={label} disabled={disabled} onClick={action}>
        {children}
      </Action>
    </HelpTip>
  );
}
export function Choice({
  id,
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  id?: string;
  options: (string | { value: string; label: string })[];
  change: (x: string) => void;
}) {
  return (
    <label className="choice">
      <Picker
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((x) =>
          typeof x === "string" ? (
            <option key={x}>{x}</option>
          ) : (
            <option key={x.value} value={x.value}>
              {x.label}
            </option>
          ),
        )}
      </Picker>
    </label>
  );
}
export type SectionTreatment = "contained" | "ruled" | "open" | "inset";

export function Panel({
  title,
  children,
  action,
  tools,
  treatment = "contained",
}: {
  title: string;
  children: ReactNode;
  action?: () => void;
  tools?: ReactNode;
  treatment?: SectionTreatment;
}) {
  return (
    <Card as="section" className={sectionClass("m-panel", treatment)}>
      <header className="m-panel-head">
        <h2>{title}</h2>
        <div className="m-panel-tools">
          {tools}
          {action && (
            <IconButton label={"Open " + title} action={action}>
              <ArrowUpRight />
            </IconButton>
          )}
        </div>
      </header>
      {children}
    </Card>
  );
}
export function ChartGroup({ heading, children }: {heading: ReactNode; children: ReactNode}) {
  const [destination, setDestination] = useState<HTMLDivElement | null>(null);
  const slot = <div className="m-chart-slot" ref={setDestination} />;
  return (
    <ChartDestination.Provider value={destination}>
      {typeof heading === "string" ? (
        <Panel title={heading} tools={slot}>{children}</Panel>
      ) : (
        <>
          {heading && <div className="m-context-heading m-chart-heading">{heading}{slot}</div>}
          {children}
        </>
      )}
    </ChartDestination.Provider>
  );
}
export function DetailSummary({context,value,status,source,children}:{
  context:ReactNode;value:ReactNode;status?:ReactNode;source?:ReactNode;children?:ReactNode
}){
  return <div className="m-detail">
    <p>{context}</p>
    <div className="m-detail-result"><strong>{value}</strong>{status}</div>
    {children}
    {source && <small>{source}</small>}
  </div>
}

export function Modal({
  onInspect,
  title,
  close,
  children,
  side = false,
  docked = false,
  tools,
  resizable = true,
  wide = false,
  initialWidth = 410,
  allowBackground = false,
  initialFocus = "close",
  unfold,
}: {
  /** Grow from what opened the dialogue, and fold back to it on dismissal. */
  unfold?: Unfold;
  title: string;
  close: () => void;
  children: ReactNode;
  side?: boolean;
  docked?: boolean;
  tools?: ReactNode;
  resizable?: boolean;
  wide?: boolean;
  initialWidth?: number;
  allowBackground?: boolean;
  initialFocus?: "close" | "input";
  onInspect?: (surface: HTMLElement | null) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const dismiss = useDismiss(ref, close, () => {
    const motion = fold();
    const dialog = ref.current;
    if (!motion || !dialog) return motion;
    // Hand the page back at once. The folding surface no longer takes input.
    dialog.inert = true;
    dialog.close();
    dialog.show();
    opener.current?.focus({ preventScroll: true });
    return motion;
  });
  // Use native non-modal mode after moving an informational dialogue. Merely
  // removing its backdrop would leave the page inert to pointer and keyboard.
  function setFloating(moved: boolean) {
    const dialog = ref.current;
    if (!dialog?.open || dialog.matches(":modal") !== moved) return;
    const focused = document.activeElement as HTMLElement | null;
    dialog.close();
    if (moved) dialog.show();
    else dialog.showModal();
    if (focused && dialog.contains(focused)) focused.focus({ preventScroll: true });
  }
  const move = useOverlayMove(ref, !side && !docked, false,
    allowBackground ? setFloating : undefined);
  useLayoutEffect(() => {
    if (!allowBackground) return;
    function escape(event: KeyboardEvent) {
      const el = ref.current;
      if (event.key !== "Escape" || event.defaultPrevented || !el?.open || el.inert ||
          el.matches(":modal") || el.contains(event.target as Node)) return;
      if (document.querySelector('dialog:modal, [role="menu"][data-open], [role="listbox"][data-open], .m-preview[data-open]')) return;
      event.preventDefault();
      dismiss();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [allowBackground, dismiss]);
  // Read the current placement when opening and closing without reopening.
  const placementRef = useRef({ side, docked, allowBackground });
  placementRef.current = { side, docked, allowBackground };
  useLayoutEffect(() => {
    const d = ref.current!;
    const origin =
      consumePendingFocusOrigin() ??
      (document.activeElement as HTMLElement | null);
    opener.current = origin;
    if (docked) d.show();
    else d.showModal();
    const input =
      initialFocus === "input"
        ? d.querySelector<HTMLInputElement>(
            'input:not([type="range"]):not([type="hidden"]):enabled',
          )
        : null;
    const heading = d.querySelector<HTMLElement>("header h2");
    const focus = !placementRef.current.side && !placementRef.current.docked && !origin?.matches(":focus-visible") ? heading : d.querySelector<HTMLButtonElement>('header button[aria-label="Close"]');
    (input ?? focus)?.focus({preventScroll:true});
    return () => {
      const restore = d.matches(":modal") || d.contains(document.activeElement);
      d.close();
      if ((restore || !placementRef.current.allowBackground) && origin?.isConnected) origin.focus({ preventScroll: true });
    };
  }, [docked, initialFocus]);
  // Measures the open dialogue, so it must follow the effect that shows it.
  const fold = useUnfold(ref, unfold);
  const defaultWidth = Math.min(600, Math.max(340, initialWidth));
  const [width, resize] = useState(defaultWidth);
  return (
    <dialog
      style={side ? { width: "min(" + width + "px,100vw)" } : undefined}
      className={docked ? "docked" : side ? "side" : wide ? "m-dialog m-wide" : "m-dialog"}
      ref={ref}
      aria-label={title}
      onWheel={(event) => {
        if (allowBackground && !event.currentTarget.matches(":modal"))
          scrollBehindOverlay(event);
      }}
      onKeyDownCapture={(e) => {
        move.key(e);
        if (e.key !== "Escape" || docked) return;
        if (!e.currentTarget.closest(".m-workspace-navigation") &&
            !(e.target as HTMLElement).closest("header button.icon")) return;
        if (e.currentTarget.querySelector('[role="menu"],[role="listbox"],[role="dialog"]')) return;
        // A tooltip left under the pointer must not consume the dialog's Escape.
        e.preventDefault();
        e.stopPropagation();
        dismiss();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (e.currentTarget.matches(".m-workspace-navigation dialog")) dismiss();
        else close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
    >
      <article>
        <PortalContainerContext.Provider value={ref}>
          <header {...move.handle}>
            <h2 tabIndex={-1}>{title}</h2>
            {onInspect && !side && !docked ? (
              <OverlayActions close={dismiss} onInspect={() => { close(); onInspect(ref.current); }} />
            ) : (
              <IconButton label="Close" action={dismiss}>
                <X />
              </IconButton>
            )}
          </header>
          {tools}
          {side && resizable && (
            <div className="resizer">
              <span>Width</span>
              <Field
                type="range"
                aria-label="Inspector width"
                min="340"
                max="600"
                step="10"
                value={width}
                onChange={(e) => resize(+e.target.value)}
              />
              <Badge variant="secondary" className="m-width-readout">
                {width}px
              </Badge>
              <Action
                type="button"
                emphasis="text"
                onClick={() => resize(defaultWidth)}
              >
                Reset
              </Action>
            </div>
          )}
          {children}
        </PortalContainerContext.Provider>
      </article>
    </dialog>
  );
}
export type Series = {
  labels: string[];
  values: (number | null)[];
  base: number;
  format: (n: number) => string;
  unit: string;
  period: string;
};
export type TrendPoint = {
  onPreviewChange?: (open: boolean) => void;
  origin: React.RefObject<HTMLElement | null>;
  anchor: React.RefObject<Element | null>;
  control: React.RefObject<{ open: boolean; select: () => void } | null>;
};

const trendMargin = {
  analytical: { left: 8, right: 8, top: 18, bottom: 18 },
  plain: { left: 8, right: 8, top: 8, bottom: 6 },
};
export function Trend({
  series,
  tableLabel = "Observations",
  inspect,
  pointPreview,
  concealed: concealedProp,
  fixed,
  range = series.values.length,
  period,
  variant: initialVariant = "default",
  interpolation: initialInterpolation,
  fill: initialFill = true,
  configurable = false,
  keys = [],
}: {
  /** One record key per label. Marks the same record inside LinkedViews. */
  keys?: readonly string[];
  configurable?: boolean;
  series: Series;
  tableLabel?: string;
  inspect?: (index: number) => ReactNode;
  pointPreview?: (index: number, point: TrendPoint) => ReactNode;
  concealed?: boolean;
  fixed?: boolean;
  variant?: "default" | "analytical" | "interactive" | "compact";
  fill?: boolean;
  interpolation?: "linear" | "monotone";
  range?: number;
  period?: (n: number) => void;
}) {
  const concealed = useConcealed(concealedProp);
  const defaults = {
    "Area shading": initialFill, "Data points": true, "Reference line": true,
    "Gridlines": true, "Axis labels": true, "End value": true,
    "Guide": initialVariant === "interactive", "Tooltips": true,
    "Smooth line": initialInterpolation === "monotone"
  };
  const [settings, setSettings] = useState<Partial<typeof defaults>>({});
  const [style, setStyle] = useState<typeof initialVariant>();
  const variant = style ?? initialVariant;
  const options = {...defaults, ...settings};
  const fill = options["Area shading"];
  const interpolation = configurable ? (options["Smooth line"] ? "monotone" : "linear") : initialInterpolation;
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = configurable && !concealed && (
    <PopoverPanel open={menuOpen} onOpenChange={setMenuOpen} title="Line and area settings" triggerHint="Line and area settings" align="end" side="bottom" closable
      trigger={<Button type="button" className="icon" variant="ghost" aria-label="Line and area settings"><SlidersHorizontal size={16}/></Button>}>
      <label style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>Chart style
        <Picker value={variant === "compact" ? "Compact" : variant === "interactive" ? "Interactive" : fill ? "Area" : "Line"}
          onChange={e => {
            const next = e.target.value;
            setStyle(next === "Compact" ? "compact" : next === "Interactive" ? "interactive" : "analytical");
            setSettings({...settings, "Area shading":next !== "Line", Guide:next === "Interactive"});
            toggle(false);
          }}>
          {["Line","Area","Interactive","Compact"].map(name => <option key={name}>{name}</option>)}
        </Picker>
      </label>
      {variant !== "compact" && (Object.keys(defaults) as (keyof typeof defaults)[]).map(label =>
        <BooleanField kind="switch" key={label} label={label} checked={options[label]} onChange={value=>setSettings({...settings,[label]:value})}/>)}
      <Action emphasis="text" disabled={variant === initialVariant &&
        (Object.keys(defaults) as (keyof typeof defaults)[]).every(key => options[key] === defaults[key])}
        onClick={()=>{setSettings({});setStyle(undefined)}}>Restore defaults</Action>
    </PopoverPanel>
  );
  const { labels: months, base, format, unit } = series;
  const values = useMemo(() => series.values.map(observation), [series.values]);
  const label = tableLabel.trim() || "Observations";
  const gradId = useId().replace(/:/g, "");
  const last = values.length - 1;
  const [hover, setHover] = useState<"keyboard" | "pointer">();
  const origin = useRef<HTMLInputElement>(null);
  const anchor = useRef<Element>(null);
  const control: TrendPoint["control"] = useRef(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const [index, point] = useState(last),
    [table, toggle] = useState(false);
  const start = Math.max(0, values.length - range);
  const list = useMemo(() => values.slice(start), [values, start]);
  const data = useMemo(() => list.map((value) => ({ value })), [list]);
  const scrub = useMemo(
    () => list.map((v, j) => ({ v, label: months[start + j] })),
    [list, months, start],
  );
  const reading = useMemo(() => chartReading(() => setHover(undefined)), []);
  const link = useLinkedIndex(keys, hover && !table ? Math.min(last, Math.max(index, start)) : undefined, !!concealed);
  const linked = link.index >= start && link.index <= last ? link.index : -1;
  if (
    !values.length ||
    months.length !== values.length ||
    !Number.isFinite(base) ||
    !Number.isInteger(range) ||
    range < 1
  )
    return <p>No comparable observations.</p>;
  const i = Math.min(last, Math.max(index, start)),
    active = list[i - start];
  if (variant === "compact" && !configurable) {
    return concealed ? (
      <span>Trend hidden while masking is on.</span>
    ) : (
      <Sparkline label={label} values={list} reference={base} format={format} />
    );
  }
  const valid = [base, ...list.filter((v) => v !== null)];
  const lo = Math.min(...valid),
    hi = Math.max(...valid),
    pad = (hi - lo || 1) * 0.12;
  const min = lo - pad,
    max = hi + pad;
  const fmt = (n: number | null) =>
    concealed ? "••••••" : observationLabel(n, format);
  const analytical = (variant === "analytical" || !!pointPreview) && !concealed && options["Axis labels"];
  const axisWidth = analytical
    ? Math.min(
        110,
        Math.max(52, Math.max(fmt(lo).length, fmt(hi).length) * 7 + 16),
      )
    : 0;
  const endpoint = list.reduce<number>(
    (previous, value, j) => (value === null ? previous : j),
    -1,
  );
  const missing = list.flatMap((v, j) =>
    v === null ? [months[start + j]] : [],
  );
  function pointAt(input: HTMLInputElement, x: number) {
    const rect = input.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (x - rect.left) / rect.width));
    return start + Math.round(fraction * (last - start));
  }
  function activate(index: number) {
    if (!control.current) return;
    // Commit the clicked month before the existing preview reads its record.
    flushSync(() => {
      point(index);
      setHover(undefined);
    });
    control.current?.select();
  }
  const ranges = [...new Set([3, 6, values.length, range])]
    .filter((v) => v <= values.length || v === range)
    .sort((a, b) => a - b);
  return (
    <div className="trend">
      <div className="row">
        {!configurable && (
          <>
            <strong className="value">{fmt(active)}</strong>
            <small>{months[i]} {series.period}</small>
            <span className="push" />
          </>
        )}
        <ChartActions>
          <ChartViewToggle chart="line" table={table} onToggle={() => toggle(!table)} />
          {menu}
        </ChartActions>
        {!concealed && !table && inspect?.(i)}
        {!fixed && period && (
          <Choice
            label="Period"
            options={ranges.map((x) => x + " " + unit)}
            value={range + " " + unit}
            change={(s) => {
              period(parseInt(s));
              point(last);
            }}
          />
        )}
      </div>
      {table ? (
        <GridTable aria-label={label}>
          <TableHeader>
            <TableRow>
              <TableHead>Period</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Reference</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((v, j) => (
              <TableRow key={j}>
                <TableCell>{months[start + j]}</TableCell>
                <TableCell>{fmt(v)}</TableCell>
                <TableCell>{fmt(base)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </GridTable>
      ) : concealed ? (
        <p>Trend hidden while masking is on.</p>
      ) : variant === "compact" ? (
        <Sparkline label={label} values={list} reference={options["Reference line"]?base:undefined} format={format}/>
      ) : variant === "interactive" && !pointPreview && !configurable ? (
        <ScrubAreaChart
          label={label}
          baseline={base}
          series={scrub}
          cursor={{ index: i - start, move: j => point(start + j), guide: true }}
          formatTip={({ v }) => fmt(v)}
          interpolation={interpolation}
          fill={fill}
        />
      ) : (
        <>
          <div className="plot">
            <div className="m-trend" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart
                  accessibilityLayer={false}
                  data={data}
                  margin={analytical ? trendMargin.analytical : trendMargin.plain}
                >
                  <ChartGradient id={"m-trend-fill-" + gradId} />
                  <YAxis
                    hide={!analytical}
                    width={axisWidth}
                    domain={analytical ? ["auto", "auto"] : [min, max]}
                    tickFormatter={fmt}
                    {...chartAxis}
                    tickCount={4}
                  />
                  {options.Gridlines && <CartesianGrid {...chartGrid} />}
                  {options["Reference line"] && (
                  <ReferenceLine pointerEvents="none"
                    y={base}
                    {...chartReference}
                    label={
                      analytical
                        ? {
                            value: "Reference " + fmt(base),
                            className: "m-chart-reference",
                            position:
                              list[endpoint] != null && list[endpoint] < base
                                ? "insideTopLeft"
                                : "insideBottomLeft",
                            fill: "var(--muted)",
                            fontSize: 12,
                            stroke: "var(--paper)",
                            strokeWidth: 3,
                            paintOrder: "stroke",
                          }
                        : undefined
                    }
                  />
                  )}
                  {lo < 0 && hi >= 0 && (
                    <ReferenceLine pointerEvents="none"
                      y={0}
                      stroke="var(--ink)"
                      strokeOpacity={0.55}
                    />
                  )}
                  <Area
                    type={interpolation ?? (analytical ? "linear" : "monotone")}
                    dataKey="value"
                    {...seriesStroke()}
                    fill={fill ? "url(#m-trend-fill-" + gradId + ")" : "none"}
                    label={
                      options["End value"] && endpoint >= 0 && (analytical || configurable)
                        ? ({ x, y, index }) =>
                            index === endpoint ? (
                              <text
                                key={index}
                                x={x}
                                y={y}
                                dy={list[endpoint]! < base ? 16 : -9}
                                textAnchor={
                                  endpoint >= list.length / 2 ? "end" : "start"
                                }
                                fill="var(--series-1)"
                                stroke="var(--paper)"
                                strokeWidth={3}
                                paintOrder="stroke"
                                fontSize={12}
                              >
                                {months[start + endpoint]} ·{" "}
                                {fmt(list[endpoint])}
                              </text>
                            ) : (
                              <g key={index} />
                            )
                        : false
                    }
                    dot={({ cx, cy, index }) =>
                      cy == null || (!options["Data points"] && index !== i-start && index !== linked-start) ? (
                        <g key={index} />
                      ) : index === i - start ? (
                        <g key={index} opacity={options["Data points"] ? 1 : 0}>
                          <circle
                            cx={cx}
                            cy={cy}
                            ref={(node) => { if (active !== null) anchor.current = node; }}
                            r={9}
                            fill="var(--series-1)"
                            fillOpacity={0.16}
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={4.5}
                            fill="var(--series-1)"
                            stroke="var(--paper)"
                            strokeWidth={2}
                          />
                        </g>
                      ) : index === linked - start ? (
                        <circle key={index} data-linked-point="" cx={cx} cy={cy} r={5}
                          fill="var(--paper)" stroke="var(--series-1)" strokeWidth={3} />
                      ) : (
                        <circle
                          key={index}
                          cx={cx}
                          cy={cy}
                          r={3}
                          fill="var(--paper)"
                          stroke="var(--series-1)"
                          strokeWidth={1.75}
                        />
                      )
                    }
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {!concealed && options.Guide && <span aria-hidden="true" style={{position:"absolute",pointerEvents:"none",top:8,bottom:8,borderLeft:"1px dashed var(--muted)",left:`calc(${axisWidth + 8}px + (100% - ${axisWidth + 16}px) * ${(i-start)/Math.max(1,last-start)})`}}/>}
            {linked >= 0 && <span aria-hidden="true" className="m-linked-line" style={{ left: `calc(${axisWidth + 8}px + (100% - ${axisWidth + 16}px) * ${(linked-start)/Math.max(1,last-start)})` }} />}
            {linked >= 0 && link.reading && options.Tooltips && (
              // Beside the line, on the side with more room, so the point stays visible.
              <span aria-hidden="true" data-linked-reading="" className="m-chart-tip" style={{
                left: `calc(${axisWidth + 8}px + (100% - ${axisWidth + 16}px) * ${(linked-start)/Math.max(1,last-start)})`,
                translate: (linked - start) * 2 > last - start ? "calc(-100% - 10px) 0" : "10px 0",
                maxWidth: "min(170px, 100%)",
              }}>
                {months[linked]} · {fmt(values[linked])}
              </span>
            )}
            {pointPreview?.(i, { origin, anchor, control })}
            {pointPreview && active === null && (
              <span
                aria-hidden="true"
                ref={(node) => { anchor.current = node; }}
                style={{
                  position: "absolute", top: "50%",
                  left: `calc(${analytical ? axisWidth + 8 : 0}px + (100% - ${analytical ? axisWidth + 16 : 0}px) * ${(i - start) / Math.max(1, last - start)})`,
                }}
              />
            )}
            <Field
              ref={origin}
              aria-keyshortcuts={pointPreview ? "Enter Space" : undefined}
              aria-label="Inspect observation"
              style={
                analytical
                  ? {
                      left: axisWidth + 8,
                      width: `calc(100% - ${axisWidth + 16}px)`,
                    }
                  : undefined
              }
              aria-valuetext={months[i] + " " + fmt(active)}
              type="range"
              min={start}
              max={last}
              value={i}
              onFocus={(e) => {
                if (configurable && !press.current && e.currentTarget.matches(":focus-visible"))
                  setHover("keyboard");
              }}
              onBlur={() => setHover(undefined)}
              onPointerDown={(e) => {
                setHover(undefined);
                press.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerCancel={() => { press.current = null; }}
              onPointerUp={(e) => {
                // A native range can consume a tap without dispatching click.
                if (e.pointerType === "touch" && press.current) {
                  press.current = null;
                  activate(pointAt(e.currentTarget, e.clientX));
                }
              }}
              onClick={(e) => {
                if (press.current) activate(pointAt(e.currentTarget, e.clientX));
                press.current = null;
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && hover) {
                  e.stopPropagation();
                  setHover(undefined);
                } else if (configurable && /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(e.key)) {
                  setHover("keyboard");
                }
                if (control.current && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  if (!e.repeat) activate(i);
                }
              }}
              onPointerLeave={() => setHover(current => current === "pointer" ? undefined : current)}
              onPointerMove={(e) => {
                const down = press.current;
                if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8)
                  press.current = null;
                if (e.pointerType === "mouse" && !control.current?.open) {
                  setHover("pointer");
                  point(pointAt(e.currentTarget, e.clientX));
                }
              }}
              onChange={(e) => point(+e.target.value)}
            />
            {(analytical || configurable) && options.Tooltips && hover !== undefined && (
              <span ref={reading} className="m-chart-tip" role="tooltip" aria-hidden="true" style={{
                left: `clamp(min(50%, 85px), calc(${axisWidth + 8}px + (100% - ${axisWidth + 16}px) * ${(i-start)/Math.max(1,last-start)}), max(50%, 100% - 85px))`,
                maxWidth: "min(170px, 100%)",
                whiteSpace: "normal",
                overflowWrap: "anywhere",
              }}>
                {months[i]} · {fmt(active)}
              </span>
            )}
          </div>
          {options["Axis labels"] && <div
            className="months"
            style={
              analytical
                ? { paddingInline: `${axisWidth + 8}px 8px` }
                : undefined
            }
          >
            {list.map((v, j) => (
              <small key={j}>
                {months[j + start]}
                {v === null ? "*" : ""}
              </small>
            ))}
          </div>}
        </>
      )}
      {configurable && pointPreview && !table && !concealed && (
        <div className="m-legend m-chart-guidance">
          <small className="m-key-hint">← → Observation · Enter for details</small>
          <small className="m-touch-hint">Tap a point for details</small>
        </div>
      )}
      {(!configurable || (!table && variant !== "compact" && (missing.length > 0 || options["Reference line"]))) && (
      <footer>
        <small>
          {!concealed && missing.length
            ? "* " + missing.join(", ") + " missing" + (options["Reference line"] ? " · " : "")
            : ""}
          {options["Reference line"] && <>┄ Reference {fmt(base)}</>}
        </small>

      </footer>
      )}
    </div>
  );
}
