import { useConcealed } from "./portal";
import { chartHover } from "./primitives";
import { useMemo, useState, type ReactNode } from "react";
import { TableRow, TableHead, TableCell } from "./ui/table";
import { FlowFrame, short, useInspection } from "./flow-shared";
import type { SankeyTone } from "./sankey";
import type { TrendPoint } from "./components";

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
  const extent = [0, ...bars.map((b) => b.end ?? 0)];
  if (showTarget) extent.push(target);
  // A fixed scale of two units gives every concealed bar the same half height.
  if (concealed) extent.push(2);
  const high = Math.max(...extent),
    low = Math.min(...extent);
  const h = Math.max(190, height),
    width = Math.max(640, steps.length * 128 + 108);
  const y = (v: number) => 36 + ((high - v) / (high - low || 1)) * (h - 100);
  const pitch = (width - 108) / Math.max(1, bars.length),
    bar = Math.min(88, pitch * 0.62);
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
      <svg
        ref={tips && !concealed && !inspecting ? chartHover : undefined}
        role="group"
        aria-label={tableLabel}
        viewBox={`0 0 ${width} ${h}`}
        style={{ minWidth: width * 0.85 }}
      >
        {!concealed &&
          [...new Set([low, 0, high])].map((v) => (
            <g key={v}>
              {(grid || v === 0) && (
                <line
                  x1={98}
                  x2={width - 8}
                  y1={y(v)}
                  y2={y(v)}
                  stroke={v === 0 ? "var(--muted)" : "var(--line)"}
                />
              )}
              {(v === 0 || Math.abs(y(v) - y(0)) > 16) && (
                <text
                  className="m-flow-sub"
                  x={92}
                  y={y(v) + 4}
                  textAnchor="end"
                >
                  {short(amount(v), 12)}
                </text>
              )}
            </g>
          ))}
        {showTarget && (
          <line
            x1={98}
            x2={width - 8}
            y1={y(target)}
            y2={y(target)}
            pointerEvents="none"
            stroke="var(--muted)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
        )}
        {bars.map(({ step, start, end, fixed }, i) => {
          const x = 100 + pitch * (i + 0.5);
          const unknown = start === null || end === null;
          const top = unknown ? y(0) : Math.min(y(start), y(end));
          const bottom = unknown ? top : Math.max(y(start), y(end));
          const down = !unknown && end < start;
          const gap = step.kind === "gap";
          const provisional = !concealed && step.provisional;
          const subtotal = step.kind === "subtotal";
          const emphasized = active === step.id;
          // Direction alone says nothing about whether a change is favourable.
          const tone = concealed
            ? "accent"
            : (step.tone ?? (gap ? "muted" : fixed ? "accent" : "series-2"));
          const color = `var(--${tone})`;
          const last = bars[i - 1]?.end;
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
              {last != null && !concealed && !unknown && (
                <line
                  x1={x - pitch + bar / 2}
                  x2={x - bar / 2}
                  y1={y(last)}
                  y2={y(last)}
                  stroke="var(--muted)"
                  strokeDasharray="3 3"
                />
              )}
              <rect
                x={x - bar / 2}
                y={top - Math.max(0, 24 - (bottom - top)) / 2}
                width={bar}
                height={Math.max(24, bottom - top)}
                rx={3}
                fill={color}
                fillOpacity={emphasized && bottom - top < 24 ? 0.15 : 0}
              />
              {!unknown && (
                <rect
                  x={x - bar / 2}
                  y={top}
                  width={bar}
                  height={Math.max(2, bottom - top)}
                  rx={3}
                  fill={color}
                  fillOpacity={gap || provisional ? 0.2 : subtotal ? 0.4 : 0.8}
                  opacity={!active || emphasized ? 1 : 0.65}
                  strokeWidth={emphasized ? 2 : 1}
                  stroke={color}
                  strokeDasharray={gap || provisional ? "4 3" : undefined}
                />
              )}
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
      </svg>
    </FlowFrame>
  );
}
