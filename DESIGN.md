# Meridian design contract

Meridian 4.3 uses one application shell and a small set of page compositions. Start with the decision the reader has to make. Show the period, unit, coverage and uncertainty needed to make it. Give each important conclusion a route to its supporting evidence. The [portable guide](PORTABLE.md) supplies the starting project. The [review guide](REVIEW.md) turns this contract into checks in Studio and in an independent build.

## Ownership

Meridian owns typography, colour, spacing, controls, chart renderers, layout, responsiveness and interaction. An application supplies its identity, terminology, authorised data, stable keys, measures, format choices, decisions, routes and actions. Add missing reusable presentation in Meridian first, with a fictional example in Studio. One application importing the public stylesheet should get the same treatment as Studio without a local stylesheet, element selector, custom wrapper or private import.

Use one ApplicationFrame, one RecordWorkspace, one active WorkspacePage and the shared WorkspaceSettings. Keep the page title unique. Use the optional scope for provenance or a time range, context for a short selector or state, and actions for the primary task and any essential alternatives. Omit regions that add no evidence. A dashboard is useful when there are multiple decisions. Start directly at the register when most visits begin with a record.

## Visual language

The left navigation stays dark in both themes. The page is the primary reading surface. Base separates a quiet region, raised identifies a floating layer, and rules divide dense groups. Use shadows only on floating layers. Default to the system font, System theme, Slate base, Indigo accent, Balanced density, Adaptive width and inspector, Expanded navigation, style-default corners and system motion. The display automatically adapts when there is less space. Explicit reader preferences take precedence where they fit.

| Role | Default light | Default dark | Use |
| --- | --- | --- | --- |
| Navigation | `#0D1B32` | `#091322` | Orientation, active destination and ancestry |
| Paper | `#FFFFFF` | `#171D24` | Working page and open sections |
| Base | `#F4F6F8` | `#101419` | Secondary regions |
| Ink | `#172231` | `#EDF2F7` | Headings, body and values |
| Muted | `#536274` | `#ADBBCC` | Context, units and provenance |
| Rule | `#DDE3EA` | `#333F4C` | Quiet separators |
| Control edge | `#778497` | `#75889E` | Field boundaries |
| Indigo | `#3654B5` | `#91AAFF` | Primary action, focus, active tab and links |

Treat these as reference values. Components resolve semantic tokens at runtime. Accent changes leave data series and status colours independent. Pair status words with icons. Prefer a quiet check for routine recorded rows and stronger colour for review or critical states. Give the selected record a tinted background and leading bar, an active tab an underline, and a selected segment a check. Reserve its space so that adjacent choices stay put. Hover stays weaker than selection and keyboard focus remains visible on both.

## Typography and density

Use relative type sizes and tabular numerals. Limit continuous prose to about 65 characters per line. These are nominal sizes in CSS pixels at normal text scaling. Long names and labels wrap. Density changes space while text stays readable.

| Role | Size / line | Weight |
| --- | --- | --- |
| Page title | 28 / 36 | 600 |
| Primary measure | 26 / 32 | 600 |
| Compact measure, record value or settings title | 22 / 28 | 600 |
| Section or inspector heading | 18 / 24 | 600 |
| Subheading and body | 16 / 24 | 600 and 400 |
| Controls and tables | 14 / 20 | 400 for values, 500 for actions, 600 for headers |
| Context | 13 / 18 | 400 or 500 |
| Short annotations and badges | 12 / 16 | 400 or 500 |

| Minimum or interval | Compact | Balanced | Comfortable |
| --- | ---: | ---: | ---: |
| Control | 30 | 36 | 42 |
| Navigation item | 32 | 36 | 42 |
| Single-line register row | 32 | 40 | 48 |
| Related controls | 6 | 8 | 12 |
| Fields | 12 | 16 | 20 |
| Groups | 16 | 20 | 24 |
| Sections | 20 | 24 | 32 |
| Desktop page inset | 16 | 24 | 32 |

The containing surface owns each gap. Do not stack a heading margin, wrapper padding and grid gap for one boundary. Reduce page padding when width is scarce. Allow taller rows for content, zoom and touch. Coarse-pointer action targets aim for at least 44px. Use a visible focus outline, fine rules, modest corners and legible field edges. Keep control labels visible, errors adjacent and required text available at enlarged text sizes.

## Page compositions

| Task | Begin with | Add only when useful |
| --- | --- | --- |
| Overview | One heading, a short assessment and a ruled MetricBand | Exception list, supporting comparison and a clear route to the work |
| Register | Wide WorkspacePage, period, ProgressSummary and DataTable | Domain filters, priority fields, pagination and explicit advanced controls |
| Analysis | Question, scope, unit, named ChartGroup and exact values | Comparison, filter, reference mark or linked record |
| Record | Title, status, source, KeyValueList and next action | Timeline, evidence links and an editable handover |
| Document | Identity, version and a readable column | DocumentReader for linked sections, contents, search and details. DiffView for named revisions |
| Form | Labelled fields grouped by task | FormGroup and FormActions for a draft, validation and recovery |
| Settings | Shared appearance and navigation controls | Live preview, optional idle policy and separately owned domain preferences |

Start with a vertical stack. WorkspaceGrid places peers beside one another when they fit. Choose a lead layout for unequal importance. Preserve reading order when stacked. Use an open Panel for a normal section, ruled for an adjoining group, contained for a distinct bounded task and inset for subordinate detail. MetricBand defaults to a ruled strip. Keep identities, units and status close to their values. Reserve the wide page treatment for registers and broad comparisons. Avoid decorative card grids and repeated captions.

### Small screens and decision order

Use the available reading width, independently of device name. Lead with the question, current evidence and action. Keep supporting comparisons and secondary controls later in reading order. At 390 × 664, the first urgent task in Studio must fit with its scope, values and primary action at default size. Allow vertical scrolling at large text sizes. Wrapping occurs between label and value before splitting an ordinary word. On coarse pointers give discrete choices and menu rows at least 44 CSS pixels of height and standalone icon controls equivalent width. Inline links preserve prose line spacing. Editable text starts at 16 CSS pixels on touch screens. Respect system zoom.

Use DecisionList for a short ordered set of tasks that share a single selection. Evidence belongs directly after its trigger. A filtered register stays a register, even at one result. For analysis, lead with the selected result and show how the source values and a conditional alternative compare. Put the wider context beside it when there is room. Keep a shared key as readers move between exact figures and charts.

For a directed dependency, lead with the consequence and the basis of the count. A narrow view groups upstream and downstream connections around the selected node. The host filters authorised links and calculates the effect of repeated routes. For business documents name the revisions and label added and removed wording explicitly, with linked evidence beside its passage. Use technical patches for source material.

## Common navigation

Derive sidebar branches, pinned shortcuts, breadcrumbs and search from stable destination IDs. Distinguish destinations from in-page anchors. Use a single active destination, preserve its visible ancestry and give aliases the same target. Keep Settings and About in the sidebar footer. Place disclosure, appearance, help and inspector actions in the top bar. Name every icon action and provide discoverable keyboard equivalents.

On desktop, start with a 240px labelled sidebar. Collapse to a 60px rail with labelled flyouts. At 760px or below use an overlaid drawer. The shell can borrow space temporarily as the workspace narrows or inspection opens. Keep the reader’s width preference on widening. Only persist deliberate choices. Use a docked inspector when at least 960px is available, with a constrained width that leaves a working page. At narrower sizes use focused or inline detail. A change of density or screen width must keep the task reachable.

Preserve scroll per destination. Re-selecting the current page returns to its top. An explicit anchor takes priority over a remembered position. Use Back to return to the previous authorised result, with its query, filters, sort, page, selection, scroll and opener. Use Escape to dismiss the top layer and restore focus. Help can temporarily replace inspection. Return to inspection only if the selection is still valid. Keep recent destinations in the session. Never persist a private search, revealed value or record history.

### Pins and inspection

Keep identity, area choice, search and pinned destinations above the scrolling directory. Keep Resume, Sections and On this page in the directory. Revealing the current page must leave the pins and footer in place. Expanding a different branch leaves that branch in view. On a rail keep a labelled star above the scroll region. An empty list takes no space.

Show up to three shortcuts in user order. Protect enough room to explore the tree on short screens with one labelled shortcut and **All pins**. Show complete names in the full list. Use a filled star for a pinned target and an additional dot for pinned descendants. A page with several targets offers individual actions. Mark the owning page once, then mark an exact shortcut and the selected task separately. Menus resolve their own surface, ink, hover and focus colours even inside dark navigation.

Highlight a page once. Prefer its visible directory row, then its visible pin, then the closed group. Opening a pin preserves the group state. Use one vertical guide per level and a continuous fill behind the current row, including its controls. Keep exact record and saved-view indicators distinct. Omit the application name from generated paths unless it is the only available label. Keep the keyboard focus outline distinct. Separate saved destinations from the directory with a rule and spacing. Retain accessible group names and show actions instead of redundant headings. Offer Edit pins on the first editable shortcut and ordering from the second. For immediate reordering only, pass `directPinOrder` with `onReorderPins`. Keep grips available on touch screens and commit on drop. Space picks up a shortcut, arrows move it, Space drops it and Escape cancels before drop.

Keep navigation, the star and the drag handle separate. Desktop dragging commits on drop and offers Undo. Edit defers the order until Done and supplies independent move buttons. Provide a focusable grip, a visible insertion line, position announcements and bounded scrolling. Escape cancels a lift before it cancels an edit. Invalidate pending edits and Undo when the permitted set, account or disclosure changes. Keep only approved IDs in host storage.

On a dock, expose a named vertical separator on the inside edge. Drag left to widen. Use 10px increments between 340 and 600px, reserving at least 600px for the page. The separator, slider and readout share one value. Escape cancels a drag. Double-click and Reset restore the configured width, with 360px as the adaptive default. A temporary clamp must leave that choice intact. A phone sheet has no divider. Preserve the selection, reading anchor and focus on return, including the end of long Help.

### Areas, visits and local contents

Use the area switcher only for genuinely different contexts such as Catalogue and Northbank Festival. A saved shortcut aliases a permitted destination and names its parent. Resume represents recent visits in this session. Groups expand. A sidebar with a short directory can use `sectionHeading: false` to keep only individual disclosures. Leaves navigate directly. A selected record has an owning page, even when opened through a link in another area. On a narrow screen make the full path and the current section available from Current location. Keep focus visible and restore it to the invoking control after Escape.

Use an arrow for Back in the top row, naming the previous visit in its accessible label and tooltip. Use Back for the previous visit, a breadcrumb for an ancestor and contents for a local section. Keep the host router in charge. Only an explicit navigation should create a visit. Distinguish separate records on the same page. Direct entry needs a safe parent. Restore permitted filters, selection, reading position and focus after browser navigation or a change of area. Revalidate before restoring. A temporary drawer or inspector must leave saved preferences intact.

Give long Help sections their natural height. Keep Close reachable over a single scrolling body. Replace the current inspector temporarily and restore only a still-authorised selection. Test enlarged text in portrait and short landscape.

For changing pages, update the contents when the active reading surface changes. Current location, desktop contents and contextual Help share the same active section. Remove stale entries immediately on a scope or access change. Put section-specific meaning and actions before implementation guidance. Keep technical notes optional.

## Registers and record inspection

Keep the period summary separate from the matching count. A known total allows a labelled proportion. Withhold a misleading overall total when coverage is incomplete. Identify each record with a stable domain key. Mark one field as the identifier, keep decision fields primary and give remaining fields an explicit priority. At split width move secondary evidence into local disclosure. On a phone use a labelled task list, filters and sort control. A comparison that genuinely needs columns can scroll inside the table. Keep exact values and displaced fields reachable.

Selecting a name previews the summary. A focused dialogue holds more evidence. A docked inspector supports repeated comparison. A named action can open the full record or its document directly. Use brief hints only for supplementary information. Return focus to the persistent opener, including a replacement row after reflow. Invalidate excluded selections after filtering. Close stale detail on a change of period, route scope, permission or concealment. Give every protected reveal a stable record identity.

For longer documents, keep the document title, revision, ordered headings and source relationships clear. Provide contents, search and a separate details view. Use a drawer when a side column would squeeze the text. Preserve the selected subsection, search, focus and reading position on return. Resolve permitted links explicitly. Preserve the host router when following an internal anchor. Print only the authorised document and its context.

## Actions and settings

Use a single primary action for the next task in a group. Use secondary for a distinct supporting action, text for contextual actions, destructive for consequential removal and icon only for a familiar command with an accessible name. A read-only section may need no action. Place table options by search, chart actions by the chart title, recovery at the failure and editing controls with the affected fields.

Immediate settings take effect visibly and reset only their named scope. The application owns the idle policy, any domain settings, validation, unsaved changes and persistence. In a draft form, Restore defaults edits the draft. Discard changes restores saved values. Save commits a valid draft. Disable unavailable actions, show the reason for a validation failure and preserve edits through a failed save. Give the reader a way to retry. Explain session-only examples as such.

## State and visibility

Show a single record without empty paging. Separate an empty period from a filtered result with no matches. Offer Clear filters for the latter and Reset table for all table options. Distinguish unavailable, loading, failed, partial, stale, concealed and access-denied states. A measured zero is a value. A missing reading has no magnitude. Keep negative values signed. Show the date of stale evidence and an appropriate recovery or next action. Retain valid choices when moving between destinations.

Filter and authorise the input before rendering. Concealment protects the current view. It cannot secure data already present in an HTML file. Avoid sensitive data in static bundles, hidden DOM, accessibility names, chart geometry, URLs, search indexes, storage, clipboard, print and downloads. Drop private rows, queries and links when disclosure changes. Mask immediately, even during temporary reveal or an animation. An application decides what is permitted in each environment. See [disclosure guidance](PORTABLE.md#state-visibility-and-disclosure).

## Movement and return

Respect system and application reduced motion. Move live surfaces and preserve text size. Keyboard expansion is immediate. Where motion is enabled, selection moves over 180ms, panels settle over 220ms and popups over 150ms. Disclosures follow their measured height. A pointer-opened record may expand from its trigger and fold back to it. Yield to direct input. Never animate a snapshot of private data. Access changes and commands always take priority. Show edge fades only where more content exists.

## Evidence and comparison

Surface uncertainty before dependent findings. Name the unit, scope, date, source and relevant comparator. Use a Timeline for events and a Trend for ordered measurements. Default to a linear, unfilled analytical trend. Give retained area or curved treatments a purpose. Adding point inspection must leave the encoding unchanged. Keep the same authorised observations in the marks, scale, keyboard readings, legend, gaps, table and detail. A recorded zero has a selectable baseline mark. A missing point breaks the line. Label forecasts and uncertainty explicitly.

### Choosing a comparison

Use grouped bars for two comparable measures. Stack additive parts. Show percentages only for a known positive whole. An allocation shows composition, a target bar distinguishes plan from actual and forecast, and a waterfall reconciles movements and subtotals. Disclose an axis break. A Sankey represents measured transfers. A relationship diagram shows connections without quantities. A scatter plot compares labelled measures. A matrix compares categories on two dimensions. Accompany colour with values or status words.

Use a treemap to explore nested parts. Use a calendar for daily amounts and distinguish days without records. Give a projection a range, assumptions and an explicit transition from observed values. Separate the direction of change from its desirability. In reports distinguish findings, interpretation, method and evidence.

Group data and settings actions with the chart heading. Show one transient reading at a time. Echo the same record across linked views by key. Clear the echo when its source is dismissed or no longer valid. Preserve pinned information until explicitly dismissed or invalidated. Display exact readings on keyboard focus and make the underlying data available without hovering. Keep the heading stable during exploration.

Use the public chart patterns first. For a new analytical need, consult `analyticalInteractions` and `echartsCatalog`. Use native Apache ECharts series and public APIs. Retain HTML targets where they provide focus, larger hit areas or record inspection. Custom series, private engine internals and hand-drawn data overlays do not belong in applications.

## Production foundation

Studio is the only interactive reference. Its catalogue and integrated Northbank Festival application use fictional inputs. The portable source excludes gallery CSS and Studio. Generated Notebook projects belong to their consumer. No shared running service or automatic update is required. A separate adoption decision, verified snapshot, comparison and rollback route belong to each deployment.

Base Nova (`base-nova`) is the production foundation. Preserve provenance in `src/ui/provenance.json`. Reuse a Meridian pattern, then consider a thin wrapper around a stock component or configuration of an existing engine. Reserve custom interaction or SVG code for requirements with a rationale in `src/foundation.tsx`. Keep engine updates separate from template refreshes. See [foundation evaluation](EVALUATION.md).

Review the [public inventory](COVERAGE.md), [Studio walkthrough](REVIEW.md) and [upgrade guide](MIGRATION.md). Test the actual files with the intended consumer data policy. The standalone Studio budget is 2.5 MiB, with no external runtime requests. Review disclosure, accessibility, calculations and fitness for the user’s task separately from build integrity.
