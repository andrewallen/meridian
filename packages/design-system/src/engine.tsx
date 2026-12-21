import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from "react";
import { init, use as register, type EChartsCoreOption, type EChartsType } from "echarts/core";
import { GridComponent, MarkLineComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
export type Drawing<T> = {
  option: EChartsCoreOption;
  /** Read where the marks landed, for the layer above. */
  measure: (engine: EChartsType) => T;
};
type Extension = Parameters<typeof register>[0];

/**
 * Apache ECharts draws and lays out. Meridian keeps a layer above it for
 * pointers, focus and record previews, so those elements survive every redraw.
 * The SVG renderer passes CSS variables through, so themes need no redraw.
 * Each chart names the parts it uses and an application bundles only those.
 */
export function EnginePlot<T>({ parts, draw, signature, className, style, children }: {
  parts: readonly Extension[];
  draw: (size: Size) => Drawing<T>;
  /** Anything the option's functions depend on. */
  signature?: unknown;
  className?: string;
  style?: CSSProperties;
  children?: (marks: T, size: Size) => ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType>(undefined);
  const drawn = useRef("");
  const [size, resize] = useState<Size>();
  const [marks, place] = useState<{ value: T; key: string }>();

  useLayoutEffect(() => {
    const el = host.current!;
    const update = () => {
      const width = el.clientWidth, height = el.clientHeight;
      // A hidden view has no size. Draw when it returns.
      if (width && height)
        resize((old) => old?.width === width && old.height === height ? old : { width, height });
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => {
      observer.disconnect();
      chart.current?.dispose();
      chart.current = undefined;
      drawn.current = "";
    };
  }, []);
  useLayoutEffect(() => {
    if (!size) return;
    const { option, measure } = draw(size);
    // Compare by content, so a parent render never repeats the drawing.
    const key = JSON.stringify([size, option, signature]);
    if (chart.current && key === drawn.current) return;
    drawn.current = key;
    if (!chart.current) {
      register([GridComponent, MarkLineComponent, SVGRenderer, ...parts.flat()]);
      chart.current = init(host.current, null, { renderer: "svg", ...size });
    } else chart.current.resize(size);
    chart.current.setOption({ animation: false, ...option }, { notMerge: true });
    const value = measure(chart.current);
    const found = JSON.stringify(value);
    place((old) => old?.key === found ? old : { value, key: found });
  }, [size, draw, signature, parts]);
  return (
    <div className={["m-engine", className].filter(Boolean).join(" ")}
      style={{ position: "relative", height: "100%", ...style }}>
      {/* The layer above owns every event, so the engine never sees a pointer. */}
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
      {marks && size && children?.(marks.value, size)}
    </div>
  );
}

/** Drawing space for the layer above, in the engine's own pixels. */
export function EngineMarks({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      {children}
    </svg>
  );
}
/** The pixel for a pair of axis values. A category counts from zero. */
export const enginePoint = (engine: EChartsType, x: number, y: number): [number, number] => {
  const [left, top] = engine.convertToPixel({ gridIndex: 0 }, [x, y]);
  return [left, top];
};

const text = { fontSize: 12, fontFamily: "inherit", color: "var(--muted)" };
/** Keep the plot where the caller put it, so the layer above can rely on it. */
export const engineBox = (left: number, right: number, top: number, bottom: number) => ({
  left, right, top, bottom, outerBoundsMode: "none", containLabel: false,
});
export const engineAxis = (labels: boolean, grid: boolean) => ({
  axisLine: { show: false, onZero: false }, axisTick: { show: false },
  axisLabel: { ...text, show: labels, hideOverlap: true },
  splitLine: { show: grid, lineStyle: { color: "var(--line)", type: [3, 3] } },
});
type Guide = { xAxis?: number; yAxis?: number; color?: string; dash?: number[]; opacity?: number };
/** Straight guides. The scale grows to hold the points in `reach`. */
export function engineGuides(lines: (Guide | false | undefined)[], reach: [number, number][] = []) {
  return {
    id: "guides", type: "line", data: reach, symbol: "none", lineStyle: { opacity: 0 },
    markLine: {
      silent: true, symbol: "none", label: { show: false },
      data: lines.filter((line) => !!line).map(({ color = "var(--muted)", dash, opacity = 1, ...at }) => ({
        ...at, lineStyle: { color, type: dash ?? "solid", width: 1, opacity },
      })),
    },
  };
}
export function engineLine({ color = "var(--series-1)", width = 2, dots, fill, smooth }: {
  color?: string; width?: number;
  dots?: { size: number; ring?: number };
  /** Wash the area below, strongest at the top. */
  fill?: boolean;
  smooth?: boolean;
}) {
  const stop = (offset: number, weight: number) => ({
    offset, color: `color-mix(in srgb, ${color} ${weight}%, transparent)`,
  });
  return {
    type: "line", connectNulls: false, smooth, smoothMonotone: "x",
    lineStyle: { color, width },
    showSymbol: !!dots, showAllSymbol: true, symbol: "circle", symbolSize: dots?.size,
    itemStyle: dots?.ring
      ? { color: "var(--paper)", borderColor: color, borderWidth: dots.ring } : { color },
    areaStyle: fill ? {
      origin: "start", opacity: 1,
      color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [stop(0.05, 22), stop(0.95, 1)] },
    } : undefined,
  };
}

/**
 * Where a flow's nodes and links landed. The engine has no public call for
 * this, so its version is pinned and the exploration test covers both shapes.
 */
export function engineFlow(engine: EChartsType) {
  type Place = { x: number; y: number; dx: number; dy: number };
  type Item<T> = { getLayout: () => T };
  const series = (engine as unknown as {
    getModel: () => {
      getSeriesByIndex: (i: number) => {
        layoutInfo: { x: number; y: number };
        getGraph: () => {
          nodes: Item<Place>[];
          edges: (Item<{ sy: number; ty: number; dy: number }> & { node1: Item<Place>; node2: Item<Place> })[];
        };
      };
    };
  }).getModel().getSeriesByIndex(0);
  const { x: left, y: top } = series.layoutInfo, graph = series.getGraph();
  return {
    nodes: graph.nodes.map((node): Box => {
      const { x, y, dx, dy } = node.getLayout();
      return { x: left + x, y: top + y, width: dx, height: dy };
    }),
    links: graph.edges.map((edge) => {
      const a = edge.node1.getLayout(), b = edge.node2.getLayout(), { sy, ty, dy } = edge.getLayout();
      const x1 = left + a.x + a.dx, x2 = left + b.x, y1 = top + a.y + sy, y2 = top + b.y + ty, mid = (x1 + x2) / 2;
      const size = Math.max(1, dy);
      return {
        size,
        path: `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2} V${y2 + size} C${mid},${y2 + size} ${mid},${y1 + size} ${x1},${y1 + size} Z`,
      };
    }),
  };
}
