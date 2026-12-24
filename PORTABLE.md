# Building an application with Meridian 4.3.1

Use this guide with the [4.3.1 release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.1). The [design contract](DESIGN.md) defines the defaults. The [inventory](COVERAGE.md) describes the public surface. Use [Studio](https://andrewallen.github.io/meridian/#start) to try a task and copy a runnable example. The live reference can move ahead. Download the matching `Meridian-Studio.html` for an exact offline reference.

**Already using Meridian?** Follow the [migration guide for existing installations](MIGRATION.md) in a separate candidate. The generator below is for an empty project.

## Start a page

Use Node.js 22.13 or later in the 22 series, or Node.js 24 or newer, with npm. Download [Meridian-Source-4.3.1.tar.gz](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.1/Meridian-Source-4.3.1.tar.gz) and [SHA256SUMS](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.1/SHA256SUMS) from the trusted release into a new project directory. Use the named asset. The automatic GitHub source archives contain the development repository and have a different layout. Keep the release URL and trusted checksum with your adoption record.

In that directory, run the following on macOS or Linux. The checksum must report **OK** before extraction. On systems without `shasum`, use `sha256sum -c -` instead.

```sh
grep -F '  Meridian-Source-4.3.1.tar.gz' SHA256SUMS | shasum -a 256 -c - &&
mkdir meridian &&
tar -xzf Meridian-Source-4.3.1.tar.gz -C meridian &&
node meridian/tools/start.mjs &&
npm install &&
npm run build
```

On Windows, run `Get-FileHash .\Meridian-Source-4.3.1.tar.gz -Algorithm SHA256` in PowerShell and compare it with the corresponding line in `SHA256SUMS`. After it matches, run the commands from `mkdir meridian` onwards one at a time, stopping on any error.

Open `dist/index.html` offline or use `npm run dev` during development. Installation needs npm packages or an approved cache. Keep `.npmrc`, the reviewed `meridian/` directory, the generated project files and `package-lock.json`. Run `npm ci` from the project root on later clean installs. The private local package uses `file:./meridian`. There is no separate npm registry release of Meridian.

The starter sets `install-links=false` in the project so npm recognises the link to the local Meridian folder. Run `npm ls --all` after installation to check the dependency tree.

### Check your first build

Notebook opens on Returns with figures hidden. Choose **Show figures**. March has 240 fictional sites. Expect 214 received, 18 pending and 8 overdue. Choose **Review overdue**, type **Brook** in the table search, open Brook and choose **View site**. Open **Follow-up note**, follow **site record**, then use the workspace Back arrow until you are back at the same filtered row. On a phone the short preview expands in the list.

Open **Overview** and **Regional review**. Check that December is zero and January is unavailable. Open Settings to try Dark mode and Compact density. Return to Returns and change the reporting period to February. All 240 sites reported. Hide figures and reload. No record, query or reveal should return. The starter stores preferences locally and uses fictional inputs in the file. It includes no service, account system or data store.

### Make it your own

| File | Change here | Keep |
| --- | --- | --- |
| `index.html` | Document title and language | The local entry point |
| `src/main.tsx` | Identity, unique preference key, permitted destinations and help | One frame, shared navigation, privacy and Settings |
| `src/data.ts` | Replace invented sites and periods with your authorised model | Stable keys, units, uncertainty and disclosure decisions |
| `src/page.tsx` | Page titles, groupings, filters, links and actions | Public components, the shared history or your existing router, one active page |
| `package.json` | Application name and reviewed domain dependencies | Meridian version and manifest digest, conformance and build commands |
| `meridian/` | Replace as a unit on an approved upgrade | The reviewed snapshot, including its licences and manifest |

Start by changing one label, one row and one action. Rebuild. The layout, focus, themes and responsive behaviour should still work. If a presentation problem appears, reduce it to fictional inputs and fix the public pattern centrally. Avoid consumer CSS, one-off widths, alternate renderers and custom layout wrappers.

## Application contract

Import only `@meridian/design-system` and `@meridian/design-system/meridian.css` for presentation. Keep the supplied Vite configuration for React’s automatic JSX runtime and the single-file build. The portable package contains compiled foundation CSS. The generated build runs `node meridian/tools/notices.mjs` after Vite to include attribution for Meridian and its foundation and runtime dependencies in the offline HTML. Review your own application dependencies separately. Consumer projects need no Tailwind configuration or Studio assets.

Use `ApplicationFrame` with `useAppearance`, `RecordWorkspace` with `usePrivacy`, a shared `WorkspaceSettings` and one active `WorkspacePage`. Define destinations once. Supply the same stable IDs to the sidebar, optional pins, current page and search. Use `scope` on the workspace to invalidate inspection when the page, period or permissions change. The page’s own `scope` is a displayed label. Supply `context` for a period picker or status and `actions` for the next task.

### One destination

For a smaller application, replace `src/main.tsx` in a spare generated project with this complete example. The starter's other two source files can remain unused. Its single destination needs no duplicated pin, route library or custom page styles.

```tsx
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { House } from "lucide-react";
import "@meridian/design-system/meridian.css";
import {
  About, ApplicationFrame, BrandMark, MetricBand, Panel, RecordWorkspace,
  WorkspacePage, WorkspaceSettings, useAppearance, usePrivacy,
} from "@meridian/design-system";

function App() {
  const appearance = useAppearance("field-log", false, { environment: "local" });
  const privacy = usePrivacy({ idleMinutes: 5 });
  const [settings, showSettings] = useState(false);
  const home = { id: "visits", label: "Field visits", icon: <House /> };
  function goHome() {
    const page = document.getElementById(home.id);
    page?.scrollTo(0, 0);
    page?.focus();
  }
  return (
    <ApplicationFrame settings={appearance}>
      <RecordWorkspace
        name="Field log" mark={<BrandMark />} scope="visits-march"
        preferenceKey="field-log.sidebar"
        sidebar={{ label: "Pages", current: home.id, sections: [{ items: [home] }], onNavigate: goHome }}
        dark={appearance.dark} toggleTheme={appearance.toggle}
        toggleSettings={() => showSettings(true)}
        privacy={{ ...privacy.control, title: privacy.masked ? "Show figures" : "Hide figures" }}
        help={{ title: "Visit help", whyUse: "Check the log before signing off." }}
        about={<About version="1.0" environment="Local">Fictional visits.</About>}
      >
        <WorkspacePage id={home.id} title={home.label} scope="March 2026"
          summary={privacy.masked ? undefined :
            <MetricBand items={[{ label: "Expected", value: 12 }, { label: "Received", value: 11 }]} />}>
          {privacy.masked ? <p>Show figures to review the log.</p> :
            <Panel title="Next visit"><p>Confirm the last field report with the site lead.</p></Panel>}
        </WorkspacePage>
        {settings && <WorkspaceSettings settings={appearance} close={() => showSettings(false)} />}
      </RecordWorkspace>
    </ApplicationFrame>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
```

### More than one destination

Use the generated Notebook as the complete example. Choose stable IDs for authorised destinations. A group may be collapsible and an item may have children. Pin a small number of important destinations by ID. The shared shell derives the navigation path and search entries. Keep local in-page anchors distinct from pages.

For a small app, `usePageHistory(names, start)` returns `current`, `open`, `back`, `page`, `inHistory` and `reset`. Pass `back` to RecordWorkspace and spread `page(id)` into each WorkspacePage. Keep a register mounted to retain query, filters, sort and pagination. Pass the opener from `RecordPreview.onSelect` to `open(id, opener)`. Use `inHistory(id)` for a stateful document or form while a return is possible. Remount per record key. Reset on a scope change and unmount protected content when hiding figures. Hidden pages alone do not protect data. An existing router can own the same contract.

### Adding more levels

Use one authorised destination list. In `RecordWorkspace`, pass `areas` only if independent application contexts share the same shell. Its current ID, labelled items and onChange describe the switcher. Use titled `sidebar.sections` for expandable groups. A leaf goes directly to a page. Give each group an icon. `sidebar.pinned` holds IDs, `onPin` accepts an ID and boolean, and `shortcuts` provides names and contexts for permitted extra targets such as saved views. To show a record or view on its owning page’s star, give the shortcut a `parentId` matching that leaf, for example `{ id: "tonight", label: "Tonight’s screenings", context: "Schedule", parentId: "schedule" }`. The star is filled if the page or any associated shortcut is pinned. Its menu toggles each ID independently. The host owns persistence and removes restricted targets from both lists before rendering. Keep `resume` in the current session. An action that opens a record should name its parent and call the same host callback from the tree, search and shortcut.

The current page owns the highlighted sidebar row. Pass the full `path` as an ordered list of labels, adding `onSelect` to ancestors. Pass `contents` as labelled section actions with one current item. Keep the previous visit in `back`. Use the simple in-memory `usePageHistory` in Notebook or connect the same callbacks to your existing router. The shell never takes ownership of the browser history. Use safe page URLs and keep any permitted transient selection, query, sort, opener and reading position in memory. Invalidate them on masking and access changes.

To connect a comparison to a table, give each comparison point a stable `key`, pass the row’s key as `ComparisonChart.selectedKey` and update the selected row in `onSelect`. This leaves readers free to explore by keyboard before confirming a point.

For a statement, use a numeric `DataTable` column with a signed numeric value, a formatter and a positive `variance` in the same units. It sets a minimum symmetric extent. Choose a common extent for comparable groups and keep exact values. For complex relationships, pass `network` to `RelationshipDiagram` with a label, nodes (id, label, detail and column 0, 1 or 2), links (id, from, to, label and optional provisional), plus selectedId and onSelect on the component. Group large networks before rendering. Supply a register and source links. Derive edges, access rules and any exposure totals in your own application.

### Ordered pins and inspection

The shell fixes the first three pins above the scrolling tree. A short window shows one shortcut and **All pins**. The collapsed rail keeps the star in reach. A filled star with a dot includes pinned children. **Resume** shows session history. It never changes the pin order.

Start with the generated `src/main.tsx` or copy **Layout and navigation → Sidebar and toolbar → Defaults and usage → Recommended**. Pass the following fields on the `sidebar` you already give to `RecordWorkspace`.

| Field | Host responsibility |
| --- | --- |
| `current` | Supply the owning page ID from `sections`. Its row is the current page. |
| `shortcuts`, `currentShortcut` | Give an authorised extra destination a stable ID, label, context, optional `parentId` and `kind` of `view` or `record`. Set the exact shortcut ID while that record or saved filter is active. Use the same route handler from search and pins. |
| `pinned`, `onPin` | Pass permitted IDs in display order. Append a new pin once. Preserve a valid empty list after reload. Omit the callback for read-only membership. |
| `onReorderPins(next)` | Optional synchronous callback. Accept the entire ordered list of visible IDs and update state, or return `false` to reject it. Omit it to keep the existing fixed order. Meridian supplies grip, keyboard, touch editing, cancellation and Undo. |
| `pinScope` | Change this opaque value when the account or permission context changes. This clears pending edits and Undo even for an identical list. Meridian also clears them when an enclosing mask or the ordered IDs change. |

In Notebook, reveal the example and move Brook site before West coverage. The March site is absent in other periods. To keep hidden positions without exposing them, validate the visible permutation and merge it into the original approved list as follows. Here `permitted` checks the current view and `savePins` updates host state and any approved storage.

```tsx
function onReorderPins(next: readonly string[]) {
  const visible = pins.filter(permitted);
  if (next.length !== visible.length || new Set(next).size !== visible.length ||
      next.some(id => !visible.includes(id))) return false;
  let i = 0;
  savePins(pins.map(id => permitted(id) ? next[i++] : id));
}
```

Filter before rendering or indexing. Remove invalid IDs and duplicates on load. A temporary mask can hide a valid alias. On access loss discard forbidden destinations and records, then revalidate before restoring. Persist only approved aliases. If storage fails, keep the session usable and tell the reader. Keep appearance reset separate from pin reset. Never store the label, query, figure or record content to implement this.

Drag a grip to reorder, or press Space, move with the arrows, and press Space again. Escape cancels. On touch use **Edit**, then the up and down controls or a grip, and **Done**. In a long list choose **All pins** to reach every item.

Use `help.flow.touchOnly` for optional gesture steps on touch and narrow layouts. Keep the decision and essential instructions in the shared Help content for every input method.

A docked Help or record panel includes its own resize separator. Drag the left edge or focus it and use the arrow keys, Home or End. The edge, slider and readout move in 10px steps. Double-click the edge, press Enter on it or choose **Reset** to clear the temporary override. Set the preferred width in Settings. Check the same record and invoking control after moving to the narrower sheet. No extra package, CSS, storage key or resize listener is required.

### Compose the phone view first

Use the public package and stylesheet in the starter. Give each destination a stable ID and a meaningful title. Omit empty regions. Each example below has a working counterpart in Studio under **Defaults and usage → Recommended**. Copy the whole module into a spare starter to see the rail, drawer, location control, Settings and Help together.

| Task | Catalogue topic | Application inputs and behaviour |
|---|---|---|
| Choose a priority | Information → List | Supply DecisionList with ordered items, a controlled selected ID and onSelect. Provide a title, detail and optional action for each item. Preserve IDs on reorder. If the current item is removed, choose the next permitted task explicitly. |
| Manage pins | Layout and navigation → Sidebar and toolbar | Supply permitted IDs and onPin. Use currentShortcut for an exact target and onReorderPins for a [reader-controlled order](#ordered-pins-and-inspection). |
| Follow a changing page | Any copied application shell | Set contents="auto" on RecordWorkspace for visible h2 headings and DocumentReader passages. Supply meaningful, distinct headings. Pass the explicit contents array instead if you own a richer outline. Keep your router and Back callback. |
| Explain the current task | Any copied application shell | Supply a Help object or a function receiving the current section label, possibly undefined. Use a safe page-level fallback. Resolve permitted evidence and next actions in the host. Never use the label as an authorisation key. |
| Explain a result | Charts → Linked views | Keep the selected key in application state. Supply it to the chart and use the same data for the selected panel. Lead with the exact calculation, alternative and source link. Preserve zero and handle unknown separately. |
| Follow a dependency | Charts → Relationship diagram | Supply network nodes, directed links, selectedId and onSelect. Label the direction and identify provisional evidence. Calculate distinct impact in the host. Test repeated routes and partial access. |
| Compare text | Information → Document | Use DiffView with presentation="document", named revisions and plain original and revised strings. For clause navigation supply passages with stable id, title, original, revised and optional evidence. Use mode="changes" for an initially shortened comparison. Precomputed technical lines use the default presentation. |
| Recover a draft | Controls → Text field | Keep values and save status in application state. Pass errors next to their fields and provide an explicit recovery action. In Notebook, open a site and edit Handover to compare the draft with its saved version. |

For example, inside a workspace page, import DecisionList and Button from the public package and use React’s useState inside your component.

```tsx
const [selected, select] = useState("gate");
return <DecisionList label="Checks" selected={selected} onSelect={select} items={[
  { id:"gate", label:"Gate", when:"09:00", state:"Review", tone:"review",
    title:"Entry capacity", detail:"Three passes for two places.",
    action:<Button emphasis="primary" onClick={() => select("lift")}>Check lift</Button> },
  { id:"lift", label:"Lift", when:"10:00", title:"Inspection",
    detail:"Inspect before opening." },
]} />;
```

Use the selected evidence pattern for decisions with a known priority. Keep DataTable for collections requiring sorting, search, comparison or paging. Avoid implementing phone breakpoints or a second private copy of the evidence in the application.

### A register that adapts

Start from `src/page.tsx`. A stable `rowKey` identifies each permitted record. Name one column with `priority: "identifier"`. Assign `primary` to decision fields such as status and due date, `secondary` to region, and leave supporting detail at its default. Use a `RecordPreview` for the identifying value. Supply `summary`, `details` and explicit `actions` for the preview. Keep a route to complete evidence. Leave priorities off a comparison table that requires all columns together.

Use `pageSize={10}` where paging helps. Set `defaultSort` to a column ID matching its label. Change `filterKey` when external filters change, and give `totalRows` the authorised period count. Synchronise the selected key with `onFilteredKeys`. Supply `onClearFilters` for active external filters and `onReset` for all consumer-owned options. Enable `advanced` deliberately for grouping, pinning and resize. A `storageKey` only persists preferences in advanced mode. Give each deployment and table a distinct key.

### Find a pattern in Studio

Open the [working register](https://andrewallen.github.io/meridian/#northbank/schedule), [festival briefing](https://andrewallen.github.io/meridian/#northbank/today), [cash forecast](https://andrewallen.github.io/meridian/#northbank/cash) or [workspace catalogue entry](https://andrewallen.github.io/meridian/#workspace). Find the closest question. Expand **Defaults and usage**, switch between **Default** and **Recommended**, then choose **Copy TSX**. The snippet replaces the whole `src/main.tsx` in a spare starter. Run `npm run build`, open the result and choose **Show figures**. Bring just the pattern you need into your existing shell.

## Choose an interaction

Start with the decision, relevant records, unit, period, uncertainty and disclosure. Follow the first useful question below. Combine rows as needed. The right column names a working example in Studio.

| Question | Default composition and when to vary it | Studio |
|---|---|---|
| Where do things stand? | Ruled `MetricBand` in the page summary, exceptions in `Notice`, facts in `KeyValueList`. Omit metrics for a purely descriptive task. | Today → Briefing |
| What changed over time? | `ChartGroup` and analytical `Trend` with a line (`fill={false}`), interval labels and a value table. Use area shading to emphasise magnitude. Use `fixed` for a fixed period. | Catalogue → Charts → Line and area chart |
| How do groups compare? | Grouped `ComparisonChart` then the supporting register. Stack additive quantities or use percentages for shares. | Catalogue → Charts → Bar chart |
| How close are we to plan? | `TargetBar` for a single actual and target. Include forecast only when available. Use comparison bars across groups. | Catalogue → Charts → Target bar |
| What explains a change? | `WaterfallChart` for known movements between totals with a reconciliation table. Use `Chart` movement for linked exploration. | Finance → Financial overview |
| How is a total distributed? | `AllocationBar` and a labelled breakdown. Use composition drill-down for a hierarchy. | Finance → Income and costs → Lantern |
| Which records need attention? | `ProgressSummary` and `DataTable` with an identifying `RecordPreview`. Choose priority fields. Use `pageSize` for paging and `advanced` for column tools. | Programme → Schedule |
| What did the source say? | `DocumentReader` with stable section IDs, details and scoped links for a long report. Use `DocumentView` for short Markdown and `DiffView` for revisions. | Documents → Agreements → Lantern hire |
| How are entities connected? | Start with a list. Use `RelationshipDiagram` for direct relationships or `SankeyDiagram` for measured flows. Keep the table or narrow list. | Supply chain → Dependencies |
| Can I rely on this information? | `Status` with words, `KeyValueList` for source and date, `Notice` for limitations. Use `Matrix` for coverage by period. | Catalogue → Charts → Matrix |
| How do I edit a record? | `FormField` and appropriate choice controls grouped by topic. Keep errors beside fields and a single primary Save action beside Discard. Use `notify` for transient confirmation. | Programme → Changes → Change 02 |
| How do I configure the application? | `WorkspaceSettings` inside the workspace. Disable optional idle choices when the application enforces a fixed timeout. | Settings in the sidebar |

Keep a register first for operational work. Use Overview to summarise change and exceptions. Keep a period or filter on the section it affects. Use `LinkedViews` and stable keys when a selection should follow the reader across views. Keep search, sorting, position and focus on return. Clear a filtered-out selection with `onFilteredKeys`. For a missing input use a gap and explicit explanation, for partial evidence show the limitation before the conclusion. Use `Feedback` for loading, empty, restricted or failed views with a permitted recovery action. Keep no matches distinct from no records.

## Check an application

Run `npm run meridian:check` in the consumer root and require `npm run build` in CI. The standalone command is `node meridian/tools/consumer-check.mjs`. Fix every reported exception. Keep the package pin and reviewed source intact. Declare reviewed non-UI runtime libraries in both dependencies and `meridian.domainDependencies` in package.json. The default list is empty.

Checks compare the extracted and installed files with the pinned manifest, check the Meridian version in an available npm lockfile, inspect root HTML and application source, and flag missing shell components, private imports, local presentation, native controls, direct engines and unapproved dependencies. They are static checks. They cannot prove that a component is reachable, identify all dynamic changes, authenticate the archive, verify authorisation or judge a layout. Review the rendered result against [the acceptance checks](REVIEW.md#independent-consumer-checks). The starter includes no publication step. Review licences, third-party notices, privacy, access control and deployment policy before distribution.

## State, visibility and disclosure

- Consumers own all facts, labels, dates, authorisations and calculations.
- Distinguish negative, zero, missing, masked, provisional and conditional values. Never join a line across missing observations.
- Use `usePrivacy()` and `PrivacyScope` for shared masking across charts, tables, `DocumentView`, `DiffView` and `ExternalLink`. Start masked on every load. Visual masking does not control access: classify and withhold restricted records before rendering tooltips, geometry, search indices, sort keys or exports.
- Use `ProtectedField` (`show`, `alias`, `hide`, `temporary`) for individual sensitive fields. Pass `recordKey` even when two values match. Temporary display ends on blur, visibility change, value or record change, masking or 10 seconds.
- Unmount inactive views containing sensitive values when masking or withdrawing access. React can defer work inside a hidden `Activity`. Keep approved page identities outside that boundary.
- Keep non-sensitive choices on return. Clear private state on remask and begin a fresh scope when changing the reporting period.
- Count filtered rows against the full period. Offer `Clear filters` when there are no matches and reserve `Reset table` for restoring all options.

## Typography, tokens and density

The [type and density scale](DESIGN.md#typography-and-density) applies automatically. Let `useAppearance` and `ApplicationFrame` set theme, density and preferences. Change identity independently of visual roles. Use `formatNumber` and `formatDate` for British English and UTC calendar dates by default. Missing or invalid inputs display a dash. A measured zero stays zero.

## Choose a component

| Task | Component | Notes |
|---|---|---|
| Application frame & navigation |  `ApplicationFrame`, `RecordWorkspace`, `WorkspacePage`, `WorkspaceSettings`, `WorkspaceNavigation`, `WorkspaceSidebar`, `WorkspaceToolbar`, `BrandMark`, `SearchTrigger` | `RecordWorkspace` adds record previews, inspector docking, and focus return. Use `useWorkspaceHelp()` to toggle page help from descendants. |
| Actions & search | `Button`, `IconButton`, `Actions`, `CommandSearch`, `searchEntries`, `EntityLink`, `ExternalLink`, `BreadcrumbTrail`, `PageNav` | `Button` accepts `emphasis` (`primary`, `secondary`, `text`, `icon`, `destructive`). `ExternalLink` governs safe external URLs (`https:` by default, opt-in `allowHttp`), same-origin/blob downloads, and inherits `PrivacyScope`. `CommandSearch` runs in a native top-layer `<dialog>` with `filter` and `limit`, backed by `searchEntries` (Fuse.js fuzzy matching with exact-ID/label/alias precedence). |
| Inputs & filters | `FormGroup`, `FormActions`, `FormField`, `BooleanField`, `RadioField`, `SelectMenu`, `ToggleChoice`, `RangeSlider`, `SearchInput`, `SegmentedTabs` | `FormField` (Base UI `Field`) supports `multiline`, `hint`, and `error`. `RadioField` uses Base UI `RadioGroup`. `SelectMenu` supports optional semantic swatches. |
| Information & status | `Panel`, `WorkspaceGrid`, `MetricBand`, `ProgressSummary`, `KeyValueList`, `GroupedList`, `Timeline`, `DocumentReader`, `DocumentView`, `DiffView`, `Status`, `CollapsibleSection`, `About` | `DocumentView` (`react-markdown` + `remark-gfm`) renders offline GFM Markdown strictly as React elements in Meridian typography and tables (`resolveLink`, `onReveal`, safe in-document footnotes, inherited `PrivacyScope`). `DiffView` (`diff`) computes line diffs from `original`/`revised` (with `originalLabel`/`revisedLabel`, `mode`, unified/changes-only toggle) or pre-computed `lines`, and inherits `PrivacyScope`. `About` takes `version`, `environment`, optional `meridian` (defaults to the installed version), optional `contract` and optional `project` (only `https:` links become anchors via `ExternalLink`). |
| Tables | `DataTable` | Simple or `advanced` mode with search, multi-sort, grouping, pinning, column resize and `onFilteredKeys`. |
| Overlays & feedback | `Modal`, `PopoverPanel`, `RecordPreview`, `DetailSummary`, `HelpTip`, `Notice`, `Feedback`, `notify` | `Modal` uses native `<dialog>` with optional `side`, `docked`, `wide`, `allowBackground` and `initialWidth`. `notify()` targets the `ApplicationFrame` toaster. |

## Charts and analytical interactions

Compose native Apache ECharts series with Meridian tokens, coordinated tooltips, keyboard reading, exact values and concealment. Keep custom series, drawing callbacks and hand-authored chart geometry out of consumer code. Use the shared patterns below for targets, ranges, allocations, reconciliations, heatmaps and relationships.

| Component | Purpose and behaviour |
|---|---|
| `Trend` | Analytical, linear and unfilled by default. Ordered time series (`default`, `analytical`, `interactive`, `compact`), missing-value gaps, optional reference line, `pointPreview` and `keys` for `LinkedViews`. |
| `ComparisonChart` | Grouped comparisons or additive parts (`stacked`, `percentage`). Set `categoryLabel` for a dimension such as Region. A target reference and `pointPreview` are optional. |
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

## If the build or layout looks wrong

- **Already present** means the generator found a project file. Use a fresh project or follow the upgrade guide.
- **A pin, file or lockfile differs** means the copy needs investigation. Recheck the trusted archive, refresh the local dependency and run a clean install. Never edit vendor files to silence a check.
- **Controls are unstyled** means the first checks are the public stylesheet import, the top-level frame and the installed package version. Compare with the spare starter.
- **A record or chart is missing** can be intentional. Check masking, scope, filters, input availability and permission before changing presentation.
- **A new UI pattern is needed** calls for an invented example, a shared Meridian change and a Studio test. Keep local data and screenshots in the consumer’s environment.
