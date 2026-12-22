# Studio API inventory

Generated with `npm run coverage`. Read alongside [the behaviour audit](REVIEW.md). Types and stylesheets are excluded. Columns show directly supplied JSX attributes or calls. A dash can mean a wrapper renders the control internally. An ellipsis indicates a spread. Shared shell and chart factories count for both views. The Overlays fixture belongs to the catalogue.

Standard entries require a live catalogue binding. Composed entries run in record previews, Settings, the shared shell or integrated example pages. Support entries are utilities and hooks.

The last column lists named top-level props without a direct JSX binding in either view. Children, refs, keys and inherited DOM attributes are excluded. Props may have working defaults. Generic, spread, conditional and nested options need manual review. These are leads for review, not a pass rate.

## index.ts · 115 runtime exports

| Export | Role | Catalogue | Moonlight Pier | No direct binding |
|---|---|---|---|---|
| `About` | Standard | environment, meridian, project, version | environment, meridian, project, version | contract |
| `Actions` | Standard | actions, title | actions, title | — |
| `AllocationBar` | Standard | formatVal, items, pointPreview, unavailableReason | formatVal, items, key, pointPreview, unavailableReason | concealed, onSelect |
| `analyticalInteractions` | Support | — | — | — |
| `ApplicationFrame` | Standard | layout, settings | layout, settings | width |
| `BooleanField` | Standard | checked, disabled, kind, label, onChange | checked, disabled, kind, label, onChange | name |
| `BrandMark` | Standard | ✓ | ✓ | className, kind |
| `BreadcrumbTrail` | Standard | items, label | items | — |
| `Button` | Standard | aria-current, aria-expanded, aria-label, aria-pressed, data-bookmark, disabled, emphasis, key, onClick, onPointerEnter | aria-current, aria-label, aria-pressed, data-bookmark, disabled, emphasis, key, onClick, onPointerEnter | — |
| `Chart` | Standard | concealed, dates, events, height, key, kind, label, series, zoom, … | days, formatAxis, formatVal, kind, label, onSelect, selected, series, year, … | — |
| `ChartGroup` | Standard | heading | heading | — |
| `CollapsibleSection` | Standard | count, defaultOpen, onOpenChange, open, quiet, subtitle, summary | onOpenChange, open, summary | className |
| `CommandSearch` | Standard | close, empty, filter, items, label, limit, placeholder, q, setQ | — | — |
| `ComparisonChart` | Standard | aLabel, arrangement, bColor, bLabel, data, formatVal, initialKey, key, pointPreview, reference, … | aLabel, arrangement, bLabel, categoryLabel, data, formatVal, initialKey, key, onSelect, pointPreview, reference | aColor, concealed, height |
| `DataTable` | Standard | advanced, columnControls, columns, concealed, filters, key, label, linkKey, onClearFilters, onFilteredKeys, onInspect, onReset, optionsChanged, rowKey, rows, searchable, sortable, storageKey, totalRows | advanced, columnControls, columns, compactOrder, concealed, defaultSort, featureOptions, filterKey, filters, key, label, linkKey, onClearFilters, onFilteredKeys, onReset, optionsChanged, pageSize, rowKey, rows, searchable, selectedKey, sortable, storageKey, totalRows | — |
| `DetailSummary` | Composed | — | — | context, source, status, value |
| `DiffView` | Standard | concealed, label, lines, mode, original, originalLabel, revised, revisedLabel, summary | concealed, key, label, original, originalLabel, revised, revisedLabel | — |
| `DocumentReader` | Composed | label, sections | details, label, onReveal, resolveLink, sections | concealed |
| `DocumentView` | Standard | concealed, label, markdown, onReveal, resolveLink | concealed, label, markdown, onReveal, resolveLink | — |
| `EChart` | Standard | concealed, height, label, legend, note, onSelect, option, parts, readings, table | concealed, height, label, legend, note, option, parts, readings, table | signature, wide |
| `echartsAxisPointer` | Support | — | — | — |
| `echartsBar` | Support | — | — | — |
| `echartsBoxplot` | Support | — | — | — |
| `echartsBrush` | Support | — | — | — |
| `echartsCalendar` | Support | — | — | — |
| `echartsCandlestick` | Support | — | — | — |
| `echartsCatalog` | Support | — | — | — |
| `echartsChord` | Support | — | — | — |
| `echartsDataset` | Support | — | — | — |
| `echartsDataZoom` | Support | — | — | — |
| `echartsEffectScatter` | Support | — | — | — |
| `echartsFunnel` | Support | — | — | — |
| `echartsGauge` | Support | — | — | — |
| `echartsGeo` | Support | — | — | — |
| `echartsGraph` | Support | — | — | — |
| `echartsHeatmap` | Support | — | — | — |
| `echartsLegend` | Support | — | — | — |
| `echartsLine` | Support | — | — | — |
| `echartsLines` | Support | — | — | — |
| `echartsMap` | Support | — | — | — |
| `echartsMarks` | Support | — | — | — |
| `echartsMatrix` | Support | — | — | — |
| `echartsParallel` | Support | — | — | — |
| `echartsPictorialBar` | Support | — | — | — |
| `echartsPie` | Support | — | — | — |
| `echartsPolar` | Support | — | — | — |
| `echartsRadar` | Support | — | — | — |
| `echartsSankey` | Support | — | — | — |
| `echartsScatter` | Support | — | — | — |
| `echartsSingleAxis` | Support | — | — | — |
| `echartsSunburst` | Support | — | — | — |
| `echartsThemeRiver` | Support | — | — | — |
| `echartsThumbnail` | Support | — | — | — |
| `echartsTimeline` | Support | — | — | — |
| `echartsTitle` | Support | — | — | — |
| `echartsToolbox` | Support | — | — | — |
| `echartsTree` | Support | — | — | — |
| `echartsTreemap` | Support | — | — | — |
| `echartsVisualMap` | Support | — | — | — |
| `EntityLink` | Standard | icon, label, onOpen, preview, sub | label, preview, sub | — |
| `ExternalLink` | Standard | allowHttp, concealed, download, href, icon | concealed, download, href | — |
| `Feedback` | Standard | kind, retry | kind, retry | — |
| `FormActions` | Composed | atDefaults, dirty, onDiscard, onReset, onSave, saveLabel, saving, status | atDefaults, dirty, invalid, onDiscard, onReset, onSave, saveLabel, status | — |
| `formatDate` | Support | call | call | — |
| `formatNumber` | Support | call | call | — |
| `FormField` | Standard | defaultValue, disabled, error, hint, label, multiline, onChange, placeholder, readOnly, required, rows, value | disabled, error, hint, label, multiline, onChange, readOnly, required, rows, value | — |
| `FormGroup` | Composed | title | title | — |
| `GroupedList` | Standard | count, items, label | count, items, key, label | — |
| `HelpTip` | Standard | align, delay, label, side | delay, label | — |
| `IconButton` | Standard | action, disabled, label | action, disabled, label | — |
| `IntervalBar` | Standard | label, length, standalone, start | label, length, standalone, start | concealed |
| `KeyValueList` | Standard | rows | key, rows | className |
| `LinkedViews` | Standard | selected | selected | — |
| `Matrix` | Standard | cells, columns, formatVal, label, preview, rows, scale, totals, … | cells, columns, formatVal, label, preview, rows, scale, totals | concealed |
| `MetricBand` | Standard | items, treatment | items, treatment | — |
| `Modal` | Composed | — | close, title, wide | allowBackground, docked, initialFocus, initialWidth, onInspect, resizable, side, tools, unfold |
| `Notice` | Standard | action, quiet, role, title, tone | action, quiet, role, title, tone | className |
| `notify` | Standard | call | call | — |
| `PageNav` | Standard | compact, label, nextLabel, onPageChange, page, previousLabel, showBounds, totalPages, … | compact, label, nextLabel, onPageChange, page, previousLabel, showBounds, totalPages | — |
| `Panel` | Standard | action, key, title, tools, treatment | title, tools, treatment | — |
| `PopoverPanel` | Standard | align, closable, description, side, title, trigger, triggerHint | title, trigger, triggerHint | anchor, className, finalFocus, onExpand, onInspect, onOpenChange, open |
| `PrivacyScope` | Standard | masked | — | — |
| `ProgressSummary` | Composed | label, maximum, value | label, maximum, value | — |
| `ProportionalBar` | Standard | color, label, maximum, value, … | color, label, maximum, value | — |
| `ProtectedField` | Standard | alias, treatment, value | alias, treatment, value | recordKey |
| `RadioField` | Standard | disabled, label, onChange, options, value | disabled, label, onChange, options, value | name |
| `RangeSlider` | Standard | label, max, min, onValueChange, step, value | label, max, min, onValueChange, step, value | className |
| `RecordPreview` | Standard | action, icon, label, point, record | action, icon, label, onSelect, point, record | — |
| `RecordWorkspace` | Standard | about, back, commands, dark, destinations, help, indexContent, mark, name, preferenceKey, privacy, scope, sidebar, toggleSettings, toggleTheme | about, back, commands, dark, destinations, help, indexContent, mark, name, preferenceKey, privacy, scope, sidebar, toggleSettings, toggleTheme | onSearch, showSettings, sidebarShortcutB, utilityActions |
| `registerEChartMap` | Support | — | — | — |
| `RelationshipDiagram` | Standard | hubSub, hubTitle, hubVal, nodes, onSelect, selectedId, … | concealed, hubSub, hubTitle, hubVal, nodes, onSelect, selectedId | — |
| `SankeyDiagram` | Standard | columns, links, nodes, pointPreview, tableLabel, unit | columns, links, nodes, pointPreview, tableLabel, unit | concealed, formatVal, height, onSelectLink, onSelectNode, selectedLinkId, selectedNodeId |
| `ScatterPlot` | Standard | formatY, label, missingNote, pointPreview, points, sizeLabel, xLabel, xTarget, yLabel, yTarget, … | formatY, label, missingNote, pointPreview, points, sizeLabel, xLabel, xTarget, yLabel, yTarget | concealed, formatSize, formatX |
| `searchEntries` | Support | — | — | — |
| `SearchInput` | Standard | label, onChange, placeholder, value | label, onChange, placeholder, value | className, id |
| `SearchTrigger` | Standard | label, onClick | — | aria-keyshortcuts, shortcut, title |
| `SegmentedTabs` | Standard | active, groupId, onChange, panelId, tabs, … | active, groupId, onChange, panelId, tabs | — |
| `SelectMenu` | Standard | label, onValueChange, options, placeholder, size, value | label, onValueChange, options, placeholder, size, value | className |
| `Status` | Standard | compact, quiet, tone | compact, quiet, tone | — |
| `TargetBar` | Standard | actual, bands, forecast, formatVal, label, max, min, pointPreview, status, target | actual, bands, forecast, formatVal, label, max, min, pointPreview, status, target | concealed |
| `Timeline` | Standard | events | events | — |
| `ToggleChoice` | Standard | label, onChange, options, size, value, variant | label, onChange, options, size, value, variant | className |
| `Trend` | Standard | configurable, fixed, keys, period, pointPreview, range, series, tableLabel | configurable, key, keys, pointPreview, series, tableLabel, variant | concealed, fill, inspect, interpolation |
| `useAppearance` | Support | call | call | — |
| `usePageHistory` | Support | call | call | — |
| `usePrivacy` | Support | call | call | — |
| `useRecords` | Support | call | call | — |
| `useWorkspaceHelp` | Support | call | call | — |
| `WaterfallChart` | Standard | pointPreview, steps, tableLabel, target, unit | pointPreview, steps, tableLabel, target, unit | concealed, formatVal, height, onSelectStep |
| `WorkspaceGrid` | Standard | columns, variant | variant | — |
| `WorkspaceNavigation` | Composed | — | — | about, back, commands, dark, destinations, help, indexContent, inspector, mark, name, onSearch, preferenceKey, privacy, showSettings, sidebar, sidebarShortcutB, toggleSettings, toggleTheme, utilityActions |
| `WorkspacePage` | Composed | id, scope, title | actions, context, headingId, id, key, onScroll, scope, summary, title, width, … | active |
| `WorkspaceSettings` | Standard | close, idle, onIdleChange, preview, settings | close, idle, onIdleChange, preview, settings | defaultIdle |
| `WorkspaceSidebar` | Standard | current, directoryToggle, identity, label, onNavigate, sections | — | compact, footer, pinned, search |
| `WorkspaceToolbar` | Standard | actions, breadcrumbs, compact, onToggle | — | back, extra, privacy, search, toggleRef |

## Declared choices

Top-level literal unions with multiple named or numeric choices. These are accepted inputs. See the review for which ones can be tried interactively. Boolean flags and options inside data models are outside this list.

| Export | Prop | Choices |
|---|---|---|
| `ApplicationFrame` | `layout` | studio, workspace |
| `BooleanField` | `kind` | checkbox, switch |
| `Button` | `emphasis` | destructive, icon, primary, secondary, text |
| `Chart` | `kind` | calendar, composition, flow, history, movement, projection |
| `ComparisonChart` | `arrangement` | grouped, percentage, stacked |
| `DiffView` | `mode` | changes, unified |
| `Feedback` | `kind` | empty, error, loading |
| `HelpTip` | `align` | center, end, start |
| `HelpTip` | `side` | bottom, left, right, top |
| `MetricBand` | `treatment` | contained, ruled |
| `Modal` | `initialFocus` | close, input |
| `Notice` | `role` | alert, note, status |
| `Notice` | `tone` | critical, default, info, ok, review |
| `Panel` | `treatment` | contained, inset, open, ruled |
| `PopoverPanel` | `align` | center, end, start |
| `PopoverPanel` | `side` | bottom, left, right, top |
| `ProtectedField` | `treatment` | alias, hide, show, temporary |
| `SelectMenu` | `size` | default, sm |
| `ToggleChoice` | `size` | default, lg, sm |
| `ToggleChoice` | `variant` | default, outline |
| `Trend` | `interpolation` | linear, monotone |
| `Trend` | `variant` | analytical, compact, default, interactive |
| `WorkspaceGrid` | `columns` | 2, 4 |
| `WorkspaceGrid` | `variant` | default, equal, overview-pair |
| `WorkspacePage` | `width` | default, wide |
