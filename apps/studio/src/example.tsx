import { QualityMetrics } from "./quality-metrics";
import { Stations, Configuration } from "./survey";
import { StationProfileChart } from "./echarts-examples";
import {
  ArrowRight,
  CircleHelp,
  Info,
  Maximize2,
  PanelRight,
  MessageSquare,
} from "lucide-react";
import { Activity, useState } from "react";
import {
  ChartGroup,
  WorkspacePage,
  ComparisonChart,
  CollapsibleSection,
  AllocationBar,
  IntervalBar,
  LinkedViews,
  ProportionalBar,
  ToggleChoice,
  Timeline,
  Notice,
  PageNav,
  BooleanField,
  RecordPreview,
  useRecords,
  type RecordItem,
  MetricBand,
  SegmentedTabs,
  Button,
  SelectMenu,
  DataTable,
  Trend,
  Panel,
  HelpTip,
  Status,
  formatNumber,
  type Series,
} from "@meridian/design-system";
import {counts,months,samples,Processing,Materials,Coverage} from "./processing";
const periods = ["Full year", "Last six months", "Last three months"];

function reading(row: {
  id: string;
  name: string;
  state: string;
  detail: string;
}): RecordItem {
  const { state, detail } = row;
  return {
    id: row.id,
    title: row.name,
    context: "Moonlight Pier · Monthly return",
    value: detail,
    source: "Survey log · 31 December 2026",
    status: (
      <Status
        quiet={state === "Recorded"}
        tone={
          state === "Recorded" ? "ok" : state === "Missing" ? "review" : "info"
        }
      >
        {state}
      </Status>
    ),
    details: (
      <p>
        {state === "Missing"
          ? "A severe October harbour storm damaged the pier deck and prevented field submission. No return was submitted, so October is excluded from the total rather than counted as zero."
          : state === "Provisional"
            ? "Post-storm recovery batch awaiting final Coastal Lab sign-off before the 2026 survey log closes."
            : detail === "0 samples"
              ? "Planned spring deck inspection closed the pier during the April window. The crew logged a confirmed zero return, which counts as a reported month."
              : "Verified monthly return counting water and sediment bottles delivered to Coastal Lab."}
      </p>
    ),
  };
}

export function Overlays({ masked }: { masked: boolean }) {
  const { show, dockable, compact } = useRecords();
  const may = {
    wide: true,
    ...reading({
      id: "SUR-5",
      name: "May 2026",
      state: "Recorded",
      detail: masked ? "Masked" : "23 samples",
    }),
  };
  return (
    <>
      <div className="m-record-summary">
        <div className="m-record-heading">
          <div>
            <strong>May 2026</strong>
            <div>Moonlight Pier · {may.value}</div>
          </div>
          <Status tone="ok" quiet>
            Recorded
          </Status>
        </div>
        <div className="m-showcase-row">
          <RecordPreview
            record={may}
            action={
              <Button emphasis="text">
                <MessageSquare aria-hidden="true" />
                Small popover
              </Button>
            }
          />
          <Button
            emphasis="text"
            onClick={(e) => show(may, "dialog", e.currentTarget)}
          >
            <Maximize2 aria-hidden="true" />
            Large popup
          </Button>
          {dockable && (
            <Button
              emphasis="text"
              onClick={(e) => show(may, "inspector", e.currentTarget)}
            >
              <PanelRight aria-hidden="true" />
              Inspector sidebar
            </Button>
          )}
          <HelpTip delay={400} label={`May 2026 · ${may.value} · Recorded`}>
            <Button emphasis="text">
              <Info size={16} />
              Tooltip
            </Button>
          </HelpTip>
        </div>
      </div>
      {!dockable && (
        <p>
          The inspector sidebar is available on wider screens.
          {compact && " Previews open as dialogues on this screen."}
        </p>
      )}
    </>
  );
}

export function Example({
  onSection,
  onJump,
  requestedLabView,
  masked,
}: {
  masked: boolean;
  onSection: (key: string) => void;
  onJump?: (id: string, labView?: string) => void;
  requestedLabView?: { name: string; token: number };
}) {
  const records = useRecords();
  const [tab, setTab] = useState("summary");
  const [period, setPeriod] = useState(periods[0]);
  const [quarter, chooseQuarter] = useState("All quarters"),
    [state, chooseState] = useState("All statuses");
  const start = period === periods[0] ? 0 : period === periods[1] ? 6 : 9;
  const series: Series = {
    labels: months.slice(start).map((m) => m.slice(0, 3)),
    values: counts.slice(start),
    base: 24,
    period: "2026",
    unit: "months",
    format: (n) => formatNumber(n) + " samples",
  };
  const linkKeys = series.values.map((_, i) => String(start + i));
  const rows = series.values.map((n, i) => ({
    id: "SUR-" + (start + i + 1),
    month: String(start + i),
    name: months[start + i] + " 2026",

    group: "Q" + (1 + Math.floor((start + i) / 3)),

    state:
      n === null ? "Missing" : start + i === 11 ? "Provisional" : "Recorded",
    detail:
      n === null ? "No observation" : masked ? "Masked" : series.format(n),
    count: masked && n !== null ? "Masked" : n,
  }));
  const recorded = series.values.filter((n): n is number => n !== null);
  const total = recorded.reduce((a, b) => a + b, 0);
  const previous = prior.slice(start).reduce((sum, n) => sum + n, 0);
  const october = rows.find((row) => row.state === "Missing")!;
  // Every monthly view shares the month number, so one month can be marked in
  // the line, the bars and both tables. An open record keeps its month marked.
  const [, monthly, bar] =
    records.current?.record.id.match(/^(?:SUR-(\d+)|bar-2026-(\d+))$/) ?? [];
  const selected = monthly
    ? String(+monthly - 1)
    : bar && String(start + +bar);
  return (
    <LinkedViews selected={selected}>
      <WorkspacePage
        title="Moonlight Pier"
        scope="Moonlight Pier Coastal Observatory · 2026 annual review"
        headingId="summary"
        actions={
          <>
            {onJump && (
              <Button emphasis="text" onClick={() => onJump("finance")}>
                Observatory funding
                <ArrowRight aria-hidden="true" />
              </Button>
            )}
            <SelectMenu
              label="Period"
              value={period}
              options={periods}
              onValueChange={(value) => {
                records.close();

                setPeriod(value);
                chooseQuarter("All quarters");
                chooseState("All statuses");
              }}
            />
          </>
        }
        summary={masked
            ? "Annual coastal monitoring review covering monthly sampling, Coastal Lab processing, the three-station coastal network and Trust stewardship funding. Figures are currently concealed."
            : `Moonlight Pier Coastal Observatory tracks water and seabed sediment along the East coast against a 24-sample monthly plan (${formatNumber(rows.length * 24)} for this period). Across ${recorded.length} of ${rows.length} returns, crews logged ${formatNumber(total)} samples (${Math.round((100 * total) / (rows.length * 24))}% of plan): ${start === 0 ? "April recorded a planned deck-inspection zero, " : ""}June tightened calibration protocols, October’s harbour storm left a missing return, and December’s ${counts[11]} catch-up samples await Coastal Lab sign-off.`}
        onScroll={(event) => {
          const main = event.currentTarget;
          // Below where a jump leaves a section: up to 36px each of scroll
          // padding and scroll margin.
          const y = main.getBoundingClientRect().top + 96;
          const atEnd =
            main.scrollTop > 0 &&
            main.scrollHeight - main.clientHeight - main.scrollTop < 2;
          const sections = Array.from(
            main.querySelectorAll<HTMLElement>(
              ":scope > div[id][data-section]",
            ),
          );
          const active = sections
            .filter((section) => section.getBoundingClientRect().top <= y)
            .pop();
          onSection(atEnd ? "configuration" : (active?.id ?? "summary"));
        }}
      >
        <SegmentedTabs
          groupId="Survey information"
          panelId="survey-panel"
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "summary", label: "Summary" },
            { id: "quality", label: "Data quality", count: rows.filter(row=>row.state !== "Recorded").length },
          ]}
        />
        <div
          role="tabpanel"
          tabIndex={0}
          id="survey-panel"
          aria-labelledby={"survey-panel-" + tab}
        >
          {tab === "summary" ? (
            <MetricBand
              treatment="ruled"
              items={[
                {
                  label: "Samples received",
                  value: masked ? "Masked" : total,
                  change: masked
                    ? undefined
                    : {
                        value:
                          Math.round(100 * (total / previous - 1)) +
                          "% vs 2025",
                        direction:
                          total === previous
                            ? "flat"
                            : total > previous
                              ? "up"
                              : "down",
                        desirability: "neutral",
                      },
                  sub: masked ? "Excludes October" : undefined,
                  labelAction: !masked && (
                    <RecordPreview
                      record={{
                        id: "sample-total",
                        title: "Samples received",
                        context: "Moonlight Pier · " + period,
                        value: series.format(total),
                        source: "Survey log · 2026",
                        details: (
                          <p>
                            Sum of {recorded.length} reported months, including
                            the provisional December return. October was
                            excluded because no return was submitted. The
                            equivalent period in 2025 had {previous} samples.
                          </p>
                        ),
                      }}
                      label="How it’s calculated"
                      icon={<CircleHelp />}
                    />
                  ),
                },
                {
                  label: "Months reported",
                  value: recorded.length + " of " + rows.length,
                  sub: (
                    <span className="m-inline-action">
                      October missing
                      <RecordPreview
                        record={reading(october)}
                        icon={<Info />}
                        label="Inspect October"
                      />
                    </span>
                  ),
                },
                {
                  label: "December",
                  value: masked ? "Masked" : series.format(counts[11]!),
                  sub: "Provisional",
                },
              ]}
            />
          ) : (
            <MetricBand
              treatment="ruled"
              items={[
                {
                  label: "Recorded",
                  value: rows.filter((row) => row.state === "Recorded").length,
                  sub:
                    start === 0 && !masked
                      ? "Includes April’s zero return"
                      : "Confirmed monthly returns",
                },
                {
                  label: "Missing",
                  value: rows.filter((row) => row.state === "Missing").length,
                  sub: <RecordPreview record={reading(october)} />,
                },
                {
                  label: "Provisional",
                  value: rows.filter((row) => row.state === "Provisional")
                    .length,
                  sub: (
                    <RecordPreview record={reading(rows[rows.length - 1])} />
                  ),
                },
              ]}
            />
          )}
          {tab === "quality" && (
            <div className="m-showcase-grid">
              <ProportionalBar
                label="Reports received"
                value={recorded.length}
                maximum={rows.length}
                color="var(--series-1)"
              />
              <Notice quiet tone="review" title="One return outstanding">
                October is missing. December awaits verification.
              </Notice>
              {!masked && <CollapsibleSection summary="Explore metric states">
                <QualityMetrics />
              </CollapsibleSection>}
            </div>
          )}
          {tab === "summary" && onJump && (
            <Notice
              quiet
              tone="info"
              title="How the 2026 coastal year unfolded"
              action={
                <Button emphasis="text" onClick={() => onJump("finance")}>
                  Explore funding & outlook
                </Button>
              }
            >
              Follow one connected narrative down the page: monthly sampling trends (April’s planned inspection zero and October’s storm gap), year-on-year and material comparisons, Coastal Lab reconciliation and turnaround, individual returns and bottle records, the three-station coastal network with June’s protocol diff, fieldwork chronology, 2027 cycle configuration, and how the Trust funded fieldwork and October’s storm repairs.
            </Notice>
          )}
        </div>
        <div data-section id="samples" tabIndex={-1}>
          <ChartGroup heading="Monthly samples">
            {!masked && (
              <p>
                Follow monthly bottle collections against the 24-sample plan. Point at or step through any month to echo it across the comparison bars and return registers below.
              </p>
            )}
            <Trend
              key={period}
              variant="analytical"
              configurable
              tableLabel="Monthly samples"
              pointPreview={(i, point) => (
                <RecordPreview record={reading(rows[i])} point={point} />
              )}
              series={series}
              keys={linkKeys}
            />
            {!masked && (
              <p>
                {start === 0
                  ? "April recorded a confirmed zero during pier deck inspection, before June’s protocol revision lifted summer yields. "
                  : ""}
                October has no return after the harbour storm — shown as a gap, never zero — followed by a November–December catch-up surge.
              </p>
            )}
          </ChartGroup>
        </div>
        <div data-section id="analysis" tabIndex={-1}>
          <Panel title="Sample analysis">
            {!masked && (
              <p>
                Compare 2026 collections against 2025, break each month into water and sediment bottles, check material shares, or inspect the days 6–20 tidal collection window.
              </p>
            )}
            <Analysis key={period} start={start} masked={masked} />
          </Panel>
        </div>
        <div data-section id="processing" tabIndex={-1}>
          <Processing key={period} start={start} masked={masked} requestedView={requestedLabView} />
        </div>
        <div data-section id="returns" tabIndex={-1}>
          <Panel title="Monthly returns">
            {!masked && (
              <p>
                Review every monthly submission in order — including April’s planned inspection zero, October’s missing storm month, and December’s provisional recovery batch. Select any month to open a summary preview, full dialogue or docked inspector while keeping it highlighted above.
              </p>
            )}
            <DataTable
              key={period}
              advanced
              label="Monthly returns"
              // Counts are masked in the rows, so the returns stay listed.
              concealed={false}
              totalRows={rows.length}
              compactOrder={["Month", "Count", "Status", "Quarter"]}
              onClearFilters={
                quarter !== "All quarters" || state !== "All statuses"
                  ? () => {
                      chooseQuarter("All quarters");
                      chooseState("All statuses");
                    }
                  : undefined
              }
              filters={
                <div className="m-context-actions">
                  <SelectMenu
                    label="Status"
                    value={state}
                    options={[
                      "All statuses",
                      ...new Set(rows.map((r) => r.state)),
                    ]}
                    onValueChange={chooseState}
                  />
                  <SelectMenu
                    label="Quarter"
                    value={quarter}
                    options={[
                      "All quarters",
                      ...new Set(rows.map((r) => r.group)),
                    ]}
                    onValueChange={chooseQuarter}
                  />
                </div>
              }
              onReset={() => {
                records.close();
                chooseQuarter("All quarters");
                chooseState("All statuses");
              }}
              onFilteredKeys={(keys) => {
                const id = records.current?.record.id;
                if (id?.startsWith("SUR-") && !keys.includes(id))
                  records.close();
              }}
              rows={rows.filter(
                (r) =>
                  (state === "All statuses" || state === r.state) &&
                  (quarter === "All quarters" || quarter === r.group),
              )}
              rowKey={(row) => row.id}
              linkKey={(row) => row.month}
              columns={[
                {
                  label: "Month",
                  value: (r) => r.name,
                  compare: (a, b) =>
                    months.indexOf(String(a).split(" ")[0]) -
                    months.indexOf(String(b).split(" ")[0]),
                  format: (_, r) => <RecordPreview record={reading(r)} />,
                },
                { label: "Quarter", value: (r) => r.group },
                {
                  label: "Status",
                  value: (r) => r.state,
                  format: (_, r) => (
                    <Status
                      quiet={r.state === "Recorded"}
                      tone={
                        r.state === "Missing"
                          ? "review"
                          : r.state === "Recorded"
                            ? "ok"
                            : "info"
                      }
                    >
                      {r.state}
                    </Status>
                  ),
                },
                {
                  label: "Count",
                  numeric: true,
                  sum: !masked,
                  value: (r) => r.count,
                },
              ]}
            />
          </Panel>
        </div>
        <div data-section id="register" tabIndex={-1}>
          <Panel title="Sample register">
            {masked && <p>Individual samples are hidden.</p>}
            <Register key={period} start={start} masked={masked} />
          </Panel>
        </div>
        <div data-section id="stations" tabIndex={-1}>
          <Stations masked={masked} />
          <Panel title="Monitoring coverage">
            <Coverage key={period} start={start} masked={masked} />
          </Panel>
          <Panel title="Station condition profile">
            <ChartGroup heading="Moonlight Pier vs Lantern Bay · 2026 annual profile">
              {!masked && (
                <p>
                  Illustrative 2026 annual scores (0–100) comparing Moonlight Pier’s year-round pier access against Lantern Bay’s tide-dependent breakwater across return completeness, tidal access, water clarity, lab speed and sample yield. Annual scores stay fixed across period filters.
                </p>
              )}
              <StationProfileChart />
            </ChartGroup>
          </Panel>
        </div>
        <div data-section id="history" tabIndex={-1}>
          <Fieldwork masked={masked} />
        </div>
        <div data-section id="configuration" tabIndex={-1}>
          <Configuration />
        </div>
      </WorkspacePage>
    </LinkedViews>
  );
}

// The comparison year is fictional, as are all entries in the field log.
const prior = [15, 18, 16, 4, 21, 18, 22, 24, 21, 8, 23, 26];
function Analysis({ start, masked }: { start: number; masked: boolean }) {
  const [mode, setMode] = useState("Year-on-year comparison");
  const [allocation, setAllocation] = useState("Collected");
  const [offset, setOffset] = useState(0);
  const [showBounds, setBounds] = useState(false);
  const [delta, setDelta] = useState(false);
  const records = useRecords();
  const range = counts.slice(start);
  const data = range.map((v, i) => ({
    label: months[start + i].slice(0, 3),
    key: String(start + i),
    a: v === null ? null : v - (delta ? 24 : 0),
    b: prior[start + i] - (delta ? 24 : 0),
  }));
  const log = samples.filter((s) => s.month >= start);
  const parts = ["Water", "Sediment"].map((label, i) => ({
    label,
    id: label,
    color: i ? "var(--series-3)" : "var(--series-1)",
    value:
      allocation === "April"
        ? 0
        : allocation === "Correction"
          ? i
            ? -1
            : 1
          : log.filter((s) => s.material === label).length,
  }));

  const month = start + offset;
  const n = counts[month];
  return (
    <ChartGroup heading={!masked && (
        <ToggleChoice
          label="Analysis view"
          options={[
            "Year-on-year comparison",
            "Monthly materials",
            "Material shares",
            "Collection window",
          ]}
          value={mode}
          onChange={(v) => {
            records.close();
            setMode(v);
          }}
        />
      )}>
      <Activity mode={mode === "Year-on-year comparison" ? "visible" : "hidden"}>
          {!masked && (
            <ToggleChoice
              label="Comparison measure"
              options={["Actual samples", "Difference from target"]}
              value={delta ? "Difference from target" : "Actual samples"}
              onChange={(measure) => {
                records.close();
                setDelta(measure === "Difference from target");
              }}
            />
          )}
          <ComparisonChart
            key={String(delta)}
            data={data}
            aLabel="2026"
            bLabel="2025"
            formatVal={String}
            pointPreview={(i, series, point) => {
              const value = data[i][series],
                year = series === "a" ? 2026 : 2025;
              return (
                <RecordPreview
                  point={point}
                  record={{
                    id: "bar-" + year + "-" + i,
                    title: months[i + start] + " " + year,
                    context:
                      "Moonlight Pier · " +
                      (delta ? "Difference from target" : "Monthly return"),
                    value: value === null ? "No return" : value + " samples",
                    source: "Survey log · " + year,
                    details: (
                      <p>
                        {value === null
                          ? "No count was submitted."
                          : delta
                            ? "The difference is the recorded count less the target of 24."
                            : "The target is 24 samples per month."}
                      </p>
                    ),
                  }}
                />
              );
            }}
          />
          {!masked && (
            <p>
              {delta
                ? "Negative values indicate a shortfall against 24 samples."
                : "Monthly sample counts by year."}{" "}
              Gaps indicate missing returns.
            </p>
          )}
      </Activity>
      <Activity mode={mode === "Monthly materials" ? "visible" : "hidden"}>
          <Materials start={start} stacked masked={masked} />
      </Activity>
      {mode === "Material shares" ? (
        <>
          <CollapsibleSection summary="Explore alternative data conditions">
            <ToggleChoice
              label="Batch"
              options={["Collected", "April", "Correction"]}
              value={allocation}
              onChange={(v) => {
                records.close();
                setAllocation(v);
              }}
            />
          </CollapsibleSection>
          {allocation === "Collected" && (
            <p>Share of samples by material for the selected period.</p>
          )}
          <AllocationBar
            unavailableReason={
              allocation === "April"
                ? "Example · April 2026 had zero samples, so shares cannot be calculated."
                : allocation === "Correction"
                  ? "Example · Negative adjustments cannot be shown as shares. One sample moves from sediment to water."
                  : undefined
            }
            key={allocation}
            items={parts}
            formatVal={String}
            pointPreview={(i, point) => (
              <RecordPreview
                point={point}
                record={{
                  id: "material-" + i,
                  title: parts[i].label,
                  context: "Moonlight Pier · Sample material",
                  value: parts[i].value + " samples",
                  source:
                    allocation === "Collected"
                      ? "Sample register · 2026"
                      : "Illustration · " + allocation,
                  details: (
                    <p>
                      Each entry in the register has one material
                      classification.
                    </p>
                  ),
                }}
              />
            )}
          />
        </>
      ) : mode === "Collection window" && (
        <>
          <div className="m-context-heading">
            <strong>
              {months[month]} 2026{masked ? "" : n === null ? " · No return" : " · " + n + " samples"}
            </strong>
            <PageNav
              compact={!showBounds}
              showBounds={showBounds}
              previousLabel="Previous month"
              nextLabel="Next month"
              label="Collection months"
              page={offset}
              totalPages={range.length}
              onPageChange={setOffset}
            />
          </div>
          {!masked && <p>
            Planned collection runs from day 6 through day 20. The scale
            represents the fraction of the month elapsed.
          </p>}
          <IntervalBar
            label={months[month] + " 2026" + (masked ? "" : " · Collection days 6–20")}
            standalone
            start={500 / new Date(2026, month + 1, 0).getDate()}
            length={1500 / new Date(2026, month + 1, 0).getDate()}
          />
          <CollapsibleSection summary="Collection milestones">
            <BooleanField kind="switch" checked={showBounds} onChange={setBounds}
              label="Show first and last month controls" />
            {!masked && <p>Submit the field sheet at the end of day 21.</p>}
            <IntervalBar standalone label="Field sheet due" start={2100 / new Date(2026, month + 1, 0).getDate()} length={0} />
            {!masked && <p>Allow up to two weeks after collection for review. The window stops at the end of the displayed month.</p>}
            <IntervalBar standalone label="Review window" start={2000 / new Date(2026, month + 1, 0).getDate()} length={1400 / new Date(2026, month + 1, 0).getDate()} />
          </CollapsibleSection>
        </>
      )}
    </ChartGroup>
  );
}

function Register({ start, masked }: { start: number; masked: boolean }) {
  const [search, setSearch] = useState(true),
    [sort, setSort] = useState(true),
    [columns, setColumns] = useState(true);
  return (
    <>
      {!masked && (
        <p>
          Every individual water and sediment bottle collected at Moonlight Pier, grouped into Coastal Lab batches and linked by month to the charts above. The final two digits identify the bottle within its month.
        </p>
      )}
      <DataTable
        label="Individual samples"
        storageKey="meridian-studio-sample-columns"
        optionsChanged={!search || !sort || !columns}
        advanced
        onReset={() => {
          setSearch(true);
          setSort(true);
          setColumns(true);
        }}
        featureOptions={
          <div className="m-showcase-grid">
            <strong>Features</strong>
            <BooleanField
              label="Search"
              checked={search}
              onChange={setSearch}
            />
            <BooleanField label="Sort" checked={sort} onChange={setSort} />
            <BooleanField
              kind="switch"
              label="Column controls and grouping"
              checked={columns}
              onChange={setColumns}
            />
            {columns && <strong>Columns and grouping</strong>}
          </div>
        }
        searchable={search}
        sortable={sort}
        columnControls={columns}
        rows={samples.filter((s) => s.month >= start)}
        rowKey={(s) => s.id}
        linkKey={(s) => String(s.month)}
        columns={[
          {
            label: "Sample",
            value: (s) => s.id,
            format: (_, s) => (
              <RecordPreview
                record={{
                  id: s.id,
                  title: s.id,
                  context: months[s.month] + " 2026 · Batch " + s.batch,
                  value: s.material,
                  source: "Moonlight Pier · Sample register",
                  details: (
                    <p>
                      {s.month === 11
                        ? "Provisional return."
                        : "Recorded return."}{" "}
                      Laboratory outcome · {s.outcome}.
                    </p>
                  ),
                }}
              />
            ),
          },
          {
            label: "Month",
            value: (s) => months[s.month],
            compare: (a, b) =>
              months.indexOf(String(a)) - months.indexOf(String(b)),
          },
          { label: "Material", value: (s) => s.material },
          { label: "Batch", value: (s) => s.batch, numeric: true },
        ]}
      />
    </>
  );
}

function Fieldwork({ masked }: { masked: boolean }) {
  const [year, setYear] = useState("2026");
  const records = useRecords();
  const entries = [
    [
      "01-06",
      "Survey opened",
      "The 2026 monitoring season opened at Moonlight Pier on a monthly tidal schedule.",
    ],
    [
      "04-20",
      masked ? "April return checked" : "No samples collected",
      masked ? "The April field sheet was checked." : "Planned pier deck inspection closed sampling; the April field sheet confirmed a recorded zero.",
    ],
    [
      "05-06",
      "Sampling resumed",
      "Field crews returned to Moonlight Pier ahead of June’s monthly calibration protocol update.",
    ],
    [
      "10-31",
      "October return overdue",
      "The October harbour storm damaged the pier deck and prevented submission. Excluded from totals and linked to storm repairs in Observatory funding.",
    ],
    [
      "12-31",
      "December under review",
      "Post-storm catch-up batch is provisional pending final Coastal Lab verification.",
    ],
  ];
  return (
    <Panel title="Fieldwork">
      <div className="m-context-heading">
        <p>Full-year fieldwork log · {year}</p>
        <ToggleChoice label="Fieldwork year" size="lg" value={year} options={["2026", "2027"]}
          onChange={value=>{records.close(); setYear(value)}} />
      </div>
      <Timeline
        events={year==="2027" ? [] : entries.map(([day, label, description], i) => ({
          date:
            Number(day.slice(3)) +
            " " +
            months[Number(day.slice(0, 2)) - 1].slice(0, 3),
          dateTime: "2026-" + day,
          label,
          description,
          status:
            i === 3
              ? { label: "Overdue", tone: "critical" }
              : i === 4
                ? { label: "Provisional", tone: "review" }
                : i === 1 ? { label:"Checked", tone:"ok" } : i===2 ? {label:"Resumed", tone:"neutral"} : undefined,
          preview: (action) => (
            <RecordPreview
              action={action}
              record={{
                id: day,
                wide: i === 4,
                title: label,
                context: "Moonlight Pier · 2026-" + day,
                value: description,
                source: "Fieldwork log · 2026",
                details: (
                  <p>
                    {i === 3
                      ? "Request the missing sheet from the field team."
                      : i === 4
                        ? "Compare the field sheet with the laboratory register before approval."
                        : "The station lead verified this entry against the survey schedule."}
                  </p>
                ),
              }}
            />
          ),
        }))}
      />
    </Panel>
  );
}
