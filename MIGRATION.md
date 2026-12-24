# Adopting Meridian 4.3

Keep the approved snapshot until the new application passes its own review. Publishing Studio never updates an installed application. For 3.x, review the earlier changes below first.

## From 4.3.0

Keep the existing pin order and callbacks. Remove the retired sidebar fields `resume`, `directPinOrder` and `sectionHeading`. Test that each group toggles independently. With two or more pins, use the grips to reorder directly by touch, mouse or keyboard. On short screens open All pins first. The tree and saved destinations keep their accessible names.

## From 4.2.0

Keep the 4.2 source tree, matching lockfile, preferences and generated files until the candidate passes. Follow [Rehearse an upgrade](#rehearse-an-upgrade) first with unchanged application source. No engine or template update is required.

| Decision | What changes |
| --- | --- |
| Rebuild unchanged | Nested menu colours, fixed shortcuts and rail entry, branch scrolling, the dock divider, Help restoration, comparison labels and directed network readings come from Meridian. Verify short and enlarged layouts, active location, focus and print. |
| Check the local package | Earlier starters set `install-links=true`. If npm links the in-project Meridian folder and reports it as invalid, set `install-links=false` in the candidate’s project `.npmrc` before refreshing the lockfile. Review other local dependencies first and preserve unrelated settings. |
| Allow readers to order pins | Pass `onReorderPins` to the sidebar. Existing hosts keep their supplied order until they opt in. Keep existing storage keys, including a valid empty list. Retain a fallback when saving is unavailable. |
| Represent a saved view or record | Keep `current` on the page. Supply a permitted shortcut with `parentId`, `context`, optional `kind` and `currentShortcut` for an exact match. Change `pinScope` when authority changes even if the visible IDs remain the same. |
| Replace local workarounds | Compare the [public composition](PORTABLE.md#ordered-pins-and-inspection) with your own. Remove duplicate sticky wrappers, ordering and resize handlers only after demonstrating the same task, saved choice and recovery in the candidate. |
| Roll back | Restore the approved tree, app source, lockfile, manifest and output as one unit. Revalidate stored IDs against the restored routes. Do not discard the reader’s preferences. |

The starter adds Overview, West coverage and a sample site to demonstrate the contract. The snapshot upgrade leaves your application, routing and domain decisions in place. Existing hosts may apply the guidance below for earlier versions as needed.

## From 4.1.2

Verify the [4.3.7 release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7) and keep the old source, lock, HTML, preferences and manifest. Follow the isolated replacement steps below. First build unchanged application source. Compare both builds at identical density, viewport, role and selection.

- **Inherited on rebuild.** Touch inputs and menu choices, label and value wrapping, rail hints, directed network lists at narrow widths and the omission of idle reset controls on fixed comparisons use the package defaults. Check scroll positions and visible fields. Menu rows can take more space.
- **Opt in.** See [phone compositions](PORTABLE.md#compose-the-phone-view-first) for DecisionList, selected financial evidence, contents="auto", sectional Help and the document presentation. Existing explicit contents, Help objects, technical DiffView inputs, routes and appearance settings remain supported. Remove duplicate heading scans once the live outline matches.
- **Host decisions.** A new starter demonstrates these patterns. Adopting the package never replaces your application source. Retain authorisation, calculations, disclosures, navigation history, storage keys and saved pins. Check masked and denied results, keyboard access, rotation and actual Safari before retiring an approved snapshot.

## From 4.1.1

Rebuild with the 4.1.2 package to pick up the dialog dismissal fix. Existing pins and settings need no migration. For shortcuts that belong to a page, supply its ID as `shortcuts[].parentId` to show the combined pin state and offer individual controls. Omit the field for independent shortcuts. Only provide destinations the current viewer may discover.

## From 4.1.0

Use Studio 4.1.1 for the corrected Catalogue. No public interface or engine version changed. The correction is in the Studio host. If a host retains inactive screens in React `Activity` boundaries, unmount their private content on masking or loss of access. React can defer updates to hidden activities. Test the first masked render, including hidden markup, search, navigation state and record previews. A package update alone cannot retire a host’s inactive views.

## From 4.0.0

1. Record the installed package, manifest hash, version in About, lockfile, application commit, settings namespace, local exceptions, approved HTML and rollback path for each environment. Use fictional comparison records. Keep private results within the consumer.
2. Verify the [4.3.7 source archive](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7) following [PORTABLE.md](PORTABLE.md#start-a-page). Generate Notebook in a different directory. In an isolated copy of your application replace the complete vendor tree, update the manifest identity and dependencies, review the lockfile change, then rebuild with npm ci.
3. First compile the unchanged host. Public package root, `./core`, `meridian.css`, `usePageHistory`, sidebar sections, aliases and callbacks remain available. Keep the host router. The 4.1 presentation changes include direct rail destinations, stronger current position, natural-height Help, and document comparison retention. Retest keyboard, short screens and labels even if the source compiled unchanged.
4. Add optional area, path, contents and pin controls only where they help a reader. Verify safe direct entry, return after inspection, Back and Forward, denied data and restored focus. Existing appearance preferences retain the application and environment namespace. Never transfer revealed state or record history. Restore former keys if rolling back.
5. Reconcile each affected business result, including charts, accessible alternatives, exports and printing. Review matching fictional inputs in both themes, all densities and on phones. Reject unexplained styles, local fixes, altered evidence or a privacy regression. Rehearse the rollback below and record approval, deferral or rejection per environment.

Studio preserves Catalogue links. The earlier example, finance and station-returns links offer an explanation and the previous release. Replace any bookmarked example URLs deliberately. Use `#northbank/schedule`, `#northbank/statement` and `#northbank/dependencies` for new demonstrations.

## Moving from Meridian 3.x to 4.0.0

Existing applications can keep their approved 3.x snapshots. Publishing Studio or downloading a new release changes no installed application. Upgrade each consumer in isolation and keep the old build available until its owner has accepted the new one.

### What to review

| In 3.x | In 4.0 | Action for an existing app |
| --- | --- | --- |
| A Panel could be flattened by a workspace or restored by gallery CSS | Open sections are the default. Explicit ruled, contained and inset treatments work in the application | Keep only boundaries that convey a distinct task or subordinate detail. Remove compensating spacing and overrides |
| Summary treatment depended on the composition | MetricBand defaults to ruled. Type, spacing, page inset and row minima have changed | Check long titles, compact screens, wrapped measures and all three densities. Choose a deliberate treatment where needed |
| Collapse hid desktop navigation | A labelled 240px sidebar becomes a 60px rail with flyouts. Narrow screens borrow space temporarily or use a drawer | Check stored preferences, pinned routes, keyboard shortcuts, focus, return and direct links |
| Anchors and routes could be defined twice | The shared sidebar model supplies search, paths, branches and pinned shortcuts | Keep stable route IDs and aliases. Leave section anchors in the page index. Remove duplicate command definitions |
| A preview callback could alter a trend’s appearance | Trend starts analytical, linear and unfilled. Inspection is independent | Set the intended variant, interpolation and fill explicitly for a compact, area or smoothed series. Compare exact readings before and after |
| A table storage key could enable advanced mode | Advanced controls are explicit. Paging and priority fields are independent | Pass `advanced` where grouping, pinning, resizing or saved column choices are needed. Use `pageSize` for pagination. Keep keys separate by app, environment and table |
| Every table could require horizontal scrolling | One `identifier` column opts a register into adaptive presentation | Choose primary and secondary fields deliberately. Leave priorities unset for a true comparison table |
| Inspection could outlive its context | Workspace scope, filtered keys and disclosure determine valid inspection | Include period and permission changes in `RecordWorkspace.scope`. Supply stable row keys, remove excluded selections and key `ProtectedField` by record |
| About in an older starter hard-coded the package version | About reads the installed Meridian version when `meridian` is omitted | Remove the old literal or deliberately bind a verified version. Check About in the final build |
| The starter had one demonstration page | Notebook includes navigation, a register, analysis, linked records, documents and Settings | Compare in a spare directory. Keep the existing application’s identity, domain logic, routing and data controls |

The public package root and `meridian.css` remain the application entry points. The `./core` compatibility alias still resolves to the root. Replace old deep imports with the documented public API before running the current conformance check. Gallery CSS stays in Studio. A 3.x build is the fallback for a consumer that still requires its exact appearance. A 4.0 theme cannot reproduce all former layouts and behaviour.

## Rehearse an upgrade

1. Preserve the approved source and build together. Record the archive URL and digest, commit where applicable, application source, complete `meridian/` directory, `.npmrc`, `package.json`, lockfile, build configuration, HTML and its checksum. Start an isolated branch or copy. Review the same fictional records on the same browser and viewport before and after.
2. Verify the [named source asset](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7) using the [portable instructions](PORTABLE.md#start-a-page). Generate a comparison starter in a separate empty directory. Never run the generator over the existing project.
3. Replace the candidate’s entire `meridian/` tree with the verified extraction. Do not overlay files on an old version. Keep local application source outside that tree. Compare the new starter’s `.npmrc`, scripts, runtime and tool versions with the existing project. For a single-file build, adopt the starter’s `node meridian/tools/notices.mjs` step after Vite and review the resulting notices. Retain `"@meridian/design-system": "file:./meridian"` and the reviewed domain allowlist.
4. Review the new version and digest. In the candidate root the following command prints both pin values without editing the project. Check them against the comparison starter. Update only the reviewed `meridian.version` and `meridian.manifestSha256` values in the application’s `package.json`. Preserve any authorised `domainDependencies`. Do not recalculate a pin to approve a modified snapshot.

```sh
node -e "const fs=require('node:fs'),m=fs.readFileSync('meridian/manifest.json'); console.log(JSON.parse(m).version,require('node:crypto').createHash('sha256').update(m).digest('hex'))"
```

5. Refresh the local file dependency explicitly. Plain install or a clean install against an old lock can leave a stale version in the lockfile or a stale physical copy under `node_modules`. Run the first command, review changes to the manifest and lockfile, then run the remaining commands in the candidate.

```sh
npm install --package-lock-only ./meridian
npm ci
npm ls --all
npm run meridian:check
npm run build
```

6. Confirm the reviewed tree, lockfile, actual installed package and About panel agree. For an npm link the version is recorded under the resolved local package in the lockfile. For a copy it is in the installed package entry. The checker supports both forms. If it reports a mismatch, investigate the archive, tree and install before proceeding.
7. Move one real task through the new shell first. Test the remaining page types, preserved routes and previously unaffected behaviour. Reconcile totals, units, missing values, keyboard access, filters, record history, masking, access changes, prints and exports. See the [acceptance matrix](REVIEW.md#release-scenarios). Keep any private verification material with the consumer.

## Preferences and rollback

`useAppearance(key, false, { environment, legacySidebarKey })` scopes preferences by application and environment. The new namespace begins with `meridian:v4:`. When it is empty, compatible old values are read once and saved separately. An explicit old navigation choice wins over the old appearance field. Existing `compact` becomes Collapsed and `expanded` becomes Expanded. The default lookup checks `key-sidebar` then `key.sidebar`. Supply the exact old key if these conflict. Use a distinct application key per legacy environment. Malformed or unavailable storage falls back safely. Keep former keys during the rollback window.

Verify a fresh profile, an existing profile, disabled storage and reset followed by reload. A temporary automatic drawer must leave the saved choice unchanged. Never transfer revealed state, private searches or record history. Check idle masking separately from appearance reset.

**Rollback** restores the previous application source, entire vendor tree, manifests, lockfile, install settings and build configuration together. Run the old version’s clean install, build and acceptance checks. Compare with the preserved artefact and restore that approved artefact when byte identity matters. Verify stored preferences, calculations, permissions and the prior task. Record the decision and the exact version used. Keep the new candidate separate if the consumer defers adoption.
