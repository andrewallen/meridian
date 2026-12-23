import { formatNumber, type ChartProps } from "@meridian/design-system";
import { calendar, everyday, flow, goal, history, movement, projection, reserves } from "./finance-data";
const pounds = (n: number) => (n < 0 ? "−£" : "£") + formatNumber(Math.abs(Math.round(n)));
const pence = (n: number) =>
  "£" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = (n: number) => {
  const size = Math.abs(n), sign = n < 0 ? "−£" : "£";
  return size >= 1e6 ? sign + +(size / 1e6).toFixed(1) + "m"
    : size >= 1000 ? sign + +(size / 1000).toFixed(1) + "k" : sign + Math.round(size);
};
const money = { formatVal: pounds, formatAxis: compact };

export const financeCharts: Record<string, ChartProps> = {
  History: { kind: "history", label: "Observatory reserves by quarter", zoom: true, ...history, ...money },
  Movement: { kind: "movement", label: "What changed observatory reserves in 2026", steps: movement, ...money },
  Flow: { kind: "flow", label: "Where observatory funding went in 2026", ...flow, ...money },
  Composition: { kind: "composition", label: "What observatory reserves hold", items: reserves, ...money },
  Calendar: { kind: "calendar", label: "Field operations spending by day", year: 2026, days: calendar(everyday), formatVal: pence, formatAxis: pounds },
  Projection: {
    kind: "projection", label: "Twenty-year stewardship reserve outlook", ...projection(1800),
    target: { label: "Stewardship target", value: goal }, ...money,
  },
};
