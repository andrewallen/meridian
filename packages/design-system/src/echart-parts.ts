import { BoxplotChart, RadarChart, ScatterChart } from "echarts/charts";
import { RadarComponent } from "echarts/components";
import type { EChartPart } from "./echart";

/** Tree-shakeable ECharts module bundles for common EChart additions. */
export const echartsRadar: readonly EChartPart[] = [RadarChart, RadarComponent];
export const echartsBoxplot: readonly EChartPart[] = [BoxplotChart];
export const echartsScatter: readonly EChartPart[] = [ScatterChart];
