import { init, type EChartsType } from "echarts/core";
import { claimReading } from "./primitives";

export interface EChartTokens {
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
  motion: string;
  series: string[];
}

export function readEChartTokens(el: HTMLElement): EChartTokens {
  const style = getComputedStyle(el);
  const get = (name: string) => style.getPropertyValue(name).trim();
  const frame = el.closest(".frame");
  return {
    ink: get("--ink"),
    muted: get("--muted"),
    hover: get("--hover"),
    line: get("--line"),
    paper: get("--paper"),
    base: get("--base"),
    accent: get("--accent"),
    ok: get("--ok"),
    amber: get("--amber"),
    red: get("--red"),
    info: get("--m-info"),
    font: style.fontFamily,
    dark: frame?.getAttribute("data-dark") === "true",
    motion: frame?.getAttribute("data-motion") ?? "",
    series: Array.from({ length: 7 }, (_, i) => get("--series-" + (i + 1))),
  };
}

export function mixEChartHex(colour: string, paper: string, weight: number) {
  if (!/^#[0-9a-f]{6}$/i.test(colour) || !/^#[0-9a-f]{6}$/i.test(paper))
    return colour;
  const parse = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = parse(colour),
    b = parse(paper);
  return (
    "#" +
    a
      .map((v, i) =>
        Math.round(v * weight + b[i] * (1 - weight))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

/** Build an XSS-safe DOM tooltip card using text nodes only. */
export function buildEChartCard({
  title,
  lines,
}: {
  title: string;
  lines: readonly [string, string][];
}) {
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

export function echartTooltipBase(font: string) {
  return {
    confine: true,
    transitionDuration: 0,
    hideDelay: 0,
    className: "m-echart-tip",
    backgroundColor: "#111",
    borderWidth: 0,
    padding: [6, 10],
    textStyle: { color: "#fff", fontSize: 13, fontFamily: font },
  };
}

/**
 * Mount a shared SVG ECharts instance with frame token observation, responsive
 * resize handling and single-tooltip coordination across the page.
 */
export function mountEChartHost(
  el: HTMLElement,
  {
    onTokens,
    onNarrow,
    onSize,
    onClick,
    onDismiss,
    releaseRef,
  }: {
    onSize?: (size: { width: number; height: number }) => void;
    onTokens?: (tokens: EChartTokens) => void;
    onNarrow?: (narrow: boolean) => void;
    onClick?: (params: {
      data?: unknown;
      dataType?: string;
      seriesIndex?: number;
      dataIndex: number;
      x?: number;
      y?: number;
    }) => void;
    onDismiss?: () => void;
    releaseRef: { current: (() => void) | undefined };
  },
): { engine: EChartsType; cleanup: () => void } {
  const engine = init(el, null, {
    renderer: "svg",
    // Hidden catalogue tabs have no dimensions until revealed.
    width: el.clientWidth || 1, height: el.clientHeight || 1,
  });
  let prev = "";
  const refresh = () => {
    if (!onTokens) return;
    const next = readEChartTokens(el);
    const serial = JSON.stringify(next);
    if (serial !== prev) {
      prev = serial;
      onTokens(next);
    }
  };
  refresh();
  engine.on("click", (p) => {
    onClick?.({
      data: p.data,
      dataType: p.dataType,
      seriesIndex: typeof p.seriesIndex === "number" ? p.seriesIndex : undefined,
      dataIndex: p.dataIndex,
      x: p.event?.offsetX,
      y: p.event?.offsetY,
    });
  });
  engine.on("showTip", () => {
    releaseRef.current ??= claimReading(() => {
      releaseRef.current = undefined;
      onDismiss?.();
      engine.dispatchAction({ type: "hideTip" });
    });
  });
  engine.on("hideTip", () => {
    releaseRef.current?.();
    releaseRef.current = undefined;
  });
  const resize = new ResizeObserver(() => {
    const width = el.clientWidth, height = el.clientHeight;
    if (!width || !height) return;
    engine.resize({width, height});
    onNarrow?.(width < 560);
    onSize?.({width, height});
  });
  resize.observe(el);
  const themeObserver = new MutationObserver(refresh);
  for (
    let frame = onTokens ? el.closest(".frame") : null;
    frame;
    frame = frame.parentElement?.closest(".frame") ?? null
  )
    themeObserver.observe(frame, {
      attributes: true,
      attributeFilter: [
        "data-dark",
        "data-motion",
        "style",
        "class",
        "data-base",
        "data-font",
      ],
    });
  return {
    engine,
    cleanup: () => {
      releaseRef.current?.();
      releaseRef.current = undefined;
      resize.disconnect();
      themeObserver.disconnect();
      engine.dispose();
    },
  };
}
