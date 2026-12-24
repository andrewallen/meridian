# Meridian changes

## 4.3.7 · 24 December 2026

- Remove the global Collapse sections action and its sidebar option. Each section still opens independently, and the sidebar can still shrink to a rail.
- Use an arrow for Back in the standalone toolbar as well as the workspace. Keep the destination in the accessible name and tooltip.

## 4.3.6 · 24 December 2026

- Remove Resume from the sidebar, drawer and compact rail. Keep Back and area switching independent of pins.
- Remove the pin editor and Undo. Reorder with the grip by touch, mouse or keyboard. A drop saves immediately and Escape cancels a pending move.

## 4.3.5 · 24 December 2026

- Give a page one visible selection across the directory and its pins. Preserve the expansion of a group when using a pin.
- Extend selection through the controls, simplify nested guides and omit redundant workspace labels from generated paths.

## 4.3.4 · 24 December 2026

- Size the navigation drawer to the visible viewport in standalone consumers. Keep shortcuts, the scrolling directory and footer separate on phones.

## 4.3.3 · 24 December 2026

- Allow workspaces to omit the global collapse action while keeping each branch independent.
- Add an optional direct pin order mode. Use the grips for pointer, touch and keyboard changes without an editor or undo action. Existing workspaces keep their current controls.

## 4.3.2 · 24 December 2026

- Omit the workspace name when a pinned child already has a parent. Keep explicit section names for disambiguation.
- Place the pencil above the shortcut stars. Keep Edit pins as its tooltip and accessible name. The editor retains Cancel, Done and keyboard reordering.

## 4.3.1 · 24 December 2026

- Show only the arrow for Back in the workspace header. Keep the previous destination in the tooltip and accessible name.
- Use a continuous fill for selected shortcuts. Preserve the keyboard focus outline and current-location semantics.
- Separate saved destinations from the tree with spacing and a rule. Keep Edit pins available from the first editable shortcut. The second adds drag, keyboard and move controls.

## 4.3.0 · 23 December 2026

- Keep pinned shortcuts and the collapsed rail star above the scrolling tree. Add ordered pins, mouse and keyboard grips, a touch editor, Undo and exact shortcut cues. Preserve fixed-order callers and existing storage keys. Reset draft order on disclosure and authority changes.
- Correct nested menu colours in light mode. Let Escape close the inner layer first. Keep the chosen branch in view. Distinguish local selections, owning pages and saved views. Use Current location for longer paths in landscape and at enlarged text sizes.
- Add an accessible dock divider with the existing width control and Reset. Preserve the page width, reading position, chosen width and focus across layout changes. Avoid synchronous observer feedback while a table reflows.
- Separate the four evening shows from the full day. Clarify Northbank forecast variances, invoice timing, outage impact, typed relationships and supplier evidence. Keep partial payments, references and outstanding amounts visible in invoice details. Label added and removed wording in document comparisons and print.
- Demonstrate the public patterns in Catalogue and the independent Notebook starter. Align the starter’s npm settings with its project-local package link. Extend Chromium, WebKit, nested menu audit and consumer checks. No new runtime dependencies or template refresh. See [migration guidance](MIGRATION.md) and [release checks](REVIEW.md#43-release-checks).

## 4.2.0 · 23 December 2026

- Add DecisionList for ordered work, with the selected evidence and action directly under the trigger. Recompose Today, cash analysis, report evidence and the projection outage journey. Keep domain calculations in Studio.
- Improve touch menus, input sizing, key-value wrapping and rail hints. Add live workspace contents, section-aware Help and a safe direct-entry return path in Studio. Preserve explicit navigation and pin controls.
- Restore the end of a document when the current section label changes the height of the phone header.
- Add document presentation and linked passage navigation to DiffView. Preserve technical output by default. Separate approval test scenarios from actual evidence in Northbank.
- Group directed relationships around the focus on narrow screens. Simplify fixed comparison tables. Extend Notebook, copyable Catalogue examples, adoption instructions and browser regression checks. No dependency or template refresh.

## 4.1.2 · 23 December 2026

- Keep Settings open when a select opens during a pointer press. Shared dialogs still dismiss on a genuine backdrop click.
- Show pinned records and saved views on the owning page’s star. The shared sidebar accepts an optional shortcut `parentId` and offers separate pin actions for the page and its shortcuts. Northbank supplies the associations without changing existing pins or routes.

## 4.1.1 · 23 December 2026

- Remove inactive Catalogue examples in the same render as a mask. Hidden React activities could briefly retain fictional values in the DOM. Northbank and Notebook already remove their record trees on masking.
- Check disclosure at the masking transition in the current Studio. For the unchanged 4.0 compatibility host, check visible charts immediately and all retained markup once hidden activities complete. Keep the original fixture, geometry and value assertions.
- Document the ownership of inactive views for consumers. No public component signature or dependency version changed.

## 4.1.0 · 23 December 2026

- Introduce Northbank Film Festival in Studio. Review a screening relocation through Programme, Box office, Venues, Finance, Supply chain and Documents. Reset the fictional session independently of appearance.
- Add optional area selection, pin management, recent destinations, full location and section controls. Keep the host in charge of routing. Improve mobile Help, focus, compact navigation and document comparisons.
- Add financial variance cells and a grouped relationship network with evidence and a register alternative. Preserve simple relationships and public package entry points.
- Retire the old public survey, funding and station journeys. Keep specialist Catalogue examples and rebuild the frozen 4.0 host for regression tests.
- Extend the independent starter checks, offline size enforcement, finance and relationship reconciliation, phone coverage and WebKit review. See [migration](MIGRATION.md) and [verification limits](REVIEW.md).

## 4.0.0 · 23 December 2026

This major release changes the visual and interaction defaults. Use the [3.x migration guide](MIGRATION.md) to compare an existing application and retain a rollback path.

- Move surface treatments, type, spacing, density and responsive behaviour into the shared package. Panels default to open and metric bands to ruled. Remove compensating gallery styling and a redundant chart renderer.
- Replace hidden desktop navigation with a collapsible navy sidebar, icon rail and flyouts. Add grouped destinations, pinned links, derived search and breadcrumbs, session return and a temporary narrow drawer. Preserve compatible earlier preferences separately.
- Add `usePageHistory`, `ProgressSummary`, `DocumentReader`, `FormGroup` and `FormActions`. Extend record previews, protected fields, form feedback, scoped resets and inline evidence. About reads the installed package version by default.
- Make Trend analytical, linear and unfilled by default. Separate inspection from visual encoding. Give comparison categories a label. Measure chart text using the active workspace font so the same example aligns in Studio and an independent build. Make table tools explicit and support priority columns, paging, default sort, filtered keys and selection across width changes. Keep the open treemap level and its labels in sync when navigation becomes a drawer.
- Connect the Moonlight Pier survey to a working Station returns register, regional analysis, record, handover and linked field note. Include availability and recovery scenarios. Each of the 48 catalogue guides has a default and a recommended example with copyable source.
- Ship the independent Notebook starter, installation and adoption instructions, an npm lockfile version check, bundled attribution in generated applications and expanded browser, conformance and accessibility tests. Keep the same private local package and offline distribution model.
- Set the repository’s Node.js 22 minimum to 22.18 for lint dependencies. Generated applications retain support for 22.13. Both also support Node.js 24 or newer.

## 3.4.1 · 22 December 2026

- Unify Example’s left sidebar to match Catalogue’s exact two-tier model: headline pages (`Coastal survey`, `Observatory funding`) on top and **On this page** sections underneath in exact reading order (`Survey summary` through `Survey configuration` on Coastal survey; `Reserve history` through `Stewardship outlook` on Observatory funding), eliminating the mixed menu of in-page anchors and separate pages.

## 3.4.0 · 22 December 2026

- Inherit `PrivacyScope` concealment automatically in `DocumentView`, `DiffView` (withholding `summary` too) and `ExternalLink`; refactor `DiffView` to single-pass `structuredPatch` with typed diff rows, visible `originalLabel → revisedLabel` provenance and `mode` sync; preserve safe scoped in-document GFM footnote scrolling without mutating hash routing.
- Fix `DataTable` column pin/unpin ordering by driving TanStack Table `columnOrder` state instead of mutating visible leaf columns in place, remove dead `AnalyticalTable`, and exclude non-modal Base UI toast banners (`[data-slot="toast"]`) from blocking `Escape` and workspace shortcuts.
- Retire custom component implementations onto standard Base Nova / Base UI primitives and shared Meridian patterns: Base UI `Field` in `FormField`, Base Nova `RadioGroup` in `RadioField`, Base Nova `Progress` in `ProportionalBar`, Base Nova `Collapsible` in `WorkspaceSidebar`, Base Nova `Button` in interactive `WaterfallChart` marks, `Disclosure` in `FlowFrame` and `ComparisonChart`, `RangeSlider` in `Modal` resizer, `ExternalLink` in `About`, `KeyValueList` in `EvidencePanel`, `Alert` in quiet `Notice`, and shared `EChartDataTable` across `Chart` and `EChart`. Consolidate scroll-edge observation (`horizontalEdges`) and remove dead legacy CSS.
- Export `registerEChartMap`, complete `echartsCatalog` and `analyticalInteractions` across all native Apache ECharts families, improve `searchEntries` exact alias/word ranking, and block direct `react-markdown`/`remark-gfm`/`rehype-*` consumer imports in `consumer-check.mjs`.
- Fix left-sidebar scroll overlap (`.m-workspace .sidebar` sticky `100dvh` overriding `.m-nav-scroll .sidebar`), unify desktop and mobile sidebars with contextual “On this page” jump lists and live scroll-spy, eliminate jump flicker via container-scoped scrolling and jump lock, show consistent engine/foundation provenance and public API exports across all 48 Catalogue cards, and connect Moonlight Pier Coastal Observatory and Observatory funding into one cohesive 2026 annual narrative.

## 3.3.0 · 22 December 2026

- Replace the custom Markdown parser inside `DocumentView` with `react-markdown` + `remark-gfm` (CommonMark + GFM tables, strikethrough, task lists, autolinks, footnotes) rendered directly into Meridian typography and Base Nova `Table` primitives with zero raw HTML injection and zero remote image requests.
- Upgrade `DiffView` with `diff` (`jsdiff`) so consumers can compare `original` and `revised` texts directly (with unified and changes-only modes plus automatic `+added / −removed` counts) while keeping pre-computed `lines` compatibility.
- Upgrade `CommandSearch` and `WorkspaceNavigation` with `fuse.js` via exported `searchEntries` (retaining Meridian's exact-ID → exact-label → word/alias → typo-tolerant fuzzy ranking contract).

## 3.2.0 · 22 December 2026

- Export the full set of tree-shakeable native Apache ECharts part bundles in `echart-parts.ts` (`echartsLine`, `echartsBar`, `echartsScatter`, `echartsEffectScatter`, `echartsPie`, `echartsRadar`, `echartsBoxplot`, `echartsCandlestick`, `echartsFunnel`, `echartsGauge`, `echartsGraph`, `echartsSankey`, `echartsTree`, `echartsTreemap`, `echartsSunburst`, `echartsHeatmap`, `echartsParallel`, `echartsPolar`, `echartsCalendar`, `echartsThemeRiver`, `echartsPictorialBar`, `echartsChord`, plus standard component bundles `echartsDataZoom`, `echartsMarks`, `echartsVisualMap`, `echartsLegend`, `echartsTitle`, `echartsDataset`, `echartsAxisPointer`, `echartsBrush`, `echartsSingleAxis`). Unused exports are tree-shaken to zero bytes while custom/graphic renderers remain excluded.
- Add `ExternalLink` for governed external URLs (`https:` by default, `noopener noreferrer`, opt-in `allowHttp`) and same-origin or `blob:` file downloads without authoring raw anchor elements in consumer code.
- Add `DocumentView` (offline pure-React Markdown renderer in Meridian typography and `Table` primitives, zero `dangerouslySetInnerHTML`, consumer-controlled `resolveLink` and `onReveal` callbacks) and `DiffView` (accessible line-level unified diff presentation).
- Add a live `echartsGraph` coastal station network specimen to Studio’s Additional ECharts entry, plus Document & ExternalLink specimens across Studio’s catalogue and Moonlight Pier survey.

## 3.1.0 · 22 December 2026

- Add `WorkspacePage` and `WorkspaceSettings` to the public API. Studio and the independent starter share the page layout and settings. Pages can omit the scope, summary or actions.
- Ship a local npm package, application starter and `meridian:check` command in the portable source archive. The check verifies the selected snapshot, installed dependencies and presentation rules. See [Start a page](PORTABLE.md#start-a-page) for setup and upgrades.
- Replace custom ECharts drawing code with native series for target, allocation, range, matrix, relationship and waterfall charts. Both waterfall views share the same signed stacks. Measured zeros remain distinct from missing readings.
- Move guides, labels and selection marks into ECharts. Remove the second SVG layer and reliance on private Sankey layout details. Keep accessible HTML controls for record inspection, masking and keyboard navigation.
- Navigate Sankey nodes and forward links with the arrow keys from one tab stop. Press Enter or Space to inspect a record and Escape to return. Narrow relationship diagrams retain a list view.

## 3.0.0 · 22 December 2026

- **Single public API (`@meridian/design-system`):** Retire the 1.0 compatibility surface (97 legacy exports outside the core catalogue) and collapse `index.ts` and `core.ts` into one clean 68-export API. (`@meridian/design-system/core` remains aliased to `./src/index.ts` for convenience.)
- **100% Apache ECharts visualisations:** Migrate `TargetBar`, `AllocationBar`, `IntervalBar`, `RelationshipDiagram` and `Matrix` (with `View data` table toggle) onto Apache ECharts, and retire the legacy hand-authored SVG diagrams and old chart primitives (`FlowDiagram`, `RelationshipWheel`, `RoutingMap`, `FlowMatrix`, `ProgressRing`).
- **Governed ECharts additions & analytical interactions:** Add `EChart`, tree-shakeable part helpers (`echartsRadar`, `echartsBoxplot`, `echartsScatter`), `analyticalInteractions` (`Compare`, `Trace`, `Explain`, `Explore`, `Investigate`) and `echartsCatalog`, sharing one internal ECharts host/theme helper (`echart-host.ts`) with `Chart`.
- **Leaner codebase & single Workspace stylesheet:** Remove retired legacy modules (`explore.tsx`, `markdown.ts`, `register.tsx`, `search.ts`, `system-ops.tsx`), 9 unused `src/ui/*` Base Nova templates (`accordion`, `button-group`, `dialog`, `hover-card`, `kbd`, `progress`, `scroll-area`, `separator`, `sheet`), retired Portfolio stylesheets (`base.css`, `data.css`, `portfolio-layout.css`), and ~2,000 lines of unused workspace/ops CSS. `@meridian/design-system/meridian.css` is now the single consumer stylesheet.
- **Integrated Studio narrative:** Unify Studio's Example site into **Moonlight Pier Coastal Observatory** (2026 annual review), connecting the survey, linked returns, station condition profile (`EChart` radar), and reconciled **Observatory funding** stewardship chapter (`#finance`) alongside interactive **Analytical interactions** and **Additional ECharts** catalogue entries.

## 2.4.0 · 21 December 2026

- Add `Chart`, drawn by Apache ECharts 6.1.0. It covers a stacked history with events and zoom, a waterfall, a money flow, a treemap that opens block by block, a calendar of daily amounts and a projection with a range. Each has keyboard reading, a table of the same figures and no drawing while concealed.
- Add a Personal finance page to Studio with an invented household. Choosing a type of spending filters the calendar, and the monthly saving changes the projection.
- Start a waterfall scale above zero, and say so, when the changes are small beside the totals.
- Draw every plotted chart with Apache ECharts and remove Recharts. `Trend`, `ComparisonChart`, `ScatterPlot`, `WaterfallChart`, `SankeyDiagram` and `Sparkline` keep their properties, keyboard reading, previews, links and masking.
- Replace Meridian's own waterfall and Sankey geometry. The waterfall gains regular scale lines. The Sankey uses slim nodes with labels beside them, orders each column to reduce crossings, and lists any backward flow in its table and a note instead of drawing it.

## 2.3.0 · 21 December 2026

- Open records from what you selected. A preview, row or chart mark grows into the full record with its title in place, and the record folds back on dismissal. It moves in the same way to and from the inspector.
- Accept input on the page as soon as a record starts to close. Previously the page waited for the closing animation.
- Expand records immediately from the keyboard. Reduced motion and masking remove the effect.
- Leave the inspector empty as a record closes, where page help used to flash.

## 2.2.0 · 21 December 2026

- Add `LinkedViews`. Point at a record in a line chart, comparison chart or table, or read it by keyboard, and the same record is marked in the others. Records match by key, so sorting, filtering and period changes keep the mark in place. `Trend` accepts `keys`, `DataTable` accepts `linkKey` and `ComparisonChart` uses each point’s existing `key`.
- Keep an open record marked with `selected`. On touch screens the last record stays marked with its values after it closes, until the next tap.
- Exclude concealed charts and tables from linking in both directions.
- Add a Linked views catalogue entry and link Moonlight Pier’s monthly samples, year-on-year and materials comparisons, monthly returns and sample register.
- Allow linked echoes alongside the single direct chart reading in the design contract. Existing consumers are unaffected until they add `LinkedViews`.

## 2.1.4 · 21 December 2026

- Clear the browser's default button fill in the shared foundation layer. Since 2.1.2, ghost buttons in applications importing only `meridian.css` showed a grey block, most visibly on dark table headers and the inactive narrow-screen view tab.
- Mark the section a sidebar jump lands on in Studio's survey instead of the one before it.

## 2.1.3 · 21 December 2026

- Publish Meridian under the MIT Licence (`LICENSE`) with a clean public repository baseline.
- Add a SHA-pinned GitHub Pages workflow (`.github/workflows/pages.yml`) publishing live Meridian Studio at `https://andrewallen.github.io/meridian/`, and update `README.md`, `REVIEW.md` and Studio's About notice accordingly.

## 2.1.2 · 21 December 2026

- Align Meridian Studio onto the recommended consumer stylesheet (`meridian.css`) and `ApplicationFrame layout="workspace"` so Studio exercises the exact shared workspace CSS stack, keeping `gallery.css` strictly for Studio's own specimen and survey framing.
- Move reusable workspace styling (sticky table headers, metric sub-action and subgrid alignment, record summaries, context headings, action footers, form groups/rows, chart spacing and narrow chart-heading layout) from `gallery.css` into `standard.css` so every `meridian.css` consumer receives it.
- Fix three consumer CSS discrepancies exposed by running Studio on `meridian.css`: inherit `font` and `color` on `input`, `select` and `textarea` in `workspace-base.css`; keep compact `<Status>` (`.status-dot`) on the `12px` / `500` compact scale in `theme.css`; and keep `.mono` on `--m-compact-size` (`12px`) with `font-size: inherit` inside `AllocationBar` legends.
- Add a live `Panel` `tools` demonstration in Studio (`PanelExamples`) and update the Foundations motion preview text to match the `220 ms` workspace panel transition.

## 2.1.1 · 21 December 2026

- Fix the broken `PORTABLE.md#system-operations` link in `DESIGN.md` and align documented stylesheet order, Balanced `--control` height (`36px`), focused dialogue max-height (`90%`), pointer-opened `Modal` focus, `WorkspaceNavigation` panel duration (`220ms`), default Slate/Indigo identity, keyboard shortcuts and `Survey configuration` labels with the implementation.
- Update `AGENTS.md`, `EVALUATION.md`, `PORTABLE.md`, `README.md`, `REVIEW.md` and `FoundationInventory` to reflect the retired `@meridian/evaluation` workspace, owned `CommandSearch` listbox (no `cmdk`), optional `About.project` prop, 43 Studio catalogue entries and 158 distinct runtime exports across two entry points.
- Remove residual consumer-domain prose and comments (`README.md` and workspace stylesheets) and generalise `formatDocument` four-star masking in `src/markdown.ts` so it is not currency-specific.
- Wait for the dismissed toast to detach before asserting the replacement toast count in `tests/catalogue-options.mjs`, fixing a CI timing race on slower runners.

## 2.1.0 · 21 December 2026

- Add `multiline` support to `FormField`, backed by the stock Base Nova textarea with shared label, hint and validation wiring.
- Host the Base Nova toaster inside `ApplicationFrame` and export `notify(message, { detail, tone })` from the core entry alongside the retained `ToastBanner` export.
- Add `PrivacyScope` and `usePrivacy` (with start-masked and idle re-masking) and inherit the workspace masked state across all concealed chart and table views. Render concealed forms without leaking values or geometry across `SankeyDiagram`, `WaterfallChart`, `TargetBar`, `ScatterPlot`, `AllocationBar`, `IntervalBar`, `Matrix`, `Trend`, `ComparisonChart` and `RelationshipDiagram`, and close open previews/dialogues/inspectors on masking changes. `Shift+M` remains a toggle in 2.x.
- Make `About` project links opt-in via an optional `project` prop (`https:` links only) so the shared library no longer hardcodes a repository URL. Upgrade Studio's build to a SHA-256 script CSP without `'unsafe-inline'`, and build reproducible `Meridian-Source-*.tar.gz` archives with sorted entries, fixed owner/mode/mtime and neutral gzip headers.
- Replace `cmdk` in `CommandSearch` with an owned accessible Base UI input and `aria-activedescendant` listbox, fixing empty-listbox accessibility and keyboard edge cases.
- Throttle scroll-edge observation and pointer reveal per frame, memoise chart layouts and data, stabilise `DataTable` engine inputs and write resized column widths once per drag.
- Retire the orphaned internal `@meridian/evaluation` package, `tools/adoption.mjs`, and unused specimens/motion/journey files.
- Add `sideEffects` for tree-shaking, ESLint (`react-hooks` + `typescript-eslint`, with React 19.1-compatible fixes for three stale-closure bugs), a shared Chromium test runner (`tests/browser.mjs`, `tests/run.mjs`), a dedicated core `WorkspaceNavigation` consumer fixture (`tests/consumer-core.mjs`), and a GitHub Actions CI workflow pinned to Ubuntu 24.04.

## 2.0.0 · 20 December 2026

- Place Settings before About in the sidebar footer. Keep the title and Close action visible while scrolling a centred overlay on short screens.

- Make Studio the sole interactive reference and classify the public API in the coverage inventory.
- Add visual foundations, layout comparisons, grouped navigation, table datasets, feedback and recovery states.
- Extend the survey with handover, availability, quality and fieldwork examples. Share chart scenarios across both views.
- Keep target markers inside narrow plots and align disclosure counts with the compact type scale.

- Add a live Workspace demonstration, shared privacy control and density settings.
- Migration required for consumers relying on implicit identity selection. Specify the layout and pass a custom mark explicitly. The default is Workspace with a generic mark.

## 1.22.0 · 20 December 2026

- Standardise the Back arrow and destination tooltip. Place About beside Settings and open it in a wide overlay. Put appearance before Help.
- Share the balanced content column and heading scale between Studio and workspace consumers. Support contextual help, consumer search, back navigation and additional toolbar actions.
- Give expanded records more room, preserve table labels and align source actions. Keep narrow toolbars usable when navigation history is present.

## 1.21.0 · 20 December 2026

- Dismiss transient chart readings consistently across input methods. Align narrow-screen chart actions and segmented controls, standardise settings labels and show input-specific guidance.
- Keep configurable chart headings stable in Studio. Group data and settings actions with the title or active view and show individual readings at the mark on hover and keyboard navigation.
- Separate pointer styling from keyboard focus on SVG observations and restore focus after closing previews. Refine chart headers, comparisons, legends, scale labels and horizontal scrolling. Preserve display choices when switching Moonlight Pier analysis and laboratory views.

- Add Target bar and Scatter plot with optional bubble sizing. Bring Waterfall, Sankey and Matrix into the catalogue and distinguish Allocation bar from stacked comparisons.
- Add comparison arrangements, reference markers, waterfall subtotals and provisional steps, flow highlighting and station coverage. Share chart controls, exact values and record inspection.
- Use a single fictional sample register for Moonlight Pier’s materials, laboratory outcomes and turnaround examples. Include the new exports in the portable source and exercise them offline.

## 1.20.0 · 20 December 2026

Studio and the design system ship together at 1.20.0. Consumer installation is a separate decision.

- ApplicationFrame defaults to Workspace without a product name. Legacy variant mappings remain available for compatibility.

- Studio now has a searchable six-group catalogue and one fictional Moonlight Pier survey. The survey demonstrates the controls in context, replacing predefined page recipes. The private evaluation package stays outside the Studio runtime.
- Added the core entry point and consolidated Workspace stylesheet. Kept the root exports, previous stylesheet paths, Portfolio support and specialist compositions available for existing consumers.
- Standardised System typography, Balanced spacing, alignment, neutral selections, status colours, record chevrons and labelled or icon-only actions. Improved keyboard focus, selection controls, protected values, range displays and Timeline.
- Added fully collapsible navigation, contextual help, search, a Settings overlay and independently scrolling panes. Preserve reading position, catalogue choices and survey state when switching views or concealing figures.
- Unified record previews, movable dialogues and the inspector. Keep actions beside their records. Close anchored previews when the item leaves view and preserve deliberately moved previews.
- Consolidated simple and advanced tables. Keep headings aligned and pagination stable, count matches against the selected period, offer Clear filters on empty results and disable redundant resets.
- Updated chart configuration, exact-value tables and keyboard navigation. Keep hidden series out of summaries and distinguish recorded zero from missing data. Reference lines no longer intercept clicks on the zero marker.
- Added regression coverage for the integrated survey, chart series and colour choices.

## Earlier design-system milestones

- 1.19 introduced optional Back navigation in the shared toolbar.
- 1.18 added additional pipeline layouts.
- 1.17 refined segmented tabs and introduced a reusable runtime status card.
- 1.16 introduced compact exception rows and quiet navigation links.
