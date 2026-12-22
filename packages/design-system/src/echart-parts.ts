import { registerMap } from "echarts/core";
import {
  BarChart,
  BoxplotChart,
  CandlestickChart,
  ChordChart,
  EffectScatterChart,
  FunnelChart,
  GaugeChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  LinesChart,
  MapChart,
  ParallelChart,
  PictorialBarChart,
  PieChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  SunburstChart,
  ThemeRiverChart,
  TreeChart,
  TreemapChart,
} from "echarts/charts";
import {
  AxisPointerComponent,
  BrushComponent,
  CalendarComponent,
  DataZoomComponent,
  DataZoomInsideComponent,
  DataZoomSliderComponent,
  DatasetComponent,
  GeoComponent,
  LegendComponent,
  LegendPlainComponent,
  LegendScrollComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  MatrixComponent,
  ParallelComponent,
  PolarComponent,
  RadarComponent,
  SingleAxisComponent,
  ThumbnailComponent,
  TimelineComponent,
  TitleComponent,
  ToolboxComponent,
  TransformComponent,
  VisualMapComponent,
  VisualMapContinuousComponent,
  VisualMapPiecewiseComponent,
} from "echarts/components";
import type { EChartPart } from "./echart";

/**
 * Tree-shakeable native Apache ECharts module bundles for EChart additions.
 * Unused exports are dropped at bundle time; custom/graphic renderers remain excluded.
 */
export const echartsLine: readonly EChartPart[] = [LineChart];
export const echartsBar: readonly EChartPart[] = [BarChart];
export const echartsScatter: readonly EChartPart[] = [ScatterChart];
export const echartsEffectScatter: readonly EChartPart[] = [EffectScatterChart];
export const echartsPie: readonly EChartPart[] = [PieChart];
export const echartsRadar: readonly EChartPart[] = [RadarChart, RadarComponent];
export const echartsBoxplot: readonly EChartPart[] = [BoxplotChart];
export const echartsCandlestick: readonly EChartPart[] = [CandlestickChart];
export const echartsFunnel: readonly EChartPart[] = [FunnelChart];
export const echartsGauge: readonly EChartPart[] = [GaugeChart];
export const echartsGraph: readonly EChartPart[] = [GraphChart];
export const echartsSankey: readonly EChartPart[] = [SankeyChart];
export const echartsTree: readonly EChartPart[] = [TreeChart];
export const echartsTreemap: readonly EChartPart[] = [TreemapChart];
export const echartsSunburst: readonly EChartPart[] = [SunburstChart];
export const echartsHeatmap: readonly EChartPart[] = [
  HeatmapChart,
  VisualMapContinuousComponent,
  VisualMapPiecewiseComponent,
];
export const echartsParallel: readonly EChartPart[] = [ParallelChart, ParallelComponent];
export const echartsPolar: readonly EChartPart[] = [
  BarChart,
  LineChart,
  ScatterChart,
  PolarComponent,
];
export const echartsCalendar: readonly EChartPart[] = [
  HeatmapChart,
  CalendarComponent,
  VisualMapContinuousComponent,
  VisualMapPiecewiseComponent,
];
export const echartsThemeRiver: readonly EChartPart[] = [ThemeRiverChart, SingleAxisComponent];
export const echartsPictorialBar: readonly EChartPart[] = [PictorialBarChart];
export const echartsChord: readonly EChartPart[] = [ChordChart];
export const echartsLines: readonly EChartPart[] = [LinesChart];
export const echartsMap: readonly EChartPart[] = [MapChart, GeoComponent];

export const echartsDataZoom: readonly EChartPart[] = [
  DataZoomComponent,
  DataZoomInsideComponent,
  DataZoomSliderComponent,
];
export const echartsMarks: readonly EChartPart[] = [
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
];
export const echartsVisualMap: readonly EChartPart[] = [
  VisualMapComponent,
  VisualMapContinuousComponent,
  VisualMapPiecewiseComponent,
];
export const echartsLegend: readonly EChartPart[] = [
  LegendComponent,
  LegendPlainComponent,
  LegendScrollComponent,
];
export const echartsTitle: readonly EChartPart[] = [TitleComponent];
export const echartsDataset: readonly EChartPart[] = [DatasetComponent, TransformComponent];
export const echartsAxisPointer: readonly EChartPart[] = [AxisPointerComponent];
export const echartsBrush: readonly EChartPart[] = [BrushComponent];
export const echartsSingleAxis: readonly EChartPart[] = [SingleAxisComponent];
export const echartsGeo: readonly EChartPart[] = [GeoComponent];
export const echartsMatrix: readonly EChartPart[] = [MatrixComponent];
export const echartsTimeline: readonly EChartPart[] = [TimelineComponent];
export const echartsThumbnail: readonly EChartPart[] = [ThumbnailComponent];
export const echartsToolbox: readonly EChartPart[] = [ToolboxComponent];

/**
 * Governed GeoJSON/SVG map registration helper for consumers adopting
 * `echartsMap` through `EChart` without importing `echarts/core` directly.
 */
export function registerEChartMap(
  mapName: string,
  geoJson: Parameters<typeof registerMap>[1],
  specialAreas?: Parameters<typeof registerMap>[2],
) {
  registerMap(mapName, geoJson, specialAreas);
}
