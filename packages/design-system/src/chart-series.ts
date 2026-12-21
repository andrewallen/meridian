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
