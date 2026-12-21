// Projected cell values only. Nulls, infinities and NaN are unavailable,
// never zeros, and must not take part in a complete total.
export function tableValue(value: string | number | null) {
  return value == null || (typeof value === "number" && !Number.isFinite(value))
    ? undefined
    : value;
}

export function tableMatches(
  value: string | number | undefined,
  query: string,
) {
  return String(value ?? "")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});
export function compareValues(a: string | number, b: string | number) {
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : collator.compare(String(a), String(b));
}
