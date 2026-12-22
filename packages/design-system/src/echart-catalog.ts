export type AnalyticalInteractionId =
  | "compare"
  | "trace"
  | "explain"
  | "explore"
  | "investigate";

export interface AnalyticalInteraction {
  id: AnalyticalInteractionId;
  label: string;
  question: string;
  summary: string;
  mechanics: readonly string[];
  builtIn: readonly string[];
  additions: readonly string[];
}

export interface EChartCatalogEntry {
  id: string;
  name: string;
  interaction: AnalyticalInteractionId;
  status: "built-in" | "addition";
  meridian: string;
  echartsModule: string;
  seriesType: string;
  optionRef: string;
  question: string;
  guidance: string;
}

/**
 * Five core analytical interactions that guide chart and control selection
 * across Meridian before choosing a specific visual form.
 */
export const analyticalInteractions: readonly AnalyticalInteraction[] = [
  {
    id: "compare",
    label: "Compare",
    question: "How do values, periods, targets or distributions differ?",
    summary:
      "Align measures on a shared baseline, keep zeros distinct from missing readings, and show reference targets or spreads without implying causality.",
    mechanics: [
      "Switch between grouped, stacked, percentage and signed variance views",
      "Show target rules, forecast markers and qualitative bands alongside actuals",
      "Compare multi-axis profiles or distributions through EChart additions",
    ],
    builtIn: [
      "ComparisonChart",
      "TargetBar",
      "AllocationBar",
      "IntervalBar",
    ],
    additions: ["Radar", "Boxplot", "Polar bar", "Pie / donut"],
  },
  {
    id: "trace",
    label: "Trace",
    question: "Where do quantities, states or relationships flow and connect?",
    summary:
      "Follow conserved quantities through processing stages, inspect direct entity connections, and keep dated milestones in continuous reading order.",
    mechanics: [
      "Highlight upstream and downstream trajectories on hover or keyboard focus",
      "Cross-filter related views from a selected flow stage",
      "Flag backward or cyclic flows explicitly in the exact data table",
    ],
    builtIn: ["SankeyDiagram", "Chart (flow)", "RelationshipDiagram", "Timeline"],
    additions: ["Graph / network", "Funnel"],
  },
  {
    id: "explain",
    label: "Explain",
    question: "What drove the movement between two states, or what could change it?",
    summary:
      "Reconcile opening and closing totals with signed steps, mark provisional breaks honestly, and pair projections with explicit assumptions and ranges.",
    mechanics: [
      "Distinguish anchors, signed movements, subtotals and unknown gaps",
      "Note raised baselines whenever a waterfall scale starts above zero",
      "Pair range projections with live assumption controls instead of a single line",
    ],
    builtIn: ["WaterfallChart", "Chart (movement)", "Chart (projection)"],
    additions: ["Candlestick"],
  },
  {
    id: "explore",
    label: "Explore",
    question: "What patterns emerge across time, hierarchy or density?",
    summary:
      "Move smoothly between overview and detail through range zoom, hierarchical drill-down, daily calendars and intensity matrices.",
    mechanics: [
      "Zoom long histories with slider handles or + and − keys",
      "Drill down nested treemap compositions and return via breadcrumbs or Backspace",
      "Outline missing calendar days and cells so absence never reads as zero",
    ],
    builtIn: [
      "Trend",
      "Chart (history)",
      "Chart (composition)",
      "Chart (calendar)",
      "Matrix",
    ],
    additions: ["Sunburst", "Parallel coordinates"],
  },
  {
    id: "investigate",
    label: "Investigate",
    question: "Which observations or exceptions deserve direct inspection?",
    summary:
      "Coordinate marks across charts and tables, isolate outliers, and unfold supporting records into previews, dialogues or a docked inspector.",
    mechanics: [
      "Echo hovered or keyboard-read records across linked charts and tables",
      "Separate passive exploration from explicit record inspection",
      "Switch any ECharts figure to its exact-value table or conceal it on Shift+M",
    ],
    builtIn: ["LinkedViews", "ScatterPlot", "DataTable", "RecordPreview"],
    additions: ["Custom ECharts"],
  },
];

/**
 * Reference inventory mapping Meridian's built-in Apache ECharts visualisations
 * and sanctioned EChart additions to analytical interactions and option paths.
 */
export const echartsCatalog: readonly EChartCatalogEntry[] = [
  {
    id: "trend",
    name: "Line and area",
    interaction: "explore",
    status: "built-in",
    meridian: "Trend",
    echartsModule: "echarts/charts · LineChart",
    seriesType: "line",
    optionRef: "option.html#series-line",
    question: "How did a measured series change over time?",
    guidance: "Leaves gaps across missing values, supports compact, analytical and interactive modes, and links by record key.",
  },
  {
    id: "comparison",
    name: "Bar and comparison",
    interaction: "compare",
    status: "built-in",
    meridian: "ComparisonChart",
    echartsModule: "echarts/charts · BarChart, LineChart",
    seriesType: "bar",
    optionRef: "option.html#series-bar",
    question: "How do two measures or parts compare across periods?",
    guidance: "Supports signed differences, grouped, stacked and percentage modes with series toggles and reference lines.",
  },
  {
    id: "target",
    name: "Target bar",
    interaction: "compare",
    status: "built-in",
    meridian: "TargetBar",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "Where does an actual reading sit against target, forecast and bands?",
    guidance: "Prefer over a Gauge dial for analytical accuracy, compact vertical height and clear qualitative bands.",
  },
  {
    id: "allocation",
    name: "Allocation bar",
    interaction: "compare",
    status: "built-in",
    meridian: "AllocationBar",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "How is one known positive total shared across parts?",
    guidance: "Prefer over a Pie chart for crisp linear proportion comparison and explicit zero/negative handling.",
  },
  {
    id: "interval",
    name: "Range bar",
    interaction: "compare",
    status: "built-in",
    meridian: "IntervalBar",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "When within a bounded window does an interval or point event occur?",
    guidance: "Distinguishes zero-length point events with a diamond mark and clips intervals honestly at domain bounds.",
  },
  {
    id: "waterfall",
    name: "Waterfall",
    interaction: "explain",
    status: "built-in",
    meridian: "WaterfallChart / Chart (movement)",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "What signed adjustments reconcile an opening and closing balance?",
    guidance: "Separates anchors, deltas, subtotals and provisional gaps; notes raised baselines explicitly.",
  },
  {
    id: "sankey",
    name: "Sankey flow",
    interaction: "trace",
    status: "built-in",
    meridian: "SankeyDiagram / Chart (flow)",
    echartsModule: "echarts/charts · SankeyChart",
    seriesType: "sankey",
    optionRef: "option.html#series-sankey",
    question: "How do conserved quantities flow across sequential stages?",
    guidance: "Checks conservation before rendering, highlights paths on focus and lists backward flows in the table.",
  },
  {
    id: "scatter",
    name: "Scatter and bubble",
    interaction: "investigate",
    status: "built-in",
    meridian: "ScatterPlot",
    echartsModule: "echarts/charts · ScatterChart",
    seriesType: "scatter",
    optionRef: "option.html#series-scatter",
    question: "How do two continuous measures relate, and which points are outliers?",
    guidance: "Supports optional third-measure bubble sizing, target guides and dashed rings when bubble size is missing.",
  },
  {
    id: "matrix",
    name: "Matrix heatmap",
    interaction: "explore",
    status: "built-in",
    meridian: "Matrix",
    echartsModule: "echarts/charts · HeatmapChart",
    seriesType: "heatmap",
    optionRef: "option.html#series-heatmap",
    question: "How do status or intensity values vary across two categorical dimensions?",
    guidance: "Pairs colour shading with explicit values or status words, keeps zero distinct from missing, and includes a table view.",
  },
  {
    id: "relationship",
    name: "Relationship diagram",
    interaction: "trace",
    status: "built-in",
    meridian: "RelationshipDiagram",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "Which entities connect to a hub when links carry no numeric weight?",
    guidance: "Provides an automatic narrow-screen list and announces omitted connections when capped.",
  },
  {
    id: "history",
    name: "Stacked history",
    interaction: "explore",
    status: "built-in",
    meridian: "Chart (history)",
    echartsModule: "echarts/charts · LineChart · DataZoomComponent",
    seriesType: "line",
    optionRef: "option.html#dataZoom",
    question: "How did a multi-part total evolve over years with key events?",
    guidance: "Combines range zoom (+/− and handles) with numbered dated event markers and an exact-value table.",
  },
  {
    id: "projection",
    name: "Range projection",
    interaction: "explain",
    status: "built-in",
    meridian: "Chart (projection)",
    echartsModule: "echarts/charts · LineChart · MarkLineComponent",
    seriesType: "line",
    optionRef: "option.html#series-line",
    question: "Where could a total go under explicit low, middle and high assumptions?",
    guidance: "Shows a low-to-high range alongside assumptions and an optional target rule, never a single certain forecast line.",
  },
  {
    id: "composition-calendar",
    name: "Treemap and calendar",
    interaction: "explore",
    status: "built-in",
    meridian: "Chart (composition, calendar)",
    echartsModule: "echarts/charts · TreemapChart, HeatmapChart · CalendarComponent",
    seriesType: "treemap / heatmap",
    optionRef: "option.html#series-treemap",
    question: "What nested parts make up a whole, and how do daily values cluster?",
    guidance: "Drills down one level at a time with breadcrumb return; outlines missing calendar days with dashed borders.",
  },
  {
    id: "radar",
    name: "Radar profile",
    interaction: "compare",
    status: "addition",
    meridian: "EChart + parts: echartsRadar",
    echartsModule: "echarts/charts · RadarChart + RadarComponent",
    seriesType: "radar",
    optionRef: "option.html#series-radar",
    question: "How do two or three entities compare across 4–7 bounded dimensions?",
    guidance: "Keep to at most 3 overlapping series, state each axis maximum in the data table, and avoid circular ordering distortion.",
  },
  {
    id: "boxplot",
    name: "Boxplot distribution",
    interaction: "compare",
    status: "addition",
    meridian: "EChart + parts: echartsBoxplot",
    echartsModule: "echarts/charts · BoxplotChart",
    seriesType: "boxplot",
    optionRef: "option.html#series-boxplot",
    question: "How do median, quartiles and range differ across groups?",
    guidance: "Report sample size (n) and five-number summary in the table; plot outliers with a paired scatter series.",
  },
  {
    id: "pie",
    name: "Pie and donut",
    interaction: "compare",
    status: "addition",
    meridian: "EChart + parts: [PieChart]",
    echartsModule: "echarts/charts · PieChart",
    seriesType: "pie",
    optionRef: "option.html#series-pie",
    question: "What share of a positive whole belongs to a few distinct categories?",
    guidance: "Prefer AllocationBar or Bar chart for precision; if used, limit to 5 slices and exclude negative values.",
  },
  {
    id: "polar",
    name: "Polar bar",
    interaction: "compare",
    status: "addition",
    meridian: "EChart + parts: [BarChart, PolarComponent]",
    echartsModule: "echarts/components · PolarComponent",
    seriesType: "bar (polar)",
    optionRef: "option.html#polar",
    question: "How does a cyclic pattern repeat across compass directions or months?",
    guidance: "Reserve for genuinely cyclic axes (direction, hour, season); use linear bars when comparing exact magnitudes.",
  },
  {
    id: "funnel",
    name: "Funnel",
    interaction: "trace",
    status: "addition",
    meridian: "EChart + parts: [FunnelChart]",
    echartsModule: "echarts/charts · FunnelChart",
    seriesType: "funnel",
    optionRef: "option.html#series-funnel",
    question: "Where does drop-off occur across strictly ordered stages?",
    guidance: "State whether percentages are relative to stage 1 or the previous stage; prefer Sankey when flows branch.",
  },
  {
    id: "graph",
    name: "Network graph",
    interaction: "trace",
    status: "addition",
    meridian: "EChart + parts: [GraphChart]",
    echartsModule: "echarts/charts · GraphChart",
    seriesType: "graph",
    optionRef: "option.html#series-graph",
    question: "How do many-to-many entities cluster or connect?",
    guidance: "Use deterministic layouts over animated force jitter, and supply an accessible edge table via EChart.",
  },
  {
    id: "candlestick",
    name: "Candlestick",
    interaction: "explain",
    status: "addition",
    meridian: "EChart + parts: [CandlestickChart]",
    echartsModule: "echarts/charts · CandlestickChart",
    seriesType: "candlestick",
    optionRef: "option.html#series-candlestick",
    question: "How did open, high, low and close values move within each period?",
    guidance: "Keep directional colour distinct from desirability and provide all four readings per period in the table.",
  },
  {
    id: "sunburst",
    name: "Sunburst",
    interaction: "explore",
    status: "addition",
    meridian: "EChart + parts: [SunburstChart]",
    echartsModule: "echarts/charts · SunburstChart",
    seriesType: "sunburst",
    optionRef: "option.html#series-sunburst",
    question: "How do deep hierarchical parts relate across radial rings?",
    guidance: "Prefer Chart (composition) treemap for area readability; use sunburst only when ring depth is the primary story.",
  },
  {
    id: "parallel",
    name: "Parallel coordinates",
    interaction: "explore",
    status: "addition",
    meridian: "EChart + parts: [ParallelChart, ParallelComponent]",
    echartsModule: "echarts/charts · ParallelChart + ParallelComponent",
    seriesType: "parallel",
    optionRef: "option.html#series-parallel",
    question: "How do records behave across many heterogeneous numeric variables?",
    guidance: "Limit concurrent lines or fade unselected records, and label each axis unit explicitly.",
  },
  {
    id: "custom",
    name: "Custom ECharts",
    interaction: "investigate",
    status: "addition",
    meridian: "EChart",
    echartsModule: "echarts/charts · CustomChart",
    seriesType: "custom",
    optionRef: "option.html#series-custom",
    question: "How can a specialised analytical mark be drawn inside Meridian's contract?",
    guidance: "Use EChart with theme tokens, keyboard readings and an exact table; promote to a named component only for broad reuse.",
  },
];
