import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Printer } from "lucide-react";
import {
  Button, ChartGroup, CollapsibleSection, ComparisonChart, DataTable,
  DocumentReader, Feedback, FormActions, FormField, FormGroup, KeyValueList,
  MetricBand, Notice, Panel, ProgressSummary, RecordPreview, SelectMenu,
  Status, Timeline, ToggleChoice, WorkspaceGrid, WorkspacePage,
  formatDate, formatNumber, type DocumentSection, type usePageHistory,
} from "@meridian/design-system";

// A fictional partner network. Its equipment checks are separate from
// the observatory's three-station series of water and sediment samples.
export const stationPages = {
  "station-returns": "Station returns",
  "station-review": "Regional review",
  "station-record": "Station record",
  "field-note": "Field note",
};
export type StationPage = keyof typeof stationPages;
export const stationPeriods = ["March 2026", "February 2026", "April 2026"];
const regions = ["North", "West", "East", "South"];
const names = [
  "Brook", "West Beach", "Moonlight Pier", "Sand Point",
  "Reef Point", "Seabird Pier", "Lantern Bay", "Oak Quay",
  "North Beach", "Clay Bank", "Willow Bay", "South Quay",
  "Long Rock", "Shingle Bay", "East Point", "Ridge Pier",
  "Needle Head", "West Spit", "Mill Landing", "Lime Wharf",
  "Gull Rock", "Marsh Island", "East Basin", "Lightship Quay",
  "Birch Inlet", "Oyster Point", "Cedar Cove", "Pebble Reach",
  "Harbour Gate", "Breakwater", "Elm Creek", "Ash Pier",
];
const leads = ["Jamie Chen", "Sam Ellis", "Riya Patel", "Alex Reed", "Morgan Stone"];
function stations(period: string) {
  if (period === "April 2026") return [];
  const march = period === "March 2026";
  return names.map((name, i) => {
    const status = march && i < 4 ? "Overdue" : march && i < 9 ? "Pending" : "Received";
    const due = march ? "2026-03-" + Math.min(31, i < 4 ? i + 20 : i + 24) : "2026-02-28";
    const last = status === "Received" ? "Equipment check verified" :
      status === "Pending" ? "Confirmation requested" : "Escalated to the regional lead";
    const reason = i === 0 && march ? "A replacement logger is due. The reading is unverified." :
      status === "Overdue" ? "The field sheet needs a second signature." :
      status === "Pending" ? "The team will confirm the next visit." : "The log agrees with the field sheet.";
    return { id: due.slice(0, 7) + "-station-" + i, name, region: regions[i % 4], lead: leads[i % leads.length], due, status, last, reason };
  });
}
type Station = ReturnType<typeof stations>[number];
const dueDate = (site: Station) => formatDate(new Date(site.due), { day: "numeric", month: "short" });
const statusBadge = (site: Station) => (
  <Status tone={site.status === "Overdue" ? "critical" : site.status === "Pending" ? "review" : "ok"}
    quiet={site.status === "Received"}>{site.status}</Status>
);
const facts = (site: Station) => (
  <KeyValueList rows={[
    ["Due", dueDate(site)], ["Lead", site.lead], ["Region", site.region], ["Latest action", site.last],
  ]} />
);

function fieldReport(site: Station, period: string, note: string): DocumentSection[] {
  const failed = site.name === "Brook" && site.status === "Overdue";
  const inspection = failed ? "Power was stable. The data logger dropped out repeatedly during the field test." : site.reason;
  return [
    { id: "summary", title: "1. Summary", markdown: site.name + " · " + period + "\n\n" + site.reason },
    { id: "scope", title: "2. Scope", markdown: "This report covers the instrument check and the crew handover. The observatory keeps laboratory sample counts in a separate register." },
    { id: "coverage", title: "3. Site coverage", markdown: "The " + site.region.toLowerCase() + " team checked the field sheet against the instrument log. The duty lead is " + site.lead + "." },
    { id: "equipment", title: "4. Equipment", markdown: "The crew checked the logger, its power supply and the mounting bracket before downloading data. A second crew member reviewed the log." },
    { id: "quality", title: "5. Quality checks", markdown: "A signed field sheet and a complete recording interval are required for verification.\n\n- [x] Confirm station identity\n- [x] Inspect power supply\n- [" + (site.status === "Received" ? "x" : " ") + "] Verify field return" },
    { id: "evidence", title: "6. Inspection findings", markdown: inspection + "\n\n| Check | Evidence |\n| --- | --- |\n| Return | " + site.status + " |\n| Due | " + dueDate(site) + " |\n| Action | " + site.last + " |" },
    { id: "log", level: 3, title: "6.1 Field log", markdown: "Compare the independent log with the [station record](station). Keep the date of the visit with the time of the observation." },
    { id: "faults", level: 3, title: "6.2 Logger faults", markdown: (failed ? "The logger restarted during the measurement. The team requested a replacement on 22 March. The lead escalated the issue on 27 March.\n\n> Keep the reading missing until it can be verified." : "No confirmed logger fault is recorded for this check.") + "\n\nReview the [linked station record](station) before closing the case." },
    { id: "recovery", level: 3, title: "6.3 Follow-up", markdown: "1. Confirm the field notes with the lead.\n2. Retain the original entry and record any correction separately.\n3. Close the case only after verification." },
    { id: "decision", title: "7. Decision", markdown: site.last + ". The field team retains responsibility for the return until review is complete." },
    { id: "note", title: "8. Handover", markdown: note ? note.split("\n").map(line => "    " + line).join("\n") : "No additional handover note." },
  ];
}

type Props = {
  route: ReturnType<typeof usePageHistory<StationPage>>;
  period: string;
  setPeriod: (next: string) => void;
  goToSurvey: () => void;
  masked: boolean;
};
const scenarios = ["Ready", "One station", "Partial", "Loading", "Error", "Restricted"];

export function StationReturns({ route, period, setPeriod, goToSurvey, masked }: Props) {
  const [scenario, changeScenario] = useState(scenarios[0]);
  const [state, filter] = useState("All statuses");
  const [region, selectRegion] = useState("All regions");
  const [selected, select] = useState<Station>();
  const origin = useRef<HTMLElement | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drafts, edit] = useState<Record<string, string>>({});
  const [offline, simulateFailure] = useState(false);
  const [failedId, reportFailure] = useState<string>();
  const unavailable = masked || ["Restricted", "Loading", "Error"].includes(scenario);
  const partial = scenario === "Partial";
  const rows = useMemo(() => {
    if (unavailable) return [];
    const all = stations(period);
    return partial ? all.filter(row => row.region !== "West") :
      scenario === "One station" ? all.slice(0, 1) : all;
  }, [scenario, period, partial, unavailable]);
  const current = selected && rows.find(row => row.id === selected.id) || rows[0];
  const clear = () => { filter("All statuses"); selectRegion("All regions"); };
  const resetContext = () => {
    clear();
    select(undefined);
    origin.current = null;
    simulateFailure(false);
    reportFailure(undefined);
    route.reset();
  };
  const retry = () => { changeScenario("Ready"); resetContext(); };
  const inScope = rows.filter(row =>
    (state === "All statuses" || row.status === state) &&
    (region === "All regions" || row.region === region));
  const count = (status: string) => rows.filter(row => row.status === status).length;
  const received = count("Received"), pending = count("Pending"), overdue = count("Overdue");
  const changed = current && drafts[current.id] !== undefined && drafts[current.id] !== (notes[current.id] ?? "");
  useEffect(() => {
    if (!Object.keys(drafts).some(id => drafts[id] !== (notes[id] ?? ""))) return;
    const leave = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [drafts, notes]);
  const review = () => {
    selectRegion("All regions");
    filter("Overdue");
    if (route.current !== "station-returns") route.open("station-returns");
  };
  const action = overdue > 0 && !partial && <Button emphasis="primary" onClick={review}>
    Review overdue <ArrowRight aria-hidden="true" />
  </Button>;
  const scenariosControl = (
    <CollapsibleSection summary="Try other data states">
      <ToggleChoice label="Equipment return scenario" options={scenarios} value={scenario}
        onChange={next => { changeScenario(next); resetContext(); }} />
    </CollapsibleSection>
  );
  if (masked) return (
    <WorkspacePage title="Station returns">
      <Notice title="Figures are hidden" role="note">
        Use Show figures to inspect the fictional equipment register.
      </Notice>
    </WorkspacePage>
  );
  if (!current) return (
    <WorkspacePage title="Station returns" context={<SelectMenu label="Reporting period" options={stationPeriods}
      value={period} onValueChange={next => { setPeriod(next); resetContext(); }} />}>
      {scenario === "Restricted" ?
        <Notice title="Access restricted" role="note" action={<Button emphasis="text" onClick={goToSurvey}>Back to survey</Button>}>
          This role cannot inspect equipment returns.
        </Notice> :
        scenario === "Loading" ? <Feedback kind="loading">Loading equipment returns…</Feedback> :
        scenario === "Error" ? <Feedback kind="error" retry={retry}>Equipment returns could not load.</Feedback> :
        <Feedback kind="empty">No returns scheduled during the April deck inspection.</Feedback>}
      {scenariosControl}
    </WorkspacePage>
  );
  const draft = drafts[current.id] ?? notes[current.id] ?? "";
  const invalid = draft.length > 300;
  const save = () => {
    setNotes({ ...notes, [current.id]: draft });
    simulateFailure(false);
    reportFailure(undefined);
  };
  const compare = regions.filter(name => rows.some(row => row.region === name)).map(name => ({
    label: name, a: rows.filter(row => row.region === name && row.status === "Received").length,
    b: rows.filter(row => row.region === name).length,
  }));
  return (
    <>
      <WorkspacePage {...route.page("station-returns")} title="Station returns" width="wide"
        context={<SelectMenu label="Reporting period" options={stationPeriods}
          value={period} onValueChange={next => { setPeriod(next); resetContext(); }} />}
        actions={action}
        summary={partial ? (
          <Notice tone="review" title="Partial results · 3 of 4 regions" action={<Button emphasis="secondary" onClick={retry}>Retry</Button>}>
            West is unavailable. Totals are withheld.
          </Notice>
        ) : (
          <ProgressSummary label={received + " of " + rows.length + " received"} value={received} maximum={rows.length}>
            <Status tone={pending ? "review" : "neutral"}>{pending} pending</Status>
            <Status tone={overdue ? "critical" : "ok"}>{overdue} overdue</Status>
          </ProgressSummary>
        )}>
        <DataTable label="Station returns" key={period} rows={inScope} rowKey={row => row.id}
          totalRows={rows.length} selectedKey={selected?.id}
          pageSize={10} defaultSort={{ id: "Due" }} advanced
          filterKey={region + state} onReset={clear}
          onClearFilters={state === "All statuses" && region === "All regions" ? undefined : clear}
          onFilteredKeys={keys => { if (selected && !keys.includes(selected.id)) select(undefined); }}
          filters={<>
            <SelectMenu label="Region" value={region} onValueChange={selectRegion}
              options={["All regions", ...compare.map(item => item.label)]} />
            <SelectMenu label="Status" value={state} onValueChange={filter}
              options={["All statuses", "Overdue", "Pending", "Received"]} />
          </>}
          columns={[
            { label: "Station", priority: "identifier", value: row => row.name, format: (_, row) => (
              <RecordPreview onSelect={el => { origin.current = el; select(row); }} record={{
                id: row.id, title: row.name, context: period, source: "Due " + dueDate(row),
                value: statusBadge(row), summary: row.reason, details: facts(row),
                actions: <>
                  <Button emphasis="text" onClick={() => route.open("station-record", origin.current)}>View station</Button>
                  <Button emphasis="text" onClick={() => route.open("field-note", origin.current)}>Field note</Button>
                </>,
              }} />
            ) },
            { label: "Region", priority: "secondary", value: row => row.region },
            { label: "Lead", value: row => row.lead },
            { label: "Status", priority: "primary", value: row => row.status, format: (_, row) => statusBadge(row) },
            { label: "Due", priority: "primary", value: row => row.due, format: (_, row) => dueDate(row) },
          ]} />
        <Panel title="Equipment checks" tools={
          <Button emphasis="text" onClick={() => route.open("station-review")}>Regional review</Button>
        }>
          <p>These partner checks are separate from the three stations reporting coastal samples. Select a station to inspect its field note.</p>
          {scenariosControl}
        </Panel>
      </WorkspacePage>
      {route.current === "station-review" && (
        <WorkspacePage {...route.page("station-review")} title="Regional review" scope={period + " · Equipment checks"} actions={action}
          summary={partial ? "Only three regions are available. The overall total is withheld." :
            <MetricBand items={[
              { label: "Expected", value: rows.length }, { label: "Received", value: received },
              { label: "Pending", value: pending }, { label: "Overdue", value: overdue },
            ]} />}>
          <ChartGroup heading="Equipment returns by region">
            <ComparisonChart categoryLabel="Region" aLabel="Received" bLabel="Expected" data={compare} formatVal={formatNumber}
              onSelect={point => { selectRegion(point.label); filter("All statuses"); route.open("station-returns"); }} />
          </ChartGroup>
          <Panel title="Regional totals">
            <DataTable rows={compare} label="Equipment totals" rowKey={row => row.label} searchable={false}
              columns={[
                { label: "Region", value: row => row.label, format: (_, row) =>
                  <Button emphasis="text" onClick={() => { selectRegion(row.label); filter("All statuses"); route.open("station-returns"); }}>{row.label}</Button> },
                { label: "Received", value: row => row.a, numeric: true },
                { label: "Expected", value: row => row.b, numeric: true },
              ]} />
          </Panel>
        </WorkspacePage>
      )}
      {route.inHistory("station-record") && (
        <WorkspacePage key={"station-record-" + current.id} {...route.page("station-record")} title={current.name} context={statusBadge(current)}
          scope={period + " · Equipment check"}
          actions={<Button emphasis="primary" onClick={() => route.open("field-note")}>Field note</Button>}>
          <WorkspaceGrid>
            <Panel title="Station details">
              {facts(current)}
              <p>{current.reason}</p>
            </Panel>
            <Panel title="Activity">
              <Timeline events={[
                { label: current.last, date: period === "March 2026" ? "27 Mar" : "28 Feb" },
                { label: "Field return requested", date: period === "March 2026" ? "12 Mar" : "10 Feb" },
              ]} />
            </Panel>
          </WorkspaceGrid>
          <Panel title="Handover" treatment="ruled">
            <FormGroup title="Review note">
              <FormField multiline rows={3} label="Message for the next shift" value={draft}
                hint="Saved in this demonstration only. Use fictional text."
                error={invalid ? "Use 300 characters or fewer." : undefined}
                onChange={e => { edit({ ...drafts, [current.id]: e.target.value }); reportFailure(undefined); }} />
              <ToggleChoice label="Save scenario" options={["Available", "Simulate failure"]}
                value={offline ? "Simulate failure" : "Available"}
                onChange={value => { simulateFailure(value === "Simulate failure"); reportFailure(undefined); }} />
              <FormActions dirty={!!changed} invalid={invalid} atDefaults={!draft} status={changed ? "Unsaved changes" : "Up to date"}
                onReset={() => { edit({ ...drafts, [current.id]: "" }); reportFailure(undefined); }}
                onDiscard={() => { edit({ ...drafts, [current.id]: notes[current.id] ?? "" }); reportFailure(undefined); }}
                onSave={() => offline ? reportFailure(current.id) : save()} />
              {failedId === current.id && <Notice tone="critical" title="Saving unavailable" action={
                <Button emphasis="secondary" disabled={invalid} onClick={save}>Retry</Button>}>
                Your draft is still here. Retry to simulate recovery.
              </Notice>}
            </FormGroup>
          </Panel>
        </WorkspacePage>
      )}
      {route.inHistory("field-note") && (
        <WorkspacePage key={"field-note-" + current.id} {...route.page("field-note")} title={current.name + " field note"} scope={current.lead + " · " + period + " · Revision 1"}
          actions={<Button emphasis="secondary" onClick={() => window.print()}><Printer aria-hidden="true" />Print</Button>}>
          <DocumentReader label="Equipment report" sections={fieldReport(current, period, notes[current.id] ?? "")}
            details={facts(current)} resolveLink={href => href === "station" ? { kind: "source", path: href } : null}
            onReveal={() => route.open("station-record")} />
        </WorkspacePage>
      )}
    </>
  );
}
