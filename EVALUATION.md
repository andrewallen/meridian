# Meridian foundation

Use the version in the matching portable manifest.

## Current decision

Studio and the starter import the same public components. Only the catalogue needs the gallery stylesheet. Use the offline catalogue to test one behaviour at a time and the coastal survey to test combinations.

Adopt a single upstream foundation to reduce the amount of interaction and drawing code maintained here. The cost is a larger offline file. Application code continues to import Meridian. The shared package owns component intake, theme mapping and information contracts.

| Layer | Implementation | Meridian responsibility |
|---|---|---|
| Foundation | Base Nova registry source (`src/ui/`), Base UI (`Field`, `Progress`, `RadioGroup`, `Collapsible`, `Popover`, `Select`, `Switch`, `Checkbox`, `Slider`, `Tabs`, `Tooltip`, `Toast`), Tailwind 4 and Lucide | Tokens, density, semantic variants, focus and offline packaging |
| Search and tables | Base UI `Input` (owned listbox), `fuse.js` (`searchEntries`), shadcn `Table` and TanStack Table | Approved result order, projection, preferences, aggregation policy and inspection |
| Documents and diffs | `react-markdown`, `remark-gfm`, `diff` (`jsdiff`) | Safe offline Markdown in Meridian typography and tables, governed `ExternalLink`, accessible line diffs and inherited `PrivacyScope` masking |
| Explorable charts and additions | Apache ECharts line, bar, Sankey, treemap, heatmap, radar, boxplot, graph and native `parts` (`registerEChartMap`) | `Chart` (six explorable views) and `EChart` (governed additions) with tokens, keyboard reading, exact table, masking and theme sync |
| Visualisation | Apache ECharts line, bar, scatter, graph, Sankey and heatmap | Every core chart (`Trend`, `ComparisonChart`, `TargetBar`, `AllocationBar`, `IntervalBar`, `WaterfallChart`, `SankeyDiagram`, `ScatterPlot`, `Matrix`, `RelationshipDiagram`) with units, references, keyboard controls and masking |
| Information | Insight, evidence, status, objective and register compositions | Source, uncertainty, meaning and authorised actions |
| Specialist | Browser dialogs, responsive shell, shared Settings and record inspection | Non-modal docking, context preservation and privacy |

### Chart engine

Apache ECharts draws every catalogue chart and diagram across Meridian and Studio, under Apache-2.0, with zrender under BSD-3-Clause. Its notices ship in Studio. Rather than wrapping every ECharts series type as a separate component, Meridian provides `EChart` (a governed extension surface supplying tokens, single-tooltip coordination, keyboard reading, exact-value tables and concealment) alongside `analyticalInteractions` (Compare, Trace, Explain, Explore, Investigate) and `echartsCatalog` for referencing built-in charts and additions.

| Historical engine comparison | Size |
|---|---|
| Both engines | 2,359,238 bytes |
| ECharts alone | 1,891,492 bytes |

All plots use the shared ECharts host. ECharts draws every mark, guide and annotation. The two waterfalls share a native signed stack and use the second series for keyboard readings. Target and Range combine bars and scatter markers. Allocation uses stacked bars. Matrix uses a heatmap with explicit missing cells. Relationship uses a fixed graph and switches to a list on narrow screens.

Meridian keeps accessible readings, tables, coordinated tooltips and transparent HTML targets for focus, touch and record inspection. Sankey uses ECharts node and edge events. Arrow keys move through nodes and forward links, including flows too thin to click reliably. Enter or Space activates the selected record. ECharts draws an empty treemap when a move skips a level, which `chart.tsx` handles. A flow that runs backwards or within a column appears in the Sankey table and a note, not in the drawing. An application that uses no plotted chart does not carry ECharts.

Keep Base Nova as the single foundation. Studio presents the components individually and together in one coastal survey. When evaluating an alternative, use equal fictional inputs, name the missing capability, compare maintenance, keyboard use, narrow layouts, accessibility, licence and offline cost, then record the decision and retain regression tests. Retire the temporary comparison after review.

### Recorded evaluations

- **CommandSearch vs `@base-ui/react/autocomplete`:** Evaluated against the existing Base UI `Input` + owned `aria-activedescendant` listbox. `@base-ui/react/autocomplete` adds ~41 KB minified JS while requiring overrides for Meridian's `aria-selected="true"` option contract, `Ctrl+J`/`K`/`N`/`P` navigation chords, empty-listbox role removal and Escape priority over tooltips. Retained the owned Base UI `Input` + listbox paired with `fuse.js` (`searchEntries`) and documented the rationale in `packages/design-system/src/foundation.tsx`.
- **Base UI `Field`, `Progress`, `RadioGroup` and `Collapsible`:** Adopted across `FormField`, `ProportionalBar`, `RadioField` and `WorkspaceSidebar` collapsible sections, retiring hand-wired IDs, custom radio dots and manual `aria-expanded` toggles with negligible bundle overhead.
- **Standalone offline budget:** The full Studio single-file bundle (`dist/index.html`) including React 19, Base UI, TanStack Table, Apache ECharts, `react-markdown` + `remark-gfm`, `diff` and `fuse.js` stays around ~2.1 MiB (well within the 2.5 MiB offline budget) with zero network requests and a SHA-256 script CSP.
