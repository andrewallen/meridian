# Meridian 4.3

A React and TypeScript design system for applications where people need to find a record, understand a number and follow the evidence. One public stylesheet supplies light and dark themes, responsive navigation, typography, density, controls, charts and reading layouts.

**[Try the working application](https://andrewallen.github.io/meridian/#northbank/schedule)** · **[Build your own app](PORTABLE.md#start-a-page)** · **[Download 4.3.7](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7)** · **[Upgrade an existing application](MIGRATION.md)**

Start with [Today](https://andrewallen.github.io/meridian/#northbank/today) on a phone. Choose a deadline to see its evidence and action together. Open Help from a report section, compare the Lantern agreement or follow Kit L17 through its suppliers. The [4.3 composition guide](PORTABLE.md#compose-the-phone-view-first) maps these interactions to copyable public examples.

To organise the workspace, drag the six dots beside a pin. On a phone drag the same handle. With a keyboard, use Space to pick up and drop, arrow keys to move and Escape to cancel. When space is tight, **All pins** opens the complete list. Open Help on a wide screen and drag its left edge. Double-click the edge or use **Resize inspector → Reset** to restore your preferred width. The [sidebar guide](PORTABLE.md#ordered-pins-and-inspection) explains what your own app needs to supply.

The [review checklist](REVIEW.md#43-release-checks) separates automated WebKit coverage from physical iPhone, VoiceOver and gesture verification.

## See the defaults in use

[Meridian Studio](https://andrewallen.github.io/meridian/#start) is the interactive reference. Choose **Northbank Festival** in the area switcher. Festival records are fictional, changes last for this session and no message, payment or booking is sent.

1. Open the **Tonight’s screenings** pin to see four films from 18:00. Open [Schedule](https://andrewallen.github.io/meridian/#northbank/schedule) and inspect **After the Rain**. Compare 184 tickets with 160 available places. Choose another room and inspect the Lantern agreement at clause 4.2.
2. Follow the [equipment dependencies](https://andrewallen.github.io/meridian/#northbank/dependencies). Two suppliers name the same projector. Choose **Outage impact** to check both performances and the proposed substitute. Open **Explore relationships** and focus L17 to inspect each link and its source.
3. Review [income and costs](https://andrewallen.github.io/meridian/#northbank/statement) and the [cash forecast](https://andrewallen.github.io/meridian/#northbank/cash). Test a change to payment terms, then review [Change 02](https://andrewallen.github.io/meridian/#northbank/change).
4. In [the catalogue](https://andrewallen.github.io/meridian/), expand **Defaults and usage**. Each of 48 entries includes a minimal and a recommended composition. **Copy TSX** gives you a complete file to run in a spare starter.

**Shift+M** toggles masking outside an input. **Ctrl/⌘+K** opens search. **Escape** dismisses the top layer. The live Studio follows main. Use the versioned download to inspect an exact release offline.

## Create an independent application

Use Node.js 22.13+ in the 22 series or 24+, and npm. Download [Meridian-Source-4.3.7.tar.gz](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Meridian-Source-4.3.7.tar.gz) and [SHA256SUMS](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/SHA256SUMS) from the [release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7) into an empty project directory. Use the named portable archive. GitHub’s automatic archives are development checkouts.

Run these commands in that directory on macOS or Linux. The first command checks the archive against the trusted release entry. [Windows instructions and troubleshooting](PORTABLE.md#start-a-page) are in the portable guide.

```sh
grep -F '  Meridian-Source-4.3.7.tar.gz' SHA256SUMS | shasum -a 256 -c - &&
mkdir meridian &&
tar -xzf Meridian-Source-4.3.7.tar.gz -C meridian &&
node meridian/tools/start.mjs &&
npm install &&
npm run build
```

Open `dist/index.html` and choose **Show figures**. The generated Notebook app starts on a register of 240 fictional sites, with 214 returns received, 18 pending and 8 overdue. Filter for overdue returns, inspect Brook and follow its linked record. Run `npm run dev` to edit it.

| If you want to change… | Start in |
| --- | --- |
| Application name, destinations, privacy and help | `src/main.tsx` and the document title in `index.html` |
| Fictional inputs, calculations and units | `src/data.ts` |
| What appears on each page | `src/page.tsx` |
| The number of destinations | [One-page example](PORTABLE.md#one-destination) or [multi-page guidance](PORTABLE.md#more-than-one-destination) |
| Which pattern to use | [Choose an interaction](PORTABLE.md#choose-an-interaction) |

Keep the public package and `@meridian/design-system/meridian.css` as the only presentation layer. Keep the generated lockfile and use `npm ci` for subsequent installs. Run `npm run meridian:check` and `npm run build` in the consumer. The generator creates a local, pinned package and agent brief. All application code and deployment choices remain with the consumer.

**Data boundary** — Authorise data before passing it to an interface. Hiding figures changes what appears on screen. Anyone with a self-contained HTML file can inspect the data included in it. The starter has no backend or authentication.

## Release files

| Asset | Purpose |
| --- | --- |
| [Meridian-Studio.html](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Meridian-Studio.html) | Standalone reference with no remote runtime dependencies |
| [Meridian-Source-4.3.7.tar.gz](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Meridian-Source-4.3.7.tar.gz) | Local npm package, shared stylesheet, starter, checker and guides |
| [PORTABLE.md](PORTABLE.md) | Installation, usage, selection and troubleshooting |
| [SHA256SUMS](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/SHA256SUMS) | SHA-256 entries for the three files above |
| [Notebook.html](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Notebook.html) | The independent starter running offline |
| [Notebook-source.zip](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Notebook-source.zip) | A separate, ready-to-build example with a pinned Meridian package and lockfile. Run `npm ci` and `npm run build` inside `Notebook` |
| [Notebook-SHA256SUMS](https://github.com/andrewallen/meridian/releases/download/meridian-v4.3.7/Notebook-SHA256SUMS) | SHA-256 entries for the two Notebook downloads |

See the [design contract](DESIGN.md), [API inventory](COVERAGE.md), [acceptance scenarios](REVIEW.md), [migration guide](MIGRATION.md), [foundation decisions](EVALUATION.md) and [change history](CHANGELOG.md). Existing projects adopt each release separately. Meridian uses the [MIT licence](LICENSE) and retains [shadcn/ui attribution](packages/design-system/LICENSE.shadcn).

## Work on Meridian itself

Clone this repository to develop the shared package or Studio. Use Node.js 22.18 or later in the 22 series, or Node.js 24 or newer. The repository’s lint tools require the higher 22.x minimum. Generated applications still support Node.js 22.13.

The root lockfile covers both workspaces. Use `npm run dev` for the local Studio and `npm run build` for its offline HTML. To verify a change from a clean checkout, run the following in the repository root.

```sh
npm ci
npx playwright install chromium webkit
npm run check
npm test
npm run test:webkit
npm run audit:ui
```

Use a Git checkout containing the 4.0.0 commit for the unchanged-host regression suite. Run WebKit after `npm test` so the consumer suite exercises the newly packaged source.

The suite runs `npm run snapshot` and checks the portable archive, independent builds and browser interactions. Review generated output under `dist/` separately from source changes. Use `npm run versions` after committing version changes. Keep reusable presentation in `packages/design-system/src`, fictional demonstrations in `apps/studio/src` and adopting applications outside the repository.

Verify downloads against the published `SHA256SUMS` before extraction. The 4.3.7 release files were built with Node.js 26.15.0 and npm 11.21.3 on macOS arm64. Other Node.js versions can compress the same tar archive differently. When comparing two local builds, compare the decompressed tar files and the included `manifest.json`. Keep the original release checksum for adoption.
