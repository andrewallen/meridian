// A missing value leaves a gap at its original position. Keep zero and signed
// values as observations across the chart, the data table and spoken labels.
export function observation(value: number | null) {
  return value !== null && Number.isFinite(value) ? value : null;
}

export function observationLabel(
  value: number | null,
  format: (value: number) => string,
) {
  const valid = observation(value);
  return valid === null ? "Missing" : format(valid);
}

export function seriesStroke(color = "var(--series-1)", width = 2) {
  return {
    stroke: color,
    strokeWidth: width,
    isAnimationActive: false,
    connectNulls: false,
  };
}

export function ChartGradient({
  id,
  color = "var(--series-1)",
}: {
  id: string;
  color?: string;
}) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="5%" stopColor={color} stopOpacity={0.22} />
        <stop offset="95%" stopColor={color} stopOpacity={0.01} />
      </linearGradient>
    </defs>
  );
}
