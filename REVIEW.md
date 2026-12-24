# Reviewing Meridian Studio 4.3

Use [Studio](https://andrewallen.github.io/meridian/#start) or the verified standalone file from the [matching release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.3.7). Check About before comparing results. Use fictional data only.

## First working journey

1. Switch from Catalogue to Northbank Festival. Open Today, then [Programme → Schedule](https://andrewallen.github.io/meridian/#northbank/schedule). Eight screenings are due on 14 May. Find After the Rain at 19:30. Foundry has 160 usable places for 184 tickets.
2. Compare alternatives and access evidence. Lantern has 220 places including eight wheelchair spaces. Market Hall has too few accessible places. Read Lantern hire revision 3 at clause 4.2. Compare revisions. Follow the linked evidence, rotate and return to the same passage.
3. Open [Supply chain → Dependencies](https://andrewallen.github.io/meridian/#northbank/dependencies). Focus Kit L17. Two offers share one asset. Trace the two bookings, their different windows and 296 exposed tickets. Confirming E09 for Drift can reduce exposure to 184. Its earliest setup misses After the Rain.
4. Review [Income and costs](https://andrewallen.github.io/meridian/#northbank/statement). Expand Venues. Verify £25,200 for Lantern and £103,200 for all venues. Compare £36,000 planned surplus with £26,000 existing and £24,800 after a £1,200 move. In Cash forecast, compare £10,800 with the £15,000 reserve. Delaying INV-208 moves the low point to £16,800. A late sponsorship receipt brings it down to £6,800. Check the bank balance separately from the surplus.
5. Open [Change 02](https://andrewallen.github.io/meridian/#northbank/change). Try an incomplete reviewer, open **Test draft recovery** for a failed save and retry, then submit. Open **Test approval conditions** for simulated changes in authority and hold expiry. Check hold expiry and authority. Confirm H-17 and revised invoice terms before approving. Verify the running order, 36 spare places and draft communication. Reset the demonstration separately from appearance. No communication or payment is sent.
6. In Northbank Help follow the Catalogue link, inspect Defaults and usage, copy TSX and return. Test a deep direct entry, browser Back and Forward, breadcrumbs, section links, search, pins, rail, drawer and area switching. Open the same page through more than one route and compare the current position.

### Inspect a restricted record

Open **Management report → 4.1 Payment timing → Inspect INV-208**. Check the original and proposed due weeks. Return to the paragraph, or open the full record and use Back. Repeat from **8 Sources** and the invoice register. In the inspector choose **Simulate loss of festival access**. The demonstration withdraws the whole festival role, including reports and their totals. Check Back, Forward, a direct link, search and a mask toggle. None should restore the invoice. Reset the demonstration to start a new session. This role simulation uses only fictional local data. An adopting application must enforce permissions before sending any data to the browser.

## What ships

Studio contains two areas. Catalogue covers six groups and 48 topics with two public source choices each. Standard exports require a Catalogue binding. Use [COVERAGE.md](COVERAGE.md) to review unused and indirectly supplied options. Each topic has a task link. Specialist analytical demonstrations remain in Charts. Historical sample data inside Catalogue is independent of festival accounts. Previous example, finance and station-returns URLs explain the retirement and link to the old release.

Review 54 films, 96 screenings, 7,400 bookings, 12,000 valid tickets, 36 suppliers, 58 orders, 87 invoices and 24 agreements. Use the scenarios provided to test failures. The festival is a scripted session with a fictional clock, sample authority and selected changes. It does not process live transactions or provide durable authorisation.

## Release scenarios

| Check | Expected outcome |
| --- | --- |
| Laptop at 1366 × 768 | The Balanced register shows its title, summary, filters, table headings and ten short actionable rows in Bookings at default text size |
| Split window around 720 × 900 | The identifier, time, status and action remain legible. Supporting evidence is available inline. Widening restores the preferred navigation |
| Touch at 390 × 844 and 320px wide | No page-wide overflow. Search, filters, sort, inline evidence, return and a locally scrollable full comparison remain available |
| Density and enlarged text | Compact, Balanced and Comfortable preserve type hierarchy and the selected key. Review long labels, 200% zoom, touch targets and reduced motion |
| Complex navigation | Open two groups and close one. Check that the other stays open and no global collapse action appears. Find the same destination through a pin, branch, search, rail and drawer. Check current ancestry, scroll, keyboard shortcuts and Escape focus |
| Availability and disclosure | Distinguish one, empty, no matches, negative, zero, missing, partial, stale, loading, error, masked and restricted states. Check retry, search, accessible labels, geometry, print and export |
| Long document | Follow a subsection to evidence and back. Keep headings, revision, contents, query, scroll, focus and permitted links. Check the narrow contents drawer and printed output |

Repeat with both appearances and masking on and off. Check denial separately. A disclosure leak, changed evidence meaning, inaccessible primary task, lost draft, integrity failure or unexplained presentation difference blocks the affected release or adoption.

## Evidence and limits

A full Git checkout must contain baseline commit `57b8aac`. Run `npm ci`, install matching Chromium and WebKit browsers, then run `npm run check`, `npm test`, `npm run test:webkit` and `npm run audit:ui`. The suite builds the current release and also compiles the unchanged Studio 4.0 source against the current package under ignored test output. This preserves the former survey, funding, interaction and Notebook comparison tests without publishing the old application. The 4.1 suites exercise the new application, and the Catalogue checks compile all 96 choices and the portable example.

| Scope | Verification |
|---|---|
| M01–10 | Compare the default shell, densities, focus, navigation and recovery. Verify two independent compositions against identical fictional inputs. Review both source variants. |
| B01–08 | Use the festival and ledger tests for operational data, approval, totals, source links, intervals, access filtering and distinct impacts. |
| V01–09 | Inspect briefing, schedule, signed statement, evidence, contract and availability. Review at identical data and scenario. |
| V10–24 | Review briefing, rail and pins, reports, network, document comparison, draft recovery and long Help in both themes, including landscape. |
| A01–10 | Combine automated checks with manual keyboard, zoom, focus, contrast, reading order, safe disclosure, browser navigation and assistive technology reviews. |
| A11–14 | Rebuild the extracted starter in isolation, verify compatibility, compare sizes, check licences, review hashes, test adoption and rehearse restore. |

Test Help at 320×568, 375×667, 390×664, 390×844, 393×659, 428×746, 430×932 and 844×390. Read to the end and close with the trigger still available. Also sample split widths, tablet and both sides of the 760 px drawer and 960 px available dock thresholds. Try 200% text, reduced motion, disclosure changes and interrupted operations. Record candidate, platform, inputs, observed result, failures and exclusions. A WebKit run cannot certify physical iPhone behaviour, VoiceOver, browser chrome or system gestures. Record those checks separately with model, Safari version and orientation.

## 4.3 release checks

Exercise the built standalone file and the independent consumer. Start in light mode, then repeat in dark mode. Keep masked and access-denied results separate. Record the revision and SHA-256 sums with the browser, viewport, settings, steps and results. Retest failures on the replacement build.

| ID | Exercise | Expected result |
| --- | --- | --- |
| 4.3-01 | Open Schedule and Equipment star menus from sidebar, rail and drawer | Legible normal text at 4.5 to 1 or better. Focus and essential control edges reach 3 to 1. Escape closes one layer. |
| 4.3-02 | Scroll the directory with zero, one, three and twelve pins. Try long names and 200% type | At 390 × 664, three normal pins stay visible. Short heights keep a named shortcut and All pins. Reach the last branch and footer. |
| 4.3-03 | Move Kit L17 to first with touch, mouse and keyboard. Cancel a lift, drop, reload and open | Same route and record. Drag from the handle only. Focus follows the move. Edge scrolling stops at the last row. |
| 4.3-04 | Mask with a menu open or a pin lifted. Withdraw access. Try stale IDs, rejected order, empty order and unavailable storage | No stale hints, announcements, counts, history or hidden targets. Rejection preserves the old order. Session changes remain usable. |
| 4.3-05 | Open Tonight’s screenings, a record and Change 02. Inspect the path and use Back | One current page. A separate shortcut and selected task. Four evening shows from 18:00, eight in the day. Filters and focus return. |
| 4.3-06 | At 1440px drag Help left 80px. Repeat with a record. Cancel, use keyboard and slider, narrow and restore | Adaptive 360 becomes 440. Reset and double-click restore the preference. A temporary clamp keeps the intended width. A sheet has no handle. |
| 4.3-07 | Check open menus, filters, keyboard, safe areas and the last action at 320px and large text | Standalone touch controls reach 44px. Editable text starts at 16px. Focus and dismissal preserve context. |
| 4.3-08 | Compare Today, the statement, four cash scenarios and INV-208 | Actions fit 390 × 664. Bookings shows ten short laptop rows. PO-106 £4,200 and PO-111 £1,800 share one £6,000 payment. |
| 4.3-09 | Open Outage impact, then Explore relationships. Add a loop, restrict a supplier, test E09 and change the evidence time | One count per screening. Link direction, source and status agree. Power is an equipment dependency. |
| 4.3-10 | Compare both clauses, inspect H-17 and return. Open Help at INV-208 and rotate at the end | Revision changes retain meaning without colour. Query, passage, focus and evidence survive. Help retains its final line. |
| 4.3-11 | Rebuild an unchanged 4.2 host, an existing pinned list, opt-in Notebook and a clean starter. Restore the old snapshot | No application CSS, UI dependency or private import. Restored HTML matches the old checksum. |
| 4.3-12 | Compare tested source, archive, notices, released downloads, Pages, About and direct link. Run the device script | Report any missing hardware checks separately. A passing WebKit build alone cannot establish iPhone readiness. |

### Physical Safari and VoiceOver

Use the exact served candidate. Record the device, iOS and Safari versions, text size, theme, browser bars and orientation. Read and operate the last choice in both pin menus and change Settings colour. Check grip labels and positions with VoiceOver. Move Kit L17 by touch and keyboard. Test scrolling and interrupted drags. Rotate twice. Follow Tonight’s screenings → After the Rain → Change 02 → agreement → H-17. Try swipe-back, Forward, named Back, an ancestor and direct entry. Open search with the software keyboard. Read cash evidence, the projector relationship and the final Help disclosure. Check focus after closing. Mask during a move and withdraw access during an inspection. Check the address, history, accessibility labels and returned state. Record every incomplete step.

## 4.2 regression checks

Record the candidate, viewport, theme and observed result for each check. Keep failed or unverified cases visible. A passing shell test does not certify the device.

| ID | Exercise | Expected result |
|---|---|---|
| R01 | Press the Settings colour and density controls, then select and reload | The choice persists. A real outside press still closes the dialog |
| R02 | Open Schedule and Equipment in the drawer, sidebar and rail | The parent reflects its pinned shortcuts. Each ID toggles independently |
| R03 | Read Change 02 approval checks at 320 and 390 px | Lantern remains intact. A long value wraps beneath it |
| R04 | Switch Today to the uplift, then Dependencies to Outage impact | Only live headings appear in the outline |
| R05 | Close the Finance flyout with Escape, then click Supply chain | The adjacent control receives the click |
| R06 | Start Today at 390 × 664, Balanced, normal text | 184 tickets, 160 places, shortfall and the whole primary action fit |
| R07 | Select the next deadline, then filter Bookings to one match | Evidence follows the deadline. Only the register retains table tools |
| R08 | Change cash week, follow the invoice and return | The calculation, source, selection and scenario stay together |
| R09 | Focus L17 and inspect the outage | Count 296 tickets once, identify the shared asset, inspect the unverified alternative |
| R10 | Compare clauses 4.2 and 4.3, inspect H-17 and return | Named revisions, changed wording, original clause and focus. No technical patch markers |
| R11 | Open Help at report section 4, then mask | Reserve and invoice guidance is contextual and disappears on masking |
| R12 | Test controls using touch | Menu options and standalone controls meet the 44 px target. Check editable text, keyboard, scrolling and inline links separately |
| R13 | Extract and rebuild Notebook, then run the unchanged prior host | No private imports, local styles or extra UI dependencies. Verify the selected evidence, session draft, report links and mask |

Include 390 × 664 and 390 × 844 in both browser engines. Repeat the phone journey on real Safari with the keyboard open, changing toolbar heights, safe areas, enlarged text, landscape, Back gestures and VoiceOver. Record any unavailable device checks explicitly.

## Independent consumer checks

1. From a clean extraction, generate the starter and run `npm run build`. Verify the approved archive checksum before starting. Reject locally altered package files, unapproved UI dependencies, private imports and styling exceptions.
2. Open the result offline. Check navigation, page scope, reading order, wrapping, keyboard focus and touch at 1440px and 320px in both themes. Check the Settings reset and Escape. Look for clipped labels and page overflow.
3. Start masked. Reveal, search, inspect a record and dismiss it. Focus should return without losing the filter. Mask again during inspection and verify dismissal and removal of sensitive text, tables and chart geometry. Test zero, missing, partial, empty and error conditions. Review authorisation separately.
4. To check consistency, give independent authors the same approved starter, fictional brief and inputs. Compare summary and section order, navigation, chart encoding, settings and record behaviour. Rebuild one unchanged project with the same lockfile, browser, fonts and viewport as a control. Investigate unexplained differences. Record intentional content variations separately.

## Upgrade and publication

Follow [MIGRATION.md](MIGRATION.md). Preserve the previous source, lock, artefact and settings and rehearse restoration before approval. Check the real installed version and separately assess disclosure and domain results. A successful Studio build never authorises a downstream rollout.

For a Meridian release, run `npm ci`, `npm run check`, `npm test` with the matching Playwright Chromium and `npm run audit:ui`. Review the staged paths and generated inventory, the explicit portable file list, provenance, licences, standalone HTML size and network behaviour. The suite builds a reproducible archive. Compare all three files with `dist/SHA256SUMS`, record the source commit and run `npm run versions` after committing. Verify release downloads and the published Studio independently.
