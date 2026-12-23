// Each exported function is a complete example. Studio both renders it and
// extracts its TSX for the reader. Keep inputs, state and callbacks local.
import { useId, useState } from "react";
import { Bookmark, House, MapPin } from "lucide-react";
import {
  About, ApplicationFrame, BrandMark, RecordWorkspace, WorkspacePage, WorkspaceSettings, useAppearance,
  Actions, AllocationBar, BooleanField, BreadcrumbTrail, Button, Chart, ChartGroup,
  CollapsibleSection, ComparisonChart, DataTable, DecisionList, DiffView, DocumentReader, DocumentView, EChart,
  EntityLink, Feedback, FormField, FormGroup, GroupedList, IconButton, IntervalBar,
  KeyValueList, LinkedViews, Matrix, MetricBand, Notice, PageNav, Panel,
  PopoverPanel, PrivacyScope, ProgressSummary, ProportionalBar, ProtectedField, RadioField, RangeSlider,
  RecordPreview, RelationshipDiagram, SankeyDiagram, ScatterPlot, SearchInput,
  SegmentedTabs, SelectMenu, Status, TargetBar, Timeline, ToggleChoice, Trend,
  WaterfallChart, WorkspaceGrid, WorkspaceSidebar, WorkspaceToolbar,
  analyticalInteractions, echartsCatalog, echartsPie, formatNumber, notify,
  usePrivacy, useRecords, useWorkspaceHelp,
} from "@meridian/design-system";

export function ColourSample({ task = false }) {
  const status = <Status tone="review">Review</Status>;
  if (!task) return status;
  return <KeyValueList rows={[["Pier return", status], ["Reason", "Missing signature"]]} />;
}

export function TypeSample({ task = false }) {
  const count = formatNumber(1280);
  if (!task) return <p>{count} samples</p>;
  return <MetricBand items={[{ label: "Samples", value: count, sub: "March" }]} />;
}

export function SpacingSample({ task = false }) {
  const name = <FormField label="Station" />;
  if (!task) return name;
  return <Panel title="Field visit">
    {name}
    <DataTable label="Recent visits" rows={["East", "West"]} rowKey={site => site}
      columns={[{ label: "Site", value: site => site }]} />
  </Panel>;
}

export function IconSample({ task = false }) {
  const [saved, save] = useState(false);
  const label = saved ? "Remove flag" : "Flag visit";
  if (!task) return <Button onClick={() => save(!saved)}>{label}</Button>;
  return <IconButton label={label} action={() => save(!saved)}>
    <Bookmark fill={saved ? "currentColor" : "none"} />
  </IconButton>;
}

export function ButtonSample({ task = false }) {
  const [sent, send] = useState(false);
  if (!task) return <Button onClick={() => send(!sent)}>{sent ? "Recall" : "Submit"}</Button>;
  return <Button emphasis="primary" disabled={sent} onClick={() => send(true)}>
    {sent ? "Submitted" : "Submit return"}
  </Button>;
}

export function ChoiceSample({ task = false }) {
  const [send, setSend] = useState(false);
  const [when, setWhen] = useState("Weekly");
  const checkbox = <BooleanField label="Send reports" checked={send} onChange={setSend} />;
  if (!task) return checkbox;
  return <FormGroup title="Reporting">
    {checkbox}
    <RadioField label="Frequency" options={["Daily", "Weekly"]}
      value={when} onChange={setWhen} disabled={!send} />
  </FormGroup>;
}

export function ToggleSample({ task = false }) {
  const [coast, choose] = useState("East");
  const control = <ToggleChoice label="Coast" value={coast}
    options={["East", "West"]} onChange={choose} />;
  if (!task) return control;
  return <Panel title="Station" tools={control}>
    <p>{coast === "East" ? "Moonlight Pier" : "West Beach"}</p>
  </Panel>;
}

export function SelectSample({ task = false }) {
  const [team, choose] = useState("");
  const options = ["North", "East", "South", "West"];
  if (!task) return <SelectMenu label="Team" options={options} value={team} onValueChange={choose} />;
  return <Panel title="Dispatch">
    <SelectMenu label="Team" options={options} value={team} onValueChange={choose}
      placeholder="Choose a team" />
    <p>{team ? "Assigned to " + team : "Awaiting assignment"}</p>
  </Panel>;
}

export function FieldSample({ task = false }) {
  const [site, edit] = useState("Jetty");
  if (!task) return <FormField label="Site name" />;
  return <FormGroup title="Visit draft">
    <FormField label="Site name" required value={site} onChange={e => edit(e.target.value)}
      error={site.trim() ? undefined : "Enter a site name."} />
    <Button onClick={() => edit("Jetty")} disabled={site === "Jetty"}>Restore original</Button>
  </FormGroup>;
}

export function SearchSample({ task = false }) {
  const [query, set] = useState("");
  const field = <SearchInput label="Find a coast" value={query} onChange={set} />;
  if (!task) return field;
  const matches = ["East", "West"].filter(name =>
    name.toLowerCase().includes(query.trim().toLowerCase()));
  return <Panel title="Assigned coasts">
    {field}
    <p aria-live="polite">{matches.join(", ") || "No matching coasts"}</p>
  </Panel>;
}

export function SliderSample({ task = false }) {
  const [days, set] = useState(4);
  if (!task) return <RangeSlider label="Days" min={0} max={10} value={days} onValueChange={set} />;
  return <Panel title="Reminder">
    <p>{days} days before the survey</p>
    <RangeSlider label="Days" min={0} max={10} step={2} value={days} onValueChange={set} />
  </Panel>;
}

export function LinkSample({ task = false }) {
  const { show } = useRecords();
  const record = { id: "access", title: "Pier access", context: "Station manual",
    value: "Open", details: <p>Enter through the north gate.</p> };
  const open = () => show(record, "dialog");
  if (!task) return <EntityLink label={record.title} sub={record.context} onOpen={open} />;
  return <Panel title="Site guide" tools={<Actions title="Access"
    actions={[{ label: "Read instructions", run: open }]} />}>
    <EntityLink label={record.title} sub={record.context}
      preview={action => <RecordPreview action={action} record={record} />} />
  </Panel>;
}

export function MetricSample({ task = false }) {
  const count = { label: "Visits", value: 0 };
  if (!task) return <MetricBand items={[count]} />;
  return <MetricBand items={[{ ...count, quality: "partial", sub: "Through 8 March" }]} />;
}

export function FactSample({ task = false }) {
  if (!task) return <KeyValueList rows={[["Site", "Beacon"]]} />;
  return <KeyValueList rows={[["Site", "Beacon"], ["Readings", formatNumber(0)],
    ["Depth (m)", formatNumber(null)], ["Access", "Take the signed footpath next to the signal station."]]} />;
}

export function TableSample({ task = false }) {
  const rows = [{ id: "Beacon", visits: 0 }, { id: "Point", visits: null }];
  const name = (row: typeof rows[number]) => row.id;
  const column = { label: "Site", value: name };
  if (!task) return <DataTable label="Sites" rows={rows} rowKey={name} columns={[column]} />;
  return <DataTable label="Site visits" rows={rows} rowKey={name} columns={[
    { ...column, priority: "identifier", format: (_, row) => <RecordPreview record={{
      id: row.id, title: row.id, context: "March", value: formatNumber(row.visits),
      details: row.visits === null ? "Log missing." : "Site closed for repairs.",
    }} /> },
    { label: "Visits", priority: "primary", numeric: true, value: row => row.visits },
  ]} />;
}

export function StatusSample({ task = false }) {
  if (!task) return <Status tone="ok">Checked</Status>;
  return <Status tone="ok" quiet>Checked</Status>;
}

export function ProgressSample({ task = false }) {
  const counts = { value: 3, maximum: 5, color: "var(--series-1)" };
  if (!task) return <ProportionalBar {...counts} />;
  return <ProgressSummary value={counts.value} maximum={counts.maximum}
    label={counts.value + " of " + counts.maximum + " lab checks complete"} />;
}

export function ListSample({ task = false }) {
  const sites = ["Beacon", "Point"];
  const [site, select] = useState(sites[0]);
  if (!task) return <GroupedList label="Sites" items={sites.map(title => ({ title }))} />;
  return <DecisionList label="Next checks" selected={site} onSelect={select}
    items={sites.map((name, i) => ({
      id: name, label: name, when: i ? "11:00" : "10:30",
      state: i ? "Pending" : "Review", tone: i ? "neutral" : "review",
      title: name + " access", detail: i ? "Confirm permission before departure." : "Approach by the east path.",
    }))} />;
}

export function ProtectedSample({ task = false }) {
  if (!task) return <ProtectedField value="Fictional lead" />;
  return <KeyValueList rows={[
    ["Visit lead", <ProtectedField treatment="alias" alias="Lead A" value="Fictional lead" />],
  ]} />;
}

export function TimelineSample({ task = false }) {
  const event = { date: "9 March", label: "Deck check" };
  if (!task) return <Timeline events={[event]} />;
  return <Timeline events={[{ ...event, dateTime: "2026-03-09",
    status: { label: "Complete", tone: "ok" }, description: "Pier reopened." }]} />;
}

export function DocumentSample({ task = false }) {
  const markdown = "Inspect at **high tide**.";
  if (!task) return <DocumentView markdown={markdown} />;
  return <Panel title="Pier instructions">
    <DocumentReader label="Visit protocol" sections={[
      { id: "tide", title: "Tide rule", markdown },
      { id: "route", title: "Return route", markdown: "Leave by the north gate." },
    ]} />
    <DiffView label="Tide revision" presentation="document"
      originalLabel="March" revisedLabel="April" passages={[
        { id:"tide", title:"Tide rule", original:"Inspect at low tide.", revised:"Inspect at high tide." },
        { id:"exit", title:"Return route", original:"Leave by the east gate.", revised:"Leave by the north gate." },
      ]} />
  </Panel>;
}

export function AnalysisSample({ task = false }) {
  const [mode, set] = useState("Compare");
  const item = analyticalInteractions.find(entry => entry.label === mode)!;
  if (!task) return <p>{item.question}</p>;
  const matches = echartsCatalog.filter(entry => entry.interaction === item.id);
  return <Panel title={item.question}>
    <SelectMenu label="Question type" options={analyticalInteractions.map(entry => entry.label)}
      value={mode} onValueChange={set} />
    <p>{item.summary}</p>
    <p>{matches.map(entry => entry.name).join(", ")}</p>
  </Panel>;
}

export function LineSample({ task = false }) {
  const series = { labels: ["Jan", "Feb", "Mar", "Apr"], values: [2, 0, null, 4],
    base: 2, period: "2026", unit: "months", format: formatNumber };
  if (!task) return <Trend series={series} />;
  return <ChartGroup heading="Visits per month">
    <Trend series={series} configurable tableLabel="Monthly visits" />
  </ChartGroup>;
}

export function BarSample({ task = false }) {
  const values = { aLabel: "Pier", bLabel: "Beach", formatVal: formatNumber, data: [
    { label: "Jan", a: 2, b: 1 }, { label: "Feb", a: 0, b: 4 },
  ] };
  if (!task) return <ComparisonChart {...values} />;
  return <ChartGroup heading="Samples by site">
    <ComparisonChart {...values} arrangement="stacked" />
  </ChartGroup>;
}

export function LinkedSample({ task = false }) {
  const sites = ["Pier", "Bay"];
  const [selected, select] = useState("Bay");
  const chart = <ComparisonChart selectedKey={task ? selected : undefined}
    onSelect={task ? point => select(point.label) : undefined} aLabel="May" bLabel="June" formatVal={formatNumber}
    data={sites.map((label, i) => ({ key: label, label, a: i, b: i + 1 }))} />;
  const table = <DataTable label="Linked sites" rows={sites} rowKey={s => s} linkKey={s => s}
    columns={[{ label: "Site", value: site => site }]} />;
  if (!task) return <LinkedViews>{chart}{table}</LinkedViews>;
  const count = sites.indexOf(selected);
  return <LinkedViews selected={selected}>
    <WorkspaceGrid>
      <Panel title={selected + " readings"}>
        <KeyValueList rows={[["May", count], ["June", count + 1]]} />
        <ToggleChoice label="Selected site" value={selected} onChange={select} options={sites} />
      </Panel>
      <ChartGroup heading="Readings by site">{chart}</ChartGroup>
    </WorkspaceGrid>
    {table}
  </LinkedViews>;
}

export function ChartSample({ task = false }) {
  const series = [{ id: "pier", label: "Pier", values: [3, 1, 5, 0] }];
  const dates = ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01"];
  if (!task) return <Chart kind="history" label="Visits" series={series} dates={dates} />;
  return <Chart kind="history" label="Visits" series={series} dates={dates} zoom
    events={[{ date: dates[3], label: "Pier closed" }]} />;
}

export function EChartSample({ task = false }) {
  const sites = [{ name: "Bay", value: 4 }, { name: "Pier", value: 2 }];
  const rows = sites.map(site => [site.name, String(site.value)]);
  const label = "Visits by site";
  const table = { headers: ["Site", "Visits"], rows };
  const readings = rows.map(([title, value], dataIndex) => ({
    title, dataIndex, lines: [["Visits", value] as [string, string]],
  }));
  const plot = <EChart label={label} table={table} readings={readings}
    parts={echartsPie} option={theme => ({
      color: [...theme.series],
      series: [{ type: "pie", data: sites, label: { show: false } }],
    })} />;
  if (!task) return plot;
  return <ChartGroup heading={label}>
    {plot}
    <KeyValueList rows={sites.map(site => [site.name, site.value])} />
  </ChartGroup>;
}

export function WaterfallSample({ task = false }) {
  const steps = [
    { id: "in", label: "Received", kind: "anchor" as const, value: 9 },
    { id: "out", label: "Rejected", kind: "delta" as const, value: -2 },
    { id: "kept", label: "Kept", kind: "total" as const, value: 7 },
  ];
  if (!task) return <WaterfallChart steps={steps} />;
  return <WaterfallChart steps={steps} unit="samples" tableLabel="Lab reconciliation" target={8} />;
}

export function SankeySample({ task = false }) {
  const columns = ["Source", "Destination"];
  const nodes = [
    { id: "pier", label: "Pier", column: 0, value: 5 },
    { id: "lab", label: "Lab", column: 1, value: 5 },
  ];
  const links = [{ id: "batch", source: "pier", target: "lab", value: 5 }];
  if (!task) return <SankeyDiagram columns={columns} nodes={nodes} links={links} />;
  return <SankeyDiagram columns={columns} nodes={nodes} links={links}
    unit="samples" tableLabel="Batch route" />;
}

export function TargetSample({ task = false }) {
  if (!task) return <TargetBar label="Visits" actual={4} target={7} />;
  return <TargetBar label="Visits" actual={4} target={7} forecast={6} status="Below plan" />;
}

export function ScatterSample({ task = false }) {
  const values = { label: "Visit timing", xLabel: "Days", yLabel: "Samples", points: [
    { id: "east", label: "East", x: 2, y: 4 }, { id: "west", label: "West", x: 1, y: 3 },
  ] };
  if (!task) return <ScatterPlot {...values} />;
  return <ScatterPlot {...values} xTarget={1} yTarget={4} />;
}

export function MatrixSample({ task = false }) {
  const grid = { label: "Site visits", rows: [{ id: "bay", label: "Bay" }],
    columns: [{ id: "jan", label: "Jan" }, { id: "feb", label: "Feb" }],
    cells: [{ rowId: "bay", columnId: "jan", value: 0 },
      { rowId: "bay", columnId: "feb", value: null }] };
  if (!task) return <Matrix {...grid} />;
  return <Matrix {...grid} scale={[0, 5]} formatVal={n => n + " visits"} />;
}

export function AllocationSample({ task = false }) {
  const items = [
    { id: "a", label: "Bay", value: 2, color: "var(--series-1)" },
    { id: "b", label: "Pier", value: 4, color: "var(--series-2)" },
  ];
  if (!task) return <AllocationBar items={items} formatVal={formatNumber} />;
  return <Panel title="Sample share">
    <AllocationBar items={items} formatVal={n => n + " samples"} />
  </Panel>;
}

export function IntervalSample({ task = false }) {
  if (!task) return <IntervalBar start={25} length={50} />;
  return <IntervalBar start={25} length={50} standalone label="Survey window" />;
}

export function NetworkSample({ task = false }) {
  const [selected, select] = useState(task ? "lab" : "bay");
  const hub = { hubTitle: "Lab", hubSub: "Region", hubVal: "2 sites" };
  const graph = <RelationshipDiagram {...hub} selectedId={selected} onSelect={select} nodes={[
    { id: "bay", label: "Bay", sub: "East", val: "1 visit", tone: "ok" },
    { id: "pier", label: "Pier", sub: "West", val: "0 visits", tone: "warn" },
  ]} />;
  if (!task) return graph;
  return <Panel title="Visit routes">
    <RelationshipDiagram network={{
      label: "Sample processing",
      nodes: [
        { id:"bay", label:"Bay", column:0, detail:"Confirmed" },
        { id:"pier", label:"Pier", column:0, detail:"Proposed" },
        { id:"lab", label:"Lab", column:1, detail:"Shared facility" },
        { id:"log", label:"Log", column:2, detail:"One report" },
      ],
      links: [
        { id:"a", from:"bay", to:"lab", label:"Supplies" },
        { id:"b", from:"pier", to:"lab", label:"May supply", provisional:true },
        { id:"c", from:"lab", to:"log", label:"Produces" },
      ],
    }} selectedId={selected} onSelect={select} />
    <p>{selected === "lab" ? "Both sites depend on this lab." :
      selected === "bay" ? "Bay log received." : selected === "pier" ? "Pier access pending." : "One shared log."}</p>
  </Panel>;
}

export function MessageSample({ task = false }) {
  if (!task) return <Notice>Log incomplete.</Notice>;
  return <Notice tone="review" title="Log incomplete">Check the March return before sign-off.</Notice>;
}

export function FeedbackSample({ task = false }) {
  const [ready, set] = useState(false);
  if (!task) return <Feedback kind="empty">No site visits yet.</Feedback>;
  if (ready) return <Status tone="ok">Visits restored</Status>;
  return <Feedback kind="error" retry={() => set(true)}>Visit list unavailable.</Feedback>;
}

export function ToastSample({ task = false }) {
  const [flagged, set] = useState(false);
  const toggle = () => {
    set(!flagged);
    const message = flagged ? "Flag removed" : "Visit flagged";
    if (task) notify(message, { tone: "ok", detail: "March return" });
    else notify(message);
  };
  return <Button onClick={toggle}>{flagged ? "Remove flag" : "Flag for review"}</Button>;
}

export function DisclosureSample({ task = false }) {
  if (!task) return <CollapsibleSection summary="Method">Count each visit once.</CollapsibleSection>;
  return <CollapsibleSection quiet defaultOpen summary="Method" subtitle="Visit totals">
    Count each visit once.
  </CollapsibleSection>;
}

export function PopoverSample({ task = false }) {
  const [period, setPeriod] = useState("March");
  const trigger = <Button>How totals work</Button>;
  if (!task) return <PopoverPanel trigger={trigger}>Only verified logs count.</PopoverPanel>;
  return <PopoverPanel trigger={trigger} triggerHint="Read the counting rule" closable
    title="Counting rule">
    <SelectMenu label="Log period" value={period} options={["March", "April"]} onValueChange={setPeriod} />
    <p>Only verified logs from {period} count.</p>
  </PopoverPanel>;
}

export function WorkspaceSample({ task = false }) {
  const help = useWorkspaceHelp();
  const action = <Button onClick={help.toggle} aria-expanded={help.expanded}>Visit help</Button>;
  if (!task) return action;
  return <Panel title="March log" tools={action}><p>Review site visits before sign-off.</p></Panel>;
}

export function PrivacySample({ task = false }) {
  const privacy = usePrivacy(task ? { idleMinutes: 5 } : {});
  if (!task) return <p>{privacy.masked ? "Hidden" : "3 visits"}</p>;
  return <PrivacyScope masked={privacy.masked}>
    <Button onClick={privacy.control.onClick}>
      {privacy.masked ? "Reveal local log" : "Hide local log"}
    </Button>
    <DocumentView markdown="3 visits" />
  </PrivacyScope>;
}

export function OverlaySample({ task = false }) {
  const record = { id: "visit", title: "March log", context: "Beacon", value: "Pending",
    details: <p>The field lead must confirm the tide reading.</p> };
  if (!task) return <RecordPreview record={record} />;
  return <KeyValueList rows={[["Pending", <RecordPreview record={record} label="Check March log" />]]} />;
}

export function SidebarSample({ task = false }) {
  const [id, go] = useState("coast");
  const [compact, set] = useState(false);
  const items = [{ id: "coast", label: "Coast", icon: <House /> },
    { id: "sites", label: "Sites", icon: <MapPin /> }];
  const [pins, setPins] = useState(["coast", "west", "bay"]);
  const shortcuts = [
    { id:"west", label:"West coast", kind:"view" as const, parentId:"sites", context:"Visits › Sites" },
    { id:"bay", label:"Bay", kind:"record" as const, parentId:"sites", context:"Visits › Sites" },
  ];
  const shortcut = shortcuts.find(item => item.id === id);
  if (!task) return <WorkspaceSidebar label="Field guide" current={id} onNavigate={go}
    sections={[{ items }]} />;
  const sidebar = <WorkspaceSidebar<string> label="Field guide"
    current={shortcut?.parentId ?? id} currentShortcut={shortcut?.id} onNavigate={go}
    pinned={pins} shortcuts={shortcuts}
    onPin={(key, add) => setPins(old => add ? [...new Set([...old, key])] : old.filter(item => item !== key))}
    onReorderPins={next => {
      if (new Set(next).size !== pins.length || next.length !== pins.length ||
          next.some(key => !pins.includes(key))) return false;
      setPins([...next]);
    }}
    sections={[{title:"Visits", collapsible:true, items}]} />;
  return <>
    <WorkspaceToolbar compact={compact} onToggle={() => set(!compact)} breadcrumbs={[]} />
    {!compact && sidebar}
    <p>{id === "coast" ? "Coast overview" : id === "bay" ? "Bay record" : id === "west" ? "West coast sites" : "Active sites"}</p>
  </>;
}

export function TabsSample({ task = false }) {
  const panel = useId();
  const [id, select] = useState("east");
  const tabs = [{ id: "east", label: "East" }, { id: "west", label: "West" }];
  const label = id === "east" ? "Pier" : "Beach";
  const props = { groupId: "Coasts", tabs, active: id, onChange: select };
  if (!task) return <><SegmentedTabs {...props} /><p>{label}</p></>;
  return <>
    <SegmentedTabs {...props} panelId={panel} />
    <div tabIndex={0} role="tabpanel" id={panel} aria-labelledby={panel + "-" + id}>{label}</div>
  </>;
}

export function TrailSample({ task = false }) {
  const [site, setSite] = useState(true);
  if (!task) return <BreadcrumbTrail items={[{ label: "Coast" }]} />;
  return site ? <BreadcrumbTrail label="Site path" items={[
    { label: "Coast", onSelect: () => setSite(false) }, { label: "Bay" },
  ]} /> : <Button onClick={() => setSite(true)}>Open Bay</Button>;
}

export function PaginationSample({ task = false }) {
  const [page, go] = useState(0);
  const months = ["January", "February", "March"];
  const props = { page, totalPages: months.length, onPageChange: go };
  if (!task) return <PageNav {...props} />;
  return <Panel title={months[page]}>
    <PageNav {...props} showBounds label="Visit month" />
  </Panel>;
}

export function PanelSample({ task = false }) {
  const note = <Panel title="Fieldwork"><p>Read the tide log.</p></Panel>;
  if (!task) return note;
  return <WorkspaceGrid variant="equal">
    {note}
    <Panel title="Log" treatment="inset"><p>High tide after midday.</p></Panel>
  </WorkspaceGrid>;
}

// A single runnable replacement for the generated starter's src/main.tsx.
// Studio already provides this context, so it renders only the child.
export function SurveyApp({ children }: { children: React.ReactNode }) {
  const appearance = useAppearance("field-guide");
  const [settings, open] = useState(false);
  const privacy = usePrivacy({ idleMinutes: 5 });
  const home = { id: "visits", label: "Field visits", icon: <House /> };
  function showVisits() {
    const page = document.getElementById(home.id);
    page?.scrollTo(0, 0);
    page?.focus();
  }
  return <ApplicationFrame settings={appearance}>
    <RecordWorkspace name="Field guide" mark={<BrandMark />} scope="visits-march"
      preferenceKey="field-guide.sidebar"
      sidebar={{ label: "Pages", current: home.id, sections: [{ items: [home] }], onNavigate: showVisits }}
      dark={appearance.dark} toggleTheme={appearance.toggle}
      privacy={{ ...privacy.control, title: privacy.masked ? "Show figures" : "Hide figures" }}
      toggleSettings={() => open(true)}
      contents="auto" help={section => ({
        title: section ? "Help · " + section : "Visit help",
        whyUse: section ? "Review " + section + " before sign-off." : "Check the March log before sign-off.",
      })}
      about={<About version="Preview" environment="Local">Field guide</About>}>
      <WorkspacePage id={home.id} title={home.label} scope="March 2026">
        {privacy.masked ? <p>Show figures to review the log.</p> : children}
      </WorkspacePage>
      {settings && <WorkspaceSettings settings={appearance} close={() => open(false)} />}
    </RecordWorkspace>
  </ApplicationFrame>;
}
