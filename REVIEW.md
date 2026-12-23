# Reviewing Meridian Studio 4.2

Use [Studio](https://andrewallen.github.io/meridian/#start) or the verified standalone file from the [matching release](https://github.com/andrewallen/meridian/releases/tag/meridian-v4.2.0). Check About before comparing results. Use fictional data only.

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
| Complex navigation | Find the same destination through a pin, branch, search, rail and drawer. Check current ancestry, scroll, keyboard shortcuts and Escape focus |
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
