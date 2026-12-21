import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { init, use as register, type EChartsCoreOption, type EChartsType } from "echarts/core";
import { CustomChart, HeatmapChart, LineChart, SankeyChart, TreemapChart } from "echarts/charts";
import {
  CalendarComponent, DataZoomComponent, GridComponent, MarkLineComponent, TooltipComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import {
  calendarLevels, day, describe, findPart, known, movementScale, movements, partValue,
  type ChartPart, type ChartSpec, type Reading,
} from "./chart-model";
import { still } from "./interaction";
import { useConcealed } from "./portal";
import { ChartActions, ChartViewToggle, claimReading, horizontalEdges } from "./primitives";
import { BreadcrumbTrail } from "./surfaces";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";

export type { ChartEvent, ChartFlowNode, ChartPart, ChartSpec } from "./chart-model";

// Register on first use, not on import, so an application without a Chart can
// drop the engine from its build. Repeat registration is ignored.
const prepare = () => register([
  LineChart, CustomChart, SankeyChart, TreemapChart, HeatmapChart,
  GridComponent, TooltipComponent, CalendarComponent, MarkLineComponent, DataZoomComponent,
  SVGRenderer,
]);

export type ChartProps = ChartSpec & {
  /** Names the plot and its table. */
  label: string;
  concealed?: boolean;
  height?: number;
  formatVal?: (value: number) => string;
  /** Shorter amounts for axes and labels. Defaults to formatVal. */
  formatAxis?: (value: number) => string;
  /** The chosen flow item. */
  selected?: string;
  onSelect?: (id: string) => void;
};

interface Tokens {
  ink: string; muted: string; hover: string; line: string; paper: string; font: string;
  series: string[];
}
function readTokens(el: HTMLElement): Tokens {
  const style = getComputedStyle(el);
  const get = (name: string) => style.getPropertyValue(name).trim();
  return {
    ink: get("--ink"), muted: get("--muted"), hover: get("--hover"), line: get("--line"), paper: get("--paper"),
    font: style.fontFamily,
    series: Array.from({ length: 7 }, (_, i) => get("--series-" + (i + 1))),
  };
}
// The engine needs resolved colours, so mix hex values here. Keep the weights
// equal to the calendar legend in chart.css.
function mix(colour: string, paper: string, weight: number) {
  const parse = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = parse(colour), b = parse(paper);
  return "#" + a.map((v, i) =>
    Math.round(v * weight + b[i] * (1 - weight)).toString(16).padStart(2, "0")).join("");
}
const dayWeights = [0, 0.25, 0.45, 0.7, 1];
const height = { history: 340, projection: 320, movement: 320, flow: 380, composition: 340, calendar: 176 };
// These lose their meaning when squeezed. Scroll them instead.
const wide = new Set<ChartSpec["kind"]>(["flow", "calendar"]);

function card({ title, lines }: Pick<Reading, "title" | "lines">) {
  // Text nodes keep consumer labels out of the engine's HTML parser.
  const root = document.createElement("div");
  root.className = "m-echart-reading";
  const add = (tag: string, text: string, parent: HTMLElement = root) => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
  };
  add("strong", title);
  for (const [name, value] of lines) {
    const row = document.createElement("div");
    add("span", name, row);
    add("b", value, row);
    root.append(row);
  }
  return root;
}

type Draw = {
  t: Tokens; narrow: boolean; readings: Reading[]; root?: string; selected?: string;
  amount: (v: number) => string; axis: (v: number) => string; selectable: boolean;
  /** The latest reading for a part, which changes as blocks open. */
  part: (id: string) => Reading | undefined;
  motion: { animation: boolean; animationDurationUpdate: number };
};
function draw(spec: ChartSpec, d: Draw): EChartsCoreOption {
  const { t, axis } = d;
  const text = { color: t.muted, fontSize: 12, fontFamily: t.font };
  const tooltip = {
    confine: true, transitionDuration: 0, hideDelay: 0, className: "m-echart-tip",
    backgroundColor: "#111", borderWidth: 0, padding: [6, 10],
    textStyle: { color: "#fff", fontSize: 13, fontFamily: t.font },
  };
  const values = {
    type: "value", axisLabel: { ...text, formatter: axis },
    splitLine: { lineStyle: { color: t.line } },
  };
  const time = {
    type: "time", axisLine: { lineStyle: { color: t.line } }, axisTick: { show: false },
    splitNumber: d.narrow ? 3 : 8,
    axisLabel: { ...text, hideOverlap: true, formatter: { year: "{yyyy}", month: "{MMM}", day: "{d} {MMM}" } }, splitLine: { show: false },
  };
  const grid = { left: 4, right: 12, top: 26, bottom: 4, containLabel: true };
  const colour = (series: number | undefined, fallback: number) =>
    t.series[((series ?? fallback) - 1) % 7];
  const byIndex = (i: number) => card(d.readings[i]);
  const pointer = {
    trigger: "axis",
    axisPointer: { type: "line", lineStyle: { color: t.muted, type: "solid" }, label: { show: false } },
    formatter: (p: { dataIndex: number }[]) => (p.length ? byIndex(p[0].dataIndex) : ""),
  };
  switch (spec.kind) {
    case "history":
      return {
        tooltip: { ...tooltip, ...pointer },
        grid: { ...grid, bottom: spec.zoom ? 44 : 4 },
        xAxis: time, yAxis: values,
        dataZoom: spec.zoom ? [{
          type: "slider", height: 26, bottom: 4, left: 8, right: 14, showDetail: false,
          brushSelect: false, borderColor: t.line, backgroundColor: "transparent",
          fillerColor: mix(t.series[0], t.paper, 0.14),
          dataBackground: { lineStyle: { color: t.muted }, areaStyle: { color: t.line } },
          selectedDataBackground: { lineStyle: { color: t.series[0] }, areaStyle: { color: t.series[0], opacity: 0.2 } },
          handleStyle: { color: t.paper, borderColor: t.muted }, handleSize: "120%",
          moveHandleSize: 0,
        }] : [],
        series: spec.series.map((s, i) => ({
          id: s.id, name: s.label, type: "line", stack: "total", symbol: "circle", symbolSize: 6,
          showSymbol: false, color: colour(s.series, i + 1),
          lineStyle: { width: 1.5 }, areaStyle: { opacity: 0.32 },
          emphasis: { disabled: true },
          data: spec.dates.map((date, j) => [date, s.values[j]]),
          markLine: i === 0 && spec.events?.length ? {
            silent: true, symbol: "none", animation: false,
            lineStyle: { color: t.muted, type: [4, 4], width: 1 },
            label: { color: t.ink, fontSize: 12, fontWeight: 600, fontFamily: t.font, distance: 6 },
            data: spec.events.map((e, n) => ({ xAxis: e.date, label: { formatter: String(n + 1) } })),
          } : undefined,
        })),
      };
    case "projection": {
      const line = (id: string, data: readonly (number | null)[], more: object) => ({
        id, type: "line", showSymbol: false, symbol: "circle", symbolSize: 6, color: t.series[0],
        emphasis: { disabled: true }, data: spec.dates.map((date, i) => [date, data[i] ?? null]), ...more,
      });
      // Label the supplied dates. The engine's own ticks fall between them.
      const every = Math.ceil(spec.dates.length / (d.narrow ? 5 : 9));
      const labelled = spec.dates.filter((_, i) => i % every === 0).map((date) => Date.parse(date));
      const none = { lineStyle: { opacity: 0 }, symbol: "none" };
      return {
        tooltip: { ...tooltip, ...pointer }, grid, xAxis: { ...time, axisLabel: { ...text, hideOverlap: true, customValues: labelled, formatter: "{yyyy}" } }, yAxis: values,
        series: [
          line("low", spec.low, { ...none, stack: "range" }),
          line("range", spec.high.map((h, i) => known(h) && known(spec.low[i]) ? h - spec.low[i]! : null),
            { ...none, stack: "range", areaStyle: { opacity: 0.16 } }),
          line("actual", spec.actual, { lineStyle: { width: 2.5 } }),
          line("middle", spec.middle, {
            lineStyle: { width: 2, type: [6, 4] },
            markLine: spec.target && {
              silent: true, symbol: "none", animation: false,
              lineStyle: { color: t.muted, type: "solid", width: 1 },
              label: {
                position: "insideStartTop", formatter: spec.target.label + " · " + axis(spec.target.value),
                color: t.ink, fontSize: 12, fontFamily: t.font,
              },
              data: [{ yAxis: spec.target.value }],
            },
          }),
        ],
      };
    }
    case "movement": {
      const steps = movements(spec.steps);
      const across = d.narrow;
      const round = movementScale(spec.steps);
      const names = {
        type: "category", data: steps.map((s) => s.step.label), inverse: across,
        axisLine: { show: !across, lineStyle: { color: t.line } }, axisTick: { show: false },
        axisLabel: { ...text, interval: 0, width: across ? 88 : 104, overflow: "break" },
      };
      const scale = {
        ...values, min: round.min, max: round.max, interval: round.interval * (across ? 2 : 1),
      };
      return {
        tooltip: { ...tooltip, trigger: "item", formatter: (p: { dataIndex: number }) => byIndex(p.dataIndex) },
        grid: across ? { ...grid, right: 56 } : grid, xAxis: across ? scale : names, yAxis: across ? names : scale,
        series: [{
          id: "steps", type: "custom",
          dimensions: ["step", "start", "end"],
          encode: across ? { y: 0, x: [1, 2] } : { x: 0, y: [1, 2] },
          clip: false,
          data: steps.map(({ fixed, start, end }, i) => [i, fixed ? round.min : start ?? round.min, end ?? start ?? round.min]),
          renderItem: (_: unknown, api: {
            value: (i: number) => number; coord: (v: number[]) => number[]; size: (v: number[]) => number[];
          }) => {
            const i = api.value(0);
            const { step, fixed, start, end } = steps[i];
            const unknown = start === null || end === null;
            const at = (v: number) => api.coord(across ? [v, i] : [i, v]);
            const a = at(api.value(1)), b = at(api.value(2));
            const band = across ? api.size([0, 1])[1] : api.size([1, 0])[0];
            const thick = Math.min(across ? 26 : 64, band * 0.6);
            const shape = across
              ? { x: Math.min(a[0], b[0]), y: a[1] - thick / 2, width: Math.max(2, Math.abs(b[0] - a[0])), height: thick }
              : { x: a[0] - thick / 2, y: Math.min(a[1], b[1]), width: thick, height: Math.max(2, Math.abs(b[1] - a[1])) };
            const down = !unknown && end < start;
            const fill = step.kind === "gap" || unknown ? t.muted
              : fixed ? t.series[1] : t.series[down ? 4 : 0];
            const faint = step.kind === "gap" || step.provisional || unknown;
            const next = i + 1 < steps.length && !unknown && steps[i + 1].start !== null
              ? at(end) : undefined;
            return {
              type: "group",
              children: [
                ...(next ? [{
                  type: "line", silent: true,
                  shape: across
                    ? { x1: next[0], x2: next[0], y1: next[1] + thick / 2, y2: next[1] + band - thick / 2 }
                    : { x1: next[0] + thick / 2, x2: next[0] + band - thick / 2, y1: next[1], y2: next[1] },
                  style: { stroke: t.muted, lineDash: [3, 3], lineWidth: 1 },
                }] : []),
                {
                  type: "rect", shape: { ...shape, r: 3 }, transition: ["shape"],
                  style: { fill, opacity: faint ? 0.35 : 0.88, stroke: fill, lineDash: faint ? [4, 3] : undefined, lineWidth: 1 },
                  textConfig: { position: across ? "right" : "top", distance: 6 },
                  textContent: {
                    type: "text",
                    style: {
                      text: unknown ? "Unknown" : (!fixed && step.value! > 0 ? "+" : "") + axis(step.value!),
                      fill: t.ink, fontSize: 12, fontWeight: 500, fontFamily: t.font,
                    },
                  },
                },
              ],
            };
          },
        }],
      };
    }
    case "flow": {
      const last = Math.max(...spec.nodes.map((n) => n.column));
      const node = new Map(spec.nodes.map((n) => [n.id, n]));
      return {
        tooltip: {
          ...tooltip, trigger: "item",
          formatter: (p: { dataType: string; dataIndex: number }) => {
            if (p.dataType === "node") return byIndex(p.dataIndex);
            const link = spec.links[p.dataIndex];
            return card({
              title: node.get(link.source)?.label + " → " + node.get(link.target)?.label,
              lines: [["Amount", d.amount(link.value)]],
            });
          },
        },
        series: [{
          id: "flow", type: "sankey", left: 4, right: 168, top: 28, bottom: 8,
          nodeWidth: 12, nodeGap: 20, draggable: false, layoutIterations: 0,
          emphasis: { focus: "trajectory" }, blur: { itemStyle: { opacity: 0.35 }, lineStyle: { opacity: 0.1 } },
          label: {
            color: t.ink, fontSize: 12, fontWeight: 500, fontFamily: t.font,
            formatter: (p: { data: { id: string } }) => {
              const n = node.get(p.data.id)!;
              return n.label + "  {sub|" + axis(n.value) + "}";
            },
            rich: { sub: { color: t.muted, fontSize: 12, fontFamily: t.font } },
          },
          data: spec.nodes.map((n) => ({
            id: n.id, name: n.id, value: n.value, depth: n.column,
            cursor: d.selectable && n.selectable !== false ? "pointer" : "default",
            itemStyle: {
              color: colour(n.series, 2), borderWidth: d.selected === n.id ? 3 : 0, borderColor: t.ink,
            },
            // The outer columns have room beside them and the middle has room above.
            label: { position: n.column > 0 && n.column < last ? "top" : "right" },
          })),
          links: spec.links.map((l) => ({
            source: l.source, target: l.target, value: Math.max(0, l.value),
            lineStyle: {
              color: colour(node.get(l.target)?.series ?? node.get(l.source)?.series, 2),
              opacity: d.selected === undefined ? 0.32 : d.selected === l.target ? 0.62 : 0.14,
              curveness: 0.5,
            },
          })),
        }],
      };
    }
    case "composition": {
      const build = (part: ChartPart, series: number, order: number, depth: number): object | null => {
        const value = partValue(part);
        if (!(value > 0)) return null;
        const own = part.series ?? series;
        const base = t.series[(own - 1) % 7];
        return {
          id: part.id, name: part.label, value,
          itemStyle: {
            color: mix(base, t.paper, Math.max(0.16, (depth ? 0.42 : 0.3) - order * 0.07)),
            borderColor: t.paper, borderWidth: 0, gapWidth: 3, borderRadius: 4,
          },
          children: part.children?.map((c, i) => build(c, own, i, depth + 1)).filter(Boolean),
        };
      };
      return {
        tooltip: {
          ...tooltip, trigger: "item",
          formatter: (p: { data?: { id: string } }) => {
            const reading = p.data && d.part(p.data.id);
            return reading ? card(reading) : "";
          },
        },
        series: [{
          // This series ignores the chart-wide animation settings.
          ...d.motion, animationEasing: "cubicInOut",
          id: "parts", type: "treemap", left: 0, right: 0, top: 0, bottom: 0,
          leafDepth: 1, nodeClick: false, roam: false, breadcrumb: { show: false }, drillDownIcon: "",
          visibleMin: 1, itemStyle: { gapWidth: 3, borderWidth: 0, borderColor: t.paper },
          upperLabel: { show: false },
          label: {
            position: d.narrow ? [8, 8] : [12, 12], color: t.ink, fontSize: d.narrow ? 12 : 14, fontWeight: 600, fontFamily: t.font,
            overflow: "truncate",
            formatter: (p: { name: string; value: number }) => p.name + "\n{sub|" + axis(p.value) + "}",
            rich: { sub: { color: t.ink, fontSize: d.narrow ? 12 : 13, fontFamily: t.font, lineHeight: d.narrow ? 18 : 22 } },
          },
          emphasis: { itemStyle: { borderColor: t.ink }, label: { color: t.ink } },
          data: [{ id: rootId, name: "", children: spec.items.map((p, i) => build(p, i + 1, 0, 0)).filter(Boolean) }],
        }],
      };
    }
    case "calendar": {
      const { level } = calendarLevels(spec.days);
      const base = t.series[((spec.series ?? 1) - 1) % 7];
      return {
        tooltip: { ...tooltip, trigger: "item", formatter: (p: { dataIndex: number }) => byIndex(p.dataIndex) },
        calendar: {
          range: String(spec.year), left: 34, right: 4, top: 24, bottom: 4, cellSize: ["auto", "auto"],
          splitLine: { show: false }, yearLabel: { show: false },
          itemStyle: { color: "transparent", borderWidth: 0 },
          dayLabel: { ...text, firstDay: 1, nameMap: ["", "Mon", "", "Wed", "", "Fri", ""], margin: 8 },
          monthLabel: { ...text, nameMap: "EN", align: "left" },
        },
        series: [{
          id: "days", type: "heatmap", coordinateSystem: "calendar",
          data: spec.days.map((x) => ({
            // The engine drops empty cells, so a missing day keeps a number
            // here and says "No record" in every reading.
            value: [x.date, x.value ?? 0],
            itemStyle: known(x.value)
              ? { color: level(x.value) ? mix(base, t.paper, dayWeights[level(x.value)]) : t.hover, borderColor: t.paper, borderWidth: 2, borderRadius: 4 }
              : { color: t.paper },
          })),
          emphasis: { itemStyle: { borderColor: t.ink, borderWidth: 1.5 } },
        }, {
          // Neighbouring days cover a missing day's outline, so draw it last.
          id: "missing", type: "heatmap", coordinateSystem: "calendar", silent: true, animation: false,
          itemStyle: { color: t.paper, borderColor: t.muted, borderType: "dashed", borderWidth: 1, borderRadius: 4 },
          data: spec.days.filter((x) => !known(x.value)).map((x) => [x.date, 0]),
        }],
      };
    }
  }
}
const rootId = "__all";
const opening = 420;

function Plot({ spec, label, size, amount, axis, selected, onSelect, root, setRoot }: {
  spec: ChartSpec; label: string; size: number; amount: (v: number) => string; axis: (v: number) => string;
  selected?: string; onSelect?: (id: string) => void; root?: string; setRoot: (id: string | undefined) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType>(undefined);
  const release = useRef<(() => void) | undefined>(undefined);
  const [tokens, setTokens] = useState<Tokens>();
  const [narrow, setNarrow] = useState(false);
  const [index, setIndex] = useState(0);
  // Compare by content so a parent render never restarts the drawing.
  const content = JSON.stringify(spec);
  const { readings } = useMemo(() => describe(spec, amount, root),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [content, root]);
  const current = Math.min(index, readings.length - 1);

  function choose(id: string | undefined) {
    if (id === undefined) return;
    if (spec.kind === "composition") {
      if (findPart(spec.items, id)?.at(-1)?.children?.length) open(id);
    } else if (spec.kind === "flow") {
      if (spec.nodes.find((n) => n.id === id)?.selectable !== false) onSelect?.(id);
    } else onSelect?.(id);
  }
  function open(id: string | undefined) {
    hide();
    setIndex(0);
    setRoot(id);
  }
  const clicked = useRef<(id: string | undefined, i: number) => void>(undefined);
  const latest = useRef(readings);
  const drawn = useRef<unknown[]>([]);
  useLayoutEffect(() => {
    latest.current = readings;
    clicked.current = (id, i) => choose(spec.kind === "composition" ? id : readings[i]?.id);
  });

  function hide() {
    release.current?.();
    release.current = undefined;
    chart.current?.dispatchAction({ type: "hideTip" });
    chart.current?.dispatchAction({ type: "downplay" });
  }
  // Keep the keyboard's date inside a zoomed window. A factor widens or
  // narrows the window around that date.
  function reveal(i: number, factor = 1) {
    if (spec.kind !== "history" || !spec.zoom) return;
    const zoom = (chart.current?.getOption() as {
      dataZoom?: { start: number; end: number }[];
    } | undefined)?.dataZoom?.[0];
    if (!zoom) return;
    // Work in percentages of the whole period, as the engine's handles do.
    const first = Date.parse(spec.dates[0]), last = Date.parse(spec.dates.at(-1)!);
    const at = (100 * (Date.parse(spec.dates[i]) - first)) / (last - first || 1);
    if (factor === 1 && at >= zoom.start && at <= zoom.end) return;
    const width = Math.min(100, Math.max((zoom.end - zoom.start) * factor, 10));
    const from = factor !== 1 ? at - width / 2 : at < zoom.start ? at : at - width;
    const start = Math.max(0, Math.min(100 - width, from));
    chart.current?.dispatchAction({ type: "dataZoom", dataZoomIndex: 0, start, end: start + width });
  }
  function read(i: number) {
    const reading = readings[i];
    const engine = chart.current;
    if (!reading || !engine) return;
    engine.dispatchAction({ type: "downplay" });
    reveal(i);
    const place = reading.dataIndex >= 0
      ? { seriesIndex: reading.seriesIndex, dataIndex: reading.dataIndex }
      : { seriesIndex: reading.seriesIndex, name: reading.title };
    engine.dispatchAction({ type: "highlight", ...place });
    engine.dispatchAction({ type: "showTip", ...place });
  }

  useLayoutEffect(() => {
    const el = host.current!;
    prepare();
    const engine = init(el, null, { renderer: "svg" });
    chart.current = engine;
    const refresh = () => setTokens((old) => {
      const next = readTokens(el);
      return JSON.stringify(old) === JSON.stringify(next) ? old : next;
    });
    refresh();
    engine.on("click", (p) => {
      if (p.dataType !== "edge")
        clicked.current?.((p.data as { id?: string } | undefined)?.id, p.dataIndex);
    });
    // Only one chart reading shows at a time across the page.
    engine.on("showTip", () => {
      release.current ??= claimReading(() => {
        release.current = undefined;
        engine.dispatchAction({ type: "hideTip" });
      });
    });
    engine.on("hideTip", () => {
      release.current?.();
      release.current = undefined;
    });
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      engine.resize();
      setNarrow(el.clientWidth < 560);
    });
    resize.observe(el);
    const theme = new MutationObserver(refresh);
    for (let frame = el.closest(".frame"); frame; frame = frame.parentElement?.closest(".frame") ?? null)
      theme.observe(frame, { attributes: true, attributeFilter: ["data-dark", "style", "class", "data-base", "data-font"] });
    return () => {
      release.current?.();
      release.current = undefined;
      resize.disconnect();
      theme.disconnect();
      engine.dispose();
      chart.current = undefined;
    };
  }, []);
  useLayoutEffect(() => {
    const engine = chart.current;
    if (!engine || !tokens) return;
    const quiet = !!still(host.current!);
    const inputs = [engine, content, tokens, narrow];
    const parts = spec.kind === "composition";
    // Opening a block only moves the view, so the engine can animate it.
    const redraw = !parts || inputs.some((value, i) => value !== drawn.current[i]);
    drawn.current = inputs;
    if (parts && redraw) engine.clear();
    if (redraw) engine.setOption({
      animation: !quiet, animationDuration: 500, animationDurationUpdate: 350,
      animationEasing: "cubicOut", animationEasingUpdate: "cubicInOut",
      textStyle: { fontFamily: tokens.font },
      ...draw(spec, { t: tokens, narrow, readings, root, selected, amount, axis, selectable: !!onSelect,
        part: (id) => latest.current.find((r) => r.id === id),
        motion: { animation: !quiet, animationDurationUpdate: opening },
      }),
    }, spec.kind === "movement" ? { notMerge: true } : { replaceMerge: ["series"] });
    if (parts) {
      // The engine draws nothing when a move skips a level, so a fresh drawing
      // steps down to the open block one level at a time.
      const trail = [rootId, ...(findPart(spec.items, root) ?? []).map((part) => part.id)];
      for (const targetNodeId of redraw ? trail : trail.slice(-1))
        engine.dispatchAction({ type: "treemapRootToNode", seriesIndex: 0, targetNodeId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, tokens, narrow, root, selected, readings]);

  function onKeyDown(event: KeyboardEvent) {
    const week = spec.kind === "calendar" ? 7 : 1;
    const steps: Record<string, number> = {
      ArrowRight: current + week, ArrowLeft: current - week,
      ArrowDown: current + 1, ArrowUp: current - 1,
      Home: 0, End: readings.length - 1,
      PageDown: current + 10, PageUp: current - 10,
    };
    if (event.key in steps) {
      const next = Math.max(0, Math.min(readings.length - 1, steps[event.key]));
      setIndex(next);
      read(next);
    } else if (spec.kind === "history" && spec.zoom && ["+", "=", "-"].includes(event.key)) {
      reveal(current, event.key === "-" ? 2 : 0.5);
      read(current);
    } else if (event.key === "Enter" || event.key === " ") choose(readings[current]?.id);
    else if (event.key === "Backspace" && root !== undefined && spec.kind === "composition")
      open(findPart(spec.items, root)?.at(-2)?.id);
    else if (event.key === "Escape" && release.current) {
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
        data-wide={wide.has(spec.kind) || undefined}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, readings.length - 1)}
        aria-valuenow={Math.max(0, current)}
        aria-valuetext={reading
          ? [reading.title, ...reading.lines.map(([name, value]) => name + " " + value)].join(", ")
          : "No values"}
        onKeyDown={onKeyDown}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && read(current)}
        onBlur={hide}
      >
        <div ref={host} aria-hidden="true" style={{ height: size }} />
      </div>
    </div>
  );
}

const views = {
  history: "line", projection: "line", movement: "waterfall", flow: "sankey",
  composition: "treemap", calendar: "calendar",
} as const;

/** One chart for six questions, drawn by Apache ECharts. */
export function Chart({
  label, concealed: concealedProp, height: size, formatVal = String, formatAxis = formatVal,
  selected, onSelect, ...spec
}: ChartProps) {
  const concealed = useConcealed(concealedProp);
  const [table, toggle] = useState(false);
  const [chosen, setRoot] = useState<string>();
  const h = size ?? height[spec.kind];
  // Nothing about the figures reaches the page while they are hidden: no
  // engine, scale, legend, event or table exists to inspect.
  if (concealed)
    return (
      <div className="m-echart" data-kind={spec.kind}>
        <div className="m-echart-hidden" role="img" aria-label={label + ". Values are concealed."} style={{ height: h }}>
          Values are concealed.
        </div>
      </div>
    );
  const path = spec.kind === "composition" ? findPart(spec.items, chosen) ?? [] : [];
  const root = path.at(-1)?.id;
  const data = table && describe(spec, formatVal, root);
  const omitted = spec.kind === "composition"
    ? (path.at(-1)?.children ?? spec.items).filter((p) => !(partValue(p) > 0)).length : 0;
  const empty = spec.kind === "movement" ? !spec.steps.length
    : spec.kind === "flow" ? !spec.links.length
    : spec.kind === "composition" ? !spec.items.length
    : spec.kind === "calendar" ? !spec.days.length : !spec.dates.length;
  if (empty) return <p className="m-flow-empty">No values to show.</p>;
  const { cuts } = spec.kind === "calendar" ? calendarLevels(spec.days) : { cuts: [] };
  return (
    <div className="m-echart" data-kind={spec.kind}>
      <ChartActions>
        <ChartViewToggle chart={views[spec.kind]} table={table} onToggle={() => toggle(!table)} />
      </ChartActions>
      {spec.kind === "composition" && (
        <BreadcrumbTrail
          label={label + " level"}
          items={[{ label: "All", onSelect: () => setRoot(undefined) },
            ...path.map((p) => ({ label: p.label, onSelect: () => setRoot(p.id) }))]}
        />
      )}
      {data ? (
        <div className="m-echart-table" tabIndex={0} role="group" aria-label={label + " table"}>
          <Table aria-label={label}>
            <TableHeader>
              <TableRow>{data.headers.map((h) => <TableHead key={h} scope="col">{h}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((row, i) => (
                <TableRow key={i}>
                  <TableHead scope="row">{row[0]}</TableHead>
                  {row.slice(1).map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Plot
          spec={spec} label={label} size={h} amount={formatVal} axis={formatAxis}
          selected={selected} onSelect={onSelect} root={root} setRoot={setRoot}
        />
      )}
      {spec.kind === "history" && (
        <ul className="m-legend m-echart-legend" aria-label="Legend">
          {spec.series.map((s, i) => (
            <li key={s.id}><i data-series={s.series ?? i + 1} />{s.label}</li>
          ))}
        </ul>
      )}
      {spec.kind === "history" && !!spec.events?.length && (
        <ol className="m-echart-events" aria-label="Events">
          {spec.events.map((e) => <li key={e.date + e.label}>{e.label} <span>{day(e.date)}</span></li>)}
        </ol>
      )}
      {spec.kind === "projection" && (
        <ul className="m-legend m-echart-legend" aria-label="Legend">
          <li><i data-line="solid" />Recorded</li>
          <li><i data-line="dashed" />Middle case</li>
          <li><i data-line="range" />Low to high</li>
        </ul>
      )}
      {spec.kind === "calendar" && (
        <ul className="m-legend m-echart-legend" aria-label="Legend" data-colour={spec.series ?? 1}>
          <li><i data-level="none" />No record</li>
          <li><i data-level="0" />Zero</li>
          {[...new Set(cuts)].length === 3 && <>
            <li><i data-level="1" />Up to {formatAxis(cuts[0])}</li>
            <li><i data-level="2" />Up to {formatAxis(cuts[1])}</li>
            <li><i data-level="3" />Up to {formatAxis(cuts[2])}</li>
            <li><i data-level="4" />More</li>
          </>}
        </ul>
      )}
      {spec.kind === "movement" && !table && movementScale(spec.steps).raised && (
        <p className="m-echart-note">
          The scale starts at {formatAxis(movementScale(spec.steps).min)} so the changes are easier to see. Compare the totals by their labels.
        </p>
      )}
      {!!omitted && (
        <p className="m-echart-note">
          {omitted === 1 ? "One part has" : omitted + " parts have"} no positive amount and cannot be drawn. See the table.
        </p>
      )}
    </div>
  );
}
