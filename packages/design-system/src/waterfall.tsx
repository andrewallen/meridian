import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { useMemo, useState, type ReactNode } from "react";
import { TableRow, TableHead, TableCell } from "./ui/table";
import { FlowFrame, short, useInspection } from "./flow-shared";
import type { SankeyTone } from "./sankey";
import type { TrendPoint } from "./components";
import { CustomChart } from "echarts/charts";
import { engineAxis, engineBox, engineGuides, EngineMarks, EnginePlot, enginePoint, type Size } from "./engine";

const movementParts = [CustomChart];

export interface WaterfallStep {
  id: string;
  label: string;
  value: number;
  kind: "anchor" | "delta" | "gap" | "subtotal" | "total";
  tone?: SankeyTone;
  detail?: string;
  provisional?: boolean;
}
export type WaterfallReading = Omit<WaterfallStep, "value"> & {
  value: number | null;
};
export interface WaterfallChartProps {
  steps: WaterfallReading[];
  concealed?: boolean;
  unit?: string;
  formatVal?: (v: number) => string;
  onSelectStep?: (step: WaterfallStep) => void;
  pointPreview?: (step: WaterfallReading, point: TrendPoint) => ReactNode;
  target?: number;
  tableLabel?: string;
  height?: number;
}

export function WaterfallChart({
  steps,
  concealed: concealedProp,
  unit,
  formatVal = String,
  onSelectStep,
  pointPreview,
  target,
  tableLabel = "Movements",
  height = 280,
}: WaterfallChartProps) {
  const concealed = useConcealed(concealedProp);
  const [tips, setTips] = useState(true);
  // Concealed marks are readable but not selectable, so no callback or
  // preview can receive a hidden value.
  const { active, inspect, chosen, point, inspecting } = useInspection(
    undefined,
    !!pointPreview && !concealed,
  );
  const [labels, setLabels] = useState(true);
  const [guide, setGuide] = useState(true);
  const [grid, setGrid] = useState(true);
  const hasTarget = target != null && Number.isFinite(target);
  const showTarget = !concealed && guide && hasTarget;
  const amount = (v: number | null) =>
    concealed
      ? "Hidden"
      : v == null || !Number.isFinite(v)
        ? "Unknown"
        : formatVal(v);
  // An unknown movement invalidates the balance until a declared total resets it.
  // Legacy gap steps with an amount are explicit reconciliation adjustments.
  const bars = useMemo(() => {
    let total: number | null = 0;
    return steps.map((step) => {
      // Every concealed bar spans the same unit, so position, height and the
      // scale reveal nothing about the amounts or which ones are unknown.
      if (concealed) return { step, start: 0, end: 1, fixed: true };
      const fixed = step.kind !== "delta" && step.kind !== "gap";
      const start: number | null = fixed ? 0 : total;
      const value = step.value;
      total =
        start !== null && value != null && Number.isFinite(value)
          ? start + value
          : null;
      return { step, start, end: total, fixed };
    });
  }, [steps, concealed]);
  const h = Math.max(190, height);
  const thickness = (width: number) => Math.min(88, (width - 106) / Math.max(1, bars.length) * 0.62);
  // Direction alone says nothing about whether a change is favourable.
  const style = ({ step, fixed }: (typeof bars)[number]) => {
    const gap = step.kind === "gap";
    return {
      colour: `var(--${concealed ? "accent" : (step.tone ?? (gap ? "muted" : fixed ? "accent" : "series-2"))})`,
      faint: gap || (!concealed && !!step.provisional),
    };
  };
  function draw({ width }: Size) {
    const thick = thickness(width);
    return {
      option: {
        grid: engineBox(98, 8, 36, 64),
        xAxis: { type: "category", data: bars.map((_, i) => i), ...engineAxis(false, false) },
        yAxis: {
          type: "value", ...engineAxis(!concealed, grid && !concealed), splitNumber: 4,
          axisLabel: {
            ...engineAxis(!concealed, false).axisLabel, formatter: (v: number) => short(amount(v), 12),
          },
          // A fixed scale of two units gives every concealed bar the same half height.
          ...(concealed ? { min: 0, max: 2 } : {}),
        },
        series: [
          {
            id: "steps", type: "custom", encode: { x: 0, y: [1, 2] }, clip: false,
            data: bars.map(({ start, end }, i) => [i, start ?? 0, end ?? 0, active === bars[i].step.id, !!active]),
            renderItem: (_: unknown, api: { value: (i: number) => number; coord: (at: number[]) => number[] }) => {
              const i = api.value(0), bar = bars[i];
              if (bar.start === null || bar.end === null) return;
              const [x, from] = api.coord([i, bar.start]), to = api.coord([i, bar.end])[1];
              const last = bars[i - 1]?.end;
              const { colour, faint } = style(bar);
              const lit = active === bar.step.id;
              return {
                type: "group",
                children: [
                  ...(last != null && !concealed ? [{
                    type: "line",
                    shape: {
                      x1: api.coord([i - 1, last])[0] + thick / 2, x2: x - thick / 2,
                      y1: api.coord([i, last])[1], y2: api.coord([i, last])[1],
                    },
                    style: { stroke: "var(--muted)", lineDash: [3, 3] },
                  }] : []),
                  {
                    type: "rect",
                    shape: { x: x - thick / 2, y: Math.min(from, to), width: thick, height: Math.max(2, Math.abs(to - from)), r: 3 },
                    style: {
                      fill: colour, fillOpacity: faint ? 0.2 : bar.step.kind === "subtotal" ? 0.4 : 0.8,
                      opacity: !active || lit ? 1 : 0.65, stroke: colour, lineWidth: lit ? 2 : 1,
                      lineDash: faint ? [4, 3] : undefined,
                    },
                  },
                ],
              };
            },
          },
          engineGuides([
            !concealed && { yAxis: 0 },
            showTarget && { yAxis: target, dash: [6, 4] },
          ], showTarget ? [[0, target]] : []),
        ],
      },
      measure: (engine: Parameters<typeof enginePoint>[0]) => ({
        thick,
        places: bars.map(({ start, end }, i) => {
          const [x, from] = enginePoint(engine, i, start !== null && end !== null ? start : 0);
          const to = start !== null && end !== null ? enginePoint(engine, i, end)[1] : from;
          return { x, top: Math.min(from, to), bottom: Math.max(from, to) };
        }),
      }),
    };
  }
  const describe = ({ step, end }: (typeof bars)[number]) =>
    [
      step.label,
      !concealed && step.provisional && "Provisional",
      amount(step.value),
      "Running total " + amount(end),
      !concealed && step.detail,
    ]
      .filter(Boolean)
      .join(" · ");
  const current = bars.find((b) => b.step.id === active);
  const selected = steps.find((s) => s.id === chosen);
  const options = [
    { label: "Value labels", checked: labels, change: setLabels },
    { label: "Tooltips", checked: tips, change: setTips },
    { label: "Gridlines", checked: grid, change: setGrid },
  ];
  if (hasTarget)
    options.push({ label: "Target line", checked: guide, change: setGuide });
  return (
    <FlowFrame
      label={tableLabel}
      concealed={concealed}
      detail={current && describe(current)}
      tools={
        pointPreview || hasTarget
          ? {
              chart: "waterfall",
              options,
            }
          : undefined
      }
      summary="View movement table"
      headers={["Step", "Value", "Running total"]}
      rows={
        <>
          {bars.map(({ step, end }) => (
            <TableRow key={step.id}>
              <TableHead scope="row">
                {step.label} ({step.kind})
                {!concealed && step.provisional && " · Provisional"}
              </TableHead>
              <TableCell>{amount(step.value)}</TableCell>
              <TableCell>{amount(end)}</TableCell>
            </TableRow>
          ))}
          {showTarget && (
            <TableRow>
              <TableHead scope="row">Target</TableHead>
              <TableCell>{amount(target)}</TableCell>
              <TableCell>—</TableCell>
            </TableRow>
          )}
        </>
      }
    >
      {!concealed && selected && pointPreview?.(selected, point)}
      <EnginePlot parts={movementParts} draw={draw}
        signature={bars.map((bar) => [style(bar), bar.step.kind, amount(bar.end)])}
        style={{ height: h, minWidth: Math.max(544, steps.length * 109 + 106) }}>
        {({ thick: bar, places }) => (
      <EngineMarks
        ref={tips && !concealed && !inspecting ? chartHover : undefined}
        role="group"
        aria-label={tableLabel}
      >
        {bars.map(({ step, start, end, fixed }, i) => {
          if (!places[i]) return null;
          const { x, top, bottom } = places[i];
          const unknown = start === null || end === null;
          const down = !unknown && end < start;
          const provisional = !concealed && step.provisional;
          const value = step.value;
          const select =
            !concealed && onSelectStep && value != null && Number.isFinite(value)
              ? () => onSelectStep({ ...step, value })
              : undefined;
          return (
            <g
              key={step.id}
              data-chart-tip={
                !concealed
                  ? [
                      step.label,
                      step.provisional && "Provisional",
                      [amount(step.value), unit].filter(Boolean).join(" "),
                      !fixed && "Running total " + amount(end),
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : undefined
              }
              {...inspect(step.id, step, describe(bars[i]), select)}
            >
              <rect
                x={x - bar / 2}
                y={top - Math.max(0, 24 - (bottom - top)) / 2}
                width={bar}
                height={Math.max(24, bottom - top)}
                rx={3}
                fill={style(bars[i]).colour}
                fillOpacity={active === step.id && bottom - top < 24 ? 0.15 : 0}
              />
              {unknown ? (
                <text x={x} y={top - 9} textAnchor="middle">
                  Unknown
                </text>
              ) : (
                labels && (
                  <text
                    x={x}
                    y={down ? bottom + 16 : top - 8}
                    textAnchor="middle"
                  >
                    {short(amount(value), 15)}
                  </text>
                )
              )}
              <text x={x} y={h - 26} textAnchor="middle">
                {short(step.label, 15)}
              </text>
              {provisional && (
                <text
                  className="m-flow-sub"
                  x={x}
                  y={h - 10}
                  textAnchor="middle"
                >
                  Provisional
                </text>
              )}
            </g>
          );
        })}
      </EngineMarks>
        )}
      </EnginePlot>
    </FlowFrame>
  );
}
