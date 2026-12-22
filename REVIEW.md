# Reviewing Meridian Studio

Open the [live Studio](https://andrewallen.github.io/meridian/#start) or use `Meridian-Studio.html` from the [matching release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.0.0). Confirm the version in About and verify the offline file against its release checksum. This is a single interactive reference using invented records. The catalogue and example need no runtime service. Choosing a project link deliberately opens a web page.

## First working journey

1. Choose **Build an app → Open Station returns**, or follow [Station returns](https://andrewallen.github.io/meridian/#station-returns). Keep March 2026. Expect 23 of 32 partner equipment checks received, five pending and four overdue. They are separate from the observatory’s three sampling stations.
2. Choose **Review overdue**, search for Brook, press Enter on the result and select **View station**. Check the 20 March deadline and the unverified reading. Edit a fictional message, choose **Simulate failure** and save. Retry should preserve and save the draft for this session only.
3. Open **Field note**, find **6.2 Logger faults**, follow the linked station record, then use the header Back arrow. Check the originating paragraph and focus. Go back through the record to the filtered register. Try the same return after resizing to a phone.
4. Reset the table and open **Regional review**. Check the four regional totals against March. Select a region and inspect its matching records. Compare February and the April closure. Expand **Try other data states** to test recovery.
5. Visit [Coastal survey](https://andrewallen.github.io/meridian/#example) and [Observatory funding](https://andrewallen.github.io/meridian/#finance). Inspect the same observations across charts, tables and documents. Return to the catalogue and compare **Default** with **Recommended** under **Defaults and usage**. Use **Copy TSX** in a spare starter.

## Release scenarios

| Check | Expected outcome |
| --- | --- |
| Laptop at 1366 × 768 | The Balanced register shows its title, summary, filters, table headings and ten short actionable rows at default text size |
| Split window around 720 × 900 | The identifier, region, status and due date remain legible. Supporting evidence is available inline. Widening restores the preferred navigation |
| Touch at 390 × 844 and 320px wide | No page-wide overflow. Search, filters, sort, inline evidence, return and a locally scrollable full comparison remain available |
| Density and enlarged text | Compact, Balanced and Comfortable preserve type hierarchy and the selected key. Review long labels, 200% zoom, touch targets and reduced motion |
| Complex navigation | Find the same destination through a pin, branch, search, rail and drawer. Check current ancestry, scroll, keyboard shortcuts and Escape focus |
| Availability and disclosure | Distinguish one, empty, no matches, negative, zero, missing, partial, stale, loading, error, masked and restricted states. Check retry, search, accessible labels, geometry, print and export |
| Long document | Follow a subsection to evidence and back. Keep headings, revision, contents, query, scroll, focus and permitted links. Check the narrow contents drawer and printed output |

Repeat with both appearances and masking on and off. Check denial separately. A disclosure leak, changed evidence meaning, inaccessible primary task, lost draft, integrity failure or unexplained presentation difference blocks the affected release or adoption.

## Scope

The six catalogue groups cover 48 entries. Every catalogue card calls out its underlying engine or foundation (Apache ECharts, Base UI / shadcn Base Nova, TanStack Table, react-markdown, diff/jsdiff, Fuse.js, Lucide, native HTML dialog or Meridian composition) alongside its public `@meridian/design-system` exports. The repository’s survey map pairs every entry with a working section or the shared shell, including the integrated Observatory funding chapter for Explorable chart. The catalogue isolates choices and frames charts by analytical interaction (**Compare**, **Trace**, **Explain**, **Explore**, **Investigate**). The observatory review applies them in one connected coastal narrative — from April’s planned deck-inspection zero and June’s calibration protocol upgrade through October’s harbour storm and Trust funding reconciliation to 2027 cycle configuration.

[The generated inventory](COVERAGE.md) covers the single public API. Check it for the current export count, classifications and directly exercised options.

A new runtime export needs classification. A standard entry needs a catalogue binding. Run `npm run coverage` after a deliberate change and review the diff. The inventory identifies literal options and properties worth checking. It cannot infer every nested option or validate a visual result.

## Walkthrough

| Catalogue | Moonlight Pier | What to try |
|---|---|---|
| Foundations · Colour, Typography, Spacing and surfaces, Icons and motion | Shared shell and survey sections | Compare surface samples, type roles and spacing. Change appearance, accent, motion and density in Settings. Hover or focus an icon and try the bookmark. |
| Layout and navigation · Workspace, Privacy state, Sidebar and toolbar | Shared header, section navigation and search | Group destinations in the embedded example and try its fuzzy search (for example “statons” or “protocol”). Use global search (try “DocumentView”, “spakline” or “graph”), Back, contextual Help and About. Try the start-masked privacy sample and idle re-masking in Settings. Press Shift+M with details open. Details should close and figures, documents and diffs should conceal. |
| Panel and Overlays | Monthly samples and Monthly returns | Compare panel layouts and treatments. Select a reading. Expand the preview or send it to the desktop inspector. Its title should stay in place as the surface changes. Close a record and open another at once. Scroll the origin away, then repeat after dragging the preview. Only the moved preview should stay. |
| Tabs, Breadcrumbs, Pagination | Data quality, Monitoring stations and Sample analysis | Switch tab with the keyboard, follow a coast link and try first and last month controls in Collection milestones. |
| Controls · Button, Segmented control, Text field, Checkbox, switch and radio, Slider | Survey configuration · Prepare a handover | Choose a lead, change equipment, set the deadline and adjust reminders. Try the mixed selection, disabled options and read-only lab. Remove and restore a draft. |
| Select, Search, Link and action menu | Monthly returns and Monitoring stations | Combine quarter and status, search by station code, open a station, download a sample CSV (`ExternalLink`) and expand **Direct link and URL safety** to verify safe HTTPS, opt-in HTTP, rejected `javascript:` fallback and concealed links. |
| Information · Metric, Status and Progress | Survey summary and Data quality | Compare readings, trend and status. Expand metric states and switch between partial and missing. A missing reading should never appear as zero. |
| Table | Sample register | Try 120 site checks, empty records and the separate inspect column in the catalogue. In the survey, filter, sort, group, page and open a sample. Confirm that a scrolled-away row dismisses its attached preview. |
| List, Key-value list and Protected value | Monitoring stations | Open a station and reveal the demonstration PIN. Check automatic concealment and the countdown. |
| Timeline and Document | Fieldwork and Monitoring stations | Inspect a dated event, then switch to 2027 for the empty state. Read rich GFM Markdown (`DocumentView`) with task lists, footnotes, aligned tables and local record links, compare live snapshots (`Protocol revision`, `No changes`, `Precomputed lines`) with Unified / Changes only in `DiffView`, toggle `Concealed`, and compare per-station protocols in **Monitoring stations**. |
| Charts · Analytical interactions and Additional ECharts | Survey summary and Monitoring stations · Station condition profile | Switch across Compare, Trace, Explain, Explore and Investigate in the catalogue, jump to the matching Moonlight Pier section, toggle Radar, Boxplot and Station network (`echartsGraph`) `EChart` additions (select a station node to open its transfer record and verify narrow 320px layout), filter the Apache ECharts reference table (`Built-in`, `Live addition`, `Addition`), inspect an addition record and hide figures with Shift+M. |
| Line and area chart, Bar chart, Allocation bar and Range bar | Monthly samples and Sample analysis | Compare the period picker and empty series in the catalogue. In the survey try monthly materials, seasonal targets, differences, alternative data conditions and collection windows. Compare a point with a clipped interval. |
| Linked views | Monthly samples, Sample analysis, Monthly returns and Sample register | Point at a month in one chart or row and find it in the others. October should read as missing, not zero. Sort the table and shorten the period. The same month should stay marked. Open a record to keep its month marked. On a touch screen, close the record and compare the values. Hide figures and confirm that the charts drop their marks. |
| Target bar, Waterfall chart, Sankey diagram and Scatter plot | Laboratory review | Open each scenario selector. Compare actuals above plan, missing forecasts, an unknown movement before a recount, batch annotations and groups with missing sample sizes. Check tooltips against View data. In Sankey use arrows to reach nodes and links, including thin links. Open a record with Enter, then press Escape to return focus. Check that a masked diagram offers no inspection. |
| Explorable chart | Observatory funding | Zoom the ten-year reserve history with the handles or + and −. Choose Field consumables in the funding flow and find its days in the fieldwork calendar. Open Endowment, then return by the trail or Backspace. Inspect a row in the reconciled fund ledger. Raise the monthly reserve transfer. Hide figures and confirm that every chart disappears. |
| Matrix and Relationship diagram | Monitoring coverage and Monitoring stations | Compare missing and zero cells in the ECharts heatmap and View data table, toggle totals and inspect rates. Include partner sites in the catalogue to try a larger ECharts network, then select a station in the survey. |
| Feedback · Content state and Disclosure | Monitoring stations | Simulate restricted access or failure, then return to Ready. Try the catalogue retry toggle. |
| Message, Notification, Tooltip and popover | Survey configuration and survey summary | Resolve a blocked submission in the catalogue. Try reminder feedback and undo in the handover. Open the calculation explanation. |

## Evidence and limits

Run `npm test` and `npm run audit:ui`. The suite checks the workspace, catalogue, survey, chart scenarios and independent starter. It compiles both source choices from every catalogue guide against an extracted package, and exercises the same register journey in Studio and the starter. The checks sample interactions and layouts in Chromium. Automated accessibility scans cover both themes at desktop width. Review keyboard focus, reading order and small-screen usability manually too. The map checks destinations, while scenario tests check specific transitions. Neither proves every combination of callbacks, content, themes, viewport sizes or assistive technologies.

## Independent consumer checks

1. From a clean extraction, generate the starter and run `npm run build`. Verify the approved archive checksum before starting. Reject locally altered package files, unapproved UI dependencies, private imports and styling exceptions.
2. Open the result offline. Check navigation, page scope, reading order, wrapping, keyboard focus and touch at 1440px and 320px in both themes. Check the Settings reset and Escape. Look for clipped labels and page overflow.
3. Start masked. Reveal, search, inspect a record and dismiss it. Focus should return without losing the filter. Mask again during inspection and verify dismissal and removal of sensitive text, tables and chart geometry. Test zero, missing, partial, empty and error conditions. Review authorisation separately.
4. To check consistency, give independent authors the same approved starter, fictional brief and inputs. Compare summary and section order, navigation, chart encoding, settings and record behaviour. Rebuild one unchanged project with the same lockfile, browser, fonts and viewport as a control. Investigate unexplained differences. Record intentional content variations separately.

## Upgrade and publication

Follow [MIGRATION.md](MIGRATION.md). Preserve the previous source, lock, artefact and settings and rehearse restoration before approval. Check the real installed version and separately assess disclosure and domain results. A successful Studio build never authorises a downstream rollout.

For a Meridian release, run `npm ci`, `npm run check`, `npm test` with the matching Playwright Chromium and `npm run audit:ui`. Review the staged paths and generated inventory, the explicit portable file list, provenance, licences, standalone HTML size and network behaviour. The suite builds a reproducible archive. Compare all three files with `dist/SHA256SUMS`, record the source commit and run `npm run versions` after committing. Verify release downloads and the published Studio independently.
