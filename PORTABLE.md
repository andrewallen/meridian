# Meridian · Portable design specification

Meridian 2.3.0. Identify the exact source with the package manifest and archive checksum.

The shared `About` component uses `Facts` and theme.css. Pass the application version, pinned Meridian version, environment label, optional numeric contract, optional `project` block (only absolute `https:` URLs become links; omit it to render no external addresses) and a short explanation as children. Use it in a Modal or settings disclosure. Supply build metadata locally. No release server is required.

This specification can be used without the Studio or any personal repository. It is generic guidance for independent applications. Use only where authorised. No rights to redistribute the source are granted by this document.

## State and visibility

Keep temporary choices when switching catalogue groups or hiding figures. Conceal the underlying sample views while retaining their settings. Changing the reporting period starts a fresh view of the new period. Label full-year material and illustrative alternatives explicitly.

Use the same visible series in the plot, legend, missing-value notes, keyboard readout and data table. Show a selectable baseline mark for a recorded zero and a gap for a missing observation.

Count filtered rows against the full period. Offer Clear filters when there are no matches and reserve Reset table for restoring all options. Disable resets at their defaults. Prioritise identifying and numeric columns on narrow screens and signal more columns with an edge fade.

## Alignment and spacing

Let the containing stack set the gap. Use 8px between related controls, 16px between fields and 24px between form groups. Align short labels to a common control column and stack them above controls when space is limited. Keep metric values level when comparisons wrap. Centre record actions against their labels and reserve space for changing actions so nearby values stay put.

## Typography

Use the System font with regular (400), medium (500) and semibold (600) weights. Use the shared size tokens in relative units. At default settings these correspond to 30px titles, 28px primary figures, 22px highlights, 18px sections, 16px body and subheadings, 14px interface text, 13px metadata and 12px compact text. Use medium for control labels and semibold for group titles. Keep chart annotations at least 12px at default scale. Reduce tick density or switch a diagram to a list when labels no longer fit.

## Context and overlays

Reuse `DetailSummary` in a controlled `PopoverPanel`, a centred `Modal` or a workspace inspector. Set a title, provide a close control, and keep a stable trigger for focus restoration. Prefer 480px content-sized dialogues or opt into 640px with `wide`. Leave side resizing out of routine details. Keep the layout of temporary surfaces independent from page grids. At compact sizes, show details directly. Pass only permitted values to every representation and clear stale inspector content on scope changes. Supply `WorkspaceNavigation` with `inspector.onExpand` to show View details beside the sidebar toggle. The workspace closes the inspector and focuses its origin before the callback opens the dialogue.

## Common application navigation

Use a 10px workspace radius beside the open rail and keep toolbar controls level through both transitions. Let the platform provide overscroll feedback in independently scrolling panes. Mark addressable sections with an ID and a programmatic focus target so resizing a dock can retain the reading position. Store scroll positions per destination in the application. Search retains only recent command identifiers in memory and resolves them against the current authorised list.

Wrap the main content in `WorkspaceNavigation` from the core entry, inside `ApplicationFrame`. Use it for new interfaces that need persistent navigation. Existing applications retain their own adoption schedule. The shared component owns responsive sidebar behaviour, global search, contextual help, theme and About controls. The application supplies its identity, primary destinations, sidebar sections and selected item, a unique local preference key, theme state and actions, authorised commands, help content and version details.

The System font uses the native interface family with a sans-serif fallback. Balanced uses a 1088px maximum width. Keep the navigation toggle and Search at opposite ends above the application identity. Supply optional indexContent for the scrolling list, toggleSettings for the footer cog, and render Settings in a wide Modal over the current destination. The left sidebar closes completely. About opens a wide overlay from the left footer. The upper right controls are Privacy (when provided), appearance, Help and the right sidebar toggle. Supply `privacy` to `RecordWorkspace` or `WorkspaceNavigation` with `masked`, `onClick` and an optional action title. The workspace provides the eye icon, tooltip and Shift+M shortcut outside text fields. The application chooses protected values and safe defaults. Include visibility in the record scope to dismiss stale details. Visual masking cannot protect data shipped to the browser. Supply `back` only when a previous destination exists. At 760 pixels and below, the sidebars become modal drawers.

Search matches command labels, groups, aliases and descriptions. Supply only authorised text, including for hidden aliases. The shortcut is Command or Control with K. Press the same modifier with backslash to toggle navigation. Question mark opens help outside editable fields. Escape dismisses the active overlay. Search selections should focus their destination. Use a local filter for table rows.

## Choose a component

For the catalogue import from `@meridian/design-system/core` or the extracted `src/core.ts`. The core and original package entry share implementations. The original entry remains supported, including specialised controls. Keep one stylesheet entry per application.

| Task | Default | Existing alternatives |
|---|---|---|
| Trigger an action | `Button` with primary, secondary, text, icon or destructive emphasis. Give icon buttons an accessible name. | `IconButton` and existing class-based calls remain supported. |
| Collect a value | `FormField` for label, hint and validation. Use `SelectMenu` for a list, `ToggleChoice` for a few visible choices, `BooleanField` for checkbox or switch and `RadioField` for a radio group. | Native `Choice` and `SelectField` stay available. Tabs switch panels. |
| Show facts and messages | `KeyValueList`, `MetricBand`, `Status`, `Notice`, `Feedback` and `CollapsibleSection` | `Facts`, `StatusMarker`, `QuietBanner` and `QuietDisclosure` delegate to shared implementations. |
| Inspect details | `Modal` with optional `side`. Restore focus to the caller. | Use `SideSheet` for its distinct placement and trigger behaviour. |
| Compare records | `DataTable` with columns, label, rows and rowKey. Disable search or sorting with `searchable` or `sortable`. Supply `compare` for a custom order on projected values. | `advanced` enables grouping, paging and column controls. A storageKey opts into local preferences. `AnalyticalTable` is a compatibility wrapper. `Register` retains controlled record filters and selection. |
| Show change over time | `Trend` with a labelled series. Use `fill={false}` for a line, `variant="interactive"` for cursor inspection and `variant="compact"` for an inline summary. | `Sparkline` and `ScrubAreaChart` retain their existing APIs. Keep exact values available for detailed analysis. |

Use `formatNumber` and `formatDate` for display. Defaults use British English and UTC calendar dates. Pass formatting options and locale explicitly when needed. Missing, invalid and non-finite inputs render as an em dash. Preserve zero. Supply display-safe values before searching, sorting, aggregating or persisting a selection.

### Charts in 1.21.0

Use `ChartGroup` with a string heading or a view selector to place the active chart’s data and settings controls alongside its heading. Standalone charts keep their own controls. Keep summaries stable as the pointer moves. Reserve persistent figures for the whole view, such as progress against a target.

Hover a chart mark or navigate with the keyboard to see its label and value. Only one chart is read directly at a time. Charts inside `LinkedViews` can echo that reading. Escape or scrolling dismisses it. Keep keyboard guidance contextual and provide tap guidance on touch devices. Settings retain their chart-specific names in data view. Waterfall, Sankey, Scatter and Target include a Tooltips switch. For a standalone `IntervalBar`, pass `label` to give the start and end percentages context. Keep a visible or accessible equivalent for people using touch or a keyboard.

Use `src/core` and `src/meridian.css` for the catalogue.

| Component | Application inputs and behaviour |
| --- | --- |
| `ComparisonChart` | Omit `arrangement` for existing signed comparisons. For additive series choose `grouped`, `stacked` or `percentage`. Percentages use visible series. Incomplete periods and zero totals have no share. An absolute reference is hidden in percentage mode. Set `reference.combined` for a whole-stack target. It defaults off for grouped bars and on for stacks. |
| `LinkedViews` | Wrap charts and tables that show the same records. Give each record one stable, non-sensitive key: `keys` on `Trend`, `key` on each `ComparisonChart` point and `linkKey` on `DataTable`. Pointing at a record, or reading it by keyboard, marks it in the other views. Pass the open record’s key as `selected` to keep it marked. On touch, the last selected record stays marked with its values after it closes, until the next tap. Concealed charts and tables take no part. Unmatched keys are ignored. Outside `LinkedViews` the key props have no effect on linking. |
| `Chart` | Set `kind` to `history`, `movement`, `flow`, `composition`, `calendar` or `projection` and supply that question’s data and a `label`. Pass `formatVal` for exact amounts and `formatAxis` for shorter ones. Null means missing. `selected` and `onSelect` handle a chosen flow item, so the application can filter other views. Reconcile totals before rendering. While `concealed`, no scale, legend, event or table is drawn. |
| `AllocationBar` | Show one proportional breakdown. This is the existing component previously labelled Stacked bar in Studio. |
| `TargetBar` | Supply a measure, target and optional forecast and labelled bands. Define what meeting the target means in the application. |
| `WaterfallChart` | Reconcile opening and closing amounts with signed steps. Mark provisional steps and subtotals explicitly. Changes use neutral colours unless the application supplies a semantic tone. Waterfall and Sankey accept a readout `unit`. |
| `SankeyDiagram` | Supply named nodes and quantified links. Check conservation at intermediate nodes before rendering. |
| `ScatterPlot` | Supply labelled axes and points. A third measure can size bubbles. Omit missing coordinates from the plot and keep them identifiable in the data. Pass `missingNote` to explain why observations were omitted. |
| `Matrix` | Supply rows, columns and cells for a status or intensity table. Keep zero distinct from missing. |

Operational summaries, evidence assessments and specialist routing maps remain available from the original entry. Keep their decision rules with their consumers. Existing imports require no migration.

## Start a page

Use the core entry for the catalogue and the single Workspace stylesheet for new interfaces.

```ts
import "@meridian/design-system/meridian.css";
import { ApplicationFrame, WorkspaceNavigation, Panel, MetricBand, DataTable } from "@meridian/design-system/core";
```

In an extracted snapshot use `src/meridian.css` and `src/core.ts` with a bundler that resolves local CSS imports. Use the original package root or `src/index.ts` for specialist exports. The single stylesheet already includes the Workspace rules.

1. Supply `useAppearance` settings to `ApplicationFrame`. Workspace is the default. Omit the product variant. Follow [common application navigation](#common-application-navigation) for persistent navigation.
2. Lead with the title and its actions. Include scope and a summary only where useful.
3. Group related information in `Panel` and arrange peers with `WorkspaceGrid`. Leave room for detail when it helps comparisons.

4. Start with open sections. Use a boundary when it clarifies grouping. Prefer `KeyValueList` for facts, `CollapsibleSection` for optional detail and `Notice` for persistent messages. Preserve distinctions between navigation, tabs and filters.
5. Use `DataTable` for simple and advanced tables. Keep `Register` for controlled record workflows. Supply display-safe sort keys. Retain filters and focus after inspection.
6. Choose a chart by the relationship it explains. Use `ChartPanel` for analytical context and a labelled exact-value alternative. Include the unit, period, reference and evidence where available. Do not draw restricted values or imply a trend through missing observations.

Compose only the components needed for the task. The named exports, explicit treatments and [legacy stylesheet paths](#layout-compatibility) remain available to existing integrations.

## Shell

Use a fully collapsible sidebar and contextual inspector with the [shared navigation](#common-application-navigation). Existing Shell consumers can retain the compact icon rail and their earlier preset during migration.

Use the [System typography scale](#typography), aligned numbers and a 4px grid. Lead analytical pages with dated findings. Keep evidence close to the information it supports.

The default Slate palette uses canvas #F4F6F8, paper #FFFFFF, ink #172231, muted #536274 and separator #DDE3EA in light mode. Dark mode uses #101419, #171D24, #EDF2F7, #ADBBCC and #333F4C respectively. Supply a local accent with sufficient contrast in each appearance. Always accompany status colours with labels and shapes. Keep utility actions neutral. Pair clickable record names with one chevron inside the same button. Align it to the right in table cells and inline elsewhere. Keep it visible on touch screens and hidden from assistive technology. Use the accent for focus, primary actions, selected inputs and destination links. Use --series-1 through --series-7 for data and --m-info for informational states.

### Meaning and colour

Use `MeridianTone` for shared severity. Its values are `neutral`, `info`, `ok`, `review`, `critical` and `unknown`. Pass legacy severity through `statusTone` to map `warn` to `review` and `bad` to `critical`. The helper returns neutral for unrecognised strings. Supply an explicit unknown when evidence is insufficient. Use each component’s documented input type. Give diagram categories their own labels and colours, independent of severity. Keep evidence quality and disclosure explicit. A missing observation, a measured zero and a concealed result convey different information.

## Behaviour

Preserve filter, period and selection across inspection. Rank search by identifier, name, terms and then approximate matches. Keep input local. Cmd/Ctrl K opens search. Escape dismisses the top overlay and restores focus. Support keyboard, pointer and touch. Never rely solely on hover. Offer structure equivalent to visual maps and charts. Test reflow at 320px, 200% text enlargement, 400% zoom, contrast, motion and keyboard order. Keep scrolling inside large tables.

## Data and adoption

Consumers own all facts, labels, dates, authorisations and methods. Distinguish negative, zero, missing, masked, provisional and conditional values. Never join a line across missing observations. Explicitly mark unassessed states. Display masking does not control access. Start masked on every load. Classify and filter before rendering any tooltip, history, search, clipboard, print or export. Default unknown fields to concealed. Keep presentations entirely synthetic. Never use a live environment for examples.

The optional source snapshot exports components from src/index.ts. Use the Workspace entry above or retain the import order for an existing preset. Provide a .frame element with data-dark and the --accent property. The consumer supplies the runtime packages and TypeScript versions listed in manifest.json and a local build pipeline. See manifest.json for tested versions and SHA-256 hashes. Verify the archive checksum from its trusted release, then verify files against the manifest before adoption. Keep modifications outside the snapshot. Rebuild and test in the receiving environment. Never require the authoring repository or an outbound request at runtime.

### Content security policy

Studio's single HTML file carries this policy in a `<meta http-equiv="Content-Security-Policy">` element: `default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`. The Studio build computes the `script-src` hash at build time, after inlining. It takes the SHA-256 of the exact text between each inlined `<script>` tag and its closing tag, encoded in base64. Any other script is refused, including injected script elements, inline event handlers and `eval`. `style-src` keeps `'unsafe-inline'` because the page's `<body style>` attribute and a `<style>` element that a Base UI component inserts at runtime both need it.

Meridian ships source, not a policy. The policy belongs to the consuming application's own build. Allow your own scripts by hash: compute the hash in the build step that writes the final HTML, after any inlining or minification, or serve a `Content-Security-Policy` response header from your host. Do not add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`; Meridian needs neither. Expect to allow inline styles unless your tests show no violations without them. Test the exact built file with a `securitypolicyviolation` listener.

## Workspace components added in 1.1

For existing individual imports, load `src/workspace.css` after `compact.css` and before `workspace-layout.css` for the Workspace preset. Use the same frame and theme. Existing 1.0 integrations can retain their stylesheet imports.

| Component | How to use it |
|---|---|
| PageHeader | Supply a title, optional description and actions as children. The title is a first-level heading. |
| MetricBand | Give each metric a unique label and a display-safe value. Null or an unavailable quality displays Unavailable. Zero is retained. Use partial, provisional or verified only when supported by evidence. Keep annotations safe to display independently. |
| DataTable | Use for complete, small read-only collections. Supply a unique row key and uniquely labelled columns. Filtering and sorting operate on the supplied values before formatting. Exclude protected values at source. Numeric columns align right. Missing values sort last. Register retains its paging and row-opening behaviour. |
| ComparisonChart | Supply ordered periods with distinct keys or labels, two signed values per period and a formatter. Null means missing. Use the slider or the table to inspect periods. Optional onSelect enables period actions. Set concealed to hide both series and geometry. Labels and period actions remain available. |
| Feedback | Use loading and empty for status announcements, error for alerts and an optional retry callback. The caller owns the request and recovery. |
| Status | Reuse the existing ok, review, critical and unknown states. Supply explicit text alongside each icon. |

Use `DataTable` with `advanced` and toggle `columnControls` independently to keep search, sort and page size stable while showing or hiding the column tools.

## Record inspection

Size record previews to their content between 320 and 480 pixels, constrained to the viewport. Centre popovers above their trigger, flip below when space is limited and shift inward near screen edges. Drag a floating preview or centred dialogue by its title bar. With focus inside, use Alt + arrow keys to move it and Alt + Home to reset. Double-clicking the title bar also resets placement. Set `Modal.allowBackground` for information and Settings only. Moving these dialogues releases the page for interaction. Recentering restores modal behaviour. Keep confirmation and decision dialogues modal. A dragged preview stays in place during page scrolling. Wheel input over a short preview scrolls the content beneath it. Opening a new overlay starts at its default position. Docked panels stay fixed.

Use `RecordWorkspace` with the usual navigation props and a `scope` key for the current view. It supplies the inspector, dialogue, compact-screen fallback, focus handling and the movement of a record between them. Use `RecordPreview` with a `RecordItem` containing id, title, context, value, details and optional source and status. Use only display-safe values. The component takes an optional label or a button element via `action`. Use the `preview` callback on Timeline, EntityLink or GroupedList items to pass that button through. For a direct menu command call `useRecords().show` from the handler using the controller obtained during render.

`DataTable.onFilteredKeys` reports matching row IDs before paging. Clear the selected record and call the controller’s `close()` when its row leaves the results or disclosure changes. Use `Trend.inspect` to render an explicit action for the current series index. For direct inspection on default or analytical plots, use `Trend.pointPreview` and pass its second argument to `RecordPreview.point`. Click, tap, Enter or Space opens the record at the selected point. Pointer movement and arrow keys only update the readout. Compact screens open the dialogue directly and omit docking.

## Accessible controls and history

Use `BooleanField`, `RadioField`, `ToggleChoice` and `RangeSlider` with explicit labels. Give icon buttons an accessible name and wrap them with `HelpTip`. Use `Actions` for a record menu. Provide `ProportionalBar` with a label, a finite value and a positive maximum to expose progress. Leave the label out for decorative bars beside equivalent data.

`Timeline` takes events in reading order. Each has a date and label. Optional fields are `dateTime` for a machine-readable date, `description`, `status` with a label and tone, and `preview` to wrap the supplied event button in a record preview. Use `open` for a direct action. Omit both for static milestones. See the Studio harbour project at `#timeline`.

## Optional register and inspector controls

Pass display-safe rows to Register. The optional controls object supplies status options, a status predicate, group options, reset defaults and a positive batch size. Provide an empty group value for all groups. Keep filter state in the caller. Sorting and search use the supplied display values, so omit protected sort keys. Without controls, Register uses the original paged layout. In either mode, pass the selected row’s stable ID as `selectedId` to highlight it and expose `aria-selected`. Keep that ID when the inspector closes. Clear stale selection when the disclosure scope changes.

Modal accepts tools and an initialWidth in the 340–600px range for a side inspector. Keep the opener mounted for focus restoration. The consumer owns actions, source access and privacy.

Load compact.css after consumer styles inside a .m-compact ancestor for the compact register and side dialog. Supply the theme tokens and a contrasting accent.

## 1.0 compatibility agreement

The supported integration surface is the named exports of `src/index.ts`, the stylesheets described above, the theme variables below and the behaviours in this document. Keep imports in a local adapter. Internal class names, the Studio's DOM, its fictional model and its routes can change. A minor release may add optional inputs. A breaking change to a supported input, behaviour or token requires a major release and migration notes. Patch releases correct defects. Review every upgrade explicitly.

| Surface | Caller supplies | Meridian provides |
|---|---|---|
| Shell | root and content refs, compact flag, navigation, bar, children and overlays | A sidebar, toolbar and main region. The caller controls history, shortcuts, responsive menu and route focus. |
| Panel and Status | Title, optional tools and action, labelled state | Grouped content and text with an icon. Use ok, review, critical or unknown. Include the state in words. |
| Modal | Title, close callback, optional side, docked, tools, initialWidth and initialFocus | Keyboard-opened modals, side inspectors and docked panels focus Close by default; pointer-opened centred dialogues focus the heading. Use initialFocus="input" for a visible search field. The width control never takes initial focus. Modal Escape closes the top layer. For a docked non-modal inspector the host handles Escape. |
| Register | Stable row IDs, four labels, tableLabel, filter, setFilter, open and optional controls | A named table, local filtering, sorting and keyboard opening. With controls, Show more extends the list. Otherwise use eight-row pages. |
| Trend | Series, range, period callback, tableLabel and optional fixed flag | A named data alternative, reference line, keyboard inspection, signs and gaps. Supply finite values or null, matching labels, a finite base, a positive whole range and a display-safe formatter. |
| rank | Authorised entries with `name`, `tag`, optional `id` and `keywords`, plus a local query | An exact `id` match takes priority over names, aliases, prefixes and approximate matches. The ID comparison trims the query, ignores case and preserves punctuation. The host supplies a labelled search dialog and limits the candidate set. |
| ProtectedField | A permitted value and treatment of show, alias, hide or temporary | Concealment by default. Temporary display ends on blur, visibility change, value change or ten seconds. Remount on record change even when two records share a value. |

TypeScript declarations in the snapshot define the complete shapes, including Row, Filter, Controls, Series, Entity, Edge and Treatment. Contextual actions, Facts, EntityLink, Explorer, Choice and IconButton use caller-provided content and actions. Give icon buttons descriptive names. Use a meaningful, distinct tableLabel for each register and trend. Generic fallback names exist for older callers.

### Foundations

Use `.frame` with `data-dark="true"` for dark mode and a contrast-tested `--accent`. The host resolves system appearance. Pair `--ink` and `--muted` with `--paper`. Use `--base` behind content and `--elev` for floating surfaces, which are lighter than paper in dark mode.

- Use `--line` for separators, `--control-line` for interactive boundaries and `--hover` for neutral pointer feedback.
- Pair `--on-accent` text with both `--accent` and `--primary-hover` fills. Check normal-sized text at 4.5:1 or better in both states and appearances when customising a palette.
- Use the independent `--series-1` through `--series-7` colours to distinguish data series across identities. Give each series a label. Reserve `--ok`, `--amber` and `--red` for status.

The default sizes below apply to fine pointers. Coarse pointers raise `--control` to at least 40px, and in-page icon and labelled actions use a 44px minimum target.

| Density | --pad | --m-spacing | --control |
|---|---:|---:|---:|
| Compact | 12px | 7px | 30px |
| Balanced (default) | 18px | 11px | 36px |
| Comfortable | 24px | 16px | 42px |

Use Compact or Comfortable on the frame for the corresponding density. The optional .m-compact class controls register and dialog presentation independently. Base styles include global element rules. Use a dedicated application document or review the cascade with existing host styles before adoption.

### Consumer acceptance

1. Start with invented examples. Test both themes, masked and permitted disclosure states, keyboard focus, Escape and return to the trigger at compact, desktop and docked widths. Check native zoom and screen readers in the target environment.
2. Treat a missing input as unavailable. Confirm zero, negative, partial, stale and failed examples separately. Keep dates distinct from monetary amounts. Verify rendered text across inline markup, accessible names, sort keys and print output.
3. A formatter cannot conceal chart geometry, record counts or ordering. When those are sensitive, withhold the series or rows before rendering. Supply only authorised examples to the presentation layer.
4. Record version, source revision, archive checksum, dependency lock, build checksum and prior working release. Verify the manifest, build locally with approved dependencies and exercise the exact output. Roll back the snapshot, host adapter and lockfile together if checks fail.

### Migration from 0.4.0-rc.1

Set initialFocus="input" on search dialogs. Remove width-slider focus overrides after testing Close and Escape. Set tableLabel explicitly and retire any consumer DOM observer used solely to name these tables. Test the host's custom tools and any non-modal Escape handlers. Recheck masked sorting and temporary reveal when switching records. The host selects when to adopt this version.

## Presentation ownership and preferences

Compose approved controls from the public entry point. Introduce missing capabilities in the shared package before consuming them. Applications own data, routes, disclosure and callbacks. Pass only approved labels, series and values to chart and diagram components. For documents, filter text before formatDocument and supply a trusted URL policy. Only pass sanitised output to DocumentBody.

Use `useAppearance` with a separate storage key per application and environment. The default settings panel exposes appearance, density, sidebar and motion. Keep supported existing choices on restore. Explicit reset returns the full preference set to its defaults. Wrap the shell with ApplicationFrame to supply colour variables, typeface, density, corners, width and motion. Use `TitleActions` in the workspace toolbar or in custom preview chrome. A separate `ApplicationBar` remains optional. Use a wide centred Modal for Settings, as shown in Studio. Bind the preferred inspector width to newly opened inspectors. An unavailable storage provider leaves the controls usable for this session. Stored legacy `style` values are ignored. Never persist disclosure state with appearance.

The document-wide layout presets have global selectors. Use one preset per document. Use `IntervalBar standalone` to include the track and scale for a single interval. The package also supplies ProgressRing, ProportionalBar, IntervalBar, ScrubAreaChart, AllocationBar, FlowDiagram and RelationshipDiagram. Supply adjacent accessible values for decorative percentages and explicit actions for selectable diagrams.

### Layout compatibility

Keep existing Portfolio integrations on their own stylesheet list until the host has tested migration to Workspace. The following table records the separate imports for compatibility.

Use the default Workspace frame for new consumers. Set `layout="portfolio"` explicitly for the compatibility layout. Set the palette with `useAppearance` and supply the application mark through `ApplicationBar icon` or the sidebar identity. Names no longer select a mark or layout.

| Surface | Workspace | Portfolio |
| --- | --- | --- |
| Frame and document | `layout="workspace"` with `workspace-base.css` → `theme.css` → `compact.css` → `workspace.css` → `workspace-layout.css` | `layout="portfolio"` with `base.css` → `theme.css` → `data.css` → `compact.css` → `portfolio-layout.css` |
| Shared exports | `Facts`, `EntityLink`, both `Register` modes, `Trend` and header actions using `goto` | Same styling from `theme.css` |
| Page layout | Sticky toolbar and responsive sidebar with icon rail or overlay | Portfolio page and paired panels |

A trend supplies its own container anywhere on the page. Facts work outside About and evidence panels. Give each register a distinct `tableLabel` to name its table and scroll region. The standalone archive test exercises the default title bar with a custom icon.

### Composing the Workspace shell

- Pass `WorkspaceSidebar` as the navigation of `Shell`. Supply a label, sections with optional titles and items, the current item ID, and `onNavigate`. Follow the three-tier left-rail hierarchy: omit `title` on the first section for a standalone top-level **Home** item (`.nav-btn + .nav-section` preserves spacing if followed by a static heading), set `collapsible: true` on the primary analytical section (such as **Perspectives**, defaulting to expanded via `defaultExpanded: true` or controlled via `expanded` and `onExpandedChange`) to render a hairline-separated chevron disclosure row matching the directory below, and pass `directoryToggle` with `expanded`, `onChange`, `afterSection: 2` (default `1`), `showLabel` / `hideLabel` (such as `"Registers"`) and `disclosure: true` to fold detailed registers and System sections below it (defaulting to collapsed). In the 58px compact icon rail, collapsible section headers hide while their items stay reachable, and `directoryToggle` collapses to a `LayoutGrid` icon button. Each item needs a unique ID, label and icon. Optional fields include `dataView`, title, description, count and `countTone` (ok, warn, bad or empty). Use the same compact flag on both components. Pass the visible parent as current while a selected child is hidden. The footer slot accepts `WorkspaceSidebarFooter` with an optional status action, metadata and actions.
- To show an identity above search, pass `identity={{ name: "Survey", subtitle: "Fictional example", onClick: openOverview, title: "Survey — Overview" }}` to `WorkspaceSidebar`. Only `name` is required. Omit `onClick` for a static header. The optional `mark` node defaults to `<BrandMark />`. The default mark is the Meridian globe. Supply a custom mark explicitly. `BrandMark` accepts a custom `className` (default `mark`). The 32px mark becomes a 30px icon in the rail. Interactive marks retain the name for assistive technology and use `title` or the name for the tooltip.
- Both `WorkspaceSidebar` and `WorkspaceToolbar` accept optional `search?: SearchTriggerProps`. Pass one trigger with `label`, `shortcut`, `title`, `aria-keyshortcuts` and `onClick` to the sidebar on desktop. It appears above the first section in the 244px sidebar and as a labelled icon with a tooltip in the 58px rail. At 820px and below, pass it to the toolbar so search stays available with navigation closed. Toolbar-only placement remains supported.
- Pass `WorkspaceToolbar` as the bar. Supply `compact`, `onToggle` and breadcrumbs, with an optional toggle ref and extra tools. The toolbar aligns the links, separators and current page in `BreadcrumbTrail`. Its optional `actions?: ReactNode` follows search and extra tools. For one sticky row, pass `actions={<TitleActions name="Survey" settings={appearance} privacy={privacy} configure={openSettings} about={openAbout} />}`. Settings and About become icons at 720px and privacy at 520px. The open eye on amber indicates revealed details.
- `ApplicationBar` shows the icon and name by default. Supply `description?: string` for a subtitle. When the sidebar carries the identity, set `showIdentity={false}` to leave only the right-aligned actions. The required `name` still labels the controls region and About button.
- Pass `privacy?: PrivacyToggleProps` to `ApplicationBar` or `TitleActions` to place the privacy control before the theme switch. For a standalone privacy toggle without `TitleActions`, pass `privacy` directly to `WorkspaceToolbar`. Set `privacy.disabledLabel` to display a disabled state such as “Restricted” and disable the corresponding shortcut in the host. `SearchTrigger` and `PrivacyToggle` also work independently. Bind the shortcuts in the host and pass matching `aria-keyshortcuts` and visible hints. The host controls masking, safe display values, focus return and the narrow navigation overlay.
- Put `WorkspaceMain` inside `Shell` and supply an ID and `tabIndex={-1}` for a focus target. Use `WorkspaceGrid` for a two-column layout with default, equal or overview-pair sizing. Use `columns={4}` for a responsive tile grid. Group content with `DetailPanel` and supply optional header actions.
- Inside a side `Modal`, place `KeyValueList` and `SourceReference` in `InspectorBody`. Rows accept key/value pairs or objects with key, value and an optional stable ID. The source label defaults to “Source file”. Only pass authorised text, including for filenames and labels.

If consuming `packages/design-system` directly from a source checkout rather than a pre-packaged `Meridian-Source-*.tar.gz` release archive, compile `src/foundation.css` first (`npm run styles -w @meridian/design-system`, or `tailwindcss -i src/tailwind.css -o src/foundation.css --minify` inside `packages/design-system`).

### Composing a page

Combine components freely within the Workspace shell. Layout variants control column proportions and reading width. Supply display-safe content to every slot, including metadata and summaries.

| Pattern | Inputs and behaviour |
| --- | --- |
| `WorkspaceComposition` | Pass `main` and an optional `aside`. Choose `variant="single"` (default), `lead-aside` for a primary task and supporting list, `analysis` for a wider chart with facts, `reading` for a 66ch narrative and evidence margin, or `comparison` for equal columns. Columns stack in narrow containers, main first. |
| `Panel` and `DetailPanel` | Set `treatment` to `contained` (default, bordered), `ruled` (top divider), `open` (continuous surface) or `inset` (tinted context). Keep the existing `title`, `tools` and `action` on Panel or `title`, `sub` and `actions` on DetailPanel. |
| `EditorialLead` | Put a finding in `title`. Optional `kicker` and `deck` give the context and short explanation. Use `meta`, `actions` and children for supporting content. Set `rule` for a leading divider. |
| `EvidenceMargin` | Give the note an optional `title`. Supply scope, caveats, an EvidencePanel or permitted source actions as children. |
| `GroupedList` and `GroupedListItem` | Supply a list `label`, optional `count` and either `items` or GroupedListItem children. Give each item a `title`, stable `id` for array entries, and optional `leading`, `subtitle` and `trailing` content. Providing `onSelect` makes the title and subtitle a button. Keep other actions outside that button. |
| `InspectorHeader` | Supply a `title` and optionally `kind`, visible `id`, `status`, `value`, `meta` and `actions`. The ID appears in the heading area, so pass only an approved identifier. |

## Information and interaction contract · 1.4

| Question | Start with | Required behaviour |
|---|---|---|
| What is the position? | MetricBand and Change | Include scope, date and unit. Separate direction from whether the change is favourable. |
| What deserves attention? | Insight and EvidencePanel | State the finding, then an optional implication. Mark uncertainty and provide an authorised evidence route. |
| Are we within bounds? | Objective | Specify target or limit. Show actual values beyond bounds and distinguish missing observations from zero. |
| What changed when? | Timeline or Trend inside ChartPanel | Choose dated events or an ordered series. Declare unit, period, source, method and comparison basis. Leave gaps. |
| How do values compare? | ComparisonChart in ChartPanel | Preserve signs and a shared baseline. Provide exact values through an accessible list or table. |
| What is connected? | Facts, RelationshipDiagram or FlowDiagram | Provide a navigable list alongside geometry. Separate evidence of a link from inference. |
| Which records matter? | Register, Table or DataTable | Use a contextual inspector. Preserve search, filters and selection on dismissal. |
| How do subsets differ? | AnalyticalTable | Supply stable unique row keys and static unique column labels. Declare only additive measures as summable. Never total incomplete groups as complete. |
| What failed? | Feedback and Status | Explicitly differentiate loading, unavailable, empty, restricted, partial and failed responses. |

### Measures, charts and tables

- `MetricBand` accepts `treatment="contained"` (default) or `"ruled"`. Each item can set `role` to `primary` or `supporting`. Supply a formatted `change.value` with optional `direction` (up, down, flat), `desirability` (favorable, adverse, neutral) and `basis` such as “Since November”. A structured change takes precedence over `delta`. Null, blank, non-finite and explicitly unavailable values suppress the sparkline and change. Set `allowDeltaWhenUnavailable` only for an independently supported and permitted comparison.
- Pass an ordered array of numbers or nulls as an item’s `sparkline`, or use `Sparkline` with `values`, an accessible `label` and optional `reference`, `width` and `height` (default 96 × 28). Nulls create gaps. The accessible description includes the observations and reference. Omit the series when disclosure forbids them.
- `ChartPanel` takes `period`, `unit`, `evidence`, chart children and optional `comparison`. Put a supported finding in `takeaway`, the population in `scope` and reading guidance in `caption`. It accepts the same `treatment` values as Panel. Set `disclosure` to `Masked` or `Restricted` to replace the whole panel, including narrative and evidence, with a disclosure message. The default is `Visible`.
- `Trend variant="analytical"` labels the value axis, reference and last observed point. It defaults to straight segments. The default variant uses a monotone curve. Set `interpolation="linear"` or `"monotone"` explicitly to override either choice. Neither joins missing observations. With `concealed`, the plot and missing-period notice disappear and the table masks values, missing cells and references alike. Period labels remain visible. Review surrounding summaries separately.
- `Objective` accepts a zero `target`, including with `limit`. It reports the actual and comparison status without drawing a progress bar against zero.
- On an `AnalyticalTable` column with `sum: true`, supply `aggregateFormat(total)` for a group-specific display such as a count with units. Complete totals otherwise use the column formatter or the raw number. A missing or non-finite input makes the total incomplete. Under **Columns & grouping**, select **Column width** and use **Narrower**, **Wider** or **Reset width**. Buttons and Left/Right on the focused divider adjust by 10px within 100–520px. Dragging the divider also works.

### Evidence and disclosure

`EvidencePanel` keeps disputed verification, stale evidence, partial, incomplete or missing coverage and the presence of limitations visible when collapsed. Supply `limitation` as text or `limitations` as text or a list. Restricted access replaces the details with a notice.

Evidence records basis, verification, coverage, freshness, observation date when known, source, method, access, optional limitations and permitted actions. Record unknowns honestly. Always state significant assumptions. Source availability does not imply verification. Consumers classify before projecting data. Omit restricted values from labels, actions, derived geometry, sort keys, filters and exports. Use the masked or restricted panel state when a panel cannot be disclosed. Recreate an analytical table on changes of disclosure scope or schema. Give it a unique versioned storage key. Persist only column widths, visibility and the pin. Never encode records or queries in preferences.

Use semantic CSS tokens and Lucide icons. Add a missing capability to the shared source with synthetic examples, keyboard and responsive tests and an independent offline build. Adopt a dependency only after comparing the same task, checking licensing, measuring file size and testing failure and privacy states. No registry, shared service or runtime request is required.

## Foundation · 1.6

Import the named API from src/index.ts. The release archive includes the compiled foundation.css imported by that entry point, so no network or Tailwind compiler is needed at runtime. Load the shared styles in the order described above. Keep LICENSE.shadcn and the applicable package notices with derived builds. The host installs the listed dependencies locally and supplies its own reviewed lockfile.

The sole baseline is shadcn/ui Base Nova (`base-nova`) with Lucide. There is no runtime style switch. The portable archive includes `src/ui/provenance.json`, which identifies stock templates, exact local adaptations and the local helper. Update engines through package dependencies and the lockfile. Audit templates locally against Base Nova and record changes separately.

For a new capability, first reuse a public Meridian pattern. Next try a thin Meridian wrapper around an unmodified `base-nova` component in `src/ui`, then configure or extend an existing engine. Use custom interaction or SVG code only with a rationale in `src/foundation.tsx`. Prefer mapped Tailwind tokens and keep hand-authored `[data-slot=…]` overrides within the limits in Meridian’s `tools/boundaries.mjs`.

Meridian adjusts layout, minimum sizes and radii for shared information patterns. The components.json file describes source intake. The local ui directory is private implementation. Tailwind 4 builds utilities only for that directory, with no preflight. Theme tokens map the shared surfaces, accent, border and status colours. Meridian owns --m-spacing for density and Tailwind owns --spacing for utility sizing. The compatibility layer preserves native React props and refs.

Base UI supplies behaviour for buttons, tabs, input, progress and binary controls. CommandSearch uses a Base UI input and an owned accessible listbox over pre-ranked authorised results. Pass stable unique command IDs. TanStack powers analytical registers. Apache ECharts draws every plotted chart. Pass concealed to Trend or ComparisonChart when values cannot be shown. Omit restricted records before constructing any model. Native dialogs retain focus and non-modal docking support for inspectors. The component inventory describes shared capabilities, not an audit of data authorisation.

### RelationshipWheel

Use equal sectors for peer topics where data volume must not set importance. Supply short public labels, selected and related IDs and an accessible selection handler. Pair with a labelled select or buttons. Muted topics remain interactive. Edges indicate possible navigation, never causal certainty. Use RelationshipDiagram for a labelled dependency and FlowDiagram for directional flows.

### Expanded Base Nova surfaces

Meridian exports thin, theme-local portal-aware wrappers over Base Nova primitives from `src/surfaces.tsx`: `Notice`, `ToastBanner`, `ToastRegion`, `HelpTip`, `Shortcut`, `BreadcrumbTrail`, `ActionMenu`, `CollapsibleSection`, `AccordionList`, `PopoverPanel`, `HoverDetail`, `SelectMenu`, `ToggleChoice`, `RangeSlider`, `SearchInput`, `PageNav`, `SideSheet`, `Divider`, `FieldLabel`, `ScrollBox`, and `ButtonBar`. Wrap applications in `ApplicationFrame` (and use `Modal` for native top-layer inspectors) so portals inherit theme tokens and remain interactive inside top-layer dialogs. `SelectMenu` displays approved option labels. Options may include a decorative `swatch` (`accent`, `ok`, `review` or `critical`) alongside a descriptive label. `ScrollBox` needs a bounded height, such as `m-scroll-preview`. `SearchInput` accepts an `id` for an external label and restores focus after clearing. Use `m-filter-row` with `controls` for a wrapping workspace filter strip, `m-attention-item` for divided findings and `m-directory-group` for labelled action groups. `ActionMenu` restores focus to its persistent trigger before opening overlays.

### Workspace integration in 2.0.0

Use `main.m-workspace-main` for a scrolling, centred content column with the same measure as Studio. Import `src/meridian.css` (or load `workspace-base.css`, `theme.css`, `compact.css`, `workspace.css`, `workspace-layout.css`, `flow.css` and `standard.css` in that order). WorkspaceNavigation and RecordWorkspace accept an optional `back={{ label, onClick }}` destination and a `utilityActions` slot. Pass the destination name as the label and manage history in the consumer. Settings precedes About in the footer and both move inside mobile navigation. Long centred overlays scroll within the viewport and keep the title and Close action visible. Supply `onSearch` for a consumer-owned command palette, `sidebarShortcutB` to support the additional modifier+B shortcut, and an About render function to receive the close handler. A descendant can call `useWorkspaceHelp()` from the core entry to share the header guide. Keep the guide content and disclosure policy in the application.
