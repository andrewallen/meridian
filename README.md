# Meridian Studio

Meridian Studio is the interactive reference for the Meridian design system. Explore a component in the catalogue, then see how it works in the fictional Moonlight Pier survey. Both views use the same components and theme.

## Open or run Studio

Browse [Meridian Studio live](https://andrewallen.github.io/meridian/) on GitHub Pages — jump straight to the [workspace](https://andrewallen.github.io/meridian/#workspace), [charts](https://andrewallen.github.io/meridian/#charts), [overlays](https://andrewallen.github.io/meridian/#overlays) or [Moonlight Pier survey](https://andrewallen.github.io/meridian/#example).

For offline use, download `Meridian-Studio.html` from the [latest release](https://github.com/andrewallen/meridian/releases/latest) and open it locally. For local development with Node.js 22.13+ (22.x) or 24+ and npm, run `npm ci` and `npm run dev` (or `npm run build` and open `dist/index.html`).

## Review in Studio

Use the [walkthrough](REVIEW.md) to compare all 48 entries with the integrated Moonlight Pier Coastal Observatory review and its Observatory funding chapter. Expand the scenario controls within a chart or try **Prepare a handover** for the form controls.

Start in the **component catalogue**. Search for an analytical interaction (Compare, Trace, Explain, Explore, Investigate), a component, or an ECharts addition and try it in isolation. Switch to the **Example** view (`#example`) to explore the integrated fictional Moonlight Pier Coastal Observatory annual review, including its reconciled **Observatory funding** chapter (`#finance`). Switch themes and resize the browser to review the layout.

Use the top-left button (or **⌘ \\** / **Ctrl \\**) to hide or show the entire left sidebar. On phones the same button opens a navigation drawer. Use the magnifying glass at the other end of the sidebar top row or search with **⌘ K** or **Ctrl K**. Use **?** for help with the current section. Use the far-right button to toggle the right sidebar. The left footer places Settings first and About on the far right. Both open large overlays with a fixed heading and scrollable content. Use the Back arrow to return to an earlier view. Escape dismisses the active panel.

Search for **Workspace** (`#workspace`) or **Privacy state**. The eye in the header or **Shift+M** hides fictional sample figures across the catalogue and Moonlight Pier, switching charts and tables to their concealed forms without rendering values or geometry in the DOM. Changing visibility closes open record details. Studio starts with figures visible on each load, while the **Privacy state** sample demonstrates starting masked (`usePrivacy({ startMasked: true })`). Masking reduces casual shoulder-surfing and does not replace access control.

The catalogue and the example start with the System typeface and Balanced spacing. The cog in the fixed sidebar footer opens Settings. Change appearance, density, accent colour, motion or idle re-masking in the overlay, then close it to resume your work. When the sidebar is closed, Settings moves beside Search.

Search for **sparkline** to try compact, line, area and interactive presentations of the same readings. Under **Information**, use the switches above **Table** to try search, sorting, column controls and grouping. Under **Controls**, clear the station name to check validation. The integrated survey uses the same table and chart components.

## Build an independent application

Meridian 3.4.1 includes the same `WorkspacePage` and `WorkspaceSettings` used in Studio’s [Moonlight Pier example](https://andrewallen.github.io/meridian/#example), alongside governed `ExternalLink`, `DocumentView` (`react-markdown` + `remark-gfm`), `DiffView` (`diff`), fuzzy `searchEntries` (`fuse.js`), and the full set of tree-shakeable native Apache ECharts part bundles (including `registerEChartMap`). Download `Meridian-Source-3.4.1.tar.gz` and `SHA256SUMS` from the [latest release](https://github.com/andrewallen/meridian/releases/latest) and verify the archive before extracting it.

Start with the [portable starter](PORTABLE.md#start-a-page). Extract the reviewed source into `meridian/` in a new project, run `node meridian/tools/start.mjs`, then `npm install` and `npm run build`. The starter installs Meridian as a local package. It provides the shell, shared Settings and an editable page with summary, trend and register. Use the [interaction guide](PORTABLE.md#choose-an-interaction) to adapt it to the question. Keep application work outside this repository.

In the consuming project, `npm run meridian:check` checks the snapshot pin, dependencies and source conformance. Use the [acceptance checks](REVIEW.md#independent-consumer-checks) for behaviour and appearance. The [consumer instructions](CONSUMER.md) become the new project's AGENTS.md. In this checkout use `npm run snapshot` to create the portable files.

## Which version am I using?

Choose **About** for the versions built into the open file. A preview can share its package version with a release. Check the file path and checksum to distinguish them.

Studio passes its own project links to About, linking to the [Meridian project](https://github.com/andrewallen/meridian), published tags, current design guide and change history (shared `About` renders no external addresses unless a consumer supplies `project`). Only a deliberate selection opens GitHub. A package tag identifies the pinned baseline. Local changes may extend it.

Run `npm run versions` in the Git checkout to regenerate `dist/Versions.md` from committed manifests. This local report covers available history. It does not track deployments. The changelog describes what changed.

For a change to information or layout, compose existing Meridian components in the application. Add a missing visual pattern to Meridian once and demonstrate it with invented data. The workspace check flags new inline SVG and canvas elements in application JSX. Charts, relationship maps and structured diagrams belong in Meridian.

## Verify a change

Run `npx playwright install chromium` if Chromium is missing. Run `npm test` for the build, portable package, independent consumer fixtures and browser checks. Run `npm run audit:ui` for accessibility scans in both themes. See the [coverage review](REVIEW.md) for verification scope and [API inventory](COVERAGE.md) for direct usage.

## What ships

`npm run snapshot` creates the single-file `dist/Meridian-Studio.html`, portable design specification, versioned design-system source archive and SHA256SUMS. Use a clean output directory. Generated files stay outside source control.

- [Design contract](DESIGN.md) explains the design choices.
- [Portable specification](PORTABLE.md) describes the shared API.
- [Change history](CHANGELOG.md) records changes to Meridian.
- [Foundation](EVALUATION.md) explains the underlying libraries and ownership.
- [Licence](LICENSE) covers Meridian under the MIT Licence (shadcn/ui attribution is in `packages/design-system/LICENSE.shadcn`).

The shared library lives in `packages/design-system`. Studio owns the fictional examples in `apps/studio`. Keep adopting applications, their names, data, deployment instructions and configuration outside this repository.
