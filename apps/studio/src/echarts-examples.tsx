import { useMemo, useState } from "react";
import {
  Button,
  Chart,
  ChartGroup,
  DataTable,
  EChart,
  KeyValueList,
  RecordPreview,
  SelectMenu,
  Status,
  ToggleChoice,
  analyticalInteractions,
  echartsBoxplot,
  echartsCatalog,
  echartsGraph,
  echartsRadar,
  echartsScatter,
  formatNumber,
  useRecords,
  type AnalyticalInteractionId,
  type EChartCatalogEntry,
  type EChartTheme,
  type RecordItem,
} from "@meridian/design-system";
import { financeCharts } from "./finance";

const radarDimensions = [
  { name: "Return completeness", short: "Return\nrate", max: 100 },
  { name: "Tidal access", short: "Tidal\naccess", max: 100 },
  { name: "Water clarity", short: "Water\nclarity", max: 100 },
  { name: "Lab speed", short: "Lab\nspeed", max: 100 },
  { name: "Sample yield", short: "Sample\nyield", max: 100 },
] as const;

const stationScores = [
  { id: "pier", name: "Moonlight Pier", series: 1, values: [92, 86, 78, 74, 88] },
  { id: "bay", name: "Lantern Bay", series: 3, values: [83, 94, 84, 82, 71] },
] as const;

/**
 * Live Apache ECharts radar addition built through Meridian's governed EChart
 * surface — no dedicated Radar component is needed in the design system.
 */
export function StationProfileChart({ concealed }: { concealed?: boolean }) {
  const table = useMemo(
    () => ({
      headers: ["Dimension (0–100)", ...stationScores.map((s) => s.name)],
      rows: radarDimensions.map((dim, i) => [
        dim.name,
        ...stationScores.map((s) => formatNumber(s.values[i])),
      ]),
    }),
    [],
  );
  const readings = useMemo(
    () =>
      stationScores.map((station, seriesIndex) => ({
        id: station.id,
        title: station.name,
        seriesIndex: 0,
        dataIndex: seriesIndex,
        lines: radarDimensions.map(
          (dim, i) => [dim.name, formatNumber(station.values[i]) + " / 100"] as [string, string],
        ),
      })),
    [],
  );
  return (
    <EChart
      label="Station condition profile"
      concealed={concealed}
      parts={echartsRadar}
      height={310}
      table={table}
      readings={readings}
      legend={stationScores.map((s) => ({ label: s.name, series: s.series }))}
      note="Built with EChart and tree-shakeable echartsRadar parts. Each axis runs from 0 to 100."
      option={(theme: EChartTheme, { narrow }) => ({
        tooltip: {
          ...theme.tooltip,
          trigger: "item",
          formatter: (p: { dataIndex?: number }) => {
            const item = readings[p.dataIndex ?? 0];
            return item ? theme.card(item) : "";
          },
        },
        radar: {
          center: ["50%", "54%"],
          radius: narrow ? "46%" : "68%",
          nameGap: narrow ? 6 : 12,
          splitNumber: 4,
          indicator: radarDimensions.map((d) => ({
            name: narrow ? d.short : d.name,
            max: d.max,
          })),
          axisName: {
            color: theme.muted,
            fontSize: 12,
            fontFamily: theme.font,
            fontWeight: 500,
            lineHeight: 15,
          },
          splitLine: { lineStyle: { color: theme.line } },
          splitArea: { areaStyle: { color: ["transparent"] } },
          axisLine: { lineStyle: { color: theme.line } },
        },
        series: [
          {
            id: "station-radar",
            type: "radar",
            symbol: "circle",
            symbolSize: 6,
            data: stationScores.map((station) => {
              const colour = theme.series[(station.series - 1) % 7];
              return {
                id: station.id,
                name: station.name,
                value: [...station.values],
                lineStyle: { color: colour, width: 2 },
                itemStyle: { color: colour },
                areaStyle: { color: theme.mix(colour, 0.16) },
              };
            }),
          },
        ],
      })}
    />
  );
}

const turnaroundQuartiles = [
  { quarter: "Q1", stats: [1.8, 2.1, 2.5, 2.8, 3.1], n: 57 },
  { quarter: "Q2", stats: [2.0, 2.4, 2.9, 3.5, 4.0], n: 44 },
  { quarter: "Q3", stats: [2.6, 3.2, 3.5, 4.0, 4.4], n: 75 },
  { quarter: "Q4", stats: [3.1, 3.6, 4.1, 4.3, 4.9], n: 57 },
] as const;

/**
 * Second live Apache ECharts addition (BoxplotChart) showing statistical spread
 * through the same EChart extension contract.
 */
function TurnaroundBoxplotChart({ concealed }: { concealed?: boolean }) {
  const days = (v: number) => v.toFixed(1) + " d";
  const table = useMemo(
    () => ({
      headers: ["Quarter", "Samples", "Min", "Q1", "Median", "Q3", "Max"],
      rows: turnaroundQuartiles.map((q) => [
        q.quarter,
        formatNumber(q.n),
        ...q.stats.map(days),
      ]),
    }),
    [],
  );
  const readings = useMemo(
    () =>
      turnaroundQuartiles.map((q, i) => ({
        id: q.quarter,
        title: q.quarter + " 2026 (" + q.n + " samples)",
        seriesIndex: 0,
        dataIndex: i,
        lines: [
          ["Median", days(q.stats[2])],
          ["Interquartile", days(q.stats[1]) + " – " + days(q.stats[3])],
          ["Range", days(q.stats[0]) + " – " + days(q.stats[4])],
        ] as [string, string][],
      })),
    [],
  );
  return (
    <EChart
      label="Quarterly turnaround distribution"
      concealed={concealed}
      parts={echartsBoxplot}
      height={290}
      table={table}
      readings={readings}
      legend={[
        { label: "Quartile box (Q1–Q3)", series: 1 },
        { label: "Three-day lab target", kind: "dashed", color: "var(--muted)" },
      ]}
      note="Built with EChart and tree-shakeable echartsBoxplot parts. Boxes show Q1 to Q3 with the median inside; whiskers show full min–max range."
      option={(theme: EChartTheme) => ({
        tooltip: {
          ...theme.tooltip,
          trigger: "item",
          formatter: (p: { dataIndex?: number }) => {
            const item = readings[p.dataIndex ?? 0];
            return item ? theme.card(item) : "";
          },
        },
        grid: { left: 10, right: 16, top: 20, bottom: 8, containLabel: true },
        xAxis: {
          type: "category",
          data: turnaroundQuartiles.map((q) => q.quarter),
          axisLine: { lineStyle: { color: theme.line } },
          axisTick: { show: false },
          axisLabel: { ...theme.text, color: theme.ink, fontWeight: 500 },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: 5.5,
          axisLabel: { ...theme.text, formatter: (v: number) => v + " d" },
          splitLine: { lineStyle: { color: theme.line, type: [3, 3] } },
        },
        series: [
          {
            id: "turnaround-spread",
            type: "boxplot",
            boxWidth: [24, 52],
            data: turnaroundQuartiles.map((q) => [...q.stats]),
            itemStyle: {
              color: theme.mix(theme.series[0], 0.18),
              borderColor: theme.series[0],
              borderWidth: 1.75,
            },
            markLine: {
              silent: true,
              symbol: "none",
              animation: false,
              lineStyle: { color: theme.muted, type: [5, 4], width: 1 },
              label: {
                position: "insideEndTop",
                formatter: "Target · 3.0 d",
                color: theme.ink,
                fontSize: 12,
                fontFamily: theme.font,
              },
              data: [{ yAxis: 3 }],
            },
          },
        ],
      })}
    />
  );
}

const outlierPoints = [
  { id: "jan", month: "Jan", samples: 18, days: 2.1, status: "Within target" },
  { id: "feb", month: "Feb", samples: 20, days: 2.8, status: "Within target" },
  { id: "mar", month: "Mar", samples: 19, days: 2.5, status: "Within target" },
  { id: "may", month: "May", samples: 23, days: 3.6, status: "Above 3-day target" },
  { id: "jun", month: "Jun", samples: 21, days: 2.4, status: "Within target" },
  { id: "jul", month: "Jul", samples: 24, days: 3.2, status: "Above 3-day target" },
  { id: "aug", month: "Aug", samples: 26, days: 4.1, status: "Above 3-day target" },
  { id: "sep", month: "Sep", samples: 25, days: 3.4, status: "Above 3-day target" },
  { id: "nov", month: "Nov", samples: 27, days: 3.9, status: "Above 3-day target" },
  { id: "dec", month: "Dec", samples: 30, days: 4.3, status: "Provisional outlier" },
] as const;

function OutlierInvestigationChart({ concealed }: { concealed?: boolean }) {
  const table = useMemo(
    () => ({
      headers: ["Month", "Samples", "Days to log", "Status"],
      rows: outlierPoints.map((p) => [p.month, formatNumber(p.samples), p.days.toFixed(1) + " d", p.status]),
    }),
    [],
  );
  const readings = useMemo(
    () =>
      outlierPoints.map((p, i) => ({
        id: p.id,
        title: p.month + " 2026",
        seriesIndex: 0,
        dataIndex: i,
        lines: [
          ["Samples", formatNumber(p.samples)],
          ["Days to log", p.days.toFixed(1) + " d"],
          ["Status", p.status],
        ] as [string, string][],
      })),
    [],
  );
  return (
    <EChart
      label="Turnaround outliers by monthly workload"
      concealed={concealed}
      parts={echartsScatter}
      height={260}
      table={table}
      readings={readings}
      legend={[
        { label: "Within target (≤ 3 d)", series: 1 },
        { label: "Above 3-day target", color: "var(--amber)" },
      ]}
      option={(theme: EChartTheme) => ({
        tooltip: {
          ...theme.tooltip,
          trigger: "item",
          formatter: (p: { dataIndex?: number }) => {
            const item = readings[p.dataIndex ?? 0];
            return item ? theme.card(item) : "";
          },
        },
        grid: { left: 10, right: 16, top: 20, bottom: 8, containLabel: true },
        xAxis: {
          type: "value",
          min: 16,
          max: 32,
          axisLabel: { ...theme.text, formatter: (v: number) => String(v) },
          splitLine: { lineStyle: { color: theme.line, type: [3, 3] } },
        },
        yAxis: {
          type: "value",
          min: 1.5,
          max: 5,
          axisLabel: { ...theme.text, formatter: (v: number) => v + " d" },
          splitLine: { lineStyle: { color: theme.line, type: [3, 3] } },
        },
        series: [
          {
            id: "turnaround-outliers",
            type: "scatter",
            symbolSize: 12,
            data: outlierPoints.map((p) => ({
              id: p.id,
              value: [p.samples, p.days],
              itemStyle: { color: p.days > 3 ? theme.amber : theme.series[0] },
            })),
            markLine: {
              silent: true,
              symbol: "none",
              animation: false,
              lineStyle: { color: theme.muted, type: [5, 4], width: 1 },
              label: {
                position: "insideEndTop",
                formatter: "3-day target",
                color: theme.ink,
                fontSize: 12,
                fontFamily: theme.font,
              },
              data: [{ yAxis: 3 }],
            },
          },
        ],
      })}
    />
  );
}

const interactionLabels: Record<AnalyticalInteractionId, string> = {
  compare: "Compare",
  trace: "Trace",
  explain: "Explain",
  explore: "Explore",
  investigate: "Investigate",
};

const interactionDestinations: Record<
  AnalyticalInteractionId,
  { catalogue: string; survey: { id: string; label: string; view?: string } }
> = {
  compare: {
    catalogue: "Bar chart",
    survey: { id: "analysis", label: "Sample analysis" },
  },
  trace: {
    catalogue: "Sankey diagram",
    survey: { id: "processing", label: "Laboratory review · Flow", view: "Flow" },
  },
  explain: {
    catalogue: "Waterfall chart",
    survey: { id: "processing", label: "Laboratory review · Reconciliation", view: "Reconciliation" },
  },
  explore: {
    catalogue: "Explorable chart",
    survey: { id: "finance", label: "Observatory funding" },
  },
  investigate: {
    catalogue: "Linked views",
    survey: { id: "samples", label: "Monthly samples" },
  },
};

export function AnalyticalInteractionsGuide({
  masked = false,
  onCatalogue,
  onSurvey,
}: {
  masked?: boolean;
  onCatalogue?: (title: string) => void;
  onSurvey?: (section: string, labView?: string) => void;
}) {
  const [selected, setSelected] = useState<AnalyticalInteractionId>("compare");
  const mode =
    analyticalInteractions.find((item) => item.id === selected) ??
    analyticalInteractions[0];
  const dest = interactionDestinations[mode.id];
  const matching = echartsCatalog.filter((entry) => entry.interaction === mode.id);

  return (
    <div className="m-showcase-grid">
      <p>
        Start from the analytical interaction the reader needs — Compare, Trace, Explain, Explore or Investigate — then choose a built-in Meridian ECharts component or adopt an ECharts option through EChart.
      </p>
      <ToggleChoice
        className="m-gallery-options"
        label="Analytical interaction"
        options={analyticalInteractions.map((item) => item.label)}
        value={mode.label}
        onChange={(label) => {
          const found = analyticalInteractions.find((item) => item.label === label);
          if (found) setSelected(found.id);
        }}
      />
      <div className="m-record-summary">
        <div className="m-record-heading">
          <div>
            <strong>{mode.label} · {mode.question}</strong>
            <div>{mode.summary}</div>
          </div>
          <Status tone="info" compact>
            {matching.length} ECharts patterns
          </Status>
        </div>
        <KeyValueList
          rows={[
            ["Built-in components", mode.builtIn.join(" · ")],
            ["EChart additions", mode.additions.join(" · ") || "Use the built-in patterns"],
            ["Key mechanics", mode.mechanics.join(" · ")],
          ]}
        />
      </div>
      {mode.id === "compare" ? (
        <StationProfileChart concealed={masked} />
      ) : mode.id === "trace" ? (
        <Chart {...financeCharts.Flow} height={260} concealed={masked} />
      ) : mode.id === "explain" ? (
        <Chart {...financeCharts.Movement} height={260} concealed={masked} />
      ) : mode.id === "explore" ? (
        <Chart {...financeCharts.Composition} height={260} concealed={masked} />
      ) : (
        <OutlierInvestigationChart concealed={masked} />
      )}
      {(onCatalogue || onSurvey) && (
        <div className="m-showcase-row">
          {onCatalogue && (
            <Button emphasis="secondary" onClick={() => onCatalogue(dest.catalogue)}>
              Jump to {dest.catalogue}
            </Button>
          )}
          {onSurvey && (
            <Button emphasis="text" onClick={() => onSurvey(dest.survey.id, dest.survey.view)}>
              See in Moonlight Pier · {dest.survey.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function catalogRecord(entry: EChartCatalogEntry): RecordItem {
  return {
    id: "echarts-" + entry.id,
    title: entry.name,
    context:
      interactionLabels[entry.interaction] +
      " · " +
      (entry.status === "built-in" ? "Built-in Meridian ECharts" : "ECharts addition via EChart"),
    value: entry.meridian,
    source: "Apache ECharts · " + entry.optionRef,
    status: (
      <Status tone={entry.status === "built-in" ? "ok" : "info"} quiet={entry.status === "built-in"}>
        {entry.status === "built-in" ? "Built-in" : "Addition"}
      </Status>
    ),
    details: (
      <div className="m-showcase-grid">
        <p>{entry.question}</p>
        <p>{entry.guidance}</p>
        <KeyValueList
          rows={[
            ["Meridian API", entry.meridian],
            ["ECharts module", entry.echartsModule],
            ["Series type", entry.seriesType],
            ["ECharts option ref", entry.optionRef],
          ]}
        />
      </div>
    ),
  };
}

const stationNodes = [
  { id: "pier", name: "Moonlight Pier", short: "Moonlight\nPier", x: 76, y: 78, nx: 72, ny: 54, series: 1, detail: "Primary pier station" },
  { id: "bay", name: "Lantern Bay", short: "Lantern\nBay", x: 76, y: 206, nx: 212, ny: 54, series: 2, detail: "Sheltered bay station" },
  { id: "west", name: "West Beach", short: "West\nBeach", x: 256, y: 206, nx: 72, ny: 216, series: 3, detail: "Open shoreline station" },
  { id: "lab", name: "Coastal Lab", short: "Coastal\nLab", x: 432, y: 142, nx: 212, ny: 216, series: 4, detail: "Central analysis lab" },
] as const;

const stationLinks = [
  { source: "pier", target: "lab", label: "21 samples / mo" },
  { source: "bay", target: "lab", label: "14 samples / mo" },
  { source: "west", target: "lab", label: "9 samples / mo" },
  { source: "pier", target: "bay", label: "Cross-check" },
  { source: "bay", target: "pier", label: "Calibration share" },
] as const;

function StationNetworkChart({ concealed }: { concealed?: boolean }) {
  const { show } = useRecords();
  const table = useMemo(
    () => ({
      headers: ["From", "To", "Transfer"],
      rows: stationLinks.map((link) => [
        stationNodes.find((n) => n.id === link.source)?.name ?? link.source,
        stationNodes.find((n) => n.id === link.target)?.name ?? link.target,
        link.label,
      ]),
    }),
    [],
  );
  const readings = useMemo(
    () =>
      stationNodes.map((node, i) => ({
        id: node.id,
        title: node.name,
        seriesIndex: 0,
        dataIndex: i,
        lines: [
          ["Role", node.detail],
          [
            "Outbound links",
            formatNumber(stationLinks.filter((l) => l.source === node.id).length),
          ],
        ] as [string, string][],
      })),
    [],
  );
  return (
    <EChart
      label="Coastal station transfer network"
      concealed={concealed}
      parts={echartsGraph}
      height={280}
      table={table}
      readings={readings}
      onSelect={(id) => {
        const node = stationNodes.find((n) => n.id === id);
        if (!node) return;
        const outbound = stationLinks.filter((l) => l.source === node.id);
        show(
          {
            id: "network-" + node.id,
            title: node.name,
            context: "Coastal transfer network · EChart onSelect",
            value: node.detail,
            source: "Station network · 2026",
            details: (
              <p>
                {outbound.length
                  ? "Outbound transfers: " +
                    outbound
                      .map(
                        (l) =>
                          (stationNodes.find((n) => n.id === l.target)?.name ?? l.target) +
                          " (" +
                          l.label +
                          ")",
                      )
                      .join(", ") +
                    "."
                  : "Receives monthly sample returns from all three coastal monitoring stations."}
              </p>
            ),
          },
          "dialog",
        );
      }}
      note="Built with EChart and tree-shakeable echartsGraph parts. Click a node or press Enter to inspect its transfers."
      option={(theme: EChartTheme, { narrow }) => ({
        tooltip: {
          ...theme.tooltip,
          trigger: "item",
          formatter: (p: { dataType?: string; dataIndex?: number }) => {
            if (p.dataType === "edge") {
              const link = stationLinks[p.dataIndex ?? 0];
              if (!link) return "";
              return theme.card({
                title:
                  (stationNodes.find((n) => n.id === link.source)?.name ?? link.source) +
                  " → " +
                  (stationNodes.find((n) => n.id === link.target)?.name ?? link.target),
                lines: [["Transfer", link.label]],
              });
            }
            const item = readings[p.dataIndex ?? 0];
            return item ? theme.card(item) : "";
          },
        },
        series: [
          {
            id: "station-network",
            type: "graph",
            layout: "none",
            roam: false,
            left: narrow ? 56 : 74,
            right: narrow ? 56 : 74,
            top: narrow ? 32 : 30,
            bottom: narrow ? 32 : 30,
            symbol: "roundRect",
            symbolSize: narrow ? [96, 42] : [122, 34],
            edgeSymbol: ["none", "arrow"],
            edgeSymbolSize: [4, 8],
            label: {
              show: true,
              color: theme.ink,
              fontFamily: theme.font,
              fontSize: 12,
              fontWeight: 500,
              lineHeight: 15,
            },
            lineStyle: {
              color: theme.muted,
              width: 1.5,
              curveness: 0.14,
            },
            data: stationNodes.map((node) => ({
              id: node.id,
              name: narrow ? node.short : node.name,
              x: narrow ? node.nx : node.x,
              y: narrow ? node.ny : node.y,
              itemStyle: {
                color: theme.paper,
                borderColor: theme.series[(node.series - 1) % 7],
                borderWidth: 2,
              },
            })),
            links: stationLinks.map((link) => ({
              source: link.source,
              target: link.target,
            })),
          },
        ],
      })}
    />
  );
}

const liveAdditions = new Set(["radar", "boxplot", "graph"]);

export function EChartsAdditions({ masked }: { masked: boolean }) {
  const [specimen, setSpecimen] = useState("Radar profile");
  const [interaction, setInteraction] = useState("All");
  const [kind, setKind] = useState("All types");

  const filtered = useMemo(
    () =>
      echartsCatalog.filter((entry) => {
        if (
          interaction !== "All" &&
          interactionLabels[entry.interaction] !== interaction
        )
          return false;
        if (kind === "Built-in" && entry.status !== "built-in") return false;
        if (kind === "Addition via EChart" && entry.status !== "addition") return false;
        return true;
      }),
    [interaction, kind],
  );

  return (
    <div className="m-showcase-grid">
      <p>
        Use EChart to combine native Apache ECharts series with Meridian themes, keyboard reading, exact values and privacy controls. Import only the modules your chart needs.
      </p>
      <ChartGroup
        heading={
          <ToggleChoice
            className="m-gallery-options"
            label="EChart addition example"
            options={["Radar profile", "Turnaround boxplot", "Station network"]}
            value={specimen}
            onChange={setSpecimen}
          />
        }
      >
        {specimen === "Radar profile" ? (
          <StationProfileChart />
        ) : specimen === "Turnaround boxplot" ? (
          <TurnaroundBoxplotChart />
        ) : (
          <StationNetworkChart />
        )}
        {!masked && (
          <p>
            {specimen === "Radar profile"
              ? "Compare Moonlight Pier and Lantern Bay across five bounded operational indicators. Press Tab and arrow keys to read each station, or toggle View data for exact scores."
              : specimen === "Turnaround boxplot"
                ? "Compare quarterly lab turnaround quartiles against the three-day target without introducing a separate Boxplot component."
                : "Trace directed and cyclic transfers between monitoring stations and the central lab using native ECharts GraphChart."}
          </p>
        )}
      </ChartGroup>
      <div className="m-showcase-grid">
        <h3>Apache ECharts reference by analytical interaction</h3>
        <DataTable
          label="Apache ECharts reference"
          concealed={false}
          searchable
          sortable
          totalRows={echartsCatalog.length}
          rows={filtered}
          rowKey={(entry) => entry.id}
          onClearFilters={
            interaction !== "All" || kind !== "All types"
              ? () => {
                  setInteraction("All");
                  setKind("All types");
                }
              : undefined
          }
          filters={
            <div className="m-context-actions">
              <SelectMenu
                label="Interaction"
                value={interaction}
                options={["All", "Compare", "Trace", "Explain", "Explore", "Investigate"]}
                onValueChange={setInteraction}
              />
              <SelectMenu
                label="Availability"
                value={kind}
                options={["All types", "Built-in", "Addition via EChart"]}
                onValueChange={setKind}
              />
            </div>
          }
          columns={[
            {
              label: "Chart type",
              value: (entry) => entry.name,
              format: (_, entry) => <RecordPreview record={catalogRecord(entry)} />,
            },
            {
              label: "Interaction",
              value: (entry) => interactionLabels[entry.interaction],
            },
            {
              label: "Availability",
              value: (entry) =>
                entry.status === "built-in"
                  ? "Built-in"
                  : liveAdditions.has(entry.id)
                    ? "Live addition"
                    : "Addition (reference)",
              format: (_, entry) => (
                <Status
                  quiet={entry.status === "built-in"}
                  tone={
                    entry.status === "built-in"
                      ? "ok"
                      : liveAdditions.has(entry.id)
                        ? "info"
                        : "neutral"
                  }
                >
                  {entry.status === "built-in"
                    ? "Built-in"
                    : liveAdditions.has(entry.id)
                      ? "Live addition"
                      : "Addition"}
                </Status>
              ),
            },
            {
              label: "Meridian API",
              value: (entry) => entry.meridian,
            },
            {
              label: "Option ref",
              value: (entry) => entry.optionRef,
            },
          ]}
        />
      </div>
    </div>
  );
}
