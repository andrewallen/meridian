# Meridian foundation

Meridian 2.4.0

## Current decision

The component preview imports the core entry directly. Specialist compatibility exports stay outside Studio’s runtime dependencies. Use the offline catalogue to test one behaviour at a time and the coastal survey to test combinations.

Adopt a single upstream foundation to reduce the amount of interaction and drawing code maintained here. The cost is a larger offline file. Application code continues to import Meridian. The shared package owns component intake, theme mapping and information contracts.

| Layer | Implementation | Meridian responsibility |
|---|---|---|
| Foundation | Base Nova registry source, Base UI, Tailwind 4 and Lucide | Tokens, density, semantic variants, focus and offline packaging |
| Search and tables | Base UI Input (owned listbox), shadcn Table and TanStack Table | Approved result order, projection, preferences, aggregation policy and inspection |
| Explorable & custom charts | Apache ECharts line, custom, Sankey, treemap, heatmap, radar, boxplot and arbitrary `parts` | `Chart` (six explorable views) and `EChart` (governed additions) with tokens, keyboard reading, exact table, masking and theme sync |
| Visualisation | Apache ECharts line, bar, scatter, custom, Sankey and heatmap | Every core chart (`Trend`, `ComparisonChart`, `TargetBar`, `AllocationBar`, `IntervalBar`, `WaterfallChart`, `SankeyDiagram`, `ScatterPlot`, `Matrix`, `RelationshipDiagram`, `Sparkline`, `ScrubAreaChart`) with units, references, keyboard controls and masking |
| Information | Insight, evidence, status, objective and register compositions | Source, uncertainty, meaning and authorised actions |
| Specialist | Browser dialogs, responsive shell, compatibility-only legacy diagrams and CSS progress bars | Non-modal docking, context preservation and privacy |

### Chart engine

Apache ECharts draws every catalogue chart and diagram across Meridian and Studio, under Apache-2.0, with zrender under BSD-3-Clause. Its notices ship in Studio. Rather than wrapping every ECharts series type as a separate component, Meridian provides `EChart` (a governed extension surface supplying tokens, single-tooltip coordination, keyboard reading, exact-value tables and concealment) alongside `analyticalInteractions` (Compare, Trace, Explain, Explore, Investigate) and `echartsCatalog` for referencing built-in charts and additions.

| Studio, built | Size |
|---|---|
| Both engines | 2,359,238 bytes |
| ECharts alone | 1,891,492 bytes |

ECharts has no keyboard reading, and its shapes are not elements that a preview can attach to. `engine.tsx` puts one Meridian layer above the drawing for hit areas, focus and preview anchors. It passes CSS variables to the SVG renderer, so themes need no redraw. It also reads Sankey positions from an internal call, so the ECharts version is pinned. Check `engineFlow` when updating it. ECharts draws an empty treemap when a move skips a level, which `chart.tsx` handles. A flow that runs backwards or within a column appears in the Sankey table and a note, not in the drawing. An application that uses no plotted chart does not carry ECharts.

Keep Base Nova as the single foundation. Studio presents the components individually and together in one coastal survey. When evaluating an alternative, use equal fictional inputs, name the missing capability, compare maintenance, keyboard use, narrow layouts, accessibility, licence and offline cost, then record the decision and retain regression tests. Retire the temporary comparison after review.
