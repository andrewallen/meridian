# Studio API inventory

Generated with `npm run coverage`. Read alongside [the behaviour audit](REVIEW.md). Each runtime export appears once, with core taking priority. Types and stylesheets are excluded. Columns show directly supplied JSX attributes or calls. A dash can mean a wrapper renders the control internally. An ellipsis indicates a spread. Shared shell and chart factories count for both views. The Overlays fixture belongs to the catalogue.

Standard entries require a live catalogue binding. Composed entries run inside a standard example (DetailSummary in record previews and WorkspaceNavigation in RecordWorkspace). Support entries are utilities and internal building blocks. Compatibility entries remain available to existing consumers outside the current design vocabulary.

The last column lists named top-level props without a direct JSX binding in either view. Children, refs, keys and inherited DOM attributes are excluded. Props may have working defaults. Generic, spread, conditional and nested options need manual review. These are leads for review, not a pass rate.

## core.ts · 63 runtime exports

| Export | Role | Catalogue | Moonlight Pier | No direct binding |
|---|---|---|---|---|
| `About` | Standard | environment, meridian, project, version | environment, meridian, project, version | contract |
| `Actions` | Standard | actions, title | actions, title | — |
| `AllocationBar` | Standard | formatVal, items, pointPreview, unavailableReason | formatVal, items, key, pointPreview, unavailableReason | concealed, onSelect |
| `ApplicationFrame` | Standard | layout, settings | layout, settings | variant, width |
| `BooleanField` | Standard | checked, disabled, kind, label, onChange | checked, disabled, kind, label, onChange | name |
| `BrandMark` | Standard | ✓ | ✓ | className, kind |
| `BreadcrumbTrail` | Standard | items | items | label |
| `Button` | Standard | aria-expanded, aria-label, aria-live, aria-pressed, className, data-bookmark, data-save, disabled, emphasis, key, onClick, onPointerEnter | aria-label, aria-pressed, className, data-bookmark, disabled, emphasis, key, onClick, onPointerEnter | — |
| `Chart` | Standard | concealed, key, … | days, formatAxis, formatVal, kind, label, onSelect, selected, series, year, … | height |
| `ChartGroup` | Standard | heading | heading | — |
| `CollapsibleSection` | Standard | count, defaultOpen, onOpenChange, open, quiet, subtitle, summary | onOpenChange, open, summary | className |
| `CommandSearch` | Standard | close, empty, items, label, placeholder, q, setQ | — | — |
| `ComparisonChart` | Standard | aLabel, arrangement, bColor, bLabel, data, formatVal, initialKey, key, pointPreview, reference | aLabel, arrangement, bLabel, data, formatVal, initialKey, key, pointPreview, reference | aColor, concealed, height, onSelect |
| `DataTable` | Standard | advanced, columnControls, columns, concealed, key, label, linkKey, onFilteredKeys, onInspect, onReset, optionsChanged, rowKey, rows, searchable, sortable, storageKey | advanced, columnControls, columns, compactOrder, concealed, featureOptions, filters, key, label, linkKey, onClearFilters, onFilteredKeys, onReset, optionsChanged, rowKey, rows, searchable, sortable, storageKey, totalRows | — |
| `DetailSummary` | Composed | — | — | context, source, status, value |
| `EntityLink` | Standard | icon, label, onOpen, preview, sub | label, preview, sub | — |
| `Feedback` | Standard | kind, retry | kind, retry | — |
| `formatDate` | Support | call | — | — |
| `formatNumber` | Support | call | call | — |
| `FormField` | Standard | disabled, error, hint, label, multiline, onChange, placeholder, readOnly, required, rows, value | disabled, error, hint, label, multiline, onChange, readOnly, required, rows, value | — |
| `GroupedList` | Standard | count, items, label | count, items, key, label | — |
| `HelpTip` | Standard | align, delay, label, side | delay, label | — |
| `IconButton` | Standard | action, disabled, label | action, disabled, label | — |
| `IntervalBar` | Standard | label, length, standalone, start | label, length, standalone, start | concealed |
| `KeyValueList` | Standard | rows | key, rows | className |
| `LinkedViews` | Standard | selected | selected | — |
| `Matrix` | Standard | cells, columns, formatVal, label, preview, rows, scale, totals | cells, columns, formatVal, label, preview, rows, scale, totals | concealed |
| `MetricBand` | Standard | items, treatment | items, treatment | — |
| `Modal` | Standard | allowBackground, close, title, wide | allowBackground, close, title, wide | docked, initialFocus, initialWidth, onInspect, resizable, side, tools, unfold |
| `Notice` | Standard | action, quiet, role, title, tone | action, quiet, role, title, tone | className |
| `notify` | Standard | call | call | — |
| `PageNav` | Standard | compact, label, nextLabel, onPageChange, page, previousLabel, showBounds, totalPages | compact, label, nextLabel, onPageChange, page, previousLabel, showBounds, totalPages | — |
| `Panel` | Standard | action, key, title, tools, treatment | title, treatment | — |
| `PopoverPanel` | Standard | align, closable, description, side, title, trigger, triggerHint | title, trigger, triggerHint | anchor, className, finalFocus, onExpand, onInspect, onOpenChange, open |
| `PrivacyScope` | Standard | masked | — | — |
| `ProportionalBar` | Standard | color, label, maximum, value | color, label, maximum, value | — |
| `ProtectedField` | Standard | alias, treatment, value | alias, treatment, value | — |
| `RadioField` | Standard | disabled, label, onChange, options, value | disabled, label, onChange, options, value | name |
| `RangeSlider` | Standard | label, max, min, onValueChange, step, value | label, max, min, onValueChange, step, value | className |
| `RecordPreview` | Standard | action, icon, label, point, record | action, icon, label, onSelect, point, record | — |
| `RecordWorkspace` | Standard | about, back, commands, dark, destinations, help, indexContent, mark, name, preferenceKey, privacy, scope, sidebar, toggleSettings, toggleTheme | about, back, commands, dark, destinations, help, indexContent, mark, name, preferenceKey, privacy, scope, sidebar, toggleSettings, toggleTheme | onSearch, showSettings, sidebarShortcutB, utilityActions |
| `RelationshipDiagram` | Standard | hubSub, hubTitle, hubVal, nodes, onSelect, selectedId | concealed, hubSub, hubTitle, hubVal, nodes, onSelect, selectedId | — |
| `SankeyDiagram` | Standard | columns, links, nodes, pointPreview, tableLabel, unit | columns, links, nodes, pointPreview, tableLabel, unit | concealed, formatVal, height, onSelectLink, onSelectNode, selectedLinkId, selectedNodeId |
| `ScatterPlot` | Standard | formatY, label, missingNote, pointPreview, points, sizeLabel, xLabel, xTarget, yLabel, yTarget | formatY, label, missingNote, pointPreview, points, sizeLabel, xLabel, xTarget, yLabel, yTarget | concealed, formatSize, formatX |
| `SearchInput` | Standard | label, onChange, placeholder, value | label, onChange, placeholder, value | className, id |
| `SearchTrigger` | Standard | label, onClick | — | aria-keyshortcuts, shortcut, title |
| `SegmentedTabs` | Standard | active, groupId, onChange, panelId, tabs | active, groupId, onChange, panelId, tabs | — |
| `SelectMenu` | Standard | className, label, onValueChange, options, placeholder, size, value | className, label, onValueChange, options, placeholder, size, value | — |
| `Status` | Standard | compact, quiet, tone | compact, quiet, tone | — |
| `TargetBar` | Standard | actual, bands, forecast, formatVal, label, max, min, pointPreview, status, target | actual, bands, forecast, formatVal, label, max, min, pointPreview, status, target | concealed |
| `Timeline` | Standard | events | events | — |
| `ToastBanner` | Compatibility | — | — | className |
| `ToggleChoice` | Standard | className, label, onChange, options, size, value, variant | className, label, onChange, options, size, value, variant | — |
| `Trend` | Standard | configurable, fill, fixed, keys, period, pointPreview, range, series, tableLabel, variant | configurable, key, keys, pointPreview, series, tableLabel, variant | concealed, inspect, interpolation |
| `useAppearance` | Support | call | call | — |
| `usePrivacy` | Support | call | call | — |
| `useRecords` | Support | call | call | — |
| `useWorkspaceHelp` | Support | call | call | — |
| `WaterfallChart` | Standard | pointPreview, steps, tableLabel, target, unit | pointPreview, steps, tableLabel, target, unit | concealed, formatVal, height, onSelectStep |
| `WorkspaceGrid` | Standard | columns, variant | variant | — |
| `WorkspaceNavigation` | Composed | — | — | about, back, commands, dark, destinations, help, indexContent, inspector, mark, name, onSearch, preferenceKey, privacy, showSettings, sidebar, sidebarShortcutB, toggleSettings, toggleTheme, utilityActions |
| `WorkspaceSidebar` | Standard | current, directoryToggle, identity, label, onNavigate, sections | — | compact, footer, search |
| `WorkspaceToolbar` | Standard | actions, breadcrumbs, compact, onToggle | — | back, extra, privacy, search, toggleRef |

## index.ts · 97 runtime exports

| Export | Role | Catalogue | Moonlight Pier | No direct binding |
|---|---|---|---|---|
| `accent` | Support | — | — | — |
| `AccordionList` | Compatibility | — | — | className, items |
| `ActionMenu` | Compatibility | — | — | align, heading, items, label, side, trigger |
| `ActionRow` | Compatibility | — | — | — |
| `AnalyticalTable` | Compatibility | — | — | advanced, columnControls, columns, compactOrder, concealed, featureOptions, filters, label, linkKey, onClearFilters, onFilteredKeys, onInspect, onReset, optionsChanged, rowKey, rows, searchable, sortable, storageKey, totalRows |
| `AppearanceFields` | Compatibility | — | — | change, values |
| `AppearanceSettings` | Compatibility | — | — | done, preview, settings |
| `ApplicationBar` | Compatibility | — | — | about, configure, description, icon, name, privacy, settings, showIdentity |
| `ButtonBar` | Compatibility | — | — | orientation |
| `ButtonGroupSeparator` | Support | — | — | — |
| `ButtonGroupText` | Support | — | — | — |
| `buttonKeys` | Support | — | — | — |
| `Change` | Compatibility | — | — | direction, interpretation, label |
| `ChartPanel` | Support | — | — | caption, comparison, disclosure, evidence, period, scope, takeaway, treatment, unit |
| `Choice` | Compatibility | — | — | change, id, label, options, value |
| `Conformance` | Compatibility | — | — | baseline, inventory |
| `createToastManager` | Support | — | — | — |
| `DemoControls` | Compatibility | — | — | change, hint, options, properties, property, scenario |
| `DetailPanel` | Support | — | — | actions, className, id, sub, tabIndex, title, treatment |
| `diagramTone` | Support | — | — | — |
| `DisplayValue` | Support | — | — | className, frac, suffix, whole |
| `Divider` | Compatibility | — | — | — |
| `DocumentBody` | Compatibility | — | — | html, reveal |
| `DownloadLink` | Compatibility | — | — | — |
| `EditorialLead` | Compatibility | — | — | actions, deck, kicker, meta, rule, title |
| `EvidenceMargin` | Compatibility | — | — | title |
| `EvidencePanel` | Compatibility | — | — | evidence |
| `Explorer` | Compatibility | — | — | edges, entities, inspect, select, selected |
| `Facts` | Compatibility | — | — | rows |
| `FieldLabel` | Support | — | — | — |
| `FilterTabs` | Compatibility | — | — | active, items, label, onChange |
| `FindingList` | Compatibility | — | — | emptyDetail, emptyTitle, items |
| `FlowDiagram` | Compatibility | — | — | accounts, activeService, funding, inside, inspected, labels, layer, selectLayer, selectedId, services, setSelectedId, summary, toggleService |
| `FlowMatrix` | Compatibility | — | — | accounts, cells, concealed, formatVal, onSelectCell, selectedPair, tableLabel |
| `formatDocument` | Support | — | — | — |
| `FoundationInventory` | Compatibility | — | — | — |
| `GoalAction` | Compatibility | — | — | attention, label, open, value |
| `GroupedListItem` | Support | — | — | current, id, leading, onSelect, preview, subtitle, title, trailing |
| `HoverDetail` | Support | — | — | align, className, side, trigger |
| `initialFilter` | Support | — | — | — |
| `Insight` | Compatibility | — | — | attention, disclosure, evidence, finding, implication, title |
| `InspectorBody` | Support | — | — | — |
| `InspectorHeader` | Support | — | — | actions, id, kind, meta, status, title, value |
| `LedgerAction` | Compatibility | — | — | — |
| `moveTab` | Support | — | — | — |
| `Objective` | Compatibility | — | — | label, limit, target, unit, value |
| `OpsStatusStrip` | Compatibility | — | — | items, label |
| `PagedList` | Compatibility | — | — | fields, hint, page, query, rows, setPage, setQuery, setSize, size, title, total |
| `PageHeader` | Compatibility | — | — | description, title |
| `PageHelpContent` | Support | — | — | cautions, currentTab, distinctions, distinctionsHeading, flow, initialWidth, keyboardShortcuts, planningAhead, questions, relatedPages, sections, title, understanding, whenToUse, whyUse |
| `PageHelpSheet` | Support | — | — | cautions, currentTab, distinctions, distinctionsHeading, flow, initialWidth, keyboardShortcuts, onClose, open, planningAhead, questions, relatedPages, sections, title, understanding, whenToUse, whyUse |
| `PageHelpTrigger` | Support | — | — | className, expanded, label, onClick, opensDialog |
| `PanelTable` | Compatibility | — | — | aria-label |
| `PipelineTrack` | Compatibility | — | — | columns, detailed, label, stages |
| `PresetChips` | Compatibility | — | — | active, items, label, onSelect |
| `PrivacyToggle` | Support | — | — | aria-description, aria-keyshortcuts, disabledLabel, iconOnly, id, masked, onClick, title |
| `ProgressRing` | Compatibility | — | — | percent |
| `QuietBanner` | Compatibility | — | — | action, detail, label, tone |
| `QuietDisclosure` | Compatibility | — | — | count, defaultOpen, subtitle, title |
| `QuietLink` | Compatibility | — | — | aria-label, arrow, className, disabled, mono, muted, onClick, title |
| `rank` | Support | — | — | — |
| `ReadinessGrid` | Compatibility | — | — | groups |
| `Register` | Compatibility | — | — | controls, filter, labels, open, rows, selectedId, setFilter, tableLabel |
| `RelationshipWheel` | Compatibility | — | — | active, items, onSelect, subtitle, title |
| `RoutingMap` | Compatibility | — | — | concealed, edges, formatVal, nodes, onSelectEdge, onSelectNode, selectedEdgeId, selectedNodeId, tableLabel |
| `rowKeys` | Support | — | — | — |
| `RuntimeStatusCard` | Compatibility | — | — | actions, heading, loadedAt, primaryLink, statusLabel, statusTone, timing |
| `ScorecardList` | Compatibility | — | — | items |
| `ScrollBar` | Support | — | — | — |
| `ScrollBox` | Support | — | — | — |
| `ScrubAreaChart` | Compatibility | — | — | baseline, colorVar, cursor, fill, formatTip, height, interpolation, label, series, xLabels |
| `SelectField` | Compatibility | — | — | — |
| `Shell` | Compatibility | — | — | bar, compact, content, navigation, overlays, root |
| `Shortcut` | Support | — | — | className, keys |
| `SideSheet` | Compatibility | — | — | className, description, footer, onOpenChange, open, side, title, trigger |
| `SourceReference` | Compatibility | — | — | label |
| `Sparkline` | Compatibility | — | — | format, height, label, reference, values, width |
| `StageBrief` | Compatibility | — | — | action, caution, kicker, next, summary, title |
| `StatStrip` | Compatibility | — | — | items |
| `StatusMarker` | Support | — | — | label, tone |
| `statusTone` | Support | — | — | — |
| `SubNavBar` | Compatibility | — | — | active, items, label, onChange |
| `SummaryFilterGrid` | Compatibility | — | — | items, label |
| `SwipePanel` | Compatibility | — | — | stepLayer |
| `Table` | Compatibility | — | — | — |
| `TextArea` | Compatibility | — | — | — |
| `TextField` | Compatibility | — | — | — |
| `TitleActions` | Compatibility | — | — | about, configure, name, privacy, settings |
| `toast` | Support | — | — | — |
| `ToastRegion` | Support | — | — | container |
| `ToneMarker` | Support | — | — | tone |
| `TooltipProvider` | Support | — | — | — |
| `TrustBoundary` | Compatibility | — | — | subtitle, title, uncertain, uncertainTitle, verified, verifiedTitle |
| `useToastManager` | Support | — | — | — |
| `WorkspaceComposition` | Compatibility | — | — | aside, className, main, variant |
| `WorkspaceMain` | Support | — | — | id, tabIndex |
| `WorkspaceSidebarFooter` | Support | — | — | actions, meta, status |

## Declared choices

Top-level literal unions with multiple named or numeric choices. These are accepted inputs. See the review for which ones can be tried interactively. Boolean flags and options inside data models are outside this list.

| Export | Prop | Choices |
|---|---|---|
| `ActionMenu` | `align` | center, end, start |
| `ActionMenu` | `side` | bottom, left, right, top |
| `ApplicationFrame` | `layout` | portfolio, studio, workspace |
| `BooleanField` | `kind` | checkbox, switch |
| `ButtonBar` | `orientation` | horizontal, vertical |
| `Button` | `emphasis` | destructive, icon, primary, secondary, text |
| `Change` | `direction` | Decreasing, Increasing, Unchanged |
| `Change` | `interpretation` | Adverse, Favourable, Neutral, Unknown |
| `ChartPanel` | `disclosure` | Masked, Restricted, Visible |
| `ChartPanel` | `treatment` | contained, inset, open, ruled |
| `Chart` | `kind` | calendar, composition, flow, history, movement, projection |
| `ComparisonChart` | `arrangement` | grouped, percentage, stacked |
| `DetailPanel` | `treatment` | contained, inset, open, ruled |
| `Feedback` | `kind` | empty, error, loading |
| `FlowDiagram` | `layer` | branches, distribution, network |
| `HelpTip` | `align` | center, end, start |
| `HelpTip` | `side` | bottom, left, right, top |
| `HoverDetail` | `align` | center, end, start |
| `HoverDetail` | `side` | bottom, left, right, top |
| `Insight` | `disclosure` | Masked, Restricted, Visible |
| `MetricBand` | `treatment` | contained, ruled |
| `Modal` | `initialFocus` | close, input |
| `Notice` | `role` | alert, note, status |
| `Notice` | `tone` | critical, default, info, ok, review |
| `Panel` | `treatment` | contained, inset, open, ruled |
| `PipelineTrack` | `columns` | 4, 6 |
| `PopoverPanel` | `align` | center, end, start |
| `PopoverPanel` | `side` | bottom, left, right, top |
| `ProtectedField` | `treatment` | alias, hide, show, temporary |
| `QuietBanner` | `tone` | accent, bad, muted, ok, warn |
| `QuietLink` | `arrow` | none, right, up-right |
| `RuntimeStatusCard` | `statusTone` | accent, bad, muted, ok, warn |
| `ScrubAreaChart` | `interpolation` | linear, monotone |
| `SelectMenu` | `size` | default, sm |
| `SideSheet` | `side` | bottom, left, right, top |
| `ToggleChoice` | `size` | default, lg, sm |
| `ToggleChoice` | `variant` | default, outline |
| `ToneMarker` | `tone` | accent, bad, muted, ok, purple, warn |
| `Trend` | `interpolation` | linear, monotone |
| `Trend` | `variant` | analytical, compact, default, interactive |
| `WorkspaceComposition` | `variant` | analysis, comparison, lead-aside, reading, single |
| `WorkspaceGrid` | `columns` | 2, 4 |
| `WorkspaceGrid` | `variant` | default, equal, overview-pair |
