import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { use as register, type EChartsCoreOption, type EChartsType } from "echarts/core";
import { GridComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import {
  buildEChartCard,
  echartTooltipBase,
  mixEChartHex,
  mountEChartHost,
  type EChartTokens,
} from "./echart-host";
import { still } from "./interaction";
import { useConcealed } from "./portal";
import { ChartActions, ChartViewToggle, claimReading, horizontalEdges } from "./primitives";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";

export type EChartPart = Parameters<typeof register>[0];

export interface EChartReading {
  id?: string;
  title: string;
  lines: readonly [string, string][];
  seriesIndex?: number;
  dataIndex?: number;
}

export interface EChartLegendItem {
  label: string;
  /** 1-based Meridian series token index (1..7). */
  series?: number;
  color?: string;
  kind?: "swatch" | "line" | "dashed" | "range";
}

export interface EChartTable {
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface EChartTheme {
  ink: string;
  muted: string;
  hover: string;
  line: string;
  paper: string;
  base: string;
  accent: string;
  ok: string;
  amber: string;
  red: string;
  info: string;
  font: string;
  dark: boolean;
  series: readonly string[];
  /** Mix a resolved hex token with paper at the given weight (0..1). */
  mix: (colour: string, weight: number) => string;
  /** Standard Meridian ECharts tooltip base configuration. */
  tooltip: Record<string, unknown>;
  /** Build an XSS-safe DOM tooltip card using text nodes only. */
  card: (reading: Pick<EChartReading, "title" | "lines">) => HTMLElement;
  /** Standard Meridian text style for ECharts axis and series labels. */
  text: { color: string; fontSize: number; fontFamily: string };
}

export interface EChartProps {
  /** Accessible name for the plot and its exact-value table. */
  label: string;
  /** Build an Apache ECharts option from Meridian's resolved theme tokens. */
  option: (theme: EChartTheme, state: { narrow: boolean; dark: boolean }) => EChartsCoreOption;
  /** Exact-value alternative shown when the reader toggles View data. */
  table: EChartTable;
  /** Ordered readings exposed to keyboard users and screen readers. */
  readings: readonly EChartReading[];
  /** Tree-shakeable ECharts chart or component modules to register for this plot. */
  parts?: readonly EChartPart[];
  legend?: readonly EChartLegendItem[];
  note?: ReactNode;
  height?: number;
  wide?: boolean;
  concealed?: boolean;
  /**
   * Optional memoisation key. Omit to redraw whenever `option` changes; supply
   * a stable key that changes whenever option closure inputs change to opt into
   * skipping redundant redraws on unrelated parent renders.
   */
  signature?: unknown;
  onSelect?: (id: string) => void;
}

// Keep base registration minimal so importing EChart alone pulls no chart
// families; each consumer or wrapper registers only the parts it uses.
const registerParts = (extra?: readonly EChartPart[]) =>
  register([
    GridComponent,
    TooltipComponent,
    MarkLineComponent,
    SVGRenderer,
    ...(extra ? extra.flat() : []),
  ]);

function makeTheme(raw: EChartTokens): EChartTheme {
  return {
    ink: raw.ink,
    muted: raw.muted,
    hover: raw.hover,
    line: raw.line,
    paper: raw.paper,
    base: raw.base,
    accent: raw.accent,
    ok: raw.ok,
    amber: raw.amber,
    red: raw.red,
    info: raw.info,
    font: raw.font,
    dark: raw.dark,
    series: raw.series,
    mix: (colour, weight) => mixEChartHex(colour, raw.paper, weight),
    text: { color: raw.muted, fontSize: 12, fontFamily: raw.font },
    tooltip: echartTooltipBase(raw.font),
    card: buildEChartCard,
  };
}

function EChartPlot({
  label,
  option,
  readings,
  parts,
  height,
  wide,
  signature,
  onSelect,
}: Pick<EChartProps, "label" | "option" | "readings" | "parts" | "wide" | "signature" | "onSelect"> & {
  height: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType>(undefined);
  const release = useRef<(() => void) | undefined>(undefined);
  const [raw, setRaw] = useState<EChartTokens>();
  const [narrow, setNarrow] = useState(false);
  const [index, setIndex] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [hasEngineTip, setHasEngineTip] = useState(true);
  const current = Math.min(index, Math.max(0, readings.length - 1));
  const clicked = useRef<(id: string | undefined, seriesIndex: number | undefined, dataIndex: number) => void>(undefined);
  useLayoutEffect(() => {
    clicked.current = (id, seriesIndex, dataIndex) => {
      if (id) {
        onSelect?.(id);
        return;
      }
      const exact = readings.find(
        (r) =>
          r.dataIndex === dataIndex &&
          (seriesIndex === undefined || (r.seriesIndex ?? 0) === seriesIndex),
      );
      const fallback = exact ?? (seriesIndex === undefined || seriesIndex === 0 ? readings[dataIndex] : undefined);
      if (fallback?.id) onSelect?.(fallback.id);
    };
  });

  function hide() {
    setKeyboardOpen(false);
    release.current?.();
    release.current = undefined;
    chart.current?.dispatchAction({ type: "hideTip" });
    chart.current?.dispatchAction({ type: "downplay" });
  }
  function read(i: number) {
    const item = readings[i];
    const engine = chart.current;
    if (!item || !engine) return;
    setKeyboardOpen(true);
    engine.dispatchAction({ type: "downplay" });
    const place =
      item.dataIndex !== undefined && item.dataIndex >= 0
        ? { seriesIndex: item.seriesIndex ?? 0, dataIndex: item.dataIndex }
        : { seriesIndex: item.seriesIndex ?? 0, name: item.title };
    engine.dispatchAction({ type: "highlight", ...place });
    engine.dispatchAction({ type: "showTip", ...place });
    if (!hasEngineTip) {
      release.current ??= claimReading(() => {
        release.current = undefined;
        setKeyboardOpen(false);
      });
    }
  }

  useLayoutEffect(() => {
    const el = host.current!;
    registerParts(parts);
    const { engine, cleanup } = mountEChartHost(el, {
      onTokens: setRaw,
      onNarrow: setNarrow,
      onClick: (p) => {
        clicked.current?.(
          (p.data as { id?: string } | undefined)?.id,
          p.seriesIndex,
          p.dataIndex,
        );
      },
      onDismiss: () => setKeyboardOpen(false),
      releaseRef: release,
    });
    chart.current = engine;
    return () => {
      cleanup();
      chart.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const optionRef = useRef(option);
  useLayoutEffect(() => {
    optionRef.current = option;
  });
  // Redraw whenever `option` changes by default; when `signature` is provided,
  // treat it as an explicit opt-in memoisation dependency without JSON.stringify.
  const invalidate = signature === undefined ? option : signature;

  useLayoutEffect(() => {
    const engine = chart.current;
    if (!engine || !raw) return;
    registerParts(parts);
    const quiet = !!still(host.current!);
    const theme = makeTheme(raw);
    const built = optionRef.current(theme, { narrow, dark: raw.dark });
    const tipConfig = (built as { tooltip?: { show?: boolean } | false }).tooltip;
    setHasEngineTip(Boolean(tipConfig && tipConfig.show !== false));
    engine.setOption(
      {
        animation: !quiet,
        animationDuration: 420,
        animationDurationUpdate: 280,
        animationEasing: "cubicOut",
        textStyle: { fontFamily: raw.font },
        ...built,
        ...(quiet ? { animation: false } : {}),
      },
      { notMerge: true },
    );
  }, [raw, narrow, parts, invalidate]);

  function onKeyDown(event: KeyboardEvent) {
    if (!readings.length) return;
    const steps: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      Home: 0,
      End: readings.length - 1,
      PageDown: current + 5,
      PageUp: current - 5,
    };
    if (event.key in steps) {
      const next = Math.max(0, Math.min(readings.length - 1, steps[event.key]));
      setIndex(next);
      read(next);
    } else if (event.key === "Enter" || event.key === " ") {
      const id = readings[current]?.id;
      if (id) onSelect?.(id);
    } else if (event.key === "Escape" && (release.current || keyboardOpen)) {
      hide();
      event.stopPropagation();
    } else return;
    event.preventDefault();
  }

  const reading = readings[current];
  return (
    <div ref={horizontalEdges} className="m-flow-scroll">
      <div
        className="m-echart-plot"
        data-wide={wide || undefined}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, readings.length - 1)}
        aria-valuenow={Math.max(0, current)}
        aria-valuetext={
          reading
            ? [reading.title, ...reading.lines.map(([name, value]) => name + " " + value)].join(", ")
            : "No values"
        }
        onKeyDown={onKeyDown}
        onPointerMove={() => keyboardOpen && setKeyboardOpen(false)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && read(current)}
        onBlur={hide}
      >
        <div ref={host} aria-hidden="true" style={{ height }} />
        {keyboardOpen && !hasEngineTip && reading && (
          <div className="m-echart-keyread" role="status">
            <strong>{reading.title}</strong>
            {reading.lines.map(([name, value]) => (
              <span key={name}>
                {name} {value}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Governed Apache ECharts surface for chart types beyond Meridian's built-in
 * components. Supplies theme tokens, dark mode and motion sync, single-tooltip
 * coordination, keyboard reading, an exact data table and concealment.
 */
export function EChart({
  label,
  option,
  table: data,
  readings,
  parts,
  legend,
  note,
  height = 300,
  wide,
  concealed: concealedProp,
  signature,
  onSelect,
}: EChartProps) {
  const concealed = useConcealed(concealedProp);
  const [table, toggle] = useState(false);
  // While concealed, option() is never invoked and no ECharts instance mounts.
  if (concealed)
    return (
      <div className="m-echart" data-kind="custom">
        <div
          className="m-echart-hidden"
          role="img"
          aria-label={label + ". Values are concealed."}
          style={{ height }}
        >
          Values are concealed.
        </div>
      </div>
    );
  if (!data.rows.length) return <p className="m-flow-empty">No values to show.</p>;
  return (
    <div className="m-echart" data-kind="custom">
      <ChartActions>
        <ChartViewToggle chart="custom" table={table} onToggle={() => toggle(!table)} />
      </ChartActions>
      {table ? (
        <div className="m-echart-table" tabIndex={0} role="group" aria-label={label + " table"}>
          <Table aria-label={label}>
            <TableHeader>
              <TableRow>
                {data.headers.map((h) => (
                  <TableHead key={h} scope="col">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((row, i) => (
                <TableRow key={i}>
                  <TableHead scope="row">{row[0]}</TableHead>
                  {row.slice(1).map((cell, j) => (
                    <TableCell key={j}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EChartPlot
          label={label}
          option={option}
          readings={readings}
          parts={parts}
          height={height}
          wide={wide}
          signature={signature}
          onSelect={onSelect}
        />
      )}
      {!!legend?.length && (
        <ul className="m-legend m-echart-legend" aria-label="Legend">
          {legend.map((item) => (
            <li key={item.label}>
              <i
                data-series={item.series}
                data-line={item.kind && item.kind !== "swatch" ? item.kind : undefined}
                style={item.color ? ({ "--mark": item.color } as CSSProperties) : undefined}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      {note && <p className="m-echart-note">{note}</p>}
    </div>
  );
}
