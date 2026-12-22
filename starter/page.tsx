import { useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  Button, ChartGroup, ComparisonChart, DataTable, DocumentReader, KeyValueList,
  MetricBand, Notice, Panel, ProgressSummary, RecordPreview, SelectMenu,
  Status, Timeline, Trend, WorkspaceGrid, WorkspacePage, formatDate, formatNumber,
  type usePageHistory,
} from "@meridian/design-system";
import { periods, regions, returnsFor, type Site } from "./data";

export const pages = {
  overview: "Overview", returns: "Returns", site: "Site record",
  analysis: "Regional review", note: "Follow-up note",
};
export type Destination = keyof typeof pages;
const all = "All statuses";
const states = [all, "Overdue", "Pending", "Received"];
const badge = (site: Site) => (
  <Status tone={site.status === "Overdue" ? "critical" : site.status === "Pending" ? "review" : "ok"}
    quiet={site.status === "Received"}>{site.status}</Status>
);
const dueDate = (site: Site) => formatDate(new Date(site.due), { day: "numeric", month: "short" });

export function Pages({ route, period, changePeriod }: {
  route: ReturnType<typeof usePageHistory<Destination>>;
  period: string;
  changePeriod: (value: string) => void;
}) {
  const rows = useMemo(() => returnsFor(period), [period]);
  const [status, setStatus] = useState(all);
  const [region, setRegion] = useState("All regions");
  const [selected, select] = useState<Site>();
  const source = useRef<HTMLElement | null>(null);
  const site = selected ?? rows[0];
  const count = (state: string) => rows.filter(row => row.status === state).length;
  const received = count("Received"), overdue = count("Overdue");
  const filtered = rows.filter(row => (region === "All regions" || row.region === region) &&
    (status === all || row.status === status));
  function clear() { setRegion("All regions"); setStatus(all); }
  function review() {
    setRegion("All regions");
    setStatus("Overdue");
    if (route.current !== "returns") route.open("returns");
  }
  const reviewButton = overdue > 0 && (
    <Button emphasis="primary" onClick={review}>Review overdue <ArrowRight aria-hidden="true" /></Button>
  );
  const facts = (row: Site) => <KeyValueList rows={[
    ["Due", dueDate(row)], ["Lead", row.lead], ["Region", row.region], ["Latest action", row.action],
  ]} />;
  const breakdown = regions.map(name => ({
    label: name, a: rows.filter(row => row.region === name && row.status === "Received").length,
    b: rows.filter(row => row.region === name).length,
  }));
  const month = <SelectMenu label="Reporting period" options={periods} value={period} onValueChange={changePeriod} />;
  return (
    <>
      <WorkspacePage {...route.page("returns")} title={pages.returns} width="wide" context={month}
        actions={reviewButton}
        summary={
          <ProgressSummary label={received + " of " + rows.length + " received"} value={received} maximum={rows.length}>
            <Status tone={count("Pending") ? "review" : "neutral"}>{count("Pending")} pending</Status>
            <Status tone={overdue ? "critical" : "ok"}>{overdue} overdue</Status>
          </ProgressSummary>
        }>
        <DataTable
          label="Returns" rows={filtered} totalRows={rows.length} rowKey={row => row.id}
          selectedKey={selected?.id} pageSize={10} advanced defaultSort={{ id: "Due" }}
          filterKey={region + status}
          filters={<>
            <SelectMenu label="Region" value={region} options={["All regions", ...regions]} onValueChange={setRegion} />
            <SelectMenu label="Status" value={status} options={states} onValueChange={setStatus} />
          </>}
          onClearFilters={status !== all || region !== "All regions" ? clear : undefined} onReset={clear}
          onFilteredKeys={keys => { if (selected && !keys.includes(selected.id)) select(undefined); }}
          columns={[
            { label: "Site", priority: "identifier", value: row => row.name, format: (_, row) =>
              <RecordPreview onSelect={origin => { source.current = origin; select(row); }} record={{
                id: row.id, title: row.name, context: period, value: badge(row), source: "Due " + dueDate(row),
                summary: row.action, details: facts(row),
                actions: <>
                  <Button emphasis="text" onClick={() => route.open("site", source.current)}>View site</Button>
                  <Button emphasis="text" onClick={() => route.open("note", source.current)}>Follow-up note</Button>
                </>,
              }} /> },
            { label: "Region", priority: "secondary", value: row => row.region },
            { label: "Lead", value: row => row.lead },
            { label: "Status", priority: "primary", value: row => row.status, format: (_, row) => badge(row) },
            { label: "Due", priority: "primary", value: row => row.due, format: (_, row) => dueDate(row) },
          ]}
        />
      </WorkspacePage>
      {route.current === "overview" && (
        <WorkspacePage {...route.page("overview")} title={pages.overview} scope={period} actions={reviewButton}
          summary={<MetricBand items={[
            { label: "Expected", value: rows.length }, { label: "Received", value: received },
            { label: "Pending", value: count("Pending") }, { label: "Overdue", value: overdue },
          ]} />}>
          <WorkspaceGrid>
            <ChartGroup heading="Regional completion">
              <ComparisonChart categoryLabel="Region" aLabel="Received" bLabel="Expected" data={breakdown} formatVal={formatNumber} />
            </ChartGroup>
            <Panel title="Next review">
              <p>{overdue ? "Check the oldest overdue returns and review each site's field note." : "Every site has reported."}</p>
              <Button emphasis="secondary" onClick={() => route.open("analysis")}>Compare regions</Button>
            </Panel>
          </WorkspaceGrid>
        </WorkspacePage>
      )}
      {route.current === "analysis" && (
        <WorkspacePage {...route.page("analysis")} title={pages.analysis} scope={period} actions={reviewButton}>
          <ChartGroup heading="Returns received">
            <Trend fixed tableLabel="Monthly returns" series={{
              labels: ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"].slice(0, period === periods[0] ? 6 : 5),
              values: [205, 221, 0, null, 240, 214].slice(0, period === periods[0] ? 6 : 5),
              period: "October 2025 – " + period, unit: "months", base: 0, format: formatNumber,
            }} />
          </ChartGroup>
          <Notice role="note" title="Coverage">December had no submissions. January’s figures are unavailable.</Notice>
          <Panel title="Regional totals">
            <DataTable label="Regional totals" rows={breakdown} rowKey={item => item.label} searchable={false}
              columns={[
                { label: "Region", value: item => item.label },
                { label: "Received", value: item => item.a, numeric: true },
                { label: "Expected", value: item => item.b, numeric: true },
              ]} />
          </Panel>
        </WorkspacePage>
      )}
      {route.inHistory("site") && (
        <WorkspacePage key={"site-" + site.id} {...route.page("site")} title={site.name} context={badge(site)} scope={period}
          actions={<Button emphasis="primary" onClick={() => route.open("note")}>Follow-up note</Button>}>
          <WorkspaceGrid>
            <Panel title="Site details">{facts(site)}<p>{site.detail}</p></Panel>
            <Panel title="Activity"><Timeline events={[
              { date: period, label: site.action }, { date: dueDate(site), label: "Reporting deadline" },
            ]} /></Panel>
          </WorkspaceGrid>
        </WorkspacePage>
      )}
      {route.inHistory("note") && (
        <WorkspacePage key={"note-" + site.id} {...route.page("note")} title={site.name + " follow-up note"} scope={period + " · " + site.lead}
          actions={<Button emphasis="secondary" onClick={() => window.print()}>Print</Button>}>
          <DocumentReader label={pages.note} details={facts(site)}
            resolveLink={href => href === "site" ? { kind: "source", path: href } : null}
            onReveal={() => route.open("site")}
            sections={[
              { id: "summary", title: "Summary", markdown: site.detail },
              { id: "findings", title: "Inspection findings",
                markdown: "| Check | Result |\n|---|---|\n| Submission | " + site.status + " |\n| Last action | " + site.action + " |" },
              { id: "next", title: "Next steps", markdown: "Check the [site record](site) before updating the register. Keep unverified readings missing until confirmed." },
            ]} />
        </WorkspacePage>
      )}
    </>
  );
}
