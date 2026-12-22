import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { useMemo, useState, type ReactNode } from "react";
import { TableRow, TableHead, TableCell } from "./ui/table";
import { Button } from "./ui/button";
import { FlowFrame, short, useInspection } from "./flow-shared";
import type { SankeyTone } from "./sankey";
import type { TrendPoint } from "./components";
import { movements } from "./chart-model";
import { waterfallSeries } from "./waterfall-series";
import { BarChart, LineChart } from "echarts/charts";
import { engineAxis, engineBox, engineGuides, EnginePlot, enginePoint, type Size } from "./engine";

const movementParts = [BarChart, LineChart];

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
  // Never calculate or scale real balances while figures are concealed.
  const bars = useMemo(() => concealed
    ? steps.map((step) => ({ step, start: 0, end: 1, fixed: true }))
    : movements(steps), [steps, concealed]);
  const h = Math.max(190, height);
  const thickness = (width: number) => Math.min(88, (width - 106) / Math.max(1, bars.length) * 0.62);
  function draw({ width }: Size) {
    const thick = thickness(width);
    const names = bars.map(({ step }) =>
      short(step.label, 15) + (!concealed && step.provisional ? "\nProvisional" : ""));
    return {
      option: {
        grid: engineBox(98, 8, 36, 64),
        xAxis: {
          ...engineAxis(true, false), type: "category", data: names,
          axisLabel: {
            color: "var(--text)", fontFamily: "inherit", fontSize: 13, fontWeight: 500,
            interval: 0, margin: 26, lineHeight: 16, width: 105, overflow: "truncate",
          },
        },
        yAxis: {
          type: "value", ...engineAxis(!concealed, grid && !concealed), splitNumber: 4,
          axisLabel: {
            ...engineAxis(!concealed, false).axisLabel, formatter: (v: number) => short(amount(v), 12),
          },
          // A fixed scale of two units gives every concealed bar the same half height.
          ...(concealed ? { min: 0, max: 2 } : {}),
        },
        series: [
          ...waterfallSeries(bars.map(({ step, start, end, fixed }) => {
            const gap = step.kind === "gap";
            // Direction alone says nothing about whether a change is favourable.
            const tone = concealed ? "accent" : step.tone ?? (gap ? "muted" : fixed ? "accent" : "series-2");
            const faint = !concealed && (gap || step.provisional);
            return {
              start: end === null ? 0 : start ?? 0, end, colour: `var(--${tone})`, faint,
              active: !concealed && active === step.id,
              opacity: (faint ? 0.35 : !concealed && step.kind === "subtotal" ? 0.5 : 0.8)
                * (concealed || !active || active === step.id ? 1 : 0.65),
              label: labels ? short(amount(step.value), 15) : undefined,
              labelBelow: start !== null && end !== null && end < start,
            };
          }), {
            width: thick, muted: "var(--muted)", connectors: !concealed,
            text: { color: "var(--text)", fontFamily: "inherit", fontSize: 13,
              textBorderColor: "var(--surface)", textBorderWidth: 4 },
          }),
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
        signature={bars.map((bar) => amount(bar.end))}
        style={{ height: h, minWidth: Math.max(544, steps.length * 109 + 106) }}>
        {({ thick: bar, places }) => (
          <div
            ref={tips && !concealed && !inspecting ? chartHover : undefined}
            role="group"
            aria-label={tableLabel}
          >
            {bars.map(({ step, end, fixed }, i) => {
              if (!places[i]) return null;
              const { x, top, bottom } = places[i];
              const value = step.value;
              const select =
                !concealed && onSelectStep && value != null && Number.isFinite(value)
                  ? () => onSelectStep({ ...step, value })
                  : undefined;
              const target = inspect(step.id, step, describe(bars[i]), select);
              const tipText = !concealed
                ? [
                    step.label,
                    step.provisional && "Provisional",
                    [amount(step.value), unit].filter(Boolean).join(" "),
                    !fixed && "Running total " + amount(end),
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : undefined;
              const style = {
                position: "absolute" as const,
                left: x - bar / 2,
                width: bar,
                top: top - Math.max(0, 24 - (bottom - top)) / 2,
                height: Math.max(24, bottom - top),
              };
              return target.interactive ? (
                <Button
                  key={step.id}
                  type="button"
                  variant="ghost"
                  data-chart-tip={tipText}
                  {...target.props}
                  style={style}
                />
              ) : (
                <span
                  key={step.id}
                  data-chart-tip={tipText}
                  {...target.props}
                  style={style}
                />
              );
            })}
          </div>
        )}
      </EnginePlot>
    </FlowFrame>
  );
}
