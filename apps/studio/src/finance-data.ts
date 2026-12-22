import type { ChartFlowNode, ChartPart, SankeyLink, WaterfallReading } from "@meridian/design-system";

// Moonlight Pier Coastal Trust — fictional stewardship accounts.
// Every figure is derived or reconciles across all six explorable charts and
// links to the same October 2026 storm outage recorded in the survey register.
const iso = (date: Date) => date.toISOString().slice(0, 10);
const quarterEnd = (year: number, quarter: number) => iso(new Date(Date.UTC(year, quarter * 3, 0)));

export const reserves: ChartPart[] = [
  {
    id: "endowment", label: "Endowment", series: 1,
    children: [
      {
        id: "core-endowment", label: "Core endowment",
        children: [
          { id: "global-index", label: "Global index", value: 92000 },
          { id: "uk-gilts", label: "UK gilts", value: 36000 },
        ],
      },
      { id: "fellowship", label: "Research fellowship", value: 86000 },
    ],
  },
  { id: "freehold", label: "Pier freehold, net of loan", series: 5, value: 148000 },
  {
    id: "equipment", label: "Equipment fund", series: 3,
    children: [
      { id: "analysers", label: "Water analysers", value: 38000 },
      { id: "sensors", label: "Tidal sensors", value: 14500 },
      { id: "field-craft", label: "Field craft", value: 8500 },
    ],
  },
  {
    id: "operating", label: "Operating cash", series: 4,
    children: [
      { id: "storm-reserve", label: "Storm reserve", value: 15000 },
      { id: "notice-deposit", label: "Notice deposit", value: 9000 },
      { id: "current-account", label: "Current account", value: 3000 },
    ],
  },
];

// Year-end balances in pounds, 2016 to 2026.
const yearEnds: Record<string, number[]> = {
  endowment: [38000, 47000, 51000, 66000, 78000, 101000, 104000, 126000, 154000, 192000, 214000],
  freehold: [0, 0, 0, 62000, 71000, 88000, 104000, 107000, 118000, 135000, 148000],
  equipment: [6000, 9000, 9500, 14000, 19000, 28000, 24000, 32000, 43000, 56000, 61000],
  operating: [21000, 34000, 49000, 8000, 14000, 19000, 23000, 17000, 22000, 29000, 27000],
};
const wobble = [0, 0.05, -0.04, 0.03];
export const history = {
  dates: Array.from({ length: 40 }, (_, i) => quarterEnd(2017 + Math.floor(i / 4), (i % 4) + 1)),
  series: reserves.map(({ id, label, series }) => ({
    id, label, series,
    values: Array.from({ length: 40 }, (_, i) => {
      const year = Math.floor(i / 4), quarter = (i % 4) + 1;
      const [from, to] = [yearEnds[id][year], yearEnds[id][year + 1]];
      if (quarter === 4) return to;
      // The pier freehold was acquired in June 2019 using most of the operating cash.
      if (year === 2 && id === "freehold") return quarter === 1 ? 0 : 58000 + quarter * 1000;
      if (year === 2 && id === "operating") return quarter === 1 ? 52000 : 5000 + quarter * 700;
      return Math.round((from + ((to - from) * quarter) / 4) * (1 + wobble[quarter] * (id === "freehold" ? 0 : 1)));
    }),
  })),
  events: [
    { date: "2019-06-14", label: "Acquired pier freehold" },
    { date: "2022-09-05", label: "Opened Coastal lab" },
    { date: "2023-05-20", label: "Replaced pier deck" },
  ],
};
export const totalAt = (i: number) => history.series.reduce((sum, s) => sum + s.values.at(i)!, 0);

export const movement: WaterfallReading[] = [
  { id: "opening", label: "End of 2025", kind: "anchor", value: totalAt(-5) },
  { id: "transferred", label: "Added to reserve", kind: "delta", value: 21600 },
  { id: "loan-repaid", label: "Loan repaid", kind: "delta", value: 7400 },
  { id: "investment", label: "Endowment return", kind: "delta", value: 16800 },
  { id: "storm-outlay", label: "Storm repairs", kind: "delta", value: -7800, detail: "October storm deck repairs and sensor recalibration" },
  { id: "closing", label: "End of 2026", kind: "total", value: totalAt(-1) },
];

export const spending = [
  { id: "staffing", label: "Core staffing", value: 19600, series: 2 },
  { id: "premises", label: "Pier & lab lease", value: 14200, series: 5 },
  { id: "consumables", label: "Field consumables", value: 7800, series: 3 },
  { id: "travel", label: "Boat & travel", value: 5900, series: 4 },
  { id: "utilities", label: "Calibration & power", value: 5200, series: 2 },
  { id: "assays", label: "External assays", value: 3700, series: 6 },
  { id: "maintenance", label: "Site maintenance", value: 8000, series: 2 },
  { id: "saved", label: "Added to reserve", value: 21600, series: 7 },
];
const income = [
  { id: "grants", label: "Research grants", value: 78400 },
  { id: "partners", label: "Partner station fees", value: 6200 },
  { id: "interest", label: "Endowment income", value: 1400 },
];
export const earned = income.reduce((sum, item) => sum + item.value, 0);
export const flow: { nodes: ChartFlowNode[]; links: SankeyLink[] } = {
  nodes: [
    ...income.map((item) => ({ ...item, column: 0, series: 1, selectable: false })),
    { id: "observatory", label: "Annual funding", value: earned, column: 1, selectable: false },
    ...spending.map((item) => ({ ...item, column: 2 })),
  ],
  links: [
    ...income.map(({ id, value }) => ({ id: "in-" + id, source: id, target: "observatory", value })),
    ...spending.map(({ id, value }) => ({ id: "out-" + id, source: "observatory", target: id, value })),
  ],
};

// Reconciled ledger rows for the reserve holdings table in Observatory funding.
export const fundLedger = [
  {
    id: "FUND-01",
    fund: "Endowment",
    stewardship: "Long-term monitoring income",
    opening: yearEnds.endowment[9],
    closing: yearEnds.endowment[10],
    status: "Verified",
    detail: "Holds core index (£92,000), UK gilts (£36,000) and the research fellowship (£86,000). Reconciled to Q4 custodian statement.",
  },
  {
    id: "FUND-02",
    fund: "Pier freehold, net of loan",
    stewardship: "Permanent sampling platform",
    opening: yearEnds.freehold[9],
    closing: yearEnds.freehold[10],
    status: "Verified",
    detail: "Includes £7,400 principal repaid in 2026 and conservative valuation adjustment after the deck inspection.",
  },
  {
    id: "FUND-03",
    fund: "Equipment fund",
    stewardship: "Analysers, sensors and craft",
    opening: yearEnds.equipment[9],
    closing: yearEnds.equipment[10],
    status: "Provisional",
    detail: "Covers coastal lab water analysers (£38,000), tidal sensors (£14,500) and field craft (£8,500). December sensor recalibration invoice pending sign-off.",
  },
  {
    id: "FUND-04",
    fund: "Operating cash",
    stewardship: "Storm reserve and working balance",
    opening: yearEnds.operating[9],
    closing: yearEnds.operating[10],
    status: "Review",
    detail: "Storm reserve (£15,000), notice deposit (£9,000) and current account (£3,000). Three October storm bank-feed days await reconciliation.",
  },
];

// Daily amounts share out each yearly total exactly, to the penny.
const year = 2026;
const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(year, 0, i + 1)));
export const missing = new Set(["2026-10-12", "2026-10-13", "2026-10-14"]);
const weight: Record<string, (d: Date, i: number) => number> = {
  staffing: (d) => Number(d.getUTCDate() === 28),
  premises: (d) => Number(d.getUTCDate() === 1),
  utilities: (d) => Number(d.getUTCDate() === 5) * 3 + Number(d.getUTCDate() === 19),
  saved: (d) => Number(d.getUTCDate() === 28),
  consumables: (d, i) => (d.getUTCDay() === 6 ? 5 + (i % 4) : d.getUTCDay() === 3 ? 2 + (i % 3) : 0),
  assays: (d, i) => (d.getUTCDay() === 5 ? 3 + (i % 5) : d.getUTCDay() === 0 && i % 3 === 0 ? 4 : 0),
  travel: (d, i) =>
    d.getUTCMonth() === 7 && d.getUTCDate() > 8 && d.getUTCDate() < 23 ? 9 + (i % 7)
      : d.getUTCDay() > 0 && d.getUTCDay() < 6 && i % 2 ? 1 : 0,
  maintenance: (d, i) => (d.getUTCMonth() === 11 && d.getUTCDate() < 24 ? 5 + (i % 6) : i % 5 === 0 ? 2 + (i % 7) : 0),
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
export const everyday = ["consumables", "travel", "assays", "maintenance"];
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
