import type { ChartFlowNode, ChartPart, SankeyLink, WaterfallReading } from "@meridian/design-system/core";

// An invented household. Every total is derived or reconciles, so the six
// charts describe the same year from different directions.
const iso = (date: Date) => date.toISOString().slice(0, 10);
const quarterEnd = (year: number, quarter: number) => iso(new Date(Date.UTC(year, quarter * 3, 0)));

export const wealth: ChartPart[] = [
  {
    id: "pensions", label: "Pensions", series: 1,
    children: [
      {
        id: "workplace", label: "Workplace pension",
        children: [
          { id: "world-shares", label: "World shares", value: 92000 },
          { id: "bonds", label: "Bonds", value: 36000 },
        ],
      },
      { id: "personal", label: "Personal pension", value: 86000 },
    ],
  },
  { id: "home", label: "Home, less mortgage", series: 5, value: 148000 },
  {
    id: "funds", label: "Shares and funds", series: 3,
    children: [
      { id: "global-fund", label: "Global fund", value: 38000 },
      { id: "employer-shares", label: "Employer shares", value: 14500 },
      { id: "uk-fund", label: "UK fund", value: 8500 },
    ],
  },
  {
    id: "savings", label: "Savings", series: 4,
    children: [
      { id: "emergency", label: "Emergency fund", value: 15000 },
      { id: "fixed", label: "Fixed saver", value: 9000 },
      { id: "current", label: "Current account", value: 3000 },
    ],
  },
];

// Year-end amounts in pounds, 2016 to 2026.
const yearEnds: Record<string, number[]> = {
  pensions: [38000, 47000, 51000, 66000, 78000, 101000, 104000, 126000, 154000, 192000, 214000],
  home: [0, 0, 0, 62000, 71000, 88000, 104000, 107000, 118000, 135000, 148000],
  funds: [6000, 9000, 9500, 14000, 19000, 28000, 24000, 32000, 43000, 56000, 61000],
  savings: [21000, 34000, 49000, 8000, 14000, 19000, 23000, 17000, 22000, 29000, 27000],
};
const wobble = [0, 0.05, -0.04, 0.03];
export const history = {
  dates: Array.from({ length: 40 }, (_, i) => quarterEnd(2017 + Math.floor(i / 4), (i % 4) + 1)),
  series: wealth.map(({ id, label, series }) => ({
    id, label, series,
    values: Array.from({ length: 40 }, (_, i) => {
      const year = Math.floor(i / 4), quarter = (i % 4) + 1;
      const [from, to] = [yearEnds[id][year], yearEnds[id][year + 1]];
      if (quarter === 4) return to;
      // The home was bought in June 2019, using most of the savings.
      if (year === 2 && id === "home") return quarter === 1 ? 0 : 58000 + quarter * 1000;
      if (year === 2 && id === "savings") return quarter === 1 ? 52000 : 5000 + quarter * 700;
      return Math.round((from + ((to - from) * quarter) / 4) * (1 + wobble[quarter] * (id === "home" ? 0 : 1)));
    }),
  })),
  events: [
    { date: "2019-06-14", label: "Bought the flat" },
    { date: "2022-09-05", label: "Moved jobs" },
    { date: "2023-05-20", label: "New kitchen" },
  ],
};
export const totalAt = (i: number) => history.series.reduce((sum, s) => sum + s.values.at(i)!, 0);

export const movement: WaterfallReading[] = [
  { id: "opening", label: "End of 2025", kind: "anchor", value: totalAt(-5) },
  { id: "paid-in", label: "Paid in", kind: "delta", value: 21600 },
  { id: "mortgage", label: "Mortgage repaid", kind: "delta", value: 7400 },
  { id: "growth", label: "Growth", kind: "delta", value: 16800 },
  { id: "withdrawn", label: "Taken out", kind: "delta", value: -7800, detail: "Car repairs and a holiday" },
  { id: "closing", label: "End of 2026", kind: "total", value: totalAt(-1) },
];

export const spending = [
  { id: "tax", label: "Tax", value: 19600, series: 2 },
  { id: "housing", label: "Housing", value: 14200, series: 5 },
  { id: "groceries", label: "Groceries", value: 7800, series: 3 },
  { id: "travel", label: "Travel", value: 5900, series: 4 },
  { id: "bills", label: "Bills", value: 5200, series: 2 },
  { id: "eating-out", label: "Eating out", value: 3700, series: 6 },
  { id: "other", label: "Everything else", value: 8000, series: 2 },
  { id: "saved", label: "Saved", value: 21600, series: 7 },
];
const income = [
  { id: "salaries", label: "Salaries", value: 78400 },
  { id: "freelance", label: "Freelance work", value: 6200 },
  { id: "interest", label: "Interest and dividends", value: 1400 },
];
export const earned = income.reduce((sum, item) => sum + item.value, 0);
export const flow: { nodes: ChartFlowNode[]; links: SankeyLink[] } = {
  nodes: [
    ...income.map((item) => ({ ...item, column: 0, series: 1, selectable: false })),
    { id: "household", label: "Money in", value: earned, column: 1, selectable: false },
    ...spending.map((item) => ({ ...item, column: 2 })),
  ],
  links: [
    ...income.map(({ id, value }) => ({ id: "in-" + id, source: id, target: "household", value })),
    ...spending.map(({ id, value }) => ({ id: "out-" + id, source: "household", target: id, value })),
  ],
};

// Daily amounts share out each yearly total exactly, to the penny.
const year = 2026;
const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(year, 0, i + 1)));
export const missing = new Set(["2026-10-12", "2026-10-13", "2026-10-14"]);
const weight: Record<string, (d: Date, i: number) => number> = {
  tax: (d) => Number(d.getUTCDate() === 28),
  housing: (d) => Number(d.getUTCDate() === 1),
  bills: (d) => Number(d.getUTCDate() === 5) * 3 + Number(d.getUTCDate() === 19),
  saved: (d) => Number(d.getUTCDate() === 28),
  groceries: (d, i) => (d.getUTCDay() === 6 ? 5 + (i % 4) : d.getUTCDay() === 3 ? 2 + (i % 3) : 0),
  "eating-out": (d, i) => (d.getUTCDay() === 5 ? 3 + (i % 5) : d.getUTCDay() === 0 && i % 3 === 0 ? 4 : 0),
  travel: (d, i) =>
    d.getUTCMonth() === 7 && d.getUTCDate() > 8 && d.getUTCDate() < 23 ? 9 + (i % 7)
      : d.getUTCDay() > 0 && d.getUTCDay() < 6 && i % 2 ? 1 : 0,
  other: (d, i) => (d.getUTCMonth() === 11 && d.getUTCDate() < 24 ? 5 + (i % 6) : i % 5 === 0 ? 2 + (i % 7) : 0),
};
function share(id: string, pounds: number) {
  const weights = days.map((d, i) => (missing.has(iso(d)) ? 0 : weight[id](d, i)));
  const whole = weights.reduce((a, b) => a + b, 0);
  let used = 0, spent = 0;
  return weights.map((w) => {
    used += w;
    const pence = Math.round((pounds * 100 * used) / whole) - spent;
    spent += pence;
    return pence;
  });
}
const daily = Object.fromEntries(spending.map(({ id, value }) => [id, share(id, value)]));
export const everyday = ["groceries", "travel", "eating-out", "other"];
export function calendar(ids: readonly string[]) {
  return days.map((d, i) => ({
    date: iso(d),
    value: missing.has(iso(d)) ? null : ids.reduce((sum, id) => sum + daily[id][i], 0) / 100,
  }));
}

export const goal = 1000000;
const rates = { low: 0.01, middle: 0.04, high: 0.07 };
export function projection(monthly: number) {
  const past = Array.from({ length: 7 }, (_, i) => 2020 + i);
  const ahead = Array.from({ length: 20 }, (_, i) => 2027 + i);
  const now = totalAt(-1);
  const recorded = past.map((_, i) => totalAt(-1 - 4 * (past.length - 1 - i)));
  const path = (rate: number) => {
    let value = now;
    return ahead.map(() => (value = Math.round(value * (1 + rate) + monthly * 12)));
  };
  // The cases start from the last recorded value, so the lines meet.
  const lead = [...past.slice(1).map(() => null), now];
  return {
    dates: [...past, ...ahead].map((y) => y + "-12-31"),
    actual: [...recorded, ...ahead.map(() => null)],
    low: [...lead, ...path(rates.low)],
    middle: [...lead, ...path(rates.middle)],
    high: [...lead, ...path(rates.high)],
  };
}
