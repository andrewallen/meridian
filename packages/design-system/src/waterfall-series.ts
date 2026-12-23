import type { BarSeriesOption } from "echarts/charts";

type Bar = {
  start: number;
  end: number | null;
  colour: string;
  label?: string;
  labelBelow?: boolean;
  faint?: boolean;
  active?: boolean;
  opacity?: number;
};
type Options = {
  across?: boolean;
  width?: number;
  muted: string;
  text: { color: string; fontFamily?: string; fontSize: number; textBorderColor?: string; textBorderWidth?: number };
  connectors?: boolean;
};

/** Stack signed changes on invisible starting balances. "all" keeps the
 * offset even when a change reverses direction or crosses zero. */
export function waterfallSeries(bars: Bar[], {
  across, width, muted, text, connectors = true,
}: Options): BarSeriesOption[] {
  const base = {
    type: "bar", stack: "movement", stackStrategy: "all",
    barWidth: width ?? "60%", barMaxWidth: width ?? (across ? 26 : 64),
  } as const;
  const at = (i: number, value: number) => ({ coord: across ? [value, i] : [i, value] });
  return [
    {
      ...base, id: "offset", silent: true, animation: false,
      itemStyle: { color: "transparent" }, emphasis: { disabled: true }, tooltip: { show: false },
      data: bars.map((bar) => bar.start),
      markLine: connectors ? {
        silent: true, symbol: "none", animation: false, z: 1,
        label: { show: false }, lineStyle: { color: muted, type: [3, 3], width: 1 },
        data: bars.flatMap(({ end }, i) =>
          end != null && bars[i + 1]?.end != null ? [[at(i, end), at(i + 1, end)]] : []),
      } : undefined,
    },
    {
      ...base, id: "steps", barMinHeight: 2, clip: false,
      label: { ...text, fontWeight: 500, distance: 6, opacity: 1, formatter: "{b}" },
      data: bars.map(({ start, end, colour, label, labelBelow, faint, active, opacity }) => ({
        // Unknowns keep a label and keyboard address but no visible zero mark.
        value: end === null ? 0 : end - start,
        name: end === null ? "Unknown" : label,
        label: {
          show: end === null || label !== undefined,
          position: across ? "right" : labelBelow ? "bottom" : "top",
        },
        itemStyle: end === null ? { color: "transparent" } : {
          color: colour, opacity, borderColor: colour, borderWidth: active ? 2 : 1,
          borderType: faint ? [4, 3] : "solid", borderRadius: 3,
        },
      })),
    },
  ];
}
