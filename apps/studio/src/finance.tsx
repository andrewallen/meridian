import { useMemo, useState } from "react";
import {
  Button,
  Chart,
  ChartGroup,
  MetricBand,
  RangeSlider,
  formatNumber,
  type ChartProps,
} from "@meridian/design-system/core";
import {
  calendar, earned, everyday, flow, goal, history, missing, movement, projection, spending, totalAt, wealth,
} from "./finance-data";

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
  History: { kind: "history", label: "Household wealth by quarter", zoom: true, ...history, ...money },
  Movement: { kind: "movement", label: "What changed household wealth in 2026", steps: movement, ...money },
  Flow: { kind: "flow", label: "Where household money went in 2026", ...flow, ...money },
  Composition: { kind: "composition", label: "What household wealth is made of", items: wealth, ...money },
  Calendar: { kind: "calendar", label: "Everyday spending by day", year: 2026, days: calendar(everyday), formatVal: pence, formatAxis: pounds },
  Projection: {
    kind: "projection", label: "Where household wealth could go", ...projection(1800),
    target: { label: "Goal", value: goal }, ...money,
  },
};

export function Finance({ masked }: { masked: boolean }) {
  const [category, choose] = useState<string>();
  const [monthly, setMonthly] = useState(1800);
  const chosen = spending.find((item) => item.id === category);
  const days = useMemo(() => calendar(category ? [category] : everyday), [category]);
  const ahead = useMemo(() => projection(monthly), [monthly]);
  const reached = ahead.dates.find((_, i) => (ahead.middle[i] ?? 0) >= goal)?.slice(0, 4);
  const now = totalAt(-1), before = totalAt(-5);
  const saved = spending.find((item) => item.id === "saved")!.value;
  return (
    <main className="m-survey" id="finance" tabIndex={0}>
      <div className="m-survey-head">
        <div>
          <small>Fictional household · 2026</small>
          <h1>Personal finance</h1>
        </div>
      </div>
      <MetricBand
        treatment="ruled"
        items={[
          {
            label: "Wealth", value: masked ? "Masked" : pounds(now),
            change: masked ? undefined : { value: pounds(now - before) + " in 2026", direction: "up", desirability: "favorable" },
          },
          { label: "Money in", value: masked ? "Masked" : pounds(earned) },
          {
            label: "Saved", value: masked ? "Masked" : pounds(saved),
            sub: masked ? undefined : Math.round((100 * saved) / earned) + "% of money in",
          },
        ]}
      />
      <ChartGroup heading="How did our wealth get here?">
        {!masked && <p>Drag the handles below the chart, or press + and −, to look at a shorter period.</p>}
        <Chart {...financeCharts.History} />
      </ChartGroup>
      <ChartGroup heading="What changed it this year?">
        <p>{masked ? "Payments in, growth and money taken out." : "Growth added " + pounds(16800) + ". We paid in more than that ourselves."}</p>
        <Chart {...financeCharts.Movement} />
      </ChartGroup>
      <ChartGroup heading="Where does our money go?">
        {!masked && <p>Choose a type of spending to see its days in the calendar below.</p>}
        <Chart
          {...financeCharts.Flow}
          selected={category}
          onSelect={(id) => choose(id === category ? undefined : id)}
        />
      </ChartGroup>
      <ChartGroup heading="When do we spend?">
        <div className="m-context-heading">
          <p>
            {chosen
              ? chosen.label + " by day."
              : "Everyday spending: groceries, travel, eating out and everything else."}
            {!masked && " The bank sent no records for " + missing.size + " days in October."}
          </p>
          {chosen && <Button emphasis="text" onClick={() => choose(undefined)}>Show everyday spending</Button>}
        </div>
        <Chart
          kind="calendar" label={(chosen?.label ?? "Everyday spending") + " by day"}
          year={2026} days={days} series={chosen?.series ?? 1} formatVal={pence} formatAxis={pounds}
        />
      </ChartGroup>
      <ChartGroup heading="What is it made of?">
        {!masked && <p>Select a block to open it. Use the trail above the chart to go back.</p>}
        <Chart {...financeCharts.Composition} />
      </ChartGroup>
      <ChartGroup heading="Where could it go?">
        {masked ? <p>An illustration based on steady yearly growth.</p> : (
          <div className="m-showcase-grid">
            <strong>Save {pounds(monthly)} a month</strong>
            <RangeSlider label="Monthly saving in pounds" min={0} max={4000} step={100} value={monthly} onValueChange={setMonthly} />
            <p role="status">
              {reached ? "The middle case reaches " + compact(goal) + " in " + reached + "." : "The middle case does not reach " + compact(goal) + " by 2046."}
            </p>
          </div>
        )}
        <Chart {...financeCharts.Projection} {...ahead} kind="projection" />
        <p>Assumes growth of 1%, 4% or 7% every year, before inflation. Real returns vary from year to year.</p>
      </ChartGroup>
    </main>
  );
}
