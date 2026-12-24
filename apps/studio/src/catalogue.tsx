/// <reference types="vite/client" />
import * as specimens from "./usage";
import usageSource from "./usage.tsx?raw";
import { version } from "../package.json";
import { Spacing, Motion, PanelExamples, WorkspaceGuide } from "./workspace-examples";
import {Materials, Coverage, LabChart} from "./processing";
import { financeCharts } from "./chart-fixtures";
import { AnalyticalInteractionsGuide, EChartsAdditions } from "./echarts-examples";
import { QualityMetrics } from "./quality-metrics";
import { Overlays } from "./overlays";
import { Fragment, Activity, useMemo, useEffect, useRef, useState, useId, type ReactNode } from "react";
import {
  Bookmark,
  CircleHelp,
  Info,
  Maximize2,
  Search as SearchIcon,
  ChartSpline,
  Compass,
  Gauge,
  House,

  Palette,
  Save,
  Bell,
  SlidersHorizontal,
  MapPin,
  FileText,
  ArrowRight,
} from "lucide-react";
import {
  Actions,
  AllocationBar,
  BooleanField,
  BreadcrumbTrail,
  Button,
  CollapsibleSection,
  ComparisonChart,
  CommandSearch,
  Chart,
  ChartGroup,
  DataTable,
  DiffView,
  DocumentView,
  EntityLink,
  ExternalLink,
  Feedback,
  FormField,
  FormActions,
  GroupedList,
  HelpTip,
  IntervalBar,
  KeyValueList,
  LinkedViews,
  MetricBand,
  RecordPreview,
  useRecords,
  type RecordItem,
  Notice,
  PageNav,
  Panel,
  PopoverPanel,
  PrivacyScope,
  ProportionalBar,
  ProtectedField,
  RadioField,
  RangeSlider,
  RelationshipDiagram,
  SearchInput,
  IconButton,
  SegmentedTabs,
  SelectMenu,
  Status,
  Timeline,
  notify,
  ToggleChoice,
  Trend,
  SearchTrigger,
  WorkspaceGrid,
  WorkspaceSidebar,
  WorkspaceToolbar,
  formatNumber,
  formatDate,
  usePrivacy,
  type Series,
} from "@meridian/design-system";

export const categories = {
  Foundations: Palette,
  Controls: SlidersHorizontal,
  Information: Gauge,
  Charts: ChartSpline,
  Feedback: Bell,
  "Layout and navigation": Compass,
};
export type Category = keyof typeof categories;
type Entry = [
  title: string,
  aliases: string,
  example: ReactNode,
  wide?: boolean,
];
const stations = ["Moonlight Pier", "Lantern Bay", "West Beach"];
const units = (n: number) => formatNumber(n) + " units";
const readings: Series = {
  values: [-9, 0, 6, null, -3, 12],
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  base: 4,
  format: units,
  unit: "months",
  period: "2026",
};
const rows = [
  {
    name: "Harbour project · annual evidence and reconciliation review",
    count: 3,
    site: "East",
  },
  { name: "Harbour project · baseline", count: 0, site: "East" },
  { name: "Harbour project · follow-up", count: null, site: "West" },
];

function station(index: number): RecordItem {
  return {
    id: "station-" + index, title: stations[index], context: "Coastal survey · Site " + (index + 1),
    value: ["Pier", "Sheltered bay", "Open beach"][index],
    source: "Station register · June 2026",
    details: <p>{[
      "Samples are collected from the end of the pier. The monthly return combines readings from both sides.",
      "The monitoring point is inside the breakwater. Readings are taken at high tide.",
      "The monitoring point follows the western shoreline. Rough weather can delay collection.",
    ][index]}</p>,
  };
}
const log: RecordItem = {
  id: "station-log", title: "Station log", context: "Moonlight Pier · June 2026",
  value: "21 samples", status: <Status tone="ok" quiet>Recorded</Status>,
  source: "Survey log · 30 June 2026",
  details: <p>The June return includes all samples received at the pier during the month. May recorded 23 samples.</p>,
};
const source: RecordItem = {
  id: "survey-source", title: "Survey log", context: "Moonlight Pier · Source reference",
  value: "Monthly return · June 2026", source:"Fictional survey register",
  details: <p>Entry SUR-6 was recorded on 30 June 2026. The count comes from the station’s receipt log and excludes samples collected elsewhere.</p>,
};

// Water and sediment add up to each month's return. February recorded zero.
const returns = [
  ["January", 12, 6], ["February", 0, 0], ["March", 14, 7],
  ["April", null, null], ["May", 15, 9], ["June", 18, 9],
].map(([month, water, sediment]) => ({
  id: "linked-" + month,
  month: String(month),
  water: water as number | null,
  sediment: sediment as number | null,
  total: water === null ? null : Number(water) + Number(sediment),
}));
const samples = (n: number) => formatNumber(n) + " samples";
function Linked({ masked }: { masked: boolean }) {
  const { current } = useRecords();
  const log = (row: (typeof returns)[number]): RecordItem => ({
    id: row.id, title: row.month + " 2026", context: "Moonlight Pier · Monthly return",
    value: row.total === null ? "No return" : masked ? "Masked" : samples(row.total),
    source: "Survey log · June 2026",
    details: <p>{row.total === null ? "No return was submitted for this month."
      : "Water and sediment samples are counted together in the monthly return."}</p>,
  });
  const open = current?.record.id;
  return <LinkedViews selected={returns.some(row => row.id === open) ? open : undefined}>
    <p>Point at a month in either chart or the table to find it in the others. Open a month to keep it marked. On a touch screen, close its record to compare the values.</p>
    <WorkspaceGrid>
      <div className="m-showcase-grid">
      <ChartGroup heading="Samples received">
        <Trend configurable tableLabel="Samples received"
          keys={returns.map(row => row.id)}
          series={{ labels: returns.map(row => row.month.slice(0, 3)), values: returns.map(row => row.total),
            base: 20, format: formatNumber, unit: "months", period: "2026" }}
          pointPreview={(i, point) => <RecordPreview record={log(returns[i])} point={point} />} />
      </ChartGroup>
      <ChartGroup heading="Material">
        <ComparisonChart aLabel="Water" bLabel="Sediment" formatVal={formatNumber} bColor="var(--series-3)"
          data={returns.map(row => ({ key: row.id, label: row.month.slice(0, 3), a: row.water, b: row.sediment }))}
          pointPreview={(i, _, point) => <RecordPreview record={log(returns[i])} point={point} />} />
      </ChartGroup>
      </div>
    <DataTable label="Monthly returns by material" searchable={false} sortable={false} concealed={false}
      rows={returns} rowKey={row => row.id} linkKey={row => row.id}
      columns={[
        { label: "Month", value: row => row.month,
          format: (_, row) => <RecordPreview record={log(row)} /> },
        ...(["water", "sediment", "total"] as const).map(key => ({
          label: key[0].toUpperCase() + key.slice(1), numeric: true,
          value: (row: (typeof returns)[number]) => masked && row[key] !== null ? "Masked" : row[key],
        })),
      ]} />
    </WorkspaceGrid>
  </LinkedViews>;
}

function useCsvDownload(content: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [content]);
  return url;
}

const sampleReturnCsv = [
  "station,month,water,sediment,total",
  "Moonlight Pier,2026-05,15,8,23",
  "Moonlight Pier,2026-06,14,7,21",
].join("\n") + "\n";

function StationLink({ log, masked }: { log: RecordItem; masked: boolean }) {
  const {show, dockable} = useRecords();
  const csvUrl = useCsvDownload(sampleReturnCsv);
  const [concealLink, setConcealLink] = useState(false);
  return <><div className="m-record-heading">
    <EntityLink label="Station log" sub="Moonlight Pier · June 2026"
      preview={action => <RecordPreview record={log} action={action} />} />
    <Actions title="Station log" actions={[
      {label:"View details",run:()=>show(log,"dialog")},
      ...(dockable ? [{label:"Open in inspector",run:()=>show(log,"inspector")}] : []),
      {label:"View source",run:()=>show(source,"dialog")},
    ]} />
  </div>
    <div className="m-showcase-row">
      <ExternalLink href="https://example.org/coastal-protocol" concealed={false}>Collection handbook</ExternalLink>
      <ExternalLink href={csvUrl} download="moonlight-return.csv" concealed={concealLink || masked}>Download sample CSV</ExternalLink>
    </div>
    <CollapsibleSection summary="Direct link and URL safety">
      <div className="m-showcase-grid">
        <EntityLink label="Survey log" sub="Source reference" icon={<FileText />} onOpen={() => show(source, "dialog")} />
        <div className="m-showcase-row">
          <ExternalLink href="http://example.org/local-archive" allowHttp icon={false} concealed={false}>Opt-in HTTP archive (no icon)</ExternalLink>
          <ExternalLink href="javascript:alert(1)" concealed={false}>Rejected URL stays plain text</ExternalLink>
        </div>
        <BooleanField kind="switch" label="Conceal download link" checked={concealLink} onChange={setConcealLink} />
      </div>
    </CollapsibleSection>
  </>;
}

function review(row: typeof rows[number]): RecordItem {
  return {
    id:"review-" + row.name, title:row.name, context:row.site + " site · Harbour project",
    value:row.count === null ? "No reading submitted" : row.count + " readings",
    source:"Review register · June 2026",
    details:<p>{row.name.startsWith("Site check") ? "Confirmed against the daily station log." : row.count === null ? "The West team has yet to submit its follow-up. This entry is excluded from the total." :
      row.count === 0 ? "The East team confirmed zero readings before monitoring began. The baseline is complete." :
      "Three readings were reconciled against the East site register. The baseline was checked separately."}</p>,
  };
}

function Draft() {
  const [removed, remove] = useState(false);
  return (
    <CollapsibleSection summary="Draft actions">
      <div className="m-record-heading">
        <strong>June field notes</strong>
        <IconButton disabled label="Save unavailable offline" action={()=>{}}><Save /></IconButton>
      </div>
      <p>Saving is unavailable offline. This draft is fictional.</p>
      {removed ? <Notice title="Draft removed" action={<Button emphasis="text" onClick={()=>remove(false)}>Undo removal</Button>} />
        : <Button emphasis="destructive" onClick={()=>remove(true)}>Remove draft</Button>}
    </CollapsibleSection>
  );
}
function Buttons() {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [marked, mark] = useState(false);
  const [notes, include] = useState(false);
  const [savedNotes, remember] = useState(false);
  const saving = state === "saving";
  const changed = notes !== savedNotes;
  function edit(value: boolean) {
    setState("idle");
    include(value);
  }
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => {
      if (state === "saving") {
        remember(notes);
        setState("saved");
      } else setState("idle");
    }, state === "saving" ? 500 : 2200);
    return () => window.clearTimeout(timer);
  }, [state, notes]);
  return (
    <div className="m-record-summary">
      <div className="m-record-heading">
        <div><strong>Moonlight Pier</strong><div>Station preferences</div></div>
      <HelpTip label={marked ? "Remove bookmark for Moonlight Pier" : "Add bookmark for Moonlight Pier"} delay={400}>
        <Button
          aria-label="Toggle bookmark"
          data-bookmark="true"
          aria-pressed={marked}
          emphasis="icon"
          onClick={() => mark(!marked)}
        >
          <Bookmark fill={marked ? "currentColor" : "none"} />
        </Button>
      </HelpTip>
      </div>
      <div className="m-showcase-row">
        <BooleanField kind="checkbox" label="Include station notes" checked={notes} disabled={saving} onChange={edit} />
      </div>
      <FormActions dirty={changed} atDefaults={!notes} saving={saving}
        onReset={() => edit(false)} onDiscard={() => edit(savedNotes)}
        onSave={() => setState("saving")} saveLabel={<><Save aria-hidden="true" />Save</>}
        status={state === "saved" ? "Saved" : undefined} />
    </div>
  );
}
function Field() {
  const [value, change] = useState("North pier");
  return (
    <div className="m-showcase-grid">
    <FormField
      label="Station name"
      required
      value={value}
      onChange={(e) => change(e.target.value)}
      hint="Use the name shown on the survey map."
      error={value.trim() ? undefined : "Enter a station name."}
    />
    <CollapsibleSection summary="Additional fields">
      <div className="m-showcase-grid">
        <FormField label="Local name (optional)" placeholder="Add an alias" />
        <FormField label="Station code" readOnly value="NP" hint="Assigned by the register." />
        <FormField label="Archive reference" disabled hint="Available once archived." />
        <FormField multiline rows={3} label="Access notes" placeholder="Tide times, gate codes or hazards" hint="Shown to the next survey team." />
      </div>
    </CollapsibleSection>
    </div>
  );
}
function Search() {
  const [value, change] = useState("");
  const results = stations.filter((x) =>
    x.toLowerCase().includes(value.trim().toLowerCase()),
  );
  return (
    <div className="m-showcase-grid">
      <SearchInput
        label="Sample search"
        placeholder="Find a station"
        value={value}
        onChange={change}
      />
      <div aria-live="polite">
        {results.length ? results.join(" · ") : "No matching stations"}
      </div>
    </div>
  );
}
function Select() {
  const [team, pick] = useState("");
  const [value, change] = useState("review");
  return (
    <div className="m-showcase-row">
      <SelectMenu
        label="Review condition"
        value={value}
        onValueChange={change}
        options={[
          { value: "review", label: "Needs review", swatch: "review" },
          { value: "ready", label: "Verified", swatch: "ok" },
          { value: "late", label: "Overdue", swatch: "critical" },
        ]}
      />
      <span aria-live="polite">
        {value === "review"
          ? "3 records"
          : value === "ready"
            ? "8 records"
            : "1 record"}
      </span>
      <SelectMenu size="sm" label="Review team" placeholder="Choose team" options={["East team","West team"]} value={team} onValueChange={pick} />
    </div>
  );
}
function Choices() {
  const [locked, lock] = useState(false);
  const [checked, check] = useState(true),
    [enabled, enable] = useState(false),
    [choice, choose] = useState("Email");
  return (
    <div className="m-showcase-grid">
      <BooleanField
        kind="checkbox"
        checked={checked}
        onChange={check}
        label="Include notes"
      />
      <BooleanField
        kind="switch"
        disabled={locked}
        checked={enabled}
        onChange={enable}
        label="Send updates"
      />
      <RadioField
        disabled={locked}
        label="Delivery"
        value={choice}
        options={["Email", "Post"]}
        onChange={choose}
      />
      <BooleanField label="Lock delivery settings" checked={locked} onChange={lock} />
    </div>
  );
}
function Cadence() {
  const [size, resize] = useState("Small");
  const [outline, toggle] = useState(true);
  const [period, set] = useState("Monthly");
  return (
    <>
    <ToggleChoice
      size={size === "Small" ? "sm" : size === "Large" ? "lg" : "default"}
      variant={outline ? "outline" : "default"}
      label="Sample cadence"
      value={period}
      onChange={set}
      options={["Weekly", "Monthly", "Quarterly"]}
    />
    <CollapsibleSection summary="Segment options">
      <div className="m-showcase-row">
        <SelectMenu label="Segment size" options={["Small","Default","Large"]} value={size} onValueChange={resize} />
        <BooleanField label="Outline" checked={outline} onChange={toggle} />
      </div>
    </CollapsibleSection>
    </>
  );
}
function Slider() {
  const [fine, adjust] = useState(false);
  const [value, set] = useState(65);
  return (
    <>
      <p>Confidence threshold · {value}%</p>
      <RangeSlider
        label="Confidence threshold"
        value={value}
        min={0}
        max={100}
        step={fine ? undefined : 5}
        onValueChange={set}
      />
      <BooleanField label="Adjust in 1% steps" checked={fine} onChange={next=>{adjust(next); if(!next)set(Math.round(value/5)*5)}} />
    </>
  );
}
const dailyChecks = Array.from({length:120},(_,i)=>({
  name:"Site check · " + String(i+1).padStart(3,"0"),
  site:i%2===0?"East":"West", count:(i*7)%13
}));
function TableSample({ masked }: { masked: boolean }) {
  const [searchable, enableSearch] = useState(true),
    [sortable, enableSorting] = useState(true);
  const [advanced, set] = useState(false);
  const [dataset, selectData] = useState("Review records");
  const [basic, setBasic] = useState(false);
  const [inspect, setInspect] = useState(false);
  const records = useRecords();
  return (
    <div className="m-showcase-grid">
      <div className="m-showcase-row">
        <BooleanField
          label="Search"
          checked={searchable}
          onChange={enableSearch}
        />
        <BooleanField
          label="Sort"
          checked={sortable}
          onChange={enableSorting}
        />
        <BooleanField
          label="Column controls and grouping"
          kind="switch"
          disabled={basic}
          checked={!basic && advanced}
          onChange={set}
        />
      </div>
      <CollapsibleSection summary="Table examples">
        <div className="m-showcase-row">
          <SelectMenu label="Example dataset" options={["Review records","120 site checks","Empty register"]} value={dataset} onValueChange={v=>{records.close();selectData(v)}} />
          <BooleanField kind="switch" label="Basic table" checked={basic} onChange={setBasic} />
          <BooleanField kind="switch" label="Separate inspect column" checked={!masked && inspect} disabled={masked} onChange={setInspect} />
        </div>
        <p>Choose 120 site checks for paging. Shift-click a second heading to sort by multiple columns.</p>
      </CollapsibleSection>
      <DataTable
        key={dataset}
        searchable={searchable}
        sortable={sortable}
        advanced={!basic}
        onInspect={inspect && !masked ? row => records.show(review(row), "dialog") : undefined}
        // The table masks its own readings, so it stays visible when figures are hidden.
        concealed={false}
        columnControls={!basic && advanced}
        label="Review records"
        optionsChanged={!searchable || !sortable || advanced || inspect || dataset !== "Review records"}
        onReset={() => { enableSearch(true); enableSorting(true); set(false); setInspect(false); selectData("Review records"); }}
        onFilteredKeys={keys => {
          const id = records.current?.record.id;
          if (id?.startsWith("review-") && !keys.some(k => "review-" + k === id)) records.close();
        }}
        storageKey={basic ? undefined : "meridian-studio-queue"}
        rows={dataset==="Review records"?rows:dataset==="Empty register"?[]:dailyChecks}
        rowKey={(row) => row.name}
        columns={[
          {
            label: "Record",
            value: (row) => row.name,
            format: (_, row) => masked || inspect ? row.name : (
              <RecordPreview record={review(row)} />
            ),
          },
          { label: "Site", value: (row) => row.site },
          {
            label: "Readings",
            numeric: true,
            value: (row) => masked && row.count !== null ? "Masked" : row.count,
            sum: !masked,
            aggregateFormat: (total) => total + " readings",
          },
        ]}
      />
    </div>
  );
}
const harbourEvents = [
  { date: "12 Jan", day: "01-12", label: "Project initiated", description: "Initial survey commissioned." },
  { date: "18 Feb", day: "02-18", label: "Survey completed", description: "24 observations recorded.",
    source: "Survey log · Six mooring points",
    detail: "The survey team inspected six mooring points at four tide levels. All 24 readings were recorded." },
  { date: "4 Mar", day: "03-04", label: "Approval received", description: "Works authorised." },
  { date: "22 Apr", day: "04-22", label: "Work suspended", description: "High winds prevented safe access to the pier.",
    status: { tone: "review", label: "Weather delay" } },
  { date: "16 May", day: "05-16", label: "Work resumed", description: "Completion moved to 30 June." },
  { date: "30 Jun", day: "06-30", label: "Project completed", description: "Final inspection passed.",
    status: { tone: "ok", label: "Complete" },
    source: "Inspection log · Pier reopened 1 July",
    detail: "The inspection covered the deck, railings and all six mooring points. The pier reopened on 1 July." },
] as const;

function History({ masked }: { masked: boolean }) {
  const [future,setFuture] = useState(false);
  return (
    <>
      <div className="m-record-heading">
        <p>Harbour works · 2026</p>
        <BooleanField kind="switch" label="Only future events" checked={future} onChange={setFuture} />
      </div>
      <Timeline events={future ? [] : harbourEvents.map(event => {
        const milestone = { ...event, dateTime: "2026-" + event.day };
        if (masked && event.day === "02-18") return { ...milestone, description: "Observations recorded." };
        if (!("detail" in event)) return milestone;
        const reading = {
          id: event.day,
          title: event.label,
          context: "Harbour works · " + event.date + " 2026",
          value: event.description,
          source: event.source,
          details: <p>{event.detail}</p>,
        };
        return {
          ...milestone,
          preview: action => <RecordPreview action={action} record={reading} />,
        };
      })} />
    </>
  );
}
function Line({ masked }: { masked: boolean }) {
  const [range, setRange] = useState(6);
  const [mode, setMode] = useState("Full series");
  return (
    <div className="m-showcase-grid">
      <Trend
        configurable
        fixed={mode !== "Period picker"}
        period={mode === "Period picker" ? setRange : undefined}
        range={mode === "Period picker" ? range : 6}
        tableLabel="Signed movement in units"
        pointPreview={(i,point) => <RecordPreview point={point} record={{
          id:"movement-" + i, title:readings.labels[i] + " 2026",context:"Signed movement",
          value:readings.values[i] === null ? "Missing" : units(readings.values[i]!),
          source:"Movement log · First half of 2026",
          details:<p>{readings.values[i] === null ? "No observation was submitted. This month is excluded from comparisons." :
            readings.values[i] === 0 ? "No movement was measured. This is a recorded zero." :
            units(Math.abs(readings.values[i]! - readings.base)) + (readings.values[i]! > readings.base ? " above" : " below") + " the reference of 4 units."}</p>
        }} />}
        series={mode === "No readings" ? {...readings,values:[],labels:[]} : readings}
      />
      <SelectMenu label="Movement data" options={["Full series","Period picker","No readings"]} value={mode} onValueChange={setMode}/>
      {mode !== "No readings" && !masked && <small>
        February recorded zero. April has no reading. Use Line and area settings to change styles and View data for exact readings.
      </small>}
    </div>
  );
}
function Allocation() {
  const [mode, set] = useState("Shares");
  return (
    <div className="m-showcase-grid">
      <ToggleChoice
        label="Allocation data"
        value={mode}
        onChange={set}
        options={["Shares", "Zero total", "Negative"]}
      />
      <AllocationBar
        pointPreview={mode==="Shares"?(i,point)=><RecordPreview point={point} record={{
          id:"allocation-"+i,title:i?"West":"East",context:"Share of readings",
          value:units(i?7:3),source:"Site log · 2026",details:<p>{i?70:30}% of the total across both sites.</p>
        }}/>:undefined}
        items={[
          {
            id: "east",
            label: "East",
            value: mode === "Zero total" ? 0 : 3,
            color: "var(--series-1)",
          },
          {
            id: "west",
            label: "West",
            value: mode === "Zero total" ? 0 : mode === "Negative" ? -1 : 7,
            color: "var(--series-3)",
          },
        ]}
        formatVal={units}
        unavailableReason={mode==="Zero total"?"No readings were collected.":mode==="Negative"?"A correction cannot be shown as a share.":undefined}
      />
    </div>
  );
}
function Windows({ masked }: { masked: boolean }) {
  const [mode, set] = useState("Window");
  const [start, length, text] = mode === "Window" ? [20,55,"20% to 75%"] as const :
    mode === "Point event" ? [45,0,"Inspection at 45%"] as const : [85,30,"85% to 115% · clipped at 100%"] as const;
  return <>
    <p>Monitoring window · {masked ? "Hidden" : text}</p>
    <IntervalBar standalone label="Monitoring window" start={start} length={length} />
    <SelectMenu label="Window type" options={["Window","Point event","Clipped"]} value={mode} onValueChange={set}/>
  </>;
}
function Relationships({ masked }: { masked: boolean }) {
  const [network,expand] = useState(false);
  const names=["East","West","Pier","Bay","Cove","Island","Estuary","Harbour"];
  const [site, selectSite] = useState("East");
  return (
    <>
      <BooleanField label="Include partner sites" checked={network} onChange={v=>{expand(v);selectSite("East")}} />
      {network ? <>
        <RelationshipDiagram hubTitle="Coastal lab" hubSub="Partner network" hubVal="8 sites"
          nodes={names.map((label,i)=>({id:label,label,sub:i%3===0?"Under review":"Verified",val:"S0"+(i+1),
            relation:i<2?"Reports":"Shares data",tone:i%3===0?"warn":"ok"}))}
          selectedId={site} onSelect={selectSite}/>
        <p>{site} · {masked ? "" : "Station S0" + (names.indexOf(site)+1) + " · "}{names.indexOf(site)%3===0?"Under review":"Verified"}</p>
      </> : <>
      <RelationshipDiagram
        hubTitle="Readings"
        hubSub="Two sites"
        hubVal="10 units"
        selectedId={site}
        onSelect={selectSite}
        nodes={["East", "West"].map((label, i) => ({
          id: label,
          label,
          sub: "Measured",
          val: (i ? 7 : 3) + " units",
          tone: "ok",
        }))}
      />
      <div className="m-record-summary">
        <div className="m-record-heading">
          <strong>{site} site</strong>
          {!masked && <RecordPreview icon={<Maximize2 />} label={"Inspect " + site} record={{
        id:"site-" + site,title:site + " site",context:"Readings · Two sites",
        value:site === "East" ? "3 of 10 units" : "7 of 10 units",source:"Site comparison · 2026",
        details:<p>{site === "East" ? "East recorded four fewer units than West." : "West recorded four more units than East."} Both sites reported measured values.</p>
      }} />}
        </div>
        <KeyValueList rows={[
          ["Recorded units", masked ? "Masked" : site === "East" ? "3 of 10" : "7 of 10"],
          ["Share of total", masked ? "Masked" : site === "East" ? "30%" : "70%"],
        ]} />
      </div>
      </>}
    </>
  );
}
function StationChoices() {
  const [selected, select] = useState("Pier team");
  return <CollapsibleSection summary="Selection and static rows">
    <GroupedList label="Collection team" items={[
      ...["Pier team","Bay team"].map(title=>({
        title, current:selected===title, onSelect:()=>select(title),
        trailing:selected===title?<Status tone="ok" compact>Selected</Status>:undefined,
      })),
      { title:"Weekend team", subtitle:"Unavailable", trailing:<Status tone="neutral">Offline</Status> }
    ]} />
  </CollapsibleSection>
}
function AdditionalNotices() {
  const [fixed, repair] = useState(false);
  return <CollapsibleSection summary="Resolve a blocked submission">
    <div className="m-showcase-grid">
      <Notice role="note" title="Review policy">Each submission needs a station code.</Notice>
      {fixed ? <Notice tone="ok" title="Submission ready" action={<Button emphasis="text" onClick={()=>repair(false)}>Reset example</Button>}>Station MP confirmed.</Notice>
      : <Notice tone="critical" title="Submission blocked" action={<Button emphasis="secondary" onClick={()=>repair(true)}>Use station MP</Button>}>Station code missing.</Notice>}
    </div>
  </CollapsibleSection>
}
function Placement() {
  const [side, setSide] = useState<"top"|"bottom"|"left"|"right">("top");
  const [align, setAlign] = useState<"start"|"center"|"end">("center");
  const [details, setDetails] = useState(false);
  return <>
    <div className="m-showcase-row">
      <HelpTip side={side} align={align} label="Readings are checked against the station log.">
        <span tabIndex={0}><Status tone="ok">Verified</Status></span>
      </HelpTip>
      <PopoverPanel
        title="Reading quality"
        description="Review protocol"
        side={side} align={align} closable
        triggerHint="Reading quality"
        trigger={<Button emphasis="icon" aria-label="Reading quality"><Info /></Button>}
      >
        <p>Only verified readings contribute to the average.</p>
      </PopoverPanel>
    </div>
    <CollapsibleSection summary="Placement options" open={details} onOpenChange={setDetails}>
      <div className="m-showcase-row">
        <SelectMenu label="Preferred side" options={["top","bottom","left","right"]} value={side} onValueChange={v=>setSide(v as typeof side)} />
        <SelectMenu label="Preferred alignment" options={["start","center","end"]} value={align} onValueChange={v=>setAlign(v as typeof align)} />
      </div>
      <p>Hover over Verified or open Reading quality. Placement adapts near the edge of the window.</p>
    </CollapsibleSection>
  </>
}
function States({ masked }: { masked: boolean }) {
  const [state, set] = useState("Error");
  const [retryable, allowRetry] = useState(true);
  return (
    <div className="m-showcase-grid">
      <SelectMenu
        label="Content state"
        value={state}
        options={["Loading", "Empty", "No matches", "Partial", "Stale", "Error", "Masked", "Restricted", "Ready"]}
        onValueChange={set}
      />
      {state === "Error" ? (
        <>
        <Feedback kind="error" retry={retryable ? () => set("Ready") : undefined}>
          {retryable ? "Couldn’t load readings." : "This register is archived. Contact the coordinator for access."}
        </Feedback>
        <BooleanField label="Allow retry" checked={retryable} onChange={allowRetry} />
        </>
      ) : state === "Empty" ? (
        <Feedback kind="empty">No readings yet.</Feedback>
      ) : state === "No matches" ? (
        <Notice title="No matching readings" action={
          <Button emphasis="text" onClick={() => set("Ready")}>Clear filters</Button>
        }>The selected coast has no returns.</Notice>
      ) : state === "Partial" ? (
        <Notice tone="review" title="Provisional result" action={
          <Button emphasis="text" onClick={() => set("Ready")}>Include late returns</Button>
        }>Beach returns are missing from this count.</Notice>
      ) : state === "Stale" ? (
        <Notice tone="review" title="Outdated log" action={
          <Button emphasis="text" onClick={() => set("Ready")}>Refresh readings</Button>
        }>The lab has updated its register since this copy was saved.</Notice>
      ) : state === "Masked" ? (
        <Notice title="Readings hidden" action={masked ? undefined :
          <Button emphasis="text" onClick={() => set("Ready")}>Show sample</Button>
        }>{masked ? "Show figures in the workspace first." : "You can reveal this example."}</Notice>
      ) : state === "Restricted" ? (
        <Notice title="Access restricted">Only the field lead can read this log. Ask the coordinator about access.</Notice>
      ) : state === "Loading" ? (
        <Feedback kind="loading">Loading readings…</Feedback>
      ) : (
        <Status tone="ok">{masked ? "Readings loaded" : "12 readings loaded"}</Status>
      )}
    </div>
  );
}
function Toast() {
  const [reminders, setReminders] = useState(true);
  const dismiss = useRef(() => {});
  function show(...message: Parameters<typeof notify>) {
    dismiss.current();
    dismiss.current = notify(...message);
  }
  return (
    <div className="m-context-heading">
      <BooleanField kind="switch" label="Email reminders" checked={reminders} onChange={value=>{setReminders(value);dismiss.current()}}/>
      <div className="m-context-actions">
        <Button emphasis="secondary" onClick={() => show("Test reminder not sent", { detail: "Check the delivery address and try again.", tone: "critical" })}>Send test reminder</Button>
        <Button emphasis="primary" onClick={() => show("Survey preferences saved", { detail: "Email reminders " + (reminders ? "on" : "off"), tone: "ok" })}>Save preferences</Button>
      </div>
    </div>
  );
}
function DocumentSample({
  masked,
  onSurvey,
}: {
  masked: boolean;
  onSurvey?: (section: string) => void;
}) {
  const { show } = useRecords();
  const [docMode, setDocMode] = useState("Field protocol");
  const [diffMode, setDiffMode] = useState("Protocol revision");
  const protocolMarkdown = [
    "## Moonlight Pier field notes",
    "Record readings on the **high-tide window** (`06..20`) and inspect [station logs](station-log.csv) alongside the [coastal handbook](https://example.org/coastal-protocol)[^1].",
    "",
    "> Collect paired water and sediment bottles before slack water. Raw HTML like <script>alert(1)</script> is skipped and external images render only as alt text: ![Tide chart preview](https://example.org/tide.png).",
    "",
    "### Pre-deployment checklist",
    "- [x] Verify tide gauge calibration",
    "- [ ] Upload signed June station sheet (~~May draft~~)",
    "  - Confirm both pier sides are logged",
    "",
    "```text",
    "station=MP",
    "cadence=monthly",
    "calibration=monthly-before-deployment",
    "```",
    "",
    "| Station | Cadence | Target |",
    "| :--- | :---: | ---: |",
    "| Moonlight Pier | Monthly | " + (masked ? "Masked" : "20") + " |",
    "| Lantern Bay | Monthly | " + (masked ? "Masked" : "15") + " |",
    "",
    "[^1]: Calibration checks are recorded in the station register before each collection window.",
  ].join("\n");

  const originalProtocol = [
    "Station: Moonlight Pier",
    "Collection window: days 6-20",
    "Target samples: 18 per month",
    "Bottle check: visual inspection",
    "Calibration check: quarterly",
    "Sign-off: field lead",
    "",
  ].join("\n");

  const revisedProtocol = [
    "Station: Moonlight Pier",
    "Collection window: days 6-20",
    "Target samples: 20 per month",
    "Bottle check: visual inspection",
    "Calibration check: monthly before deployment",
    "Sign-off: field lead",
    "",
  ].join("\n");

  return (
    <div className="m-showcase-grid">
      <div className="m-context-heading">
        <ToggleChoice
          label="Document scenario"
          options={["Field protocol", "Concealed"]}
          value={docMode}
          onChange={setDocMode}
        />
        {onSurvey && (
          <Button emphasis="text" onClick={() => onSurvey("agreement")}>
            Read the Lantern agreement
          </Button>
        )}
      </div>
      <DocumentView
        label="Fictional field protocol"
        concealed={docMode === "Concealed" ? true : undefined}
        markdown={protocolMarkdown}
        resolveLink={(href) =>
          href.endsWith(".csv")
            ? { kind: "source", path: href }
            : href.startsWith("https://")
              ? { kind: "external", href }
              : null
        }
        onReveal={(path) => {
          show(
            {
              ...source,
              context: "Moonlight Pier · " + path,
            },
            "dialog",
          );
          notify("Source opened", { detail: path, tone: "info" });
        }}
      />
      <ToggleChoice
        label="Diff scenario"
        options={["Protocol revision", "No changes", "Precomputed lines"]}
        value={diffMode}
        onChange={setDiffMode}
      />
      {diffMode === "Precomputed lines" ? (
        <DiffView
          label="Precomputed protocol diff"
          concealed={masked}
          mode="changes"
          summary="Precomputed patch · May 2026 → June 2026"
          lines={[
            "@@ -1,2 +1,2 @@",
            "-Calibration check: quarterly",
            "+Calibration check: monthly before deployment",
          ]}
        />
      ) : (
        <DiffView
          label="Protocol revision diff"
          concealed={masked}
          mode="unified"
          originalLabel="May 2026"
          revisedLabel="June 2026"
          original={originalProtocol}
          revised={diffMode === "No changes" ? originalProtocol : revisedProtocol}
        />
      )}
    </div>
  );
}

function Navigation() {
  const [compact, collapse] = useState(false),
    [site, select] = useState("home"),
    [search, show] = useState(false),
    [query, setQuery] = useState("");
  const [grouped,group] = useState(false);
  const [directory,expand] = useState(true);
  const items = [
    { id: "home", label: "Home", aliases: "overview summary dashboard", icon: <House /> },
    { id: "sites", label: "Stations", aliases: "monitoring sites piers coast", icon: <MapPin /> },
    { id: "log", label: "Field notes", aliases: "markdown protocol diff document", icon: <FileText /> },
  ];
  return (
    <div className="m-showcase-grid">
      <div className="bar">
        <WorkspaceToolbar
          compact={compact}
          onToggle={() => collapse(!compact)}
          breadcrumbs={[]}
          actions={
            <IconButton label="Find destination" action={() => show(true)}>
              <SearchIcon />
            </IconButton>
          }
        />
      </div>
      {!compact && (
        <WorkspaceSidebar
          label="Sample destinations"
          identity={grouped ? {name:"Coastal survey", subtitle:"Field operations"} : undefined}
          sections={grouped ? [
            {items:items.slice(0,1)},
            {title:"Collection",collapsible:true,items:items.slice(1).map((item,i)=>({...item,count:i?1:3,countTone:i?"warn":"ok"}))},
          ] : [{ items }]}
          directoryToggle={grouped ? { expanded:directory,onChange:expand,disclosure:true } : undefined}
          current={site}
          onNavigate={select}
        />
      )}
      <BooleanField label="Group destinations" checked={grouped} onChange={group}/>
      {grouped && <SearchTrigger label="Search field operations" onClick={()=>show(true)}/>}
      <small>Open Find destination and try a misspelling such as “statons” or an alias such as “protocol”.</small>
      {search && (
        <CommandSearch
          label="Find destination"
          placeholder="Search destinations"
          empty="No destinations."
          filter
          limit={6}
          q={query}
          setQ={setQuery}
          close={() => show(false)}
          items={items.map((x) => ({
            id: x.id,
            label: x.label,
            aliases: x.aliases,
            tag: "Destination",
            sub: "Coastal survey",
            run: () => select(x.id),
          }))}
        />
      )}
    </div>
  );
}
function Tabs({ masked }: { masked: boolean }) {
  const id = useId(),
    [tab, set] = useState("east");
  return (
    <>
      <SegmentedTabs
        panelId={id}
        groupId="Location"
        active={tab}
        onChange={set}
        tabs={[
          { id: "east", label: "East", count: masked ? undefined : 3 },
          { id: "west", label: "West", count: masked ? undefined : 7 },
        ]}
      />
      <div
        role="tabpanel"
        tabIndex={0}
        id={id}
        aria-labelledby={id + "-" + tab}
      >
        <p>
          {masked ? (tab === "east" ? "Moonlight Pier" : "Lantern Bay") : tab === "east"
            ? "Moonlight Pier · 3 readings"
            : "Lantern Bay · 7 readings"}
        </p>
      </div>
    </>
  );
}
// A local privacy state for one sample. It starts masked on every load, while
// the rest of Studio starts with figures visible.
function PrivacySample() {
  const sample = usePrivacy({ startMasked: true });
  return (
    <div className="m-showcase-grid">
      <p>Sensitive data starts masked each time it loads. This sample does, while the rest of Studio starts with figures visible. Hide figures in the header still conceals it.</p>
      <div className="m-record-heading">
        <strong>West Beach · Material shares</strong>
        <Button emphasis="secondary" onClick={sample.masked ? sample.reveal : sample.mask}>
          {sample.masked ? "Show sample figures" : "Hide sample figures"}
        </Button>
      </div>
      <PrivacyScope masked={sample.masked}>
        <AllocationBar
          formatVal={units}
          items={[
            { id: "water", label: "Water", value: 14, color: "var(--series-1)" },
            { id: "sediment", label: "Sediment", value: 6, color: "var(--series-3)" },
          ]}
        />
      </PrivacyScope>
      <p>Open Settings to hide figures again after a period without activity.</p>
    </div>
  );
}
function Pages() {
  const [full,expand] = useState(false);
  const [page, set] = useState(0);
  return (
    <>
      <div className="m-context-heading">
      <strong>{stations[page]}</strong>
      <PageNav compact={!full} showBounds={full} previousLabel="Previous station" nextLabel="Next station"
        label="Sample pages"
        page={page}
        totalPages={stations.length}
        onPageChange={set}
      />
      </div>
      <BooleanField label="Show first and last page" checked={full} onChange={expand} />
    </>
  );
}
function Crumbs() {
  const [depth, set] = useState(2);
  return (
    <div className="m-showcase-row">
      <BreadcrumbTrail
        items={["Coast", "East", "Moonlight Pier"]
          .slice(0, depth + 1)
          .map((label, i) => ({
            label,
            onSelect: i === depth ? undefined : () => set(i),
          }))}
      />
      {depth < 2 && (
        <IconButton label="Open Moonlight Pier" action={() => set(2)}>
          <ArrowRight />
        </IconButton>
      )}
    </div>
  );
}

type StudioPreferences = { theme: string; density: string; palette: string; motion: string };
const entries = (
  masked = false,
  preferences?: StudioPreferences,
  onJumpCatalogue?: (title: string) => void,
  onJumpSurvey?: (section: string, labView?: string) => void,
): Record<Category, Entry[]> => {
  const stationLog = masked ? { ...log, value: "Masked", details: undefined } : log;
  return {
  Foundations: [
    [
      "Colour",
      "palette semantic tokens swatches",
      <>
        <p>Change the accent in Settings to see which colours follow your preference.</p>
        {[
          { title: "Surfaces and text", tokens: ["navigation", "base", "paper", "elev", "hover", "line", "control-line", "ink", "muted"] },
          { title: "Actions and focus", tokens: ["accent", "on-accent", "primary-hover"] },
          { title: "Status", tokens: ["info", "ok", "amber", "red"] },
          { title: "Chart series", tokens: Array.from({ length: 7 }, (_, i) => "series-" + (i + 1)) },
        ].map(({ title, tokens }) => (
          <div key={title}>
            <h3>{title}</h3>
            <div className="m-gallery-swatch-grid">
              {tokens.map(token => (
                <div className="m-gallery-swatch" key={token}>
                  <span aria-hidden="true" className="m-gallery-swatch-chip" data-token={token} />
                  <small>{token}</small>
                </div>
              ))}
            </div>
          </div>
        ))}
      </>,
      true,
    ],
    [
      "Typography",
      "fonts scale text heading",
      <dl className="m-type-specimen">
        {[
          ["Page title", "28 / 36", "600", "Moonlight Pier"],
          ["Primary figure", "26 / 32", "600", masked ? "Masked" : "233 samples"],
          ["Secondary figure", "22 / 28", "600", masked ? "Masked" : "30 samples"],
          ["Section heading", "18 / 24", "600", "Monthly returns"],
          ["Subheading", "16 / 24", "600", "Survey details"],
          ["Body", "16 / 24", "400", "The team collects samples at the pier."],
          ["Interface", "14 / 20", "500", "Sampling cadence"],
          ["Metadata", "13 / 18", "400", "Updated 12 June 2026"],
          ["Compact", "12 / 16", "500", "Recorded"],
        ].map(([role, scale, weight, sample]) => (
          <div key={role}>
            <dt>{role}<span>{scale} px · {weight}</span></dt>
            <dd data-type={role}>{sample}</dd>
          </div>
        ))}
      </dl>,
      true,
    ],
    [
      "Spacing and surfaces",
      "panel overlay page density grid corners radius padding",
      <Spacing density={preferences?.density ?? "Balanced"} masked={masked} />,
      true,
    ],
    [
      "Icons and motion",
      "symbols animation hit area reduced motion",
      <Motion />,
      true,
    ],
  ],
  Controls: [
    [
      "Button",
      "buttons action save disabled icon toggle bookmark",
      <><Buttons /><Draft /></>,
    ],
    [
      "Checkbox, switch and radio",
      "radio button form check box toggle",
      <Choices />,
    ],
    [
      "Segmented control",
      "choices switch toggle cadence togglechoice",
      <Cadence />,
    ],
    ["Select", "dropdown combobox menu input", <Select />],
    ["Text field", "input form required validation error formfield", <Field />],
    ["Search", "input find filter SearchInput searchEntries fuzzy", <Search />],
    ["Slider", "range threshold input RangeSlider", <Slider />],
    [
      "Link and action menu",
      "record actions options ExternalLink EntityLink Actions external link download url file csv",
      <StationLink log={stationLog} masked={masked} />,
    ],
  ],
  Information: [
    [
      "Metric",
      "metrics change indicators value band",
      <>
      <MetricBand
        items={[
          {
            label: "Samples",
            value: masked ? "Masked" : formatNumber(12480),
            labelAction: !masked && <RecordPreview label="How it’s calculated" icon={<CircleHelp />} record={{
              id:"samples", title:"Samples",context:"Monthly survey · All sites",value:"12,480 samples",
              source:"Survey summary · 12 sites",details:<p>Sum of samples received from 12 sites across 3 regions. The percentage compares this month with the previous month, rounded to the nearest whole percent.</p>
            }}/> ,
            change: masked ? undefined : {
              value: "8% more",
              direction: "up",
              desirability: "neutral",
              basis: "Last month",
            },
          },
          { label: "Sites", value: masked ? "Masked" : 12, sub: masked ? undefined : "Across 3 regions" },
        ]}
      />
      {!masked && <CollapsibleSection summary="Explore metric states"><QualityMetrics /></CollapsibleSection>}
      </>,
    ],
    [
      "Key-value list",
      "facts keyvaluelist evidence date currency number formatting percentage missing",
      <KeyValueList
        rows={[
          ["Station", <RecordPreview record={station(0)} />],
          ["Survey date", formatDate(new Date(Date.UTC(2026, 5, 30)))],
          ["Cost", masked ? "Masked" : formatNumber(1250, { style: "currency", currency: "GBP" })],
          ["Coverage", masked ? "Masked" : formatNumber(0.78, { style: "percent" })],
          ["Missing", formatNumber(null)],
        ]}
      />,
    ],
    [
      "Table",
      "tables data datatable register records columns grouping sort filter pagination analysis",
      <TableSample masked={masked} />,
      true,
    ],
    [
      "Status",
      "badge label condition indicators",
      <div className="m-showcase-row">
        <Status tone="ok" quiet>Recorded</Status>
        <Status tone="info">Provisional</Status>
        <Status tone="ok">Verified</Status>
        <Status tone="review">Review</Status>
        <Status tone="critical">Overdue</Status>
        <Status tone="unknown">Unknown</Status>
        <Status tone="neutral">Draft</Status>
        <Status tone="ok" compact>Active</Status>
      </div>,
    ],
    [
      "Progress",
      "target bar objective",
      masked ? <p>Progress hidden</p> : <>
        <p>65 of 100 samples · 35 remaining</p>
        <ProportionalBar label="Samples collected" value={65} maximum={100} color="var(--series-1)" />
        <CollapsibleSection summary="Progress boundaries">
          <p>Not started · 0%</p>
          <ProportionalBar value={0} maximum={100} color="var(--series-1)" />
          <p>Complete · 100%</p>
          <ProportionalBar value={100} maximum={100} color="var(--series-1)" />
        </CollapsibleSection>
      </>,
    ],
    [
      "List",
      "grouped rows short decisions DecisionList",
      <><GroupedList
        label="Stations"
        count={stations.length}
        items={stations.map((title, i) => ({
          title,
          subtitle: "Site " + (i + 1),
          preview: action => <RecordPreview action={action} record={station(i)} />,
        }))}
      /><StationChoices /></>,
    ],
    [
      "Protected value",
      "privacy masking temporary reveal",
      <KeyValueList
        rows={[
          [
            "Alias",
            <ProtectedField
              treatment="alias"
              alias="Subject A"
              value="Sample name"
            />,
          ],
          ["Public", <ProtectedField treatment="show" value="Station MP" />],
          ["Hidden", <ProtectedField value="UNCLASSIFIED_TEST" />],
          [
            "Temporary",
            masked ? "Masked" : <ProtectedField treatment="temporary" value="DEMO 382" />,
          ],
        ]}
      />,
    ],
    ["Timeline", "history chronology harbour works milestones", <History masked={masked} />, true],
    [
      "Document",
      "markdown prose report document comparison revisions changes diff comparison source link DocumentView DiffView gfm task list footnotes code protocol",
      <DocumentSample masked={masked} onSurvey={onJumpSurvey} />,
      true,
    ],
  ],
  Charts: [
    [
      "Analytical interactions",
      "compare trace explain explore investigate analytical interaction workflows questions",
      <AnalyticalInteractionsGuide
        masked={masked}
        onCatalogue={onJumpCatalogue}
        onSurvey={onJumpSurvey}
      />,
      true,
    ],
    [
      "Line and area chart",
      "trend sparkline compact time series interactive scrub",
      <Line masked={masked} />,
      true,
    ],
    [
      "Bar chart",
      "compare comparison readings stacked percentage line overlay reference",
      <Materials masked={masked} />,
      true,
    ],
    [
      "Linked views",
      "linked brushing coordinated crossfilter highlight hover several charts table together",
      <Linked masked={masked} />,
      true,
    ],
    [
      "Explorable chart",
      "echarts history timeline treemap drill down calendar heatmap forecast projection sankey observatory funding zoom",
      <Explorable masked={masked} />,
      true,
    ],
    [
      "Additional ECharts",
      "echarts native radar boxplot pie polar funnel graph sunburst candlestick parallel gauge tree chord map lines theme river pictorial effect scatter station network echartsGraph EChart registerEChartMap reference additions extend",
      <EChartsAdditions masked={masked} />,
      true,
    ],
    ["Waterfall chart", "reconciliation bridge subtotal movement provisional", <LabChart view="Reconciliation" masked={masked} />, true],
    ["Sankey diagram", "weighted flow paths", <LabChart view="Flow" masked={masked} />, true],
    ["Target bar", "bullet forecast performance threshold", <LabChart view="Performance" masked={masked} />, true],
    ["Scatter plot", "bubble correlation quadrant", <LabChart view="Turnaround" masked={masked} />, true],
    ["Matrix", "heatmap coverage intensity", <Coverage masked={masked} />, true],
    ["Allocation bar", "allocation stacked shares proportions", <Allocation />],
    [
      "Range bar",
      "interval progress point event clipped",
      <Windows masked={masked} />,
    ],
    [
      "Relationship diagram",
      "relationships links graph network",
      <Relationships masked={masked} />, true,
    ],
  ],
  Feedback: [
    [
      "Message",
      "notice banner warning alert",
      <div className="m-showcase-grid">
        <Notice tone="info" title="Survey complete">
          All sites have reported.
        </Notice>
        <Notice tone="review" quiet title="Partial coverage">
          April is missing.
        </Notice>
        <AdditionalNotices />
      </div>,
    ],
    ["Content state", "empty loading unavailable error retry", <States masked={masked} />],
    ["Notification", "toast confirmation", <Toast />],
    [
      "Disclosure",
      "accordion collapsible expand",
      <><CollapsibleSection summary="Method note">
        The average excludes missing readings and includes measured zeros.
      </CollapsibleSection>
      <CollapsibleSection quiet count={2} defaultOpen subtitle="Required before sign-off" summary="Checks">
        Confirm the date and station code.
      </CollapsibleSection></>,
    ],
    [
      "Tooltip and popover",
      "contextual help options",
      <Placement />,
    ],
  ],
  "Layout and navigation": [
    [
      "Workspace",
      "WorkspacePage WorkspaceSettings divider inspector resize privacy hide figures show figures back search sidebar settings density theme dark mode appearance accent motion help about keyboard shortcuts",
      <>
        <p>Try the eye in the header or press Shift+M. It hides or shows sample figures here and in Northbank, switching charts to their concealed form.</p>
        <div className="m-record-summary">
          <div className="m-record-heading">
            <strong>Moonlight Pier · June return</strong>
            <span aria-live="polite">{masked ? "Masked" : "21 samples"}</span>
          </div>
        </div>
        <p>Open Settings beside About to change these preferences. The shared WorkspaceSettings dialog also works in independent applications.</p>
        <KeyValueList rows={[
          ["Appearance", preferences?.theme],
          ["Density", preferences?.density],
          ["Accent colour", preferences?.palette],
          ["Motion", preferences?.motion],
        ]} />
        <WorkspaceGuide />
        <p>In Northbank, WorkspacePage groups the title, reporting period and actions above the task. Try Search to jump to a component, then use Back to return. Help follows the current section.</p>
      </>,
      true,
    ],
    [
      "Privacy state",
      "privacy masking mask hide figures start masked idle reveal concealed",
      <PrivacySample />,
    ],
    [
      "Overlays",
      "small popup large popup overlay dialog dialogue modal tooltip popover inspector sidebar drawer",
      <>
        <Overlays masked={masked} />
        <CollapsibleSection summary="Moving and closing records">
          <p>Drag the title or use Alt and the arrow keys. Double-click the title or press Alt+Home to reset. Moving a large dialogue lets you interact with the page behind it.</p>
          <p>Previews follow their record and close when it leaves view. A moved preview stays in place. Use Escape to close and return to the record.</p>
        </CollapsibleSection>
      </>,
      true,
    ],
    [
      "Sidebar and toolbar",
      "layout navigation shortcuts pins pinned records reorder grip drag onReorderPins currentShortcut parentId rail drawer command search destinations CommandSearch searchEntries fuse fuzzy typo WorkspaceSidebar WorkspaceToolbar",
      <Navigation />,
      true,
    ],
    ["Tabs", "tabpanel switch content", <Tabs masked={masked} />],
    ["Breadcrumbs", "trail path", <Crumbs />],
    ["Pagination", "pages next previous", <Pages />],
    [
      "Panel",
      "layout grid grouping surface columns inset open ruled contained",

      <>
        <EntityLink label="Moonlight Pier" sub={masked ? "June 2026" : "June 2026 · 21 samples received"}
          preview={action => <RecordPreview action={action} record={stationLog} />} />
        <PanelExamples record={stationLog} />
      </>,
      true,
    ],
  ],
  };
};
export const names = Object.keys(categories) as Category[];
function Explorable({ masked }: { masked: boolean }) {
  const [kind, setKind] = useState("History");
  return (
    <ChartGroup
      heading={
        <SelectMenu label="Question" value={kind} options={Object.keys(financeCharts)} onValueChange={setKind} />
      }
    >
      <Chart key={kind} {...financeCharts[kind]} concealed={masked} />
    </ChartGroup>
  );
}
const componentOrigin: Record<string, { source: string; api: string }> = {
  // Foundations
  Colour: { source: "Meridian CSS tokens", api: "meridian.css · useAppearance" },
  Typography: { source: "Meridian CSS tokens", api: "meridian.css · system font scale" },
  "Spacing and surfaces": { source: "Meridian CSS tokens", api: "meridian.css · density & surfaces" },
  "Icons and motion": { source: "Lucide icons · Meridian CSS tokens", api: "lucide-react · motion tokens" },
  // Controls
  Button: { source: "Base UI Button · shadcn Base Nova", api: "Button · IconButton · FormActions" },
  "Checkbox, switch and radio": { source: "Base UI Checkbox, Switch & RadioGroup · shadcn Base Nova", api: "BooleanField · RadioField · FormGroup" },
  "Segmented control": { source: "Base UI ToggleGroup · shadcn Base Nova", api: "ToggleChoice" },
  Select: { source: "Base UI Select · shadcn Base Nova", api: "SelectMenu" },
  "Text field": { source: "Base UI Field · shadcn Base Nova Input & Textarea", api: "FormField" },
  Search: { source: "Base UI Input · Fuse.js · shadcn Base Nova InputGroup", api: "SearchInput · searchEntries" },
  Slider: { source: "Base UI Slider · shadcn Base Nova", api: "RangeSlider" },
  "Link and action menu": { source: "Base UI Menu · Meridian URL governance", api: "EntityLink · ExternalLink · Actions" },
  // Information
  Metric: { source: "Meridian composition", api: "MetricBand" },
  "Key-value list": { source: "Meridian composition · Intl formatting", api: "KeyValueList · formatDate · formatNumber" },
  Table: { source: "TanStack Table · shadcn Base Nova Table", api: "DataTable" },
  Status: { source: "shadcn Base Nova Badge · Meridian tokens", api: "Status" },
  Progress: { source: "Base UI Progress · shadcn Base Nova", api: "ProportionalBar · ProgressSummary" },
  List: { source: "Meridian composition", api: "GroupedList · DecisionList" },
  "Protected value": { source: "Meridian privacy control", api: "ProtectedField" },
  Timeline: { source: "Meridian composition", api: "Timeline" },
  Document: { source: "react-markdown · remark-gfm · diff (jsdiff)", api: "DocumentView · DocumentReader · DiffView" },
  // Charts (100% Apache ECharts)
  "Analytical interactions": { source: "Apache ECharts · Interaction guide", api: "analyticalInteractions · echartsCatalog" },
  "Line and area chart": { source: "Apache ECharts · Line & area", api: "Trend" },
  "Bar chart": { source: "Apache ECharts · Bar", api: "ComparisonChart" },
  "Linked views": { source: "Apache ECharts · TanStack Table · Meridian coordinator", api: "LinkedViews · Trend · ComparisonChart · DataTable" },
  "Explorable chart": { source: "Apache ECharts · History, Waterfall, Sankey, Treemap, Calendar & Fan", api: "Chart" },
  "Additional ECharts": { source: "Apache ECharts · Native tree-shakeable parts", api: "EChart · echarts* · registerEChartMap" },
  "Waterfall chart": { source: "Apache ECharts · Signed stacked bar", api: "WaterfallChart" },
  "Sankey diagram": { source: "Apache ECharts · Sankey", api: "SankeyDiagram" },
  "Target bar": { source: "Apache ECharts · Bar & scatter", api: "TargetBar" },
  "Scatter plot": { source: "Apache ECharts · Scatter & bubble", api: "ScatterPlot" },
  Matrix: { source: "Apache ECharts · Heatmap", api: "Matrix" },
  "Allocation bar": { source: "Apache ECharts · Stacked horizontal bar", api: "AllocationBar" },
  "Range bar": { source: "Apache ECharts · Bar & scatter", api: "IntervalBar" },
  "Relationship diagram": { source: "Apache ECharts · Graph", api: "RelationshipDiagram" },
  // Feedback
  Message: { source: "shadcn Base Nova Alert · Meridian tokens", api: "Notice" },
  "Content state": { source: "Meridian composition", api: "Feedback" },
  Notification: { source: "Base UI Toast · shadcn Base Nova", api: "notify" },
  Disclosure: { source: "Base UI Collapsible · shadcn Base Nova", api: "CollapsibleSection" },
  "Tooltip and popover": { source: "Base UI Tooltip & Popover · shadcn Base Nova", api: "HelpTip · PopoverPanel" },
  // Layout and navigation
  Workspace: { source: "Meridian shell · Native HTML dialog", api: "ApplicationFrame · RecordWorkspace · WorkspacePage · WorkspaceSettings" },
  "Privacy state": { source: "Meridian privacy context", api: "PrivacyScope · usePrivacy" },
  Overlays: { source: "Native HTML dialog · Base UI Popover", api: "Modal · RecordPreview · useRecords" },
  "Sidebar and toolbar": { source: "Fuse.js · Base UI Input & Collapsible · Native HTML dialog", api: "WorkspaceSidebar · WorkspaceToolbar · CommandSearch · searchEntries" },
  Tabs: { source: "Base UI Tabs · shadcn Base Nova", api: "SegmentedTabs" },
  Breadcrumbs: { source: "shadcn Base Nova Breadcrumb", api: "BreadcrumbTrail" },
  Pagination: { source: "shadcn Base Nova Pagination", api: "PageNav" },
  Panel: { source: "shadcn Base Nova Card · Meridian grid", api: "Panel · WorkspaceGrid" },
};

const tasks = {
  today:"Today", schedule:"Schedule", bookings:"Bookings", change:"Change 02", agreement:"Lantern agreement",
  activity:"Recent changes", cash:"Cash forecast", overview:"Financial overview", statement:"Income and costs",
  dependencies:"Dependencies", availability:"Availability", invoices:"Invoices", screening:"After the Rain",
  report:"Management report", venues:"Directory", decisions:"Decisions", commitments:"Commitments"
};

type Guide = [
  sample: Exclude<keyof typeof specimens, "SurveyApp">,
  task: keyof typeof tasks,
  question: string,
  defaults: string,
  recommendation: string,
  check: string,
  labView?: string,
];

const guides: Record<string, Guide> = {
  Colour: ["ColourSample", "today",
    "Which conditions need attention? Give every colour a word or symbol.",
    "Slate, Indigo and navy navigation follow system appearance. A review status has its own icon and tone.",
    "Pair the status with a record and reason in a key-value list.",
    "Change accent and theme in Settings. Check that the review colour stays distinct from selection."],
  Typography: ["TypeSample", "today",
    "Which figure should stand out? Keep supporting quantities in the sentence.",
    "System sans uses relative sizes and aligned digits. The formatter supplies grouping.",
    "Move the formatted count into a ruled summary with a label and month.",
    "Compare numbers at every density. Enlarge text and check the labels still wrap."],
  "Spacing and surfaces": ["SpacingSample", "schedule",
    "Where does one task end? Leave related work open and contain only an independent task.",
    "Balanced density controls the field height and gaps. Touch can raise the minimum.",
    "Group the field with a named register inside an open panel.",
    "Change density, compare the heading, field and rows, then restore personal defaults in Settings."],
  "Icons and motion": ["IconSample", "change",
    "Can the action fit a short label? Keep the words unless the symbol is familiar.",
    "A text action changes its label with local state.",
    "Use a named icon action for the same flag. The filled bookmark confirms selection.",
    "Focus the icon for its hint. Switch to reduced motion and repeat with the keyboard."],
  Button: ["ButtonSample", "change",
    "What can the reader do next? Use a link when the goal is navigation.",
    "A quiet button runs the supplied handler without submitting a surrounding form.",
    "Give the one-way submission primary emphasis and disable it on completion. This demo saves nothing remotely.",
    "Try the draft below. Compare reset, discard and save. Confirm a disabled action cannot repeat."],
  "Checkbox, switch and radio": ["ChoiceSample", "change",
    "Can choices coexist? Use a checkbox for each independent choice and radios for one of a few.",
    "BooleanField is a labelled checkbox. The caller owns its checked state.",
    "Group a report opt-in and a frequency radio group. Enable frequency only while opted in.",
    "Use Space and arrows. Try immediate changes with a switch and check disabled choices below."],
  "Segmented control": ["ToggleSample", "statement",
    "Which short option changes one view? Use tabs for separate panels.",
    "Small outlined segments share one controlled value. Selecting it again keeps it selected.",
    "Place the choice next to its panel heading and update the station from the selected coast.",
    "Change the size and outline below. Check selection and keyboard focus separately."],
  Select: ["SelectSample", "bookings",
    "Which option belongs here? Use visible segments if all choices fit comfortably.",
    "A labelled menu shows a placeholder until the supplied value matches an option.",
    "Give the menu a task-specific prompt, a heading and an explicit assignment result.",
    "Open with the keyboard, try an option and press Escape. Check that focus returns."],
  "Text field": ["FieldSample", "change",
    "What can the reader enter freely? Offer a choice when only fixed values are valid.",
    "A label gives an empty, editable single-line field. The browser holds its text.",
    "Control the initial site name locally, require a value and explain a blank entry beside the field.",
    "Clear the name, enter spaces and correct it. Compare multiline, read-only and disabled fields below."],
  Search: ["SearchSample", "bookings",
    "Which records match? Keep short lists visible when scanning is quicker.",
    "A named search field reports edits and offers Clear when filled. It does no filtering itself.",
    "Filter approved coast names locally, ignore case and announce the result or no match.",
    "Try a partial name and a nonsense word. Clear the query and check focus."],
  Slider: ["SliderSample", "change",
    "How far ahead should the reminder arrive? Use text entry when precision matters.",
    "The caller supplies the bounds and value. Arrow keys change it by one.",
    "Show the quantity and unit beside the slider and allow only two-day increments.",
    "Reach both endpoints by keyboard. Keep the starting value aligned with the step."],
  "Link and action menu": ["LinkSample", "agreement",
    "Open a record or choose an action? Leave a single frequent action visible.",
    "The caller supplies a name, context and destination. This link opens a focused dialogue.",
    "Preview the same record from its name and move the direct dialogue action to the panel menu.",
    "Dismiss each route with Escape. Compare allowed, rejected and concealed URLs below."],
  Metric: ["MetricSample", "today",
    "What is the current position? Use plain text for an incidental count.",
    "Label and value form a ruled summary. A measured zero remains visible.",
    "Mark partial coverage explicitly and state the cut-off beside the value.",
    "Compare partial and missing data below. Never infer a favourable change from direction alone."],
  "Key-value list": ["FactSample", "screening",
    "Which facts describe one record? Use a table to compare several records.",
    "Ordered pairs show a name and its supplied value with no calculation.",
    "Add measurements with units and format a zero and an absent value separately.",
    "Compare the readings. Check wrapped labels and try an inspectable value below."],
  Table: ["TableSample", "bookings",
    "Which site needs a follow-up? Use a list if the only task is opening a name.",
    "Supply approved rows, stable keys and columns. Search and sort work without a preference key.",
    "Identify each row by its site preview and mark visits as a primary numeric field. Filtering out the site closes its record.",
    "Filter, clear, then sort. Try grouping and paging below. Enable advanced tools explicitly."],
  Status: ["StatusSample", "bookings",
    "Is the outcome routine or exceptional? Omit a badge when the text already answers that.",
    "A tone and a word produce an icon and text.",
    "Use a quiet check for routine success. Keep stronger cues for exceptions.",
    "Compare compact, unknown and critical states in both themes."],
  Progress: ["ProgressSample", "today",
    "How much work remains? Show loading feedback until the total is known.",
    "A value, positive maximum and series colour draw a decorative bar. It needs accompanying text.",
    "Use ProgressSummary to pair the count and percentage with a labelled progress bar.",
    "Compare zero and complete below. Never use a zero maximum to represent missing data."],
  List: ["ListSample", "today",
    "Which item should open? Use plain prose for a single static fact.",
    "The group names a list of titles. Rows without actions are static.",
    "Choose DecisionList for short ordered tasks. Supply permitted IDs and selection. The evidence follows its trigger at every width.",
    "Choose another site and compare selection with the record previews below."],
  "Protected value": ["ProtectedSample", "venues",
    "Is disclosure permitted? Omit restricted data before it reaches the component.",
    "An unclassified value stays hidden.",
    "Show a session alias beside its field name. Supply only a permitted replacement.",
    "Try the temporary value below. Check timeout and remasking. Hiding text cannot enforce permission."],
  Timeline: ["TimelineSample", "activity",
    "What happened and when? Use a line for measurements at regular intervals.",
    "Each dated event follows the supplied order. Static events have no action.",
    "Add a machine-readable date, outcome and explanation to the milestone.",
    "Inspect an event below. Compare an empty period and check date order on a phone."],
  Document: ["DocumentSample", "agreement",
    "Which instructions changed? Use a sentence for a short isolated correction.",
    "Markdown renders as formatted text. External links default to HTTPS.",
    "Supply named revisions and passages for a document comparison. Removed and added text are labelled even in print. Technical patches keep the unified diff.",
    "Try changes only, unchanged content and concealment below. Keep source permissions with the caller."],
  "Analytical interactions": ["AnalysisSample", "statement",
    "Compare, trace, explain, explore or investigate? Choose the question before choosing a plot.",
    "The reference lists are data. They render nothing alone. Here the first question is Compare.",
    "Use the selected interaction to display its guidance and matching chart families.",
    "Follow a question below to its working task. Reference entries alone do not register a renderer."],
  "Line and area chart": ["LineSample", "cash",
    "How did a measure change? Use a metric for just the latest value.",
    "An analytical line connects known values without area fill. The caller supplies labels, values, period, unit, base and formatter.",
    "Name the plot and exact-value table and allow display settings.",
    "Find zero and the gap by keyboard. Try a shorter period, area shading and an empty series."],
  "Bar chart": ["BarSample", "statement",
    "How do two measures compare? Use a single value if there is no comparison.",
    "Two labelled values per category appear beside each other on a shared scale.",
    "Group the plot under a heading and stack the two sites because their samples add up.",
    "Hide one series and check View data. Percentage shares require a meaningful positive total."],
  "Linked views": ["LinkedSample", "cash",
    "Where is the same observation in another view? Keep unrelated plots independent.",
    "Matching keys link transient chart and row readings. The coordinator owns the hover state.",
    "Lead with exact values on a phone. Choose a site or a chart mark to update the evidence by key.",
    "Sort the table and follow a mark. Never use row positions as shared identities."],
  "Explorable chart": ["ChartSample", "cash",
    "Does a long history need closer inspection? Use Trend for a short sequence.",
    "A named history uses dates and aligned series with an exact-value table.",
    "Add zoom controls and a dated event explaining the final zero.",
    "Adjust the range, switch to a composition and return from a nested part."],
  "Additional ECharts": ["EChartSample", "dependencies",
    "Is a native chart family missing? Prefer a built-in comparison for simple shares.",
    "Register the required parts and derive the plot, keyboard readings and table from the same rows.",
    "Add a shared chart heading and persistent labelled amounts so colour is never the only cue.",
    "Compare marks to View data. Only the demonstrated additions have live examples here."],
  "Waterfall chart": ["WaterfallSample", "overview",
    "How does the opening count reconcile to the end? Use a delta for just one change.",
    "Typed steps separate the opening count, signed changes and closing total.",
    "Name the table, supply the unit and compare the final amount to a target.",
    "Try a missing adjustment and a recount. Check the balance before plotting.", "Reconciliation"],
  "Sankey diagram": ["SankeySample", "overview",
    "Where does a quantity flow? Use a relationship diagram for unweighted connections.",
    "Columns, stable node identifiers and weighted links describe the stages.",
    "State the unit and give the flow table a task-specific name.",
    "Inspect thin links by keyboard and check conservation across stages.", "Flow"],
  "Target bar": ["TargetSample", "commitments",
    "How close is the actual reading to plan? Use a metric without a target.",
    "The actual and target determine the scale. No forecast or judgement is inferred.",
    "Supply a separate forecast and state how the result compares to plan.",
    "Try an absent forecast, then an above-plan result. Check both against the exact values.", "Performance"],
  "Scatter plot": ["ScatterSample", "overview",
    "Do two measures vary together? Use a list for one observation.",
    "Named points use two labelled numeric axes. Each known pair is one observation.",
    "Add a reference target to each axis. The caller chooses both thresholds.",
    "Check missing pairs and optional bubble size. Association cannot establish a cause.", "Turnaround"],
  Matrix: ["MatrixSample", "dependencies",
    "Which categories have gaps across periods? Use a list for a single comparison.",
    "Cell coordinates match row and column identifiers. Values and colour show coverage.",
    "Fix a common scale and add units to the readings.",
    "Compare zero with a missing cell, then check totals and rates against View data."],
  "Allocation bar": ["AllocationSample", "statement",
    "What makes up a single total? Show an amount alone if there are no parts.",
    "Identified amounts, series colours and a formatter produce labelled shares.",
    "Name the composition and include units in each exact amount.",
    "Try a zero total and a negative part. Neither supplies a valid split."],
  "Range bar": ["IntervalSample", "availability",
    "Where does an interval fall within a fixed span? Use a date for one milestone.",
    "Start and length are percentages. The inline mark clips to the available span.",
    "Use a named standalone track to show the complete scale.",
    "Compare a point with a clipped interval. Length denotes the duration."],
  "Relationship diagram": ["NetworkSample", "dependencies",
    "Which sites connect to this hub? A short list may make direct links clearer.",
    "Supply hub and node descriptions. A controlled identifier tracks the selected node.",
    "Select Lab to see the direction and verb on each link. On a phone follow the same links in the list. The host supplies permitted edges, evidence and any impact calculation.",
    "Include partner sites below. Check the narrow list retains the same connections."],
  Message: ["MessageSample", "change",
    "Does a limitation change the decision? Place it beside the affected task.",
    "A neutral notice holds its message in place.",
    "Give a review warning a title and an explicit corrective step.",
    "Compare quiet and critical messages below. Resolve the blocked action and check the warning clears."],
  "Content state": ["FeedbackSample", "venues",
    "Why is information unavailable? Use a count for a valid zero.",
    "An empty result describes a successful read without records.",
    "Use an error only for failure. Offer Retry when the caller can recover. Here it simulates success.",
    "Compare loading, no match, partial, stale, failure, hidden and restricted states below."],
  Notification: ["ToastSample", "change",
    "Did an action succeed? Keep information requiring attention in a persistent message.",
    "The frame hosts temporary confirmations. A local action supplies the message.",
    "Add a success tone and the affected reporting period.",
    "Repeat the action, then test a failure below. Never put private values in a transient message."],
  Disclosure: ["DisclosureSample", "venues",
    "Can the reader defer this detail? Leave decision-critical evidence visible.",
    "A short summary controls a section that starts closed.",
    "Open the supporting method initially and add a quiet presentation and subtitle.",
    "Toggle by keyboard. Check that the summary stays usable in a narrow view."],
  "Tooltip and popover": ["PopoverSample", "today",
    "Is the reader asking for detail? Keep a tooltip to a short, optional hint.",
    "A trigger opens a centred popover above it when space permits.",
    "Open How totals work and change Log period. Escape dismisses the list first, then the panel. Meridian supplies colour, placement and focus for each layer.",
    "Try another placement beside the window edge. Dismiss with Escape and check focus."],
  Workspace: ["WorkspaceSample", "schedule",
    "How will readers move between tasks? Keep one destination for one coherent job.",
    "The surrounding frame supplies navigation, appearance, search and help. A new consumer starts masked.",
    "Open Visit help. Drag the dock’s left edge, use the arrow keys on the divider or open Resize inspector. Double-click or Reset restores your preference. On phones Help opens as a sheet.",
    "Search, open a second page and return with Back. Studio starts revealed for fictional inputs."],
  "Privacy state": ["PrivacySample", "venues",
    "May this reading be shown now? Remove unapproved content before rendering.",
    "Local privacy starts masked on each load. It changes presentation only.",
    "Add a reveal control, five-minute idle timeout and scoped document. An enclosing mask still wins.",
    "Reveal a local value, then mask the workspace. Check labels, plots and clipboard access separately."],
  Overlays: ["OverlaySample", "schedule",
    "How much context does a record need? Use a dedicated page for sustained work.",
    "A record title opens a preview or compact dialogue. The workspace coordinates inspection.",
    "Put a labelled trigger beside a pending state and keep the same evidence behind it.",
    "Move a preview to the inspector. Resize at the inside edge and press Escape during a drag to cancel. Close and check focus, then filter out the record."],
  "Sidebar and toolbar": ["SidebarSample", "schedule",
    "How does a reader find the next task? Use one destination definition across routes.",
    "A labelled sidebar takes sections, an active identifier and a navigation callback.",
    "The Sites star manages a saved view and a record. A dot marks pinned children. Keep current on Sites and set currentShortcut to the exact target. Supply onReorderPins for direct drag and keyboard reordering. The host validates and stores the ordered IDs.",
    "Move Bay above Coast. On a phone choose Edit, move a pin and choose Done. This sample keeps order for this visit. Northbank remembers it across reloads."],
  Tabs: ["TabsSample", "statement",
    "Which related panel should be visible? Use a segment for an option within one view.",
    "Labelled tabs follow keyboard focus. The caller supplies the active identifier and content.",
    "Link the active tab and its focusable panel using a unique identifier.",
    "Change tabs with arrows and Tab into the panel. Keep the relationship valid on repeated pages."],
  Breadcrumbs: ["TrailSample", "agreement",
    "Where am I in this hierarchy? Use Back for visit history.",
    "An ordered path ends with a non-interactive current location.",
    "Name the path and supply an action to reach the parent and a route back to the site.",
    "Follow the parent and reopen the site. Check long names wrap."],
  Pagination: ["PaginationSample", "bookings",
    "Are there more results than fit? Leave a short set together.",
    "The caller supplies a zero-based page and page count. A single page needs no controls.",
    "Show the active month as a heading and add named navigation with first and last actions.",
    "Reach both ends and check the bounds. Reset an invalid page after filtering."],
  Panel: ["PanelSample", "today",
    "Which evidence belongs together? Use a single heading when no boundary is needed.",
    "A panel is open on the page. Its parent owns the surrounding gap.",
    "Place supporting evidence on an inset surface beside the task in an equal grid.",
    "Compare all four treatments below and resize. Only a distinct task needs a contained surface."],
};

// Vite includes the same short functions Studio renders. Extract before
// minification so names and formatting survive standalone offline builds.
// The catalogue test type-checks each delivered module in an extracted starter.
const bodies = new Map(Array.from(usageSource.matchAll(/^export function (\w+)\([\s\S]*?^\}/gm),
  match => [match[1], match[0]]));
const imports = Array.from(usageSource.matchAll(/^import \{([^}]+)\} from "([^"]+)";/gm));

function publicModule(name: Guide[0], task: boolean) {
  const body = [
    bodies.get(name),
    bodies.get("SurveyApp"),
    'createRoot(document.getElementById("app")!).render(\n  <SurveyApp><' +
      name + (task ? " task" : "") + " /></SurveyApp>\n);",
  ].join("\n\n");
  const names = new Set(body.match(/\b\w+\b/g));
  const lines = imports.flatMap(([, list, from]) => {
    const parts = list.trim().split(/[,\s]+/).filter(item => names.has(item));
    return parts.length ? ['import { ' + parts.join(", ") + ' } from "' + from + '";'] : [];
  });
  return [
    'import { createRoot } from "react-dom/client";',
    'import "@meridian/design-system/meridian.css";',
    ...lines, "", body, "",
  ].join("\n");
}

function Source({ name, task }: { name: Guide[0]; task: boolean }) {
  const code = publicModule(name, task);
  const [status, report] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      report("Copied");
    } catch {
      report("Select the source below and copy it manually.");
    }
  };
  return <div className="m-showcase-grid">
    <div className="m-showcase-row">
      <Button emphasis="secondary" onClick={copy}>Copy TSX</Button>
      <span role="status">{status}</span>
    </div>
    <CollapsibleSection quiet summary="Read source">
      <FormField label="src/main.tsx" multiline readOnly value={code} rows={12} />
    </CollapsibleSection>
  </div>;
}

function Specimen({ title, group, masked, example, onJump }: {
  title: string;
  group: Category;
  masked: boolean;
  example: ReactNode;
  onJump?: (section: string, labView?: string) => void;
}) {
  const [name, section, question, defaults, recommendation, check, labView] = guides[title];
  const Sample = specimens[name];
  const [open, disclose] = useState(false);
  const [task, choose] = useState(false);
  const [revision, reset] = useState(0);
  const origin = componentOrigin[title];
  const chart = group === "Charts";
  const preview = <Sample key={revision} task={task} />;
  const content = <>
    <p>{question}</p>
    <CollapsibleSection quiet summary="Defaults and usage" open={open} onOpenChange={disclose}>
      {open && <div className="m-usage">
        <div className="m-showcase-row">
          <ToggleChoice label={title + " example"} options={["Default", "Recommended"]}
            value={task ? "Recommended" : "Default"} onChange={v => choose(v === "Recommended")} />
          <Button emphasis="text" onClick={() => { choose(false); reset(revision + 1); }}>Reset example</Button>
        </div>
        <p>{task ? recommendation : defaults}</p>
        {masked ? <p>Show figures to try the example and copy its fictional inputs.</p> : <>
          <div data-example={name}>
            {chart ? <ChartGroup heading="Public example">{preview}</ChartGroup> : preview}
          </div>
          <p><strong>{task ? "Default" : "Recommended"}</strong> · {task ? defaults : recommendation}</p>
          <Source key={String(task)} name={name} task={task} />
        </>}
        <p><strong>Check</strong> · {check}</p>
        {onJump && <div className="m-showcase-row" data-task={section}>
          <Button emphasis="text" onClick={() => onJump(section, labView)}>
            Open {tasks[section]} in Northbank
          </Button>
        </div>}
        <CollapsibleSection quiet summary={"Reproduce and verify · Meridian " + version}>
          <p>In a fresh matching starter, replace src/main.tsx with the copied source. Run npm run build, open the result and choose Show figures.</p>
          <p>The catalogue test renders both choices and compiles the examples against the portable package. Check permissions, keyboard access and narrow layouts in your own application.</p>
          <p>Use PORTABLE.md and DESIGN.md in the archive for this version. The <ExternalLink
            href={"https://github.com/andrewallen/meridian/blob/meridian-v" + version + "/DESIGN.md"}
            concealed={false}>published design contract</ExternalLink> matches this release.</p>
        </CollapsibleSection>
      </div>}
    </CollapsibleSection>
    <Fragment key={revision}>{example}</Fragment>
    <div className="m-specimen-origin">
      <span className="m-specimen-source">{origin.source}</span>
      <code className="m-specimen-api">{origin.api}</code>
    </div>
  </>;
  return chart
    ? <ChartGroup heading={title}>{content}</ChartGroup>
    : <Panel title={title}>{content}</Panel>;
}

const index = entries();
export const componentIndex = names.flatMap((group) =>
  index[group].map(([label, aliases]) => {
    const origin = componentOrigin[label];
    return {
      group,
      label,
      source: origin?.source ?? "",
      api: origin?.api ?? "",
      aliases: [aliases, origin?.source, origin?.api].filter(Boolean).join(" "),
    };
  }),
);
export function Catalogue({
  active,
  hidden,
  masked,
  preferences,
  onActiveComponent,
  onStart,
  onJumpCatalogue,
  onJumpSurvey,
}: {
  active: Category;
  hidden: boolean;
  masked: boolean;
  preferences: StudioPreferences;
  onActiveComponent?: (label: string) => void;
  onStart: () => void;
  onJumpCatalogue?: (title: string) => void;
  onJumpSurvey?: (section: string, labView?: string) => void;
}) {
  const specimens = useMemo(
    () => entries(masked, preferences, onJumpCatalogue, onJumpSurvey),
    [masked, preferences, onJumpCatalogue, onJumpSurvey],
  );
  const [visited, setVisited] = useState<Category[]>([]);
  if (!hidden && !visited.includes(active)) setVisited([...visited, active]);
  if (!visited.length) return null;
  // Hidden React activities defer updates. Drop inactive DOM in the same
  // commit as a mask, without resetting the currently visible controls.
  const mounted = masked ? visited.filter(group => !hidden && group === active) : visited;
  return (
    <main
      className="m-catalogue"
      hidden={hidden}
      tabIndex={0}
      onScroll={
        onActiveComponent
          ? (event) => {
              const main = event.currentTarget;
              const items = Array.from(
                main.querySelectorAll<HTMLElement>(
                  '.m-specimens > div[data-component]',
                ),
              ).filter((el) => el.offsetParent !== null);
              if (!items.length) return;
              const atEnd =
                main.scrollTop > 0 &&
                main.scrollHeight - main.clientHeight - main.scrollTop < 2;
              if (atEnd) {
                const last = items.at(-1)?.dataset.component;
                if (last) onActiveComponent(last);
                return;
              }
              const y = main.getBoundingClientRect().top + 96;
              const current = items
                .filter((el) => el.getBoundingClientRect().top <= y)
                .pop();
              const label =
                current?.dataset.component ?? items[0]?.dataset.component;
              if (label) onActiveComponent(label);
            }
          : undefined
      }
    >
      {mounted.map(group => (
        <Activity key={group} mode={!hidden && group === active ? "visible" : "hidden"}>
          <header className="m-context-heading m-page-heading">
            <h1>{group}</h1>
            <Button emphasis="primary" onClick={onStart}>Build an app <ArrowRight aria-hidden="true" /></Button>
          </header>
          <div className="m-specimens">
          {specimens[group].map(([title, , example, wide]) => {
            return (
              <div
                key={title}
                id={"component-" + title.replaceAll(" ", "-")}
                data-component={title}
                tabIndex={-1}
                data-wide={wide}
              >
                <Specimen title={title} group={group} masked={masked} example={example}
                  onJump={onJumpSurvey} />
              </div>
            );
          })}
          </div>
        </Activity>
      ))}
    </main>
  );
}
