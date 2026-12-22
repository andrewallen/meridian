import type { SankeyLink, SankeyNode } from "./sankey";
import type { WaterfallReading } from "./waterfall";

// Engine-neutral readings. The plot, the keyboard, the tooltip and the table
// all describe the same values, so none can disagree with another.
export interface ChartEvent {
  date: string;
  label: string;
}
export interface ChartPart {
  id: string;
  label: string;
  /** Leaf amount. A part with children is the sum of its children. */
  value?: number;
  /** Chart colour from 1 to 7. Children inherit it. */
  series?: number;
  children?: readonly ChartPart[];
}
export type ChartFlowNode = SankeyNode & {
  /** Chart colour from 1 to 7. Links take it from the end that has one. */
  series?: number;
  /** Set to false when choosing this item does nothing. */
  selectable?: boolean;
};
export type ChartSpec =
  /** How did it get here? Stacked amounts over time, with dated events. */
  | {
      kind: "history";
      dates: readonly string[];
      series: readonly {
        id: string;
        label: string;
        values: readonly (number | null)[];
        series?: number;
      }[];
      events?: readonly ChartEvent[];
      /** Add a draggable range below the plot. */
      zoom?: boolean;
    }
  /** What changed it? The same steps as WaterfallChart. */
  | { kind: "movement"; steps: readonly WaterfallReading[] }
  /** Where does it go? The same nodes and links as SankeyDiagram. */
  | {
      kind: "flow";
      nodes: readonly ChartFlowNode[];
      links: readonly SankeyLink[];
    }
  /** What is it made of? Blocks open into their parts. */
  | { kind: "composition"; items: readonly ChartPart[] }
  /** When does it happen? One cell per day. Null means no record. */
  | {
      kind: "calendar";
      year: number;
      days: readonly { date: string; value: number | null }[];
      series?: number;
    }
  /** Where could it go? Recorded values, then a middle case and its range. */
  | {
      kind: "projection";
      dates: readonly string[];
      actual: readonly (number | null)[];
      low: readonly (number | null)[];
      middle: readonly (number | null)[];
      high: readonly (number | null)[];
      target?: { label: string; value: number };
    };

export interface Reading {
  id?: string;
  title: string;
  lines: [name: string, value: string][];
  /** Where the engine draws it. */
  seriesIndex: number;
  dataIndex: number;
}
export interface Description {
  readings: Reading[];
  headers: string[];
  rows: string[][];
}
type Of<K extends ChartSpec["kind"]> = Extract<ChartSpec, { kind: K }>;

export const known = (v: number | null | undefined): v is number =>
  typeof v === "number" && Number.isFinite(v);

const percent = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 1,
});
const dates = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export const day = (iso: string) => dates.format(new Date(iso + "T00:00:00Z"));

export function partValue(part: ChartPart): number {
  return part.children?.length
    ? part.children.reduce((sum, child) => sum + partValue(child), 0)
    : known(part.value)
      ? part.value
      : 0;
}
export function findPart(
  items: readonly ChartPart[],
  id: string | undefined,
  path: ChartPart[] = [],
): ChartPart[] | undefined {
  if (id === undefined) return [];
  for (const part of items) {
    const here = [...path, part];
    if (part.id === id) return here;
    const below = part.children && findPart(part.children, id, here);
    if (below?.length) return below;
  }
}

/** Running totals. An unknown step leaves every later total unknown until a
 * declared total resets it. */
export function movements(steps: Of<"movement">["steps"]) {
  let total: number | null = 0;
  return steps.map((step) => {
    const fixed = step.kind !== "delta" && step.kind !== "gap";
    const start: number | null = fixed ? 0 : total;
    total = start !== null && known(step.value) ? start + step.value : null;
    return { step, fixed, start, end: total };
  });
}

/** A round scale for the steps. Small changes between large totals would be
 * invisible from zero, so the scale may start higher and says so. */
export function movementScale(steps: Of<"movement">["steps"]) {
  const ends = movements(steps).flatMap(({ start, end, fixed }) => [fixed ? null : start, end]).filter(known);
  const low = Math.min(...ends), high = Math.max(...ends);
  const raised = low > 0 && high - low < high * 0.35 && high > low;
  const bottom = raised ? low - (high - low) * 0.5 : Math.min(0, low);
  const top = raised ? high + (high - low) * 0.15 : Math.max(0, high) * 1.06;
  const rough = (top - bottom || 1) / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const interval = [1, 2, 2.5, 5, 10].find((n) => n * power >= rough)! * power;
  return {
    raised, interval,
    min: Math.floor(bottom / interval) * interval,
    max: Math.ceil(top / interval) * interval,
  };
}

/** Four steps from the quartiles of the days above zero. */
export function calendarLevels(days: Of<"calendar">["days"]) {
  const sorted = days
    .map((d) => d.value)
    .filter((v): v is number => known(v) && v > 0)
    .sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.floor(q * (sorted.length - 1))] ?? 0;
  const cuts = [at(0.25), at(0.5), at(0.75)];
  return {
    cuts,
    level: (v: number) => (v <= 0 ? 0 : 1 + cuts.filter((cut) => v > cut).length),
  };
}

export function describe(
  spec: ChartSpec,
  format: (value: number) => string,
  root?: string,
): Description {
  const amount = (v: number | null | undefined) =>
    known(v) ? format(v) : "No value";
  switch (spec.kind) {
    case "history": {
      const at = (i: number) => spec.series.map((s) => s.values[i] ?? null);
      const total = (i: number) =>
        at(i).every(known)
          ? format(at(i).reduce<number>((sum, v) => sum + v!, 0))
          : "Incomplete";
      return {
        readings: spec.dates.map((date, i) => ({
          title: day(date),
          lines: [
            ["Total", total(i)],
            ...[...spec.series]
              .reverse()
              .map((s): [string, string] => [s.label, amount(s.values[i])]),
            ...(spec.events ?? [])
              .filter(
                (e) => e.date <= date && (i === 0 || e.date > spec.dates[i - 1]),
              )
              .map((e): [string, string] => [e.label, day(e.date)]),
          ],
          seriesIndex: Math.max(0, at(i).findIndex(known)),
          dataIndex: i,
        })),
        headers: ["Date", ...spec.series.map((s) => s.label), "Total"],
        rows: spec.dates.map((date, i) => [
          day(date),
          ...at(i).map(amount),
          total(i),
        ]),
      };
    }
    case "projection": {
      const range = (i: number) =>
        known(spec.low[i]) && known(spec.high[i])
          ? format(spec.low[i]!) + " to " + format(spec.high[i]!)
          : "—";
      return {
        readings: spec.dates.map((date, i) => ({
          title: day(date),
          lines: known(spec.actual[i])
            ? [["Recorded", format(spec.actual[i]!)]]
            : [
                ["Middle case", amount(spec.middle[i])],
                ["Range", range(i)],
              ],
          seriesIndex: known(spec.actual[i]) ? 2 : 3,
          dataIndex: i,
        })),
        headers: ["Date", "Recorded", "Low", "Middle", "High"],
        rows: spec.dates.map((date, i) => [
          day(date),
          ...[spec.actual[i], spec.low[i], spec.middle[i], spec.high[i]].map(
            (v) => (known(v) ? format(v) : "—"),
          ),
        ]),
      };
    }
    case "movement": {
      const steps = movements(spec.steps);
      const value = (v: number | null) => (known(v) ? format(v) : "Unknown");
      return {
        readings: steps.map(({ step, fixed, end }, i) => ({
          id: step.id,
          title: step.label,
          lines: [
            [step.provisional ? "Provisional" : fixed ? "Total" : "Change", value(step.value)],
            ...(fixed ? [] : [["Running total", value(end)] as [string, string]]),
            ...(step.detail ? [["Note", step.detail] as [string, string]] : []),
          ],
          seriesIndex: 1,
          dataIndex: i,
        })),
        headers: ["Step", "Value", "Running total"],
        rows: steps.map(({ step, end }) => [
          step.label + (step.provisional ? " · Provisional" : ""),
          value(step.value),
          value(end),
        ]),
      };
    }
    case "flow": {
      const name = new Map(spec.nodes.map((n) => [n.id, n.label]));
      const out = new Map<string, number>();
      for (const l of spec.links)
        out.set(l.source, (out.get(l.source) ?? 0) + l.value);
      const share = (l: SankeyLink) => percent.format(l.value / out.get(l.source)!);
      return {
        readings: spec.nodes.map((n, i) => ({
          id: n.id,
          title: n.label,
          lines: [
            ["Amount", format(n.value)],
            ...spec.links
              .filter((l) => l.target === n.id)
              .map((l): [string, string] => [
                "Share of " + name.get(l.source),
                share(l),
              ]),
          ],
          seriesIndex: 0,
          dataIndex: i,
        })),
        headers: ["From", "To", "Amount", "Share"],
        rows: spec.links.map((l) => [
          name.get(l.source) ?? "Unknown",
          name.get(l.target) ?? "Unknown",
          format(l.value),
          share(l),
        ]),
      };
    }
    case "composition": {
      const path = findPart(spec.items, root) ?? [];
      const parts = path.at(-1)?.children ?? spec.items;
      const whole = parts.reduce((sum, p) => sum + Math.max(0, partValue(p)), 0);
      const share = (p: ChartPart) => {
        const v = partValue(p);
        return v > 0 && whole ? percent.format(v / whole) : "—";
      };
      return {
        readings: parts
          .filter((p) => partValue(p) > 0)
          .map((p) => ({
            id: p.id,
            title: p.label,
            lines: [
              ["Amount", format(partValue(p))],
              ["Share of " + (path.at(-1)?.label ?? "total"), share(p)],
              ...(p.children?.length
                ? [["Parts", String(p.children.length)] as [string, string]]
                : []),
            ],
            seriesIndex: 0,
            dataIndex: -1,
          })),
        headers: ["Part", "Amount", "Share"],
        rows: parts.map((p) => [p.label, format(partValue(p)), share(p)]),
      };
    }
    case "calendar":
      return {
        readings: spec.days.map((d, i) => ({
          title: day(d.date),
          lines: [["Amount", known(d.value) ? format(d.value) : "No record"]],
          seriesIndex: 0,
          dataIndex: i,
        })),
        headers: ["Date", "Amount"],
        rows: spec.days.map((d) => [
          day(d.date),
          known(d.value) ? format(d.value) : "No record",
        ]),
      };
  }
}
