import { Activity, useState } from "react";
import {
  ChartGroup,
  CollapsibleSection,
  RadioField,
  type WaterfallReading,
  ComparisonChart,
  Matrix,
  Panel,
  RecordPreview,
  SankeyDiagram,
  ScatterPlot,
  TargetBar,
  ToggleChoice,
  WaterfallChart,
  useRecords,
} from "@meridian/design-system";

export const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
export const counts = [18, 20, 19, 0, 23, 21, 24, 26, 25, null, 27, 30];
export const samples = counts.flatMap((count, month) =>
  Array.from({ length: count ?? 0 }, (_, i) => ({
    id:
      "MP-" +
      String(month + 1).padStart(2, "0") +
      "-" +
      String(i + 1).padStart(2, "0"),
    month,
    material: i % 3 === 0 ? "Sediment" : "Water",
    batch: 1 + Math.floor(i / 5),
    // A single late container in larger, completed batches needs a retest.
    outcome: month === 11 ? "Pending" : i === 23 ? "Retest" : "Accepted",
  })),
);
const turnaround = [
  2.1,
  2.8,
  2.5,
  null,
  3.6,
  2.4,
  3.2,
  4.1,
  3.4,
  null,
  3.9,
  4.3,
];
const readings = counts.map((n, i) => {
  const items = samples.filter((s) => s.month === i);
  const material = (name: string) =>
    n === null ? null : items.filter((s) => s.material === name).length;
  return {
    id: String(i),
    label: months[i].slice(0, 3),
    a: material("Water"),
    b: material("Sediment"),
    x: n,
    y: turnaround[i],
    size: material("Sediment"),
  };
});
function entry(
  title: string,
  value: string,
  description: string,
  context = "Laboratory review",
) {
  return {
    id: context + "-" + title,
    title,
    context: "Moonlight Pier · " + context,
    value,
    source: "Survey log · 2026",
    details: <p>{description}</p>,
  };
}
// Keep simulations local to the figure. Changing a scenario must dismiss a
// previously selected record, even if its month still exists in the new data.
const scenarios: Record<string, string[]> = {
  Materials: ["Seasonal targets", "Difference from plan"],
  Performance: [
    "On plan",
    "Above plan",
    "Awaiting count",
    "No forecast",
    "Signed variance",
  ],
  Reconciliation: ["Late delivery", "Missing adjustment"],
  Flow: ["Batch annotations"],
  Turnaround: [
    "Group by workload",
    "Missing sample size",
    "Time target only",
    "No observations",
  ],
  Coverage: ["Incomplete reports", "Without totals", "Return rates"],
};
function useScenario(name: string) {
  const [choice, choose] = useState("Survey data");
  const records = useRecords();
  const simulated = choice !== "Survey data";
  const controls = (
    <CollapsibleSection
      summary={
        "Explore " +
        name.toLowerCase() +
        " scenarios" +
        (simulated ? " · " + choice : "")
      }
    >
      <RadioField
        label={name + " scenario"}
        value={choice}
        options={["Survey data", ...scenarios[name]]}
        onChange={(v) => {
          records.close();
          choose(v);
        }}
      />
    </CollapsibleSection>
  );
  return { choice, controls, simulated };
}

// The charts conceal themselves through the workspace privacy state.
// `masked` only withholds the figures in Studio's own explanatory text.
export function Materials({
  start = 0,
  stacked = false,
  masked = false,
}: {
  start?: number;
  stacked?: boolean;
  masked?: boolean;
}) {
  const { choice, controls, simulated } = useScenario("Materials");
  const signed = choice === "Difference from plan";
  const data = readings.slice(start).map((d) => ({
    ...d,
    key: d.id,
    a: signed && d.a !== null ? d.a - 16 : d.a,
    b: signed && d.b !== null ? d.b - 8 : d.b,
    reference: Number(d.id) % 3 === 2 ? 28 : 22,
  }));
  const description = signed
    ? "Water and sediment compared with plans of 16 and 8 samples per month."
    : simulated
      ? "The combined plan rises from 22 to 28 samples in the final month of each quarter."
      : "The monthly target covers both materials together.";
  return (
    <>
      <ComparisonChart
        key={choice}
        initialKey={simulated ? "11" : undefined}
        data={data}
        aLabel="Water"
        bLabel="Sediment"
        formatVal={(n) => (signed && n > 0 ? "+" + n : String(n))}
        arrangement={
          signed ? undefined : simulated || stacked ? "stacked" : "grouped"
        }
        reference={
          signed
            ? { label: "Plan", value: 0 }
            : simulated
              ? { label: "Seasonal plan", combined: true }
              : {
                  label: "Combined monthly target",
                  value: 24,
                  combined: true,
                }
        }
        pointPreview={(i, k, point) => {
          const n = data[i][k];
          return (
            <RecordPreview
              point={point}
              record={entry(
                months[start + i] + " · " + (k === "a" ? "Water" : "Sediment"),
                n === null ? "Missing" : n + (signed ? " vs plan" : " samples"),
                n === null ? "No return was received." : description,
                simulated ? "Simulation · Sample material" : "Sample material",
              )}
            />
          );
        }}
      />
      {simulated && !masked && <p>Simulation · {description}</p>}
      {controls}
    </>
  );
}

export function LabChart({
  view,
  start = 0,
  masked = false,
}: {
  view: string;
  start?: number;
  masked?: boolean;
}) {
  const { choice, controls, simulated } = useScenario(view);
  const log = samples.filter((s) => s.month >= start);
  const total = log.length;
  const accepted = log.filter((s) => s.outcome === "Accepted").length;
  const pending = log.filter((s) => s.outcome === "Pending").length;
  const retest = total - accepted - pending;
  const target = (12 - start) * 24;
  const period = months[start] + " – December 2026";
  const note = period + " · October has no return. December is provisional.";
  if (view === "Performance") {
    const variance = choice === "Signed variance";
    const actual =
      choice === "Awaiting count"
        ? null
        : choice === "On plan"
          ? target
          : choice === "Above plan"
            ? target + 6
            : variance
              ? total - target
              : total;
    const goal = variance ? 0 : target;
    const estimate = choice === "No forecast" ? null : (actual ?? total) + 24;
    const status =
      actual === null
        ? "Awaiting count"
        : actual === goal
          ? "On plan"
          : actual > goal
            ? actual - goal + " above plan"
            : goal - actual + " below plan";
    const detail = simulated
      ? "Simulation · " +
        status +
        ". " +
        (variance ? "Positive values exceed the plan. " : "") +
        (estimate === null
          ? "No forecast available."
          : "Forecast of " +
            estimate +
            " samples" +
            (variance ? " relative to plan" : "") +
            ".")
      : "Plan for 24 samples per month. A late October return of 24 would bring the " +
        total +
        " samples received to " +
        (total + 24) +
        ".";
    const label = variance ? "Difference from plan" : "Samples received";
    return (
      <>
        <TargetBar
          label={label}
          actual={actual}
          target={goal}
          min={variance ? -60 : 0}
          max={variance ? 30 : Math.ceil((target * 1.1) / 10) * 10}
          forecast={estimate}
          status={status}
          formatVal={(n) => (variance && n > 0 ? "+" + n : String(n))}
          bands={
            variance
              ? [
                  {
                    from: -60,
                    to: -24,
                    label: "Critical shortfall",
                    tone: "critical",
                  },
                  { from: -24, to: 0, label: "Below plan", tone: "review" },
                  { from: 0, to: 30, label: "On track", tone: "ok" },
                ]
              : [
                  {
                    from: 0,
                    to: Math.ceil(target * 0.8) - 1,
                    label: "Below 80%",
                    tone: "review",
                  },
                  {
                    from: Math.ceil(target * 0.8),
                    to: target - 1,
                    label: "Approaching target",
                    tone: "muted",
                  },
                  {
                    from: target,
                    to: Math.ceil((target * 1.1) / 10) * 10,
                    label: "Target met",
                    tone: "ok",
                  },
                ]
          }
          pointPreview={(point) => (
            <RecordPreview
              point={point}
              record={entry(
                label,
                actual === null
                  ? "Missing"
                  : variance
                    ? status
                    : actual + " of " + target,
                simulated
                  ? detail
                  : note +
                      " The forecast assumes a late return of 24 samples for October.",
                simulated ? "Simulation · Laboratory review" : undefined,
              )}
            />
          )}
        />
        {!masked && <p>{detail}</p>}
        {controls}
      </>
    );
  }
  if (view === "Reconciliation") {
    const missing = choice === "Missing adjustment";
    const steps: WaterfallReading[] = [
      { id: "opening", label: "Opening", kind: "anchor", value: total },
      {
        id: "delivery",
        label: "Late delivery",
        kind: "delta",
        value: 12,
        tone: "ok",
      },
      {
        id: "correction",
        label: "Correction",
        kind: "gap",
        value: missing ? null : -2,
        tone: "warn",
      },
      {
        id: "pending",
        label: "Pending",
        kind: "delta",
        value: -pending,
        provisional: true,
      },
      {
        id: "checked",
        label: "Recount",
        kind: "subtotal",
        value: total + 10 - pending,
      },
      {
        id: "accepted",
        label: "Passed",
        kind: "total",
        value: total + 10 - pending - retest,
      },
    ];
    if (retest)
      steps.splice(-1, 0, {
        id: "retest",
        label: "Retest",
        kind: "delta",
        value: -retest,
      });
    const explanation = missing
      ? "The correction is unknown. The running total stays unknown until the independent recount."
      : "Twelve late arrivals include two duplicates. Ten additional samples pass review.";
    return (
      <>
        <WaterfallChart
          unit="samples"
          tableLabel="Sample reconciliation"
          target={target}
          steps={
            simulated
              ? steps
              : [
                  {
                    id: "received",
                    label: "Received",
                    kind: "anchor",
                    value: total,
                    detail:
                      "Every registered sample, including provisional arrivals.",
                  },
                  {
                    id: "pending",
                    label: "Pending",
                    kind: "delta",
                    value: -pending,
                    provisional: true,
                    detail: "December samples await verification.",
                  },
                  {
                    id: "checked",
                    label: "Reviewed",
                    kind: "subtotal",
                    value: total - pending,
                    detail: "All arrivals except the provisional batch.",
                  },
                  {
                    id: "retest",
                    label: "Retest",
                    kind: "delta",
                    value: -retest,
                    detail: "Set aside for another laboratory check.",
                  },
                  {
                    id: "accepted",
                    label: "Accepted",
                    kind: "total",
                    value: accepted,
                    detail: "Reviewed samples that passed the first check.",
                  },
                ]
          }
          pointPreview={(s, point) => (
            <RecordPreview
              point={point}
              record={entry(
                s.label,
                s.value === null ? "Missing" : s.value + " samples",
                simulated ? explanation : (s.detail ?? note),
                simulated
                  ? "Simulation · Reconciliation"
                  : "Sample reconciliation",
              )}
            />
          )}
        />
        {masked ? null : simulated ? (
          <p>Simulation · {explanation}</p>
        ) : (
          <p>
            {accepted} accepted, {retest} awaiting retest and {pending} pending
            review. The collection plan is {target} samples.
          </p>
        )}
        {controls}
      </>
    );
  }
  if (view === "Flow") {
    const materials = ["Water", "Sediment"].map((label) => ({
      label,
      id: label,
      column: 0,
      sub: simulated ? "Intake" : undefined,
      value: log.filter((s) => s.material === label).length,
    }));
    const outcomes = [
      {
        id: "Accepted",
        label: "Accepted",
        value: accepted,
        tone: "ok" as const,
      },
      { id: "Retest", label: "Retest", value: retest, tone: "warn" as const },
      {
        id: "Pending",
        label: "Pending",
        value: pending,
        tone: "muted" as const,
      },
    ].filter((o) => o.value > 0);
    return (
      <>
        <SankeyDiagram
          unit="samples"
          columns={["Material", "Laboratory", "Outcome"]}
          tableLabel="Sample processing"
          nodes={[
            ...materials,
            {
              id: "Lab",
              label: "Coastal lab",
              column: 1,
              value: total,
              sub: simulated ? "Receiving" : undefined,
            },
            ...outcomes.map((o) => ({ ...o, column: 2 })),
          ]}
          links={[
            ...materials.map((m) => ({
              id: m.id,
              source: m.id,
              target: "Lab",
              value: m.value,
              count: simulated
                ? new Set(
                    log
                      .filter((s) => s.material === m.id)
                      .map((s) => s.month + "-" + s.batch),
                  ).size
                : undefined,
              note: simulated
                ? "batches containing " + m.label.toLowerCase()
                : undefined,
            })),
            ...outcomes.map((o) => ({ ...o, source: "Lab", target: o.id })),
          ]}
          pointPreview={(item, point) => (
            <RecordPreview
              point={point}
              record={entry(
                "source" in item
                  ? item.source + " → " + item.target
                  : item.label,
                item.value + " samples",
                "source" in item && item.note
                  ? item.count +
                      " " +
                      item.note +
                      ". Batches can contain both materials."
                  : note + " Each sample passes through the lab once.",
                "Sample processing",
              )}
            />
          )}
        />
        {!masked && <p>
          {total} samples pass through Coastal lab. The incoming and outgoing
          links represent the same samples at different stages.
          {simulated &&
            " Inspect an incoming link for its batch count. A batch may contain both materials."}
        </p>}
        {controls}
      </>
    );
  }
  const grouped = choice === "Group by workload";
  const points =
    choice === "No observations"
      ? []
      : readings.slice(start).map((d) => ({
          ...d,
          group:
            grouped && d.x !== null
              ? d.x >= 27
                ? "27 or more"
                : "Under 27"
              : undefined,
          size:
            choice === "Missing sample size" && d.id === "11" ? null : d.size,
        }));
  return (
    <>
      <ScatterPlot
        label="Laboratory turnaround"
        points={points}
        missingNote={
          start === 0
            ? "April received no samples. October has no recorded return."
            : "October has no recorded return."
        }
        xLabel="Samples received"
        yLabel="Days to log"
        sizeLabel="Sediment samples"
        xTarget={choice === "Time target only" ? undefined : 24}
        formatY={grouped ? (n) => n.toFixed(1) : undefined}
        yTarget={3}
        pointPreview={(i, point) => {
          const p = points[i];
          return (
            <RecordPreview
              point={point}
              record={entry(
                months[start + i] + " 2026",
                p.y === null ? "No processing time" : p.y + " days",
                p.x === null
                  ? "No return was received."
                  : p.size === null
                    ? "Simulation · The sediment count is unavailable."
                    : p.x +
                      " samples received, including " +
                      p.size +
                      " sediment samples.",
                "Time to log samples",
              )}
            />
          );
        }}
      />
      {masked ? null : points.length === 0 ? (
        <p>Simulation · Processing times have yet to arrive.</p>
      ) : (
        <p>
          Each point is a month. Larger circles indicate more sediment samples.
          The lab aims to log arrivals within three days.
          {choice === "Missing sample size" &&
            " Simulation · The open December marker has no sediment count."}
        </p>
      )}
      {controls}
    </>
  );
}

export function Processing({
  start,
  masked,
  requestedView,
}: {
  start: number;
  masked: boolean;
  requestedView?: { name: string; token: number };
}) {
  const views = ["Performance", "Reconciliation", "Flow", "Turnaround"];
  const [view, set] = useState(views[0]);
  const [appliedToken, setAppliedToken] = useState(0);
  if (
    requestedView &&
    requestedView.token !== appliedToken &&
    views.includes(requestedView.name)
  ) {
    setAppliedToken(requestedView.token);
    set(requestedView.name);
  }
  const records = useRecords();
  return (
    <Panel title="Laboratory review">
      <p>
        {masked
          ? "Trace how collected bottles move through Coastal Lab across plan progress, reconciliation, material flow and turnaround."
          : "Trace how Moonlight Pier’s collected bottles move through Coastal Lab: yield against the 24-sample monthly plan, reconciliation into accepted, retest and pending outcomes, material flow into lab benches, and turnaround against the three-day target."}
      </p>
      <ChartGroup
          heading={
            <ToggleChoice
              label="Laboratory view"
              options={views}
              value={view}
              onChange={(v) => {
                records.close();
                set(v);
              }}
            />
          }
        >
          {views.map((name) => (
            <Activity key={name} mode={view === name ? "visible" : "hidden"}>
              <LabChart view={name} start={start} masked={masked} />
            </Activity>
          ))}
        </ChartGroup>
    </Panel>
  );
}

export function Coverage({ start = 0, masked = false }: { start?: number; masked?: boolean }) {
  const records = useRecords();
  const { choice, controls } = useScenario("Coverage");
  const incomplete = choice === "Incomplete reports";
  const rates = choice === "Return rates";
  const [mode, set] = useState("Status");
  const rows = ["Moonlight Pier", "Lantern Bay", "West Beach"].map((label) => ({
    label,
    id: label,
  }));
  const columns = [0, 3, 6, 9]
    .filter((i) => i >= start)
    .map((i) => ({ id: String(i), label: "Q" + (1 + i / 3) }));
  const returns = [
    counts.map((n) => n !== null),
    counts.map((_, i) => ![1, 7].includes(i)),
    counts.map((_, i) => ![0, 2, 6, 9, 10, 11].includes(i)),
  ];
  const cells = rows.flatMap((row, i) =>
    columns
      .filter((c) => !(incomplete && i === 1 && c.id === "6"))
      .map((c) => {
        if (incomplete && i === 1 && c.id === "9")
          return {
            rowId: row.id,
            columnId: c.id,
            value: null,
            status: "Unknown",
            tone: undefined,
          };
        const value = returns[i].slice(+c.id, +c.id + 3).filter(Boolean).length;
        return {
          rowId: row.id,
          columnId: c.id,
          value,
          status: value === 3 ? "Complete" : value === 0 ? "None" : "Partial",
          tone:
            mode === "Intensity"
              ? undefined
              : value === 3
                ? ("ok" as const)
                : value === 0
                  ? ("critical" as const)
                  : ("review" as const),
        };
      }),
  );
  return (
    <>
      <ToggleChoice
        label="Coverage shading"
        options={["Status", "Intensity"]}
        value={mode}
        onChange={(v) => {
          records.close();
          set(v);
        }}
      />
      <Matrix
        label="Station"
        rows={rows}
        columns={columns}
        cells={cells}
        scale={mode === "Intensity" ? [0, 3] : undefined}
        formatVal={rates ? (n) => Math.round((100 * n) / 3) + "%" : undefined}
        totals={
          choice === "Without totals" || rates
            ? undefined
            : {
                label: "Returns",
                values: Object.fromEntries(
                  columns.map((c) => [
                    c.id,
                    incomplete && +c.id >= 6
                      ? null
                      : cells.reduce(
                          (n, cell) =>
                            n +
                            (cell.columnId === c.id ? (cell.value ?? 0) : 0),
                          0,
                        ),
                  ]),
                ),
              }
        }
        preview={(cell, action) => (
          <RecordPreview
            action={action}
            record={entry(
              cell.rowId + " · Q" + (1 + Number(cell.columnId) / 3),
              cell.value === null
                ? "Simulation · Return count unknown"
                : cell.value + " of 3 returns",
              "A submitted report counts even if no samples were collected. Only Moonlight Pier contributes samples to this survey.",
              "Reporting coverage",
            )}
          />
        )}
      />
      {!masked && <p>
        Monthly returns received per quarter. A return with zero samples still
        counts. Partner stations report separately.
        {incomplete &&
          " Simulation · Lantern Bay has incomplete records. Missing totals are shown as dashes. West Beach recorded zero returns in Q4."}
        {rates &&
          " Rates show the proportion of three monthly returns received."}
      </p>}
      {controls}
    </>
  );
}
