import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { mountEChartHost } from "./echart-host";
import { use as register, type EChartsCoreOption, type EChartsType } from "echarts/core";
import { GridComponent, MarkLineComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
type Drawing<T> = {
  option: EChartsCoreOption;
  /** Read where the marks landed, for the layer above. */
  measure?: (engine: EChartsType) => T;
};
type Extension = Parameters<typeof register>[0];

/**
 * Apache ECharts draws and lays out. Meridian keeps a layer above it for
 * pointers, focus and record previews, so those elements survive every redraw.
 * The SVG renderer passes CSS variables through, so themes need no redraw.
 * Each chart names the parts it uses and an application bundles only those.
 */
export function EnginePlot<T>({ parts, draw, signature, className, style, children, onItem }: {
  onItem?: (event: { index: number; dataType?: string; x?: number; y?: number }) => void;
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
  const [font, setFont] = useState<string>();
  const [marks, place] = useState<{ value: T; key: string }>();

  const release = useRef<(() => void) | undefined>(undefined);
  const item = useRef(onItem);
  useLayoutEffect(() => { item.current = onItem; });
  useLayoutEffect(() => {
    const el = host.current!;
    register([GridComponent, MarkLineComponent, SVGRenderer, ...parts.flat()]);
    const { engine, cleanup } = mountEChartHost(el, {
      onSize: resize, releaseRef: release,
      onTokens: tokens => setFont(tokens.font),
      onClick: ({ dataIndex, dataType, x, y }) => {
        if (typeof dataIndex === "number") item.current?.({ index: dataIndex, dataType, x, y });
      },
    });
    chart.current = engine;
    if (el.clientWidth && el.clientHeight)
      resize({ width: el.clientWidth, height: el.clientHeight });
    return () => {
      cleanup();
      chart.current = undefined;
      drawn.current = "";
    };
  }, [parts]);
  useLayoutEffect(() => {
    if (!size || !chart.current || !font) return;
    const { option, measure } = draw(size);
    // Compare by content, so a parent render never repeats the drawing.
    // Canvas measures labels before SVG draws them. CSS "inherit" is not a
    // canvas font and can leave the previous chart's metrics in use.
    const key = JSON.stringify([size, option, signature, font]);
    if (key === drawn.current) return;
    drawn.current = key;
    chart.current.setOption({ animation: false, textStyle: { fontFamily: font }, ...option }, { notMerge: true });
    if (!measure) return;
    const value = measure(chart.current);
    const found = JSON.stringify(value);
    place((old) => old?.key === found ? old : { value, key: found });
  }, [size, draw, signature, parts, font]);
  return (
    <div className={["m-engine", className].filter(Boolean).join(" ")}
      style={{ position: "relative", height: "100%", ...style }}>
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: onItem ? "auto" : "none" }} />
      {marks && size && children?.(marks.value, size)}
    </div>
  );
}

/** The pixel for a pair of axis values. A category counts from zero. */
export const enginePoint = (engine: EChartsType, x: number, y: number): [number, number] => {
  const [left, top] = engine.convertToPixel({ gridIndex: 0 }, [x, y]);
  return [left, top];
};

const text = { fontSize: 12, color: "var(--muted)" };
/** Keep the plot where the caller put it, so the layer above can rely on it. */
export const engineBox = (left: number, right: number, top: number, bottom: number) => ({
  left, right, top, bottom, outerBoundsMode: "none", containLabel: false,
});
export const engineAxis = (labels: boolean, grid: boolean) => ({
  axisLine: { show: false, onZero: false }, axisTick: { show: false },
  axisLabel: { ...text, show: labels, hideOverlap: true },
  splitLine: { show: grid, lineStyle: { color: "var(--line)", type: [3, 3] } },
});
type Guide = { xAxis?: number; yAxis?: number; color?: string; dash?: number[]; opacity?: number; width?: number; label?: object };
/** Straight guides. The scale grows to hold the points in `reach`. */
export function engineGuides(lines: (Guide | false | undefined)[], reach: [number, number][] = []) {
  return {
    id: "guides", type: "line", data: reach, symbol: "none", lineStyle: { opacity: 0 },
    markLine: {
      silent: true, symbol: "none", label: { show: false },
      data: lines.filter((line) => !!line).map(({ color = "var(--muted)", dash, opacity = 1, width = 1, ...at }) => ({
        ...at, lineStyle: { color, type: dash ?? "solid", width, opacity },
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
