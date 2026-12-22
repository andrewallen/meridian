# Meridian design contract

Use the version and checksum of the matching [portable snapshot](PORTABLE.md).

Meridian has one visual language. Choose the information, its order, the representation and the action. Let components handle spacing, hierarchy, responsive layout and interaction. Studio pairs a searchable component catalogue with one fictional coastal survey at Moonlight Pier.

## State and visibility

Keep temporary choices when switching catalogue groups or hiding figures. Conceal the underlying sample views while retaining their settings. Changing the reporting period starts a fresh view of the new period. Label full-year material and illustrative alternatives explicitly.

Use the same visible series in the plot, legend, missing-value notes, keyboard readout and data table. Show a selectable baseline mark for a recorded zero and a gap for a missing observation.

Count filtered rows against the full period. Offer Clear filters when there are no matches and reserve Reset table for restoring all options. Disable resets at their defaults. Prioritise identifying and numeric columns on narrow screens and signal more columns with an edge fade.

## Alignment and spacing

Let the containing stack set the gap. Use 8px between related controls, 16px between fields and 24px between form groups. Align short labels to a common control column and stack them above controls when space is limited. Keep metric values level when comparisons wrap. Centre record actions against their labels and reserve space for changing actions so nearby values stay put.

## Colour and interaction

Keep navigation, utility actions and disclosures neutral. Use shading and weight for selected items, a raised surface and check for segmented choices and a thin accent underline for active tabs. Use the accent for primary actions, input selections, keyboard focus and underlined destination links. Record names and Timeline events use neutral text with a muted 14px chevron. Align it to the right within table columns with at least 5px clearance. Elsewhere keep it 5px after the label. Both share a single target. The chevron darkens on hover or keyboard focus. Keep existing cues for rows, chart marks and icon actions.

Pair status words with icons. Use a quiet check for routine recorded rows and stronger colour for meaningful outcomes and exceptions. Use the theme’s seven series tokens for data. A change of interface accent leaves series and status colours stable. Pair comparison bars with labels, consistent order and different end shapes.

## Action placement

Place page actions beside the page title, chart actions above the plot and table filters alongside search and configuration. A single table reset clears the filters and restores the table defaults. Keep options reachable when features are disabled.

Keep record actions in the record heading, value actions beside the value and recovery actions beside the error. Group related form fields under short headings. Place reset on the left and discard and save together on the right, with save status nearby. Wrap related actions together on small screens and give icon buttons accessible names and tooltips.

## Spacing and surfaces

Use headings and 32px between sections, reducing to 24px on narrow layouts. Allow 24px between groups, 12–16px within a group and 8px between a chart and its legend. Avoid stacking these gaps with decorative rules. Keep both docked rails on the same secondary surface. Give compact records a grouped surface, with a shorter reading width for key-value pairs.

Use the theme hairline for dense rows, the control border for editable fields and the accent for focus and selection. Retain chart guides, diagram links, timeline connections, floating surface edges and the final divider on long forms. Make table headers distinct using shading and keep pinned columns identifiable. Short lists use spacing and row feedback. Segmented choices share a neutral track with a contrasting selection and checkmark, or an inset indicator on narrow chart controls.

## Labelled actions

Use text for contextual actions such as opening records and restoring defaults. Outline distinct supporting actions such as Discard changes or Retry. Reserve a solid accent for the main task in a group, such as Save. Read-only groups can have no primary action. Use the shared Button emphasis prop. Keep navigation, selection, removable filters and editable fields distinct.

Use 14px medium system text, 8px corners, 36px minimum height and 44px on coarse pointers. Use 16px icons with a 6px label gap and 8px between adjacent actions. Keep keyboard focus visible, allow labels to wrap and reserve space for progress and completion labels. Restore defaults edits the draft, Discard changes returns to the saved values and Save commits the draft.

## Control accessibility

Standalone icon buttons use an 18px icon on a transparent 36px square with an 8px radius. In-page touch targets grow to 44px. Leave 4px between adjacent actions. Use neutral hover and press feedback, neutral shading for expanded controls, a filled accent icon for saved bookmarks, a 2px keyboard focus ring and muted disabled icons. Show the accessible name in a tooltip after 400ms. Opening a tooltip must keep the current button state.

Use a 36px standard control height. Keep the labelled choice row clickable and give coarse pointers a 44px target where space allows. Use 20px radios and checkboxes, a 38 × 22px switch and an 18px slider handle. Pair a filled selection with a check, shape or position change. Keep keyboard focus distinct from selection with a visible 2px outline. Give every icon action an accessible name and a matching short tooltip on hover and focus. Keep field labels visible and set errors beside the relevant field. Explain disabled actions when the reason is unclear.

Use Timeline for dated milestones and Trend for measured series. Keep a continuous reading order, explicit status words and dated labels at every width. Offer details only where the action adds information. Show progress with text and a known total. Use loading feedback while the total is unknown. Charts must distinguish gaps from zero, support inspection by keyboard and offer a data view for detailed readings.

Test pointer, touch and keyboard actions, focus restoration, masking, both themes and narrow layouts. Check the visible distinction between states as well as automated accessibility results.

## Record inspection

A record link previews its summary. View details opens the focused dialogue. Open in inspector keeps the approved detail beside the page. With the inspector open, selecting another record replaces its contents. An explicit action goes straight to its named destination. Close returns to the persistent trigger. Preserve valid filters and scroll position. Clear excluded records when filtering and clear inspection on a change of scope or disclosure.

Use an explicit inspection action for a chart observation or diagram node. Exploring the chart, navigating a destination, showing a hint or revealing a protected field must never start inspection by itself. Supply meaningful extra detail for each record.

## Common navigation

On desktop, put the collapse button and Search magnifier at opposite ends of the first rail row. Place the mark and application name on the next row, then pin primary destinations. Scroll the section list and index independently. Place Settings immediately before About at the right end of the fixed footer. A subtle surface change and rounded workspace corners separate the rail from the page.

Order the upper right controls as privacy when available, appearance, Help and the right sidebar toggle. Help opens the right panel. Settings and About use large centred overlays. Keep the heading and close action visible while long content scrolls inside the overlay. When a previous destination exists, show a Back arrow in the header with the destination in its tooltip. Centre record previews above the trigger and flip below if space is limited. Collapsing navigation removes it completely and moves the essential controls into the header. Remember that preference locally. At 760 pixels and below use drawers.

Only fade scroll edges with more content beyond them. Keep pinned controls clear. Fade inactive scrollbar thumbs and reveal them near the edge. Provide visible keyboard focus without outlining whole sections on pointer navigation.

Keep the rail quiet with 8px neutral selection highlights and a 10px corner where the page meets it. Use 6px for fields and small controls, 10px for menus and 12px for central dialogs. Use open sections and fine rules where spacing establishes the grouping. Reserve stronger colour for actions and data.

Remember scroll position by destination during the session. Re-selecting a primary destination returns to the top. A direct section choice takes precedence over saved positions. Preserve the visible section during dock changes, yielding to user input. Let the platform handle momentum and edge elasticity. Avoid custom wheel or touch physics. Respect reduced motion and show shortcuts in delayed tooltips. Search promotes up to four recent selections from the current session only.

## Revealing detail

Use tooltips for brief hints and a dismissible popover for a quick look beside a record. Keep the page usable and allow direct selection of another row. A focused dialogue should fit the evidence, use 24px padding where space permits, and remain within 90% of viewport height (`min(90dvh, 100dvh - 24px)`). Dim the background lightly without blur. Use a docked inspector for repeated comparison. Preserve the originating selection and return keyboard focus on dismissal. Never place width controls in routine information overlays.

The Studio Overlays demonstration at `#overlays` uses the May 2026 survey return for each treatment. In Moonlight Pier, compact windows open the evidence directly. A pinned inspector follows subsequent month selections and clears when the user masks figures, changes period or leaves the view.

## Component selection

Studio has six groups. Foundations shows shared visual decisions. Controls collects input and actions. Information covers values, records and status. Charts shows relationships in data. Feedback demonstrates messages and content states. Layout and navigation covers structure, orientation and inspection.

Use the [public exports](COVERAGE.md) for these tasks. Add a separate component only for a distinct interaction or representation that existing components cannot express cleanly. Keep the example and catalogue independent of application-specific data, checks and terminology. Each demonstration owns its state.

## 01 · Ambition

Use Workspace for new applications. Keep navigation and inspection predictable. Preserve existing analytical capability, evidence, calculations, offline launch and data separation. Test with synthetic examples. Each consumer owns its identity, terms and decisions.

## 02 · Experience

Start with the question the reader needs to answer. Bring important changes and exceptions forward. Keep a route from each significant conclusion to supporting evidence where available.

## 03 · Visual language

Use precise alignment, quiet neutral surfaces, hairline borders, restrained accents and plain language. Combine compact navigation, native desktop polish, readable narrative and clear exceptions. Reserve shadows for floating controls. Avoid decorative motion, glows, oversized metrics and repetitive card grids. Use local SVG marks and line icons. Honour reduced motion.

### Movement and return

Keep the frame stable. Move the selection surface between destinations and tabs over 180 ms. Use the same 220 ms easing for both sides of WorkspaceNavigation on entry and dismissal. Escape restores focus to the opener. Search accepts input immediately. Preserve focus, filters, selected periods and position when returning from evidence. Move only approved chart guides with the pointer or keyboard. Masking, removal of restricted content and executing a command take precedence over transitions. Respect system and application reduced motion. Do not capture snapshots of private views for animation.

Use CSS transitions on Base UI enter and exit states. Popups fade and settle from their anchor over 150 ms. A record opened by pointer or touch grows from what opened it, keeps its title in place as it expands or moves to the inspector, and folds back on dismissal. Opening takes 280 ms, folding 220 ms and docking 240 ms. Move the live surface and never scale its text. Return input to the page as soon as folding starts. Expanding a record by keyboard is immediate. Disclosures and accordions follow their measured height over 200 ms. Both system and application reduced motion remove these transitions.

## 04 · Density

Use System and Balanced in WorkspaceNavigation. Use relative sizes with a 4px spacing grid. At the default text size, use these size and line-height pairs in CSS pixels. The live specimens are in Foundations → Typography.

| Role | Size / line height | Weight |
| --- | --- | --- |
| Page title | 30 / 38 | 600 |
| Primary figure | 28 / 36 | 600 |
| Secondary figure or Settings title | 22 / 28 | 600 |
| Section or inspector title | 18 / 24 | 600 |
| Subheading or small popover title | 16 / 24 | 600 |
| Body | 16 / 24 | 400 |
| Controls and tables | 14 / 20 | 400 for text, 500 for actions, 600 for headings |
| Metadata | 13 / 18 | 400 or 500 |
| Compact annotations and badges | 12 / 16 | 400 or 500 |

Use 22px for a primary figure in a compact stacked summary. Keep the selected value at 22px across all three record presentations. Reserve 600 for hierarchy and selection. Field labels use 500. Use tabular figures. Centre content up to 1088px and limit prose to 65ch. Allow full-width charts and tables within that measure.

Registers show persistent labels for search, state and category. Keep the match count and total visible. Sort only display-safe values and append more rows without discarding the current selection. Reset restores the consumer defaults. Preserve filters when the inspector closes. The inspector supports a consumer-defined initial width between 340 and 600 pixels, source actions, keyboard resizing and focus restoration.

## 05 · Shell

Use the [application contract](PORTABLE.md#application-contract) and its interaction defaults. WorkspacePage owns the scroll region and header with scope, title and actions. Follow with a relevant summary, primary content and optional evidence. WorkspaceSettings owns shared preferences. Reuse these public components in the integrated example. Keep catalogue-only styling out of application pages. Omit unused regions. Arrange peers in a grid. Give a chart or investigation the main column with related detail alongside. Keep the same typeface in a report and narrow its reading measure. Prefer open sections, reserving boundaries for distinct groups or tasks.

### Application navigation

Use the [common navigation](#common-navigation) for new interfaces. Preserve period, filters, sort, selection and scroll on return. Keep keyboard controls available for gestures. Existing Shell integrations can retain their toolbar, compact icon rail and identity placement until they migrate.

## 06 · Priorities and evidence

Surface problems affecting interpretation before dependent findings. Rank outstanding conditions by explainable impact and time. Group common causes and show the scope and date of each comparison. Distinguish build integrity, freshness, coverage, provenance and certainty. For hosts that audit data pipelines, see the [evidence and disclosure guidance](PORTABLE.md#state-visibility-and-disclosure).

## 07 · Connected exploration

One entity has one identity and multiple routes. Use descriptive contextual links and complete relationship lists first. Add focused maps, dated histories and profiles when supported. Show direct connections initially. Present reported, recorded, calculated, estimated, inferred, conditional and unknown facts distinctly. Access to evidence stays with the application.

## 08 · Charts and comparisons

Choose the chart by the analytical interaction — **Compare**, **Trace**, **Explain**, **Explore** or **Investigate** — rather than multiplying wrapper components for every chart type. Use native Apache ECharts series for every chart and diagram. Compose bars, markers, labels and guides through ECharts options. Keep custom series, hand-drawn overlays and private engine layout APIs out of Meridian. Retain transparent HTML controls where they provide keyboard focus, larger touch targets or record inspection. Use `EChart` to adopt additional Apache ECharts options (such as radar, boxplot, polar, funnel, graph, sunburst or candlestick) while inheriting Meridian's tokens, single-tooltip coordination, keyboard reading, exact-value table and privacy concealment. Consult `analyticalInteractions` and `echartsCatalog` for the canonical mapping from analytical questions to built-in Meridian charts and ECharts additions.

Lines show history, ranked bars compare categories, allocation shows composition and a reconciled waterfall explains movement. Distinguish goals, limits, ranges and qualitative guardrails. Label periods, units, assumptions and comparison bases. Direction of change and desirability are independent. Preserve negative values and gaps. Distinguish missing, zero, partial, projected and masked values. Provide exact accessible data subject to privacy. Reports separate findings, interpretation, method and evidence.

### Choosing a comparison

Use grouped bars to compare two measures, stacked bars for additive parts and percentages for the share of a known positive total. Use Allocation bar for one composition. Keep the actual, plan and forecast distinct on a Target bar. A waterfall explains adjustments to a starting amount. Label intermediate totals so they cannot be mistaken for new contributions.

Use Sankey when link widths represent quantities. Count the same items once across processing stages. Use Relationship diagram for connections without quantities. Scatter compares two labelled measures and optionally sizes points by a third. Matrix compares categories across a second dimension. Accompany colour with values or status words.

Use a treemap for parts that contain further parts and let each block open in place. Use a calendar for daily amounts and outline a day without a record so it never reads as zero. Show a projection as a range with its assumptions beside it, never as a single certain line. When a waterfall scale starts above zero, say so beside the chart.

Group data and settings actions with the chart title or active view selector. Show one transient chart reading at a time. Linked views may echo that reading for the same record in other charts and tables. Echoes stay subordinate, match by record key and disappear with their source. Transfer it between charts on pointer movement or keyboard navigation. Escape, scrolling and activation dismiss the reading without changing pinned information. Keep chart actions next to the section title when the view selector needs a full row. Give all rows of a wrapped selector the same height. Keep exact readings available without hovering and keep pointer feedback separate from opening a record. Keep the heading stable during exploration. Show individual readings at the mark on hover or keyboard navigation. Keep persistent summaries only where they describe the whole view, such as actual against target. Put legends below the plot where useful. Emphasise a hovered or inspected mark without drawing a pointer focus rectangle. Preserve visible keyboard focus and return it to the same mark on explicit dismissal. Indicate horizontal overflow only where more content remains and keep sticky labels readable. Retain configuration across related tabs within the current reporting period. Keep selection distinct from opening a record. Offer keyboard inspection and an exact-value alternative. Keep wide diagrams locally scrollable on small screens. Applications supply units, disclosure, targets, thresholds and the interpretation of outcomes.

## 09 · Interaction

Support browsing, global search, contextual actions and local filters. Share a consumer-owned destination definition. Rank exact identifiers ahead of aliases and fuzzy results. Keep queries local and recent items session-only. Cmd/Ctrl K opens search, Shift M toggles masking outside input, Cmd/Ctrl \ toggles navigation (with optional Cmd/Ctrl B where enabled). Escape dismisses the top layer. Restore focus, provide equivalent visible controls and respect platform shortcuts. Focus Close when opening an inspector. Search explicitly requests its input. Give registers and chart alternatives meaningful table names. A new value cancels a temporary reveal. No AI dependency.

## 10 · Identity

Meridian defaults to Slate neutral surfaces with an Indigo accent. Change the mark, label and accent independently of the layout. Shared semantic colours communicate healthy, review, critical, information and unknown through text and shape too. Support light, dark and system appearance. Use system fonts. Preserve identity through names, marks and generic browser titles. Production consumers contain only their approved identity.

## 11 · Privacy

Studio uses fictional data and starts with figures visible. For sensitive data, start masked on every load. Consumers classify each field. Conceal unrecognised sensitive fields by default. Apply policy before rendering, including search, queries, charts, relationships, tooltips, accessible labels, print, clipboard and exports. Protect originals with explicit transitions. Keep aliases session-local. Test ten-second individual reveals and five-minute idle re-masking. Presentation uses separate synthetic data. Display masking cannot enforce access control or cover other windows.

## 12 · Adaptation

Use 1440 × 900 as the reference. Test 1366 × 768, wide monitors, split windows and reflow down to 320 CSS pixels. Dock inspectors when space permits, overlay on compact windows and prioritise lists on small screens. Keep complex tables scrollable inside their containers. Aim for 65–80 character report lines. Provide focus mode, keyboard and touch alternatives, print styles, accessible contrast, zoom and WCAG 2.2 AA review. Responsive design adds no remote access.

## 13 · Ownership

Studio is the only interactive reference. Meridian owns generic presentation and behaviour. Studio owns the catalogue and its fictional survey. Each consumer owns navigation content, identity, data, calculations, disclosure rules and deployment. Adopt verified local versioned source explicitly. Record release, commit and checksum, detect edits, test the build and retain rollback. No shared running service or automatic update. Corporate adoption requires approved generic guidance or appropriately licensed source through authorised intake. No corporate examples, source or records return here.

All presentation capabilities originate in Meridian, including one-consumer requirements. Applications compose approved components and bind actions. No local stylesheets, native controls, custom renderers or alternate UI libraries. Default to Slate, system sans-serif, balanced density and adaptive width. Preserve supported stored preferences in a separate namespace for each environment. Review coherence, accessibility and disclosure separately.

## 14 · Review and acceptance

Test catalogue search, the integrated example, both themes, keyboard paths and reflow. Target a standalone Studio under 2.5 MiB (revised from 2 MiB in 3.3.0 after adopting `react-markdown`, `remark-gfm`, `diff` and `fuse.js` in place of custom code) with no external runtime requests. Verify consumer builds, disclosure, analytical reconciliation, empty and error states, offline use and accessibility separately before stable adoption.

## Information standard

Use the selection rules in PORTABLE.md and the implementation decisions in EVALUATION.md. Meridian owns the vocabulary for evidence, charts, data tables and disclosure. Keep experimental comparisons temporary. Adopt an improvement only when it serves a distinct need, then keep its regression test and retire the alternative. Studio provides the exploration surface. Consumer settings provide local appearance and build conformance.

## Production foundation

Base Nova (`base-nova`) is the sole production style in `packages/design-system/src/ui` across identities. Record every template adaptation in `src/ui/provenance.json`. Keep alternate upstream specimens out of the supported catalogue.

For Meridian maintainers, follow the foundation intake sequence. Reuse a Meridian pattern, wrap a stock Base Nova component, then configure or extend an existing engine as needed. Reserve custom interaction or SVG code for requirements documented with a rationale in `src/foundation.tsx`. Keep domain calculations and access checks in the consumer. Reuse the shared theme and avoid application utility classes.
