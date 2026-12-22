# Meridian · Portable design specification

Meridian 3.0.0. Identify the exact source with the package manifest and archive checksum.

This specification is generic guidance for independent applications consuming `@meridian/design-system` without Meridian Studio. Every chart and diagram renders through Apache ECharts, every control composes stock shadcn/ui Base Nova (`base-nova`) primitives over `@base-ui/react`, and analytical tables use `@tanstack/react-table`.

## Start a page

Import the single public entry and the single Workspace stylesheet:

```ts
import "@meridian/design-system/meridian.css";
import {
  ApplicationFrame,
  RecordWorkspace,
  Panel,
  MetricBand,
  DataTable,
  useAppearance,
  usePrivacy,
} from "@meridian/design-system";
```

In an extracted source snapshot (`Meridian-Source-3.0.0.tar.gz`), import `src/meridian.css` and `src/index.ts` with a bundler that resolves local CSS imports. If consuming `packages/design-system` directly from a source checkout, compile `src/foundation.css` first (`npm run styles -w @meridian/design-system`).

1. Supply `useAppearance` settings to `ApplicationFrame` (Workspace layout is the default).
2. Wrap the page in `RecordWorkspace` (or `WorkspaceNavigation`) for responsive navigation, global search (`Cmd/Ctrl+K`), contextual help (`?`), theme toggle, privacy toggle (`Shift+M`), and record inspection.
3. Group related information in `Panel` (`contained`, `ruled`, `open` or `inset`) and arrange peers with `WorkspaceGrid`.
4. Prefer `KeyValueList` for facts, `CollapsibleSection` for optional detail, `Notice` for persistent messages, `Feedback` for loading/empty/error states, and `notify()` for transient confirmations.
5. Use `DataTable` for both simple and advanced tables (`advanced` enables grouping, paging and column controls; pass `storageKey` to persist column preferences).
6. Choose charts from the analytical interaction (`Compare`, `Trace`, `Explain`, `Explore`, `Investigate`) using built-in ECharts components or `EChart`.

## State, visibility and disclosure

- Consumers own all facts, labels, dates, authorisations and calculations.
- Distinguish negative, zero, missing, masked, provisional and conditional values. Never join a line across missing observations.
- Use `usePrivacy()` and `PrivacyScope` for shared masking across charts and tables. Start masked on every load. Visual masking does not control access: classify and withhold restricted records before rendering tooltips, geometry, search indices, sort keys or exports.
- Use `ProtectedField` (`show`, `alias`, `hide`, `temporary`) for individual sensitive fields. Temporary display ends on blur, visibility change, value change or 10 seconds. Remount on record change.
- Keep temporary choices when switching views or hiding figures; start fresh when changing the reporting period.
- Count filtered rows against the full period. Offer `Clear filters` when there are no matches and reserve `Reset table` for restoring all options.

## Typography, tokens and density

- Use the System font with regular (400), medium (500) and semibold (600) weights. Default scale: 30px titles, 28px primary figures, 22px highlights, 18px sections, 16px body/subheadings, 14px interface text, 13px metadata, 12px compact text.
- Use `.frame` with `data-dark="true"` for dark mode and a contrast-tested `--accent`. Pair `--ink` and `--muted` with `--paper`, `--base` behind content, and `--elev` for floating surfaces.
- Use `--series-1` through `--series-7` for data series and `--m-info` for informational accents. Reserve `--ok`, `--amber` and `--red` for status, always paired with words and shapes.
- Use `useFormat` helpers `formatNumber` and `formatDate` (British English and UTC calendar dates by default; non-finite/invalid inputs render as `—` while preserving `0`).

| Density | `--pad` | `--m-spacing` | `--control` |
|---|---:|---:|---:|
| Compact | 12px | 7px | 30px |
| Balanced (default) | 18px | 11px | 36px |
| Comfortable | 24px | 16px | 42px |

Coarse pointers raise `--control` to at least 40px and in-page icon/labelled actions to 44px.

## Choose a component

| Task | Component | Notes |
|---|---|---|
| Application frame & navigation | `ApplicationFrame`, `RecordWorkspace`, `WorkspaceNavigation`, `WorkspaceSidebar`, `WorkspaceToolbar`, `BrandMark`, `SearchTrigger` | `RecordWorkspace` adds record previews, inspector docking, and focus return. Use `useWorkspaceHelp()` to toggle page help from descendants. |
| Actions & search | `Button`, `IconButton`, `Actions`, `CommandSearch`, `EntityLink`, `BreadcrumbTrail`, `PageNav` | `Button` accepts `emphasis` (`primary`, `secondary`, `text`, `icon`, `destructive`). `CommandSearch` runs in a native top-layer `<dialog>`. |
| Inputs & filters | `FormField`, `BooleanField`, `RadioField`, `SelectMenu`, `ToggleChoice`, `RangeSlider`, `SearchInput`, `SegmentedTabs` | `FormField` supports `multiline`, `hint`, and `error`. `SelectMenu` supports optional semantic swatches. |
| Information & status | `Panel`, `WorkspaceGrid`, `MetricBand`, `KeyValueList`, `GroupedList`, `Timeline`, `Status`, `CollapsibleSection`, `About` | `About` takes `version`, `meridian`, `environment`, optional `contract` and optional `project` (only `https:` links become anchors). |
| Tables | `DataTable` | Simple or `advanced` mode with search, multi-sort, grouping, pinning, column resize and `onFilteredKeys`. |
| Overlays & feedback | `Modal`, `PopoverPanel`, `RecordPreview`, `DetailSummary`, `HelpTip`, `Notice`, `Feedback`, `notify` | `Modal` uses native `<dialog>` with optional `side`, `docked`, `wide`, `allowBackground` and `initialWidth`. `notify()` targets the `ApplicationFrame` toaster. |

## Charts and analytical interactions (100% Apache ECharts)

Every chart and diagram renders through Apache ECharts under Meridian tokens, single-tooltip coordination, keyboard reading, an exact-value table alternative and concealment.

| Component | Purpose and behaviour |
|---|---|
| `Trend` | Ordered time series (`default`, `analytical`, `interactive`, `compact`), missing-value gaps, optional reference line, `pointPreview` and `keys` for `LinkedViews`. |
| `ComparisonChart` | Signed or additive (`grouped`, `stacked`, `percentage`) period comparisons with optional target reference and `pointPreview`. |
| `Chart` | Explorable ECharts view covering six questions via `kind`: `history` (stacked area with events & zoom), `projection` (fan range), `movement` (waterfall), `flow` (Sankey), `composition` (drillable treemap), and `calendar` (daily heatmap). |
| `EChart` | Governed Apache ECharts extension surface for any additional ECharts chart type (radar, boxplot, pie, polar, funnel, graph, sunburst, candlestick, etc.). Pass `label`, `option(theme, { narrow, dark })`, `table`, `readings` and tree-shakeable `parts` (`echartsRadar`, `echartsBoxplot`, `echartsScatter`, or direct `echarts/charts` / `echarts/components` modules). Automatically applies live theme tokens, dark-mode and reduced-motion enforcement, single-tooltip coordination, keyboard reading, `View data` table and full removal while `concealed`. Consult `analyticalInteractions` (`Compare`, `Trace`, `Explain`, `Explore`, `Investigate`) and `echartsCatalog`. |
| `WaterfallChart` | Opening-to-closing bridge with signed steps, subtotals, provisional steps and `pointPreview`. |
| `SankeyDiagram` | Named nodes and quantified flows with conservation checks and `pointPreview`. |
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

Workspace consumers may use `.m-workspace-main` for the scrolling content column, `.controls` + `.m-filter-row` for wrapping filter strips, `.m-attention-item` for divided findings, and `.m-directory-group` for labelled action groups.
