// Presentation only. Callers choose the unit, currency and display precision.
export function formatNumber(
  value: number | null | undefined,
  options: Intl.NumberFormatOptions = {},
  locale = "en-GB",
) {
  return value == null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString(locale, options);
}
export function formatDate(
  value: Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
  locale = "en-GB",
) {
  return value == null || !Number.isFinite(value.getTime())
    ? "—"
    : new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(
        value,
      );
}
