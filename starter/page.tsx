import {
  ChartGroup, DataTable, KeyValueList, MetricBand, Panel, RecordPreview, Status,
  Trend, WorkspacePage, formatNumber, useRecords,
} from "@meridian/design-system";

export const title = "Returns";
// Fictional example. Supply only records the reader is authorised to inspect.
const rows = [
  { site: "Brook", received: true, note: "Checked against the log." },
  { site: "Vale", received: false, note: "Awaiting confirmation." },
];
const received = rows.filter(row => row.received).length;

export function Page({ masked }: { masked: boolean }) {
  const records = useRecords();
  return (
    <WorkspacePage id="home" title={title} scope="March 2026" summary={
      <MetricBand treatment="ruled" items={[
        { label: "Received", value: masked ? "Masked" : formatNumber(received) },
        { label: "Pending", value: masked ? "Masked" : formatNumber(rows.length - received) },
      ]} />
    }>
      <ChartGroup heading="Monthly returns">
        <Trend fixed variant="analytical" fill={false} tableLabel="Monthly returns" series={{
          labels: ["Jan", "Feb", "Mar"], values: [0, null, received], period: "2026",
          unit: "months", base: 0, format: formatNumber,
        }} />
      </ChartGroup>
      <Panel title="Return register" treatment="open">
        {masked && <p>Show figures to search and inspect records.</p>}
        <DataTable label="Returns" rows={rows} rowKey={row => row.site}
          onFilteredKeys={keys => {
            const id = records.current?.record.id;
            if (id && !keys.includes(id)) records.close();
          }}
          columns={[
            { label: "Site", value: row => row.site, format: (_, row) =>
              <RecordPreview record={{
                id: row.site, title: row.site, context: "March 2026",
                value: row.received ? "Received" : "Pending",
                details: <KeyValueList rows={[["Note", row.note]]} />,
              }} /> },
            { label: "Status", value: row => row.received ? "Received" : "Pending",
              format: (value, row) => <Status quiet={row.received} tone={row.received ? "ok" : "review"}>{String(value)}</Status> },
          ]}
        />
      </Panel>
    </WorkspacePage>
  );
}
