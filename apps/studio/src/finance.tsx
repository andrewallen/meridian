import { useMemo, useState } from "react";
import { ArrowLeft, CircleHelp } from "lucide-react";
import {
  Button,
  Chart,
  ChartGroup,
  WorkspacePage,
  DataTable,
  MetricBand,
  Notice,
  Panel,
  RangeSlider,
  RecordPreview,
  Status,
  formatNumber,
  type ChartProps,
  type RecordItem,
} from "@meridian/design-system";
import {
  calendar,
  earned,
  everyday,
  flow,
  fundLedger,
  goal,
  history,
  missing,
  movement,
  projection,
  reserves,
  spending,
  totalAt,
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

function fundRecord(row: (typeof fundLedger)[number], masked: boolean): RecordItem {
  const delta = row.closing - row.opening;
  return {
    id: row.id,
    title: row.fund,
    context: "Moonlight Pier Coastal Trust · " + row.stewardship,
    value: masked ? "Masked" : pounds(row.closing),
    source: "Trust ledger · 31 December 2026",
    status: (
      <Status
        quiet={row.status === "Verified"}
        tone={row.status === "Verified" ? "ok" : row.status === "Review" ? "review" : "info"}
      >
        {row.status}
      </Status>
    ),
    details: (
      <p>
        {masked
          ? "Fund figures are concealed while privacy masking is active."
          : `${row.detail} Moved by ${delta >= 0 ? "+" : ""}${pounds(delta)} from ${pounds(row.opening)} at the end of 2025.`}
      </p>
    ),
  };
}

export const financeSections = [
  { id: "finance-history", label: "Reserve history" },
  { id: "finance-movement", label: "2026 movement" },
  { id: "finance-flow", label: "Funding flow" },
  { id: "finance-calendar", label: "Daily fieldwork" },
  { id: "finance-composition", label: "Reserve holdings" },
  { id: "finance-projection", label: "Stewardship outlook" },
] as const;

export function Finance({
  masked,
  onReturnSurvey,
  onSection,
}: {
  masked: boolean;
  onReturnSurvey?: () => void;
  onSection?: (id: string) => void;
}) {
  const [category, choose] = useState<string>();
  const [monthly, setMonthly] = useState(1800);
  const chosen = spending.find((item) => item.id === category);
  const days = useMemo(() => calendar(category ? [category] : everyday), [category]);
  const ahead = useMemo(() => projection(monthly), [monthly]);
  const reached = ahead.dates.find((_, i) => (ahead.middle[i] ?? 0) >= goal)?.slice(0, 4);
  const now = totalAt(-1), before = totalAt(-5);
  const saved = spending.find((item) => item.id === "saved")!.value;
  return (
    <WorkspacePage
      id="finance"
      title="Observatory funding"
      scope="Moonlight Pier Coastal Trust · 2026 stewardship"
      actions={onReturnSurvey && (
        <Button emphasis="text" onClick={onReturnSurvey}>
          <ArrowLeft aria-hidden="true" />
          Back to survey
        </Button>
      )}
      summary={masked
          ? "Six Apache ECharts perspectives covering ten-year observatory reserves, annual grant flows, daily field expenditure and twenty-year stewardship."
          : "Moonlight Pier Coastal Trust funds the pier, Coastal Lab and field crews from research grants, partner station fees and endowment income. Totals reconcile arithmetically across all six Apache ECharts views — connecting ten-year reserve growth, 2026 funding flows, daily field spending and October’s storm deck repairs."}
      onScroll={onSection ? (event) => {
        const main = event.currentTarget;
        const y = main.getBoundingClientRect().top + 96;
        const atEnd =
          main.scrollTop > 0 &&
          main.scrollHeight - main.clientHeight - main.scrollTop < 2;
        const sections = Array.from(
          main.querySelectorAll<HTMLElement>(":scope > div[id][data-section]"),
        );
        const active = sections
          .filter((section) => section.getBoundingClientRect().top <= y)
          .pop();
        onSection(atEnd ? "finance-projection" : (active?.id ?? "finance-history"));
      } : undefined}
    >
      <MetricBand
        treatment="ruled"
        items={[
          {
            label: "Total reserves",
            value: masked ? "Masked" : pounds(now),
            change: masked
              ? undefined
              : { value: pounds(now - before) + " in 2026", direction: "up", desirability: "favorable" },
            labelAction: !masked && (
              <RecordPreview
                label="How reserves are totalled"
                icon={<CircleHelp />}
                record={{
                  id: "reserve-total",
                  title: "Total reserves",
                  context: "Moonlight Pier Coastal Trust · 31 December 2026",
                  value: pounds(now),
                  source: "Trust accounts · 2026",
                  details: (
                    <p>
                      Combined year-end balance across Endowment (£214,000), Pier freehold net of loan (£148,000), Equipment fund (£61,000) and Operating cash (£27,000). Opening balance at end of 2025 was {pounds(before)}.
                    </p>
                  ),
                }}
              />
            ),
          },
          {
            label: "Annual funding",
            value: masked ? "Masked" : pounds(earned),
            sub: masked ? undefined : "Grants, partner fees and endowment income",
          },
          {
            label: "Added to reserve",
            value: masked ? "Masked" : pounds(saved),
            sub: masked ? undefined : Math.round((100 * saved) / earned) + "% of annual funding",
          },
        ]}
      />
      <Notice quiet tone="info" title="Connected to the 2026 coastal survey">
        {masked
          ? "Operational repairs and bank-feed gaps align with the fieldwork timeline."
          : "October's storm damaged the pier deck (−£7,800) and interrupted the harbour bank feed for three days (12–14 October) — the same month Moonlight Pier missed its sample return."}
      </Notice>
      <div data-section id="finance-history" tabIndex={-1}>
      <Panel title="Explore ten-year reserve history">
        <ChartGroup heading="How did the observatory reserve grow?">
          {!masked && <p>Drag the handles below the chart, or press + and −, to zoom into a shorter period. Numbered markers track major pier and lab milestones.</p>}
          <Chart {...financeCharts.History} />
        </ChartGroup>
      </Panel>
      </div>
      <div data-section id="finance-movement" tabIndex={-1}>
      <Panel title="Explain the 2026 movement">
        <ChartGroup heading="What changed reserves this year?">
          <p>{masked ? "Reserve additions, debt repayment, investment return and storm repairs." : "Endowment return added " + pounds(16800) + ", while grant transfers added " + pounds(21600) + " — more than offsetting October storm repairs."}</p>
          <Chart {...financeCharts.Movement} />
        </ChartGroup>
      </Panel>
      </div>
      <div data-section id="finance-flow" tabIndex={-1}>
      <Panel title="Trace funding into daily fieldwork">
        <ChartGroup heading="Where did 2026 funding go?">
          {!masked && <p>Choose any expenditure category to filter the daily fieldwork calendar below.</p>}
          <Chart
            {...financeCharts.Flow}
            selected={category}
            onSelect={(id) => choose(id === category ? undefined : id)}
          />
        </ChartGroup>
      </Panel>
      </div>
      <div data-section id="finance-calendar" tabIndex={-1}>
      <Panel title="Explore daily fieldwork spending">
        <ChartGroup heading="When did field spending occur?">
          <div className="m-context-heading">
            <p>
              {chosen
                ? chosen.label + " by day."
                : "Day-to-day field operations: consumables, boat & travel, external assays and site maintenance."}
              {!masked && " The harbour bank feed sent no records for " + missing.size + " storm days in October."}
            </p>
            {chosen && <Button emphasis="text" onClick={() => choose(undefined)}>Show all field operations</Button>}
          </div>
          <Chart
            kind="calendar"
            label={(chosen?.label ?? "Field operations spending") + " by day"}
            year={2026}
            days={days}
            series={chosen?.series ?? 1}
            formatVal={pence}
            formatAxis={pounds}
          />
        </ChartGroup>
      </Panel>
      </div>
      <div data-section id="finance-composition" tabIndex={-1}>
      <Panel title="Explore and inspect reserve holdings">
        <ChartGroup heading="What do reserves hold?">
          {!masked && <p>Select any block to drill down into sub-funds. Use the trail above the chart or Backspace to return.</p>}
          <Chart {...financeCharts.Composition} />
        </ChartGroup>
        <div className="m-showcase-grid">
          <h3>Reconciled fund ledger</h3>
          <p>Open any fund to inspect its stewardship purpose and year-on-year movement.</p>
          <DataTable
            label="Observatory fund ledger"
            concealed={false}
            searchable={false}
            sortable
            rows={fundLedger}
            rowKey={(row) => row.id}
            columns={[
              {
                label: "Fund",
                value: (row) => row.fund,
                format: (_, row) => <RecordPreview record={fundRecord(row, masked)} />,
              },
              {
                label: "Status",
                value: (row) => row.status,
                format: (_, row) => (
                  <Status
                    quiet={row.status === "Verified"}
                    tone={row.status === "Verified" ? "ok" : row.status === "Review" ? "review" : "info"}
                  >
                    {row.status}
                  </Status>
                ),
              },
              {
                label: "Closing",
                numeric: true,
                value: (row) => (masked ? "Masked" : row.closing),
                format: (_, row) => (masked ? "Masked" : pounds(row.closing)),
              },
            ]}
          />
        </div>
      </Panel>
      </div>
      <div data-section id="finance-projection" tabIndex={-1}>
      <Panel title="Explain twenty-year stewardship assumptions">
        <ChartGroup heading="Where could the reserve go?">
          {masked ? <p>An illustration based on steady yearly reserve transfers and return ranges.</p> : (
            <div className="m-showcase-grid">
              <strong>Transfer {pounds(monthly)} a month to reserves</strong>
              <RangeSlider
                label="Monthly reserve transfer in pounds"
                min={0}
                max={4000}
                step={100}
                value={monthly}
                onValueChange={setMonthly}
              />
              <p role="status">
                {reached
                  ? "The middle case reaches the " + compact(goal) + " stewardship target in " + reached + "."
                  : "The middle case does not reach the " + compact(goal) + " stewardship target by 2046."}
              </p>
            </div>
          )}
          <Chart {...financeCharts.Projection} {...ahead} kind="projection" />
          <p>Assumes annual returns of 1%, 4% or 7% before inflation. Real returns and storm maintenance costs vary from year to year.</p>
        </ChartGroup>
      </Panel>
      </div>
      {onReturnSurvey && (
        <Notice
          quiet
          tone="info"
          title="Part of the Moonlight Pier 2026 annual review"
          action={
            <Button emphasis="text" onClick={onReturnSurvey}>
              Return to coastal survey
            </Button>
          }
        >
          Every operational figure in the survey — including April’s planned pier inspection, June’s calibration update and October’s storm outage — connects directly to the stewardship reserves and daily field expenditure above.
        </Notice>
      )}
    </WorkspacePage>
  );
}
