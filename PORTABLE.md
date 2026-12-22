# Meridian · Portable design specification

This is the application contract for the matching Meridian 3.4.1 source snapshot. Use the [design contract](DESIGN.md) for behaviour, the [inventory](COVERAGE.md) for available props and the [Studio walkthrough](REVIEW.md) for working examples. Identify builds by checksum as well as version.

## Start a page

For a new React 19 and TypeScript application use a new directory with Node 22.13+ or 24+ and npm. Obtain Meridian-Source-3.4.1.tar.gz and the matching SHA256SUMS from an approved source. Compare the archive's SHA-256 with the trusted entry **before extraction**. The following commands assume the archive is in the current directory.

```sh
shasum -a 256 Meridian-Source-3.4.1.tar.gz
mkdir meridian
tar -xzf Meridian-Source-3.4.1.tar.gz -C meridian
node meridian/tools/start.mjs
npm install
npm run build
```

Open `dist/index.html` offline or use `npm run dev`. The starter creates one local application with a pinned design package, an agent brief, a shell in `src/main.tsx` and an editable summary, chart and register in `src/page.tsx`. Change the identity, document title, preference key, help and page contents. Preserve the lockfile and use `npm ci` for subsequent builds. Studio remains the interactive reference. The starter is a local example, with no deployment configuration or real data.

For existing applications, generate a starter in a separate empty directory and compare it with your project. Adopt the reviewed `meridian/` tree, local package dependency, install-links setting, manifest pin, check scripts and applicable instructions deliberately. Merge the shell once. Keep source in `src/`. Record the origin, version, checksum and rollback snapshot. For upgrades compare the new starter, review the new pin and refresh the installed package and lockfile. The checker detects a stale installation even if the version is unchanged.

## Application contract

**Required.** Import only `@meridian/design-system` and `@meridian/design-system/meridian.css` for presentation. Use `ApplicationFrame` with `useAppearance`, `RecordWorkspace` with `usePrivacy`, the shared `WorkspaceSettings` and one active `WorkspacePage` per destination. Keep controls, typography, spacing, breakpoints, charts and interactions in Meridian. Add a missing capability there first with a fictional example and tests. Keep approved data, calculations, terminology, authorisation, destinations and actions in the application.

**Defaults.** Begin with the starter. For a single page use one sidebar entry and no duplicate pinned destination. For several destinations use the sidebar for pages, adding pinned modes only for distinct work areas. Reuse the same definitions in search. Clear stale records on scope changes. Set the page title once, pass the time range or other context as `scope`, and put page actions in `actions`. Supply a short summary or ruled `MetricBand` in `summary`. Show the requested measures in order without inventing extra totals. Use the same wording for units, statuses and masked values throughout. Keep the shared Settings dialog for appearance, density, accent, motion and optional idle masking.

**Flexible.** Omit unused regions. Adapt evidence order to the question. Stack sections in reading order and reserve `WorkspaceGrid` for peers worth comparing together. Use open panels for related information, ruled sections for dense groups, contained panels for distinct tasks and inset treatment for subordinate detail. Provide domain preferences as Settings children with their own reset behaviour. Do not create page-specific styles.

## Choose an interaction

Start with the decision, relevant records, unit, period, uncertainty and disclosure. Follow the first useful question below. Combine rows as needed. The right column names a working example in Studio.

| Question | Default composition and when to vary it | Studio |
|---|---|---|
| Where do things stand? | Ruled `MetricBand` in the page summary, exceptions in `Notice`, facts in `KeyValueList`. Omit metrics for a purely descriptive task. | Example → Survey summary |
| What changed over time? | `ChartGroup` and analytical `Trend` with a line (`fill={false}`), interval labels and a value table. Use area shading to emphasise magnitude. Use `fixed` for a fixed period. | Example → Monthly samples |
| How do groups compare? | Grouped `ComparisonChart` then the supporting register. Stack additive quantities or use percentages for shares. | Sample analysis |
| How close are we to plan? | `TargetBar` for a single actual and target. Include forecast only when available. Use comparison bars across groups. | Laboratory review |
| What explains a change? | `WaterfallChart` for known movements between totals with a reconciliation table. Use `Chart` movement for linked exploration. | Observatory funding |
| How is a total distributed? | `AllocationBar` and a labelled breakdown. Use composition drill-down for a hierarchy. | Sample analysis and Observatory funding |
| Which records need attention? | Open `Panel` titled with the subject and “register”, `DataTable` with search and an identifying `RecordPreview` column. Add filters for real distinctions. Enable advanced options for grouping or paging. | Sample register |
| How are entities connected? | Start with a list. Use `RelationshipDiagram` for direct relationships or `SankeyDiagram` for measured flows. Keep the table or narrow list. | Monitoring stations and Laboratory review |
| Can I rely on this information? | `Status` with words, `KeyValueList` for source and date, `Notice` for limitations. Use `Matrix` for coverage by period. | Data quality and Monitoring coverage |
| How do I edit a record? | `FormField` and appropriate choice controls grouped by topic. Keep errors beside fields and a single primary Save action beside Discard. Use `notify` for transient confirmation. | Survey configuration → Prepare a handover |
| How do I configure the application? | `WorkspaceSettings` inside the workspace. Disable optional idle choices when the application enforces a fixed timeout. | Settings in the sidebar |

Use the starter order for an overview with evidence. Keep a period or filter on the section it affects. Use `LinkedViews` and stable keys when a selection should follow the reader across views. Keep search, sorting, position and focus on return. Clear a filtered-out selection with `onFilteredKeys`. For a missing input use a gap and explicit explanation, for partial evidence show the limitation before the conclusion. Use `Feedback` for loading, empty, restricted or failed views with a permitted recovery action. Keep no matches distinct from no records.

## Check an application

Run `npm run meridian:check` in the consumer root and require `npm run build` in CI. The standalone command is `node meridian/tools/consumer-check.mjs`. Fix every reported exception. Keep the package pin and reviewed source intact. Declare reviewed non-UI runtime libraries in both dependencies and `meridian.domainDependencies` in package.json. The default list is empty.

Checks compare the extracted and installed files with the pinned manifest, inspect root HTML and application source, and flag missing shell components, private imports, local presentation, native controls, direct engines and unapproved dependencies. They are static checks. They cannot prove that a component is reachable, identify all dynamic changes, authenticate the archive, verify authorisation or judge a layout. Review the rendered result against [the acceptance checks](REVIEW.md#independent-consumer-checks). The starter includes no publication step. Review licences, third-party notices, privacy, access control and deployment policy before distribution.

## State, visibility and disclosure

- Consumers own all facts, labels, dates, authorisations and calculations.
- Distinguish negative, zero, missing, masked, provisional and conditional values. Never join a line across missing observations.
- Use `usePrivacy()` and `PrivacyScope` for shared masking across charts, tables, `DocumentView`, `DiffView` and `ExternalLink`. Start masked on every load. Visual masking does not control access: classify and withhold restricted records before rendering tooltips, geometry, search indices, sort keys or exports.
- Use `ProtectedField` (`show`, `alias`, `hide`, `temporary`) for individual sensitive fields. Temporary display ends on blur, visibility change, value change or 10 seconds. Remount on record change.
- Keep temporary choices when switching views or hiding figures; start fresh when changing the reporting period.
- Count filtered rows against the full period. Offer `Clear filters` when there are no matches and reserve `Reset table` for restoring all options.

## Typography, tokens and density

- Use the System font with regular (400), medium (500) and semibold (600) weights. Default scale: 30px titles, 28px primary figures, 22px highlights, 18px sections, 16px body/subheadings, 14px interface text, 13px metadata, 12px compact text.
- Use `.frame` with `data-dark="true"` for dark mode and a contrast-tested `--accent`. Pair `--ink` and `--muted` with `--paper`, `--base` behind content, and `--elev` for floating surfaces.
- Use `--series-1` through `--series-7` for data series and `--m-info` for informational accents. Reserve `--ok`, `--amber` and `--red` for status, always paired with words and shapes.
- Use `formatNumber` and `formatDate` (British English and UTC calendar dates by default; non-finite/invalid inputs render as `—` while preserving `0`).

| Density | `--pad` | `--m-spacing` | `--control` |
|---|---:|---:|---:|
| Compact | 12px | 7px | 30px |
| Balanced (default) | 18px | 11px | 36px |
| Comfortable | 24px | 16px | 42px |

Coarse pointers raise `--control` to at least 40px and in-page icon/labelled actions to 44px.

## Choose a component

| Task | Component | Notes |
|---|---|---|
| Application frame & navigation |  `ApplicationFrame`, `RecordWorkspace`, `WorkspacePage`, `WorkspaceSettings`, `WorkspaceNavigation`, `WorkspaceSidebar`, `WorkspaceToolbar`, `BrandMark`, `SearchTrigger` | `RecordWorkspace` adds record previews, inspector docking, and focus return. Use `useWorkspaceHelp()` to toggle page help from descendants. |
| Actions & search | `Button`, `IconButton`, `Actions`, `CommandSearch`, `searchEntries`, `EntityLink`, `ExternalLink`, `BreadcrumbTrail`, `PageNav` | `Button` accepts `emphasis` (`primary`, `secondary`, `text`, `icon`, `destructive`). `ExternalLink` governs safe external URLs (`https:` by default, opt-in `allowHttp`), same-origin/blob downloads, and inherits `PrivacyScope`. `CommandSearch` runs in a native top-layer `<dialog>` with `filter` and `limit`, backed by `searchEntries` (Fuse.js fuzzy matching with exact-ID/label/alias precedence). |
| Inputs & filters | `FormField`, `BooleanField`, `RadioField`, `SelectMenu`, `ToggleChoice`, `RangeSlider`, `SearchInput`, `SegmentedTabs` | `FormField` (Base UI `Field`) supports `multiline`, `hint`, and `error`. `RadioField` uses Base UI `RadioGroup`. `SelectMenu` supports optional semantic swatches. |
| Information & status | `Panel`, `WorkspaceGrid`, `MetricBand`, `KeyValueList`, `GroupedList`, `Timeline`, `DocumentView`, `DiffView`, `Status`, `CollapsibleSection`, `About` | `DocumentView` (`react-markdown` + `remark-gfm`) renders offline GFM Markdown strictly as React elements in Meridian typography and tables (`resolveLink`, `onReveal`, safe in-document footnotes, inherited `PrivacyScope`). `DiffView` (`diff`) computes line diffs from `original`/`revised` (with `originalLabel`/`revisedLabel`, `mode`, unified/changes-only toggle) or pre-computed `lines`, and inherits `PrivacyScope`. `About` takes `version`, `meridian`, `environment`, optional `contract` and optional `project` (only `https:` links become anchors via `ExternalLink`). |
| Tables | `DataTable` | Simple or `advanced` mode with search, multi-sort, grouping, pinning, column resize and `onFilteredKeys`. |
| Overlays & feedback | `Modal`, `PopoverPanel`, `RecordPreview`, `DetailSummary`, `HelpTip`, `Notice`, `Feedback`, `notify` | `Modal` uses native `<dialog>` with optional `side`, `docked`, `wide`, `allowBackground` and `initialWidth`. `notify()` targets the `ApplicationFrame` toaster. |

## Charts and analytical interactions (100% Apache ECharts)

Compose native Apache ECharts series with Meridian tokens, coordinated tooltips, keyboard reading, exact values and concealment. Keep custom series, drawing callbacks and hand-authored chart geometry out of consumer code. Use the shared patterns below for targets, ranges, allocations, reconciliations, heatmaps and relationships.

| Component | Purpose and behaviour |
|---|---|
| `Trend` | Ordered time series (`default`, `analytical`, `interactive`, `compact`), missing-value gaps, optional reference line, `pointPreview` and `keys` for `LinkedViews`. |
| `ComparisonChart` | Signed or additive (`grouped`, `stacked`, `percentage`) period comparisons with optional target reference and `pointPreview`. |
| `Chart` | Explorable ECharts view covering six questions via `kind`: `history` (stacked area with events & zoom), `projection` (fan range), `movement` (waterfall), `flow` (Sankey), `composition` (drillable treemap), and `calendar` (daily heatmap). |
| `EChart` | Governed Apache ECharts extension surface for all standard native ECharts chart types (graph, radar, boxplot, pie, polar, funnel, sunburst, candlestick, gauge, tree, treemap, heatmap, parallel, calendar, chord, map, etc.). Pass `label`, `option(theme, { narrow, dark })`, `table`, `readings`, optional `onSelect` and tree-shakeable `parts` (`echartsGraph`, `echartsRadar`, `echartsBoxplot`, `echartsPie`, `echartsPolar`, `echartsFunnel`, `echartsCandlestick`, `echartsSunburst`, `echartsParallel`, `echartsMap`, and all standard native ECharts bundles exported from `@meridian/design-system`, plus `registerEChartMap` for offline GeoJSON registration). Automatically applies live theme tokens, dark-mode and reduced-motion enforcement, single-tooltip coordination, keyboard reading, `View data` table and full removal while `concealed`. Consult `analyticalInteractions` (`Compare`, `Trace`, `Explain`, `Explore`, `Investigate`) and `echartsCatalog`. |
| `WaterfallChart` | Opening-to-closing bridge with signed steps, subtotals, provisional steps and `pointPreview`. |
| `SankeyDiagram` | Named nodes and quantified flows with `pointPreview`. Use arrow keys to read nodes and forward links, Home or End to jump, and Enter or Space to inspect. |
| `ScatterPlot` | Labelled x/y observations with optional bubble size, target guides, `missingNote` and `pointPreview`. |
| `TargetBar` | Measure against a target with optional forecast, labelled bands and `pointPreview`. |
| `AllocationBar` | Proportional breakdown bar with legend and `pointPreview`. |
| `IntervalBar` | Start/length interval track with `standalone` scale and keyboard reading. |
| `ProportionalBar` | Inline accessible progress/proportion bar (`role="progressbar"` when labelled). |
| `Matrix` | Status or intensity grid heatmap with optional totals, `preview` actions and `View data` table toggle. |
| `RelationshipDiagram` | Hub-and-spoke connection diagram with narrow-screen button-list alternative. |
| `ChartGroup` | Places the active chart's `View data` and settings tools beside its heading. |
| `LinkedViews` | Synchronises pointer, keyboard and selected-record highlights across `Trend`, `ComparisonChart` and `DataTable`. Concealed views take no part. |

## Record inspection

- Size record previews to their content between 320 and 480px. Floating previews and centred dialogues can be dragged by their title bar or moved with `Alt + Arrow` (`Alt + Home` or double-click resets).
- Set `Modal.allowBackground` only for information and Settings dialogues; keep confirmation dialogues modal.
- `RecordWorkspace` supplies the preview popover, centred dialogue, docked inspector, compact-screen fallback and focus restoration. Call `useRecords().show` for direct menu commands, and clear stale selections when filters or disclosure scope change.

## Foundation and security

- **Base Nova vendor source (`src/ui/`):** Stock shadcn/ui Base Nova (`base-nova`) templates with Lucide icons, tracked in `src/ui/provenance.json`. Tailwind 4 compiles utilities solely for `src/ui` (`@source "./ui"`, no preflight) into `src/foundation.css`. Keep `[data-slot=…]` overrides within `tools/boundaries.mjs`.
- **Content Security Policy:** Meridian requires neither `'unsafe-inline'` nor `'unsafe-eval'` in `script-src`. Studio computes a SHA-256 hash of its inlined `<script>` at build time (`default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`).
- **Offline verification:** Verify `manifest.json` SHA-256 hashes before adopting a source snapshot. Test both themes, masked and revealed states, keyboard navigation, Escape/focus return, and 320px/desktop reflow offline.

## Utility classes

WorkspacePage supplies the scrolling content column. For existing compositions use `.controls` + `.m-filter-row` for wrapping filter strips, `.m-attention-item` for divided findings, and `.m-directory-group` for labelled action groups.
