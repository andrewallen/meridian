import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
const browser = await openBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [],
    network = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith("file:")) network.push(r.url());
  });
  await page.context().setOffline(true);
  page.setDefaultTimeout(2800);
  await page.goto(new URL("../dist/compat/apps/studio/dist/index.html", import.meta.url).href);
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).last().click();
  const press = (k) => page.keyboard.press(k);
  const shot = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + n + ".png" });
  };

  const bar = page.locator(".m-workspace-header");
  const action = (name) => page.getByRole("button", { name, exact: true });
  const search = page.locator("dialog.cmd-backdrop input");
  await bar.waitFor();
  assert.deepEqual(
    await bar
      .locator(".m-workspace-actions button")
      .evaluateAll((nodes) => nodes.map((el) => el.ariaLabel)),
    ["Hide figures", "Dark mode", "Help", "Expand right sidebar"],
  );
  assert.ok(
    await page.locator(".m-nav-footer button[aria-label=Settings]").isVisible(),
  );
  for (const name of [
    "Search",
    "Help",
    "Collapse sidebar",
    "Catalogue",
    "Example",
    "Dark mode",
    "About Meridian Studio",
  ])
    assert.ok(await action(name).isVisible());
  for (const name of [
    "Overview",
    "Analysis",
    "Register",
    "Profile",
    "Report",
    "Recipes",
    "Quality",
  ])
    assert.equal(await action(name).count(), 0);
  assert.match(
    await page.locator(".m-nav-brand button[aria-label=Search]").innerText(),
    /Search/,
  );
  const railButtons = page.locator(".m-nav-brand button");
  const [collapse, magnifier] = await railButtons.evaluateAll((nodes) =>
    nodes.map((n) => n.getBoundingClientRect().toJSON()),
  );
  const identity = await page.locator(".m-nav-identity").boundingBox();
  const railWidth = await page.locator(".m-nav-dock").evaluate(el => el.clientWidth);
  assert.equal(railWidth, 240);
  assert.ok(identity.x + identity.width <= collapse.x && collapse.bottom <= magnifier.top);
  assert.ok(Math.abs(magnifier.left - (railWidth - magnifier.right)) < 1);
  await button("Settings");
  await page.getByRole("heading", { name: "Settings", exact: true }).waitFor();
  const settings = page.getByRole("dialog", { name: "Settings" });
  await settings.getByRole("button", {name:"Dark", exact:true}).click();
  await page.locator('.frame[data-dark="true"]').waitFor();
  for (const density of ["Comfortable", "Compact"]) {
    await settings.locator('[aria-label="Density"]').click();
    await page.getByRole("option", { name: density, exact: true }).click();
    await page.locator(".frame." + density).waitFor();
  }
  await button("Restore defaults");
  await page.locator(".frame.Balanced").waitFor();
  await settings.getByRole("button", {name:"Close", exact:true}).click();
  await settings.waitFor({state:"hidden"});
  await button("About Meridian Studio");
  const about = page.getByRole("dialog", { name: "About Meridian Studio" });
  await about.waitFor();
  assert((await about.boundingBox()).width >= 600);
  await press("Escape");
  await about.waitFor({state:"hidden"});
  await button("Example");
  await button("Back to Controls");
  await page.locator("main.m-catalogue").waitFor();
  await button("Help");
  const right = page.getByRole("complementary", { name: "Help · Controls" });
  await right.waitFor();
  const headerGeometry = () =>
    bar.evaluate((header) => [
      header.getBoundingClientRect().height,
      ...Array.from(
        document.querySelectorAll(
          ".m-workspace-actions button svg",
        ),
        (icon) => icon.getBoundingClientRect().top,
      ),
    ]);
  const expanded = await headerGeometry();
  await button("Collapse sidebar");
  await action("Expand sidebar").waitFor();
  assert.deepEqual(await headerGeometry(), expanded);
  for (const name of ["Settings", "Search", "About Meridian Studio", "Pinned"]) {
    assert.ok(await action(name).isVisible(), name);
  }
  assert.ok(await right.isVisible());
  await button("Collapse right sidebar");
  await button("Expand right sidebar");
  await right.waitFor();
  await button("Expand sidebar");
  await action("Collapse sidebar").waitFor();
  assert.deepEqual(await headerGeometry(), expanded);
  await press("Escape");
  await right.waitFor({ state: "hidden" });
  await page.getByText("Include station notes", { exact: true }).click();
  await action("Save").press("Enter");
  await page.getByText("Saved", { exact: true }).first().waitFor();
  await shot("catalogue");
  await button("Dark mode");
  await page.locator('.frame[data-dark="true"]').waitFor();
  await button("Light mode");
  await page.locator('.frame[data-dark="false"]').waitFor();
  await button("Collapse sidebar");
  const left = page.locator(".m-workspace-left");
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await action("Expand sidebar").waitFor();
    await page.waitForFunction(() => document.querySelector(".m-workspace-left")?.getBoundingClientRect().width === 60);
    assert.equal(await left.evaluate((el) => el.offsetWidth), 60);
    assert.equal(
      await page
        .locator("main:visible")
        .evaluate((el) => el.getBoundingClientRect().left),
      60,
    );
    // Controls is a leaf. Only branches open rail flyouts.
    const selected = left.getByRole("button", { name: "Controls", exact: true });
    assert.equal(await selected.getAttribute("aria-current"), "page");
    assert.equal(await selected.getAttribute("aria-haspopup"), null);
  }
  // The temporary rail opens a drawer over the task and leaves Help intact.
  await button("Help");
  await right.waitFor();
  // A 60px rail leaves the required 960px for a dock at 1020px.
  await page.setViewportSize({ width: 1020, height: 900 });
  await action("Open navigation").waitFor();
  await page.locator("main.m-catalogue").focus();
  await press("Control+\\");
  const drawer = page.locator(".m-navigation-drawer dialog");
  await drawer.waitFor();
  await press("Escape");
  await drawer.waitFor({state:"hidden"});
  assert.ok(await right.isVisible());
  await press("Escape");
  await right.waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await action("Expand sidebar").waitFor();
  await press("Control+\\");
  await action("Collapse sidebar").waitFor();
  await press("Control+\\");
  await action("Expand sidebar").waitFor();
  await button("Search");
  await search.waitFor();
  await button("Close search");
  await search.waitFor({ state: "hidden" });
  await button("Search");
  await search.waitFor();
  await press("Escape");
  await search.waitFor({ state: "hidden" });
  // Focus stays in the field while keys move one active option without wrapping.
  await button("Search");
  await search.waitFor();
  assert.ok(await search.evaluate((el) => el === document.activeElement));
  const activeOption = () =>
    search.evaluate((el) => {
      const options = [...document.querySelectorAll("dialog.cmd-backdrop [role=option]")];
      const selected = options.filter((o) => o.getAttribute("aria-selected") === "true");
      return selected.length === 1 && selected[0].id === el.getAttribute("aria-activedescendant")
        ? options.indexOf(selected[0])
        : -1;
    });
  const last = (await page.getByRole("option").count()) - 1;
  assert.ok(last > 3);
  for (const [key, index] of [["ArrowUp", 0], ["ArrowDown", 1], ["ArrowDown", 2], ["End", last],
    ["ArrowDown", last], ["Home", 0], ["Control+n", 1], ["Control+p", 0]]) {
    await press(key);
    assert.equal(await activeOption(), index, key);
  }
  await page.getByRole("option").nth(3).hover();
  assert.equal(await activeOption(), 3);
  await search.fill("sample");
  assert.equal(await activeOption(), 0);
  // Close takes Enter for itself and runs nothing.
  const hash = await page.evaluate(() => location.hash);
  await press("Tab");
  await press("Enter");
  await search.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => location.hash), hash);
  // Escape returns focus to the opener.
  await button("Search");
  await search.waitFor();
  await press("Escape");
  await search.waitFor({ state: "hidden" });
  await page.waitForFunction(
    () => document.activeElement.getAttribute("aria-label") === "Search",
  );
  await button("Expand sidebar");
  await action("Controls").waitFor();
  await action("Help").press("Enter");
  await page.getByRole("complementary", { name: "Help · Controls" }).waitFor();
  await press("Escape");
  await page.waitForFunction(
    () => document.activeElement.getAttribute("aria-label") === "Help",
  );
  await press("Control+k");
  await search.fill("graph");
  const topGraph = await page.getByRole("option").first().innerText();
  assert.match(topGraph, /Additional ECharts|Relationship diagram/);
  await search.fill("TanStack Table");
  await page.getByRole("option", { name: /Table/ }).first().waitFor();
  await search.fill("Apache ECharts");
  await page.getByRole("option", { name: /Apache ECharts/ }).first().waitFor();
  await search.fill("DocumentView");
  await page.getByRole("option", { name: /Document/ }).first().waitFor();
  await search.fill("ExternalLink");
  await page.getByRole("option", { name: /Link and action menu/ }).first().waitFor();
  await search.fill("spakline");
  await page.getByRole("option", { name: /Line and area chart/ }).waitFor();
  await search.fill("spArkline");
  await page.getByRole("option", { name: /Line and area chart/ }).waitFor();
  await press("Enter");
  await page.locator("#component-Line-and-area-chart:focus").waitFor();
  await button("Search");
  assert.match(
    await page.getByRole("option").first().innerText(),
    /Recent · Charts/,
  );
  await search.fill("xyz123");
  await page.getByText(/No matches/).waitFor();
  assert.equal(await page.getByRole("option").count(), 0);
  assert.equal(await search.getAttribute("aria-activedescendant"), null);
  await press("Enter");
  assert.ok(await search.isVisible());
  await search.fill("dropdown");
  await page.getByRole("option", { name: /Select/ }).click();
  await page.locator("#component-Select:focus").waitFor();
  const field = page.getByLabel("Station name");
  await field.fill("");
  await page.getByText("Enter a station name.").waitFor();
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  await field.fill("East");
  assert.equal(await page.getByRole("alert").count(), 0);
  for (const [role, name] of [
    ["checkbox", "Include notes"],
    ["switch", "Send updates"],
  ]) {
    const control = page.getByRole(role, { name });
    const checked = await control.isChecked();
    await control.press("Space");
    assert.equal(await control.isChecked(), !checked);
  }
  await page.getByRole("radio", { name: "Email" }).press("ArrowRight");
  assert.ok(await page.getByRole("radio", { name: "Post" }).isChecked());
  const post = page.getByRole("radio", { name: "Post" });
  assert.ok((await post.boundingBox()).width >= 20);
  assert.ok(await post.evaluate(el => el.matches(":focus-visible")));
  await action("Toggle bookmark").evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}));
  await action("Toggle bookmark").hover();
  await page.locator(".m-tooltip[data-open]").filter({hasText: "Add bookmark"}).waitFor();
  await action("Toggle bookmark").click();
  assert.equal(await action("Toggle bookmark").getAttribute("aria-pressed"), "true");
  const sampleSearch = page.getByRole("searchbox", { name: "Sample search" });
  await sampleSearch.fill("bay");
  await page.locator("#component-Search").getByText("Lantern Bay", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  assert.ok(await sampleSearch.evaluate((el) => el === document.activeElement));
  assert.equal(await sampleSearch.inputValue(), "");

  await action("Actions for Station log").click();
  await page.getByRole("menuitem", {name:"View source"}).click();
  const source = page.getByRole("dialog",{name:"Survey log"});
  assert.match(await source.innerText(), /SUR-6/);
  await press("Escape");
  await source.waitFor({state:"hidden"});
  const linkEntry = page.locator("#component-Link-and-action-menu");
  const csvLink = linkEntry.getByRole("link", { name: /Download sample CSV/ });
  assert.match(await csvLink.getAttribute("href") ?? "", /^blob:/);
  assert.equal(await csvLink.getAttribute("download"), "moonlight-return.csv");
  await linkEntry.getByRole("button", { name: /Direct link and URL safety/ }).click();
  const httpLink = linkEntry.getByRole("link", { name: "Opt-in HTTP archive (no icon)" });
  assert.match(await httpLink.getAttribute("href") ?? "", /^http:\/\//);
  assert.equal(await httpLink.locator("svg").count(), 0);
  assert.equal(await linkEntry.getByRole("link", { name: /Rejected URL stays plain text/ }).count(), 0);
  await linkEntry.getByText("Rejected URL stays plain text", { exact: true }).waitFor();
  const concealCsv = linkEntry.getByRole("switch", { name: "Conceal download link" });
  await concealCsv.click();
  assert.equal(await linkEntry.getByRole("link", { name: /Download sample CSV/ }).count(), 0);
  await concealCsv.click();
  await csvLink.waitFor();
  await button("Feedback");
  await button("Retry");
  await page.getByText("12 readings loaded").waitFor();
  await action("Reading quality").press("Enter");
  const popup = page.getByRole("dialog", { name: "Reading quality" });
  await popup.waitFor();
  // Base UI suppresses transitions on the initial positioning frame.
  await page.waitForFunction(() => {
    const el = document.querySelector(".m-popover-content");
    return (
      el &&
      !el.hasAttribute("data-starting-style") &&
      el.style.transition !== "none"
    );
  });
  assert.match(
    await popup.evaluate((el) => getComputedStyle(el).transitionProperty),
    /opacity/,
  );
  await press("Escape");
  await popup.waitFor({ state: "hidden" });
  assert.ok(
    await action("Reading quality").evaluate((el) => document.activeElement === el),
  );

  const method = action("Method note");
  await method.click();
  const disclosure = page
    .locator(".m-disclosure-body")
    .filter({ hasText: "measured zeros" });
  await disclosure.waitFor();
  assert.equal(
    await disclosure.evaluate((el) => getComputedStyle(el).transitionProperty),
    "height",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await disclosure.evaluate((el) => getComputedStyle(el).transitionDuration),
    "0s",
  );
  await method.click();
  await disclosure.waitFor({ state: "hidden" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("Charts");
  await page
    .locator("#component-Line-and-area-chart")
    .first()
    .getByRole("button", { name: "View data" })
    .click();
  const rows = page
    .getByRole("table", { name: "Signed movement in units" })
    .locator("tbody tr");
  for (const [month, expected] of [
    ["Jan", /-9 units/],
    ["Feb", /0 units/],
    ["Apr", /Missing/],
  ])
    assert.match(await rows.filter({ hasText: month }).innerText(), expected);
  const range = page.getByRole("img", {name:"Monitoring window · 20% – 75%"});
  const segment = await range.boundingBox();
  const track = await page.locator(".m-interval-track").boundingBox();
  assert.ok(segment.height > 0 && Math.abs(segment.width / track.width - 0.55) < 0.01);
  assert.ok(Math.abs((segment.x - track.x) / track.width - 0.20) < 0.01);
  await button("Information");
  const body = () => page.locator("body").innerText();
  assert.doesNotMatch(await body(), /UNCLASSIFIED_TEST|DEMO 382/);
  await button("Show for 10s");
  assert.match(await body(), /DEMO 382/);
  await press("Tab");
  assert.doesNotMatch(await body(), /DEMO 382/);

  const progress = page.getByRole("progressbar", { name: "Samples collected" });
  assert.equal(await progress.getAttribute("aria-valuenow"), "65");
  const list = page.locator("#component-List");
  await list.getByRole("button", {name:/Lantern Bay/}).click();
  await page.locator(".m-preview").getByRole("button",{name:"Open in inspector"}).click();
  await page.getByRole("complementary",{name:"Lantern Bay"}).waitFor();
  await list.getByRole("button",{name:/West Beach/}).click();
  await page.getByRole("complementary",{name:"West Beach"}).waitFor();
  await press("Escape");
  await page.getByRole("complementary",{name:"West Beach"}).waitFor({state:"hidden"});
  const timeline = page.locator("#component-Timeline");
  assert.equal(await timeline.getByRole("listitem").count(), 6);
  assert.equal(await timeline.getByRole("listitem").getByRole("button").count(), 2);
  await timeline.getByText("Weather delay").waitFor();
  for (const [name, detail] of [
    ["Survey completed", "four tide levels"],
    ["Project completed", "reopened on 1 July"],
  ]) {
    const opener = action(name);
    // Let the inspector close and the timeline scroll into view before activation.
    await opener.scrollIntoViewIfNeeded();
    await opener.press("Enter");
    const preview = page.locator(".m-preview[data-open]");
    await preview.waitFor();
    assert.match(await preview.innerText(), /Harbour works/);
    await preview.getByRole("button", { name: "View details" }).press("Enter");
    const dialog = page.locator("dialog.m-dialog[open]");
    assert.match(await dialog.innerText(), new RegExp(detail));
    await press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await opener.evaluate((el) => el === document.activeElement));
  }
  await action("Survey completed").click();
  await page.locator(".m-preview").getByRole("button", { name: "Open in inspector" }).click();
  await page.getByRole("complementary", { name: "Survey completed" }).waitFor();
  await action("Project completed").click();
  await page.getByRole("complementary", { name: "Project completed" }).waitFor();
  await press("Escape");
  await page.waitForFunction(el => el === document.activeElement, await action("Project completed").elementHandle());
  const docEntry = page.locator("#component-Document");
  await page.locator(".m-nav-index").getByRole("button", { name: "Go to Document", exact: true }).click();
  await page.locator('.m-nav-index button[aria-current="location"]').filter({ hasText: "Document" }).waitFor();
  await docEntry.getByText("Verify tide gauge calibration").waitFor();
  // Safe in-document GFM footnote link does not clobber Studio hash routing.
  const hashBeforeFootnote = await page.evaluate(() => location.hash);
  await docEntry.locator('a[href^="#user-content-fn-"]').first().click();
  assert.equal(await page.evaluate(() => location.hash), hashBeforeFootnote);
  // Local resolveLink button opens the linked Survey log dialog.
  await docEntry.getByRole("button", { name: "station logs", exact: true }).click();
  const docSource = page.getByRole("dialog", { name: "Survey log" });
  await docSource.waitFor();
  await press("Escape");
  await docSource.waitFor({ state: "hidden" });
  // DiffView provenance labels, unified vs changes-only, unchanged and precomputed modes.
  assert.match(await docEntry.locator(".m-diff-head").innerText(), /May 2026 → June 2026/);
  assert.match(await docEntry.locator(".m-diff").innerText(), /Collection window: days 6-20/);
  await docEntry.getByRole("button", { name: "Changes only", exact: true }).click();
  assert.match(await docEntry.locator(".m-diff").innerText(), /\+Target samples: 20 per month/);
  assert.doesNotMatch(await docEntry.locator(".m-diff").innerText(), /Collection window: days 6-20/);
  await docEntry.getByRole("button", { name: "Unified", exact: true }).click();
  assert.match(await docEntry.locator(".m-diff").innerText(), /Collection window: days 6-20/);
  await docEntry.getByRole("button", { name: "No changes", exact: true }).click();
  await docEntry.getByText("No line differences").waitFor();
  await docEntry.getByRole("button", { name: "Precomputed lines", exact: true }).click();
  assert.match(await docEntry.locator(".m-diff-head").innerText(), /Precomputed patch · May 2026 → June 2026/);
  assert.match(await docEntry.locator(".m-diff").innerText(), /\+Calibration check: monthly before deployment/);
  await docEntry.getByRole("button", { name: "Protocol revision", exact: true }).click();
  await docEntry.getByRole("button", { name: "Concealed", exact: true }).click();
  assert.doesNotMatch(await docEntry.locator(".m-doc-concealed").innerText(), /Verify tide gauge calibration/);
  await docEntry.getByRole("button", { name: "Field protocol", exact: true }).click();
  await button("Layout and navigation");
  const sample = page
    .locator("section")
    .filter({ hasText: "Sidebar and toolbar" });
  await sample.getByRole("button", { name: "Toggle navigation" }).click();
  await sample.locator(".sidebar").waitFor({ state: "hidden" });
  await sample.getByRole("button", { name: "Toggle navigation" }).click();
  await button("Find destination");
  await page.locator("dialog input").fill("statons");
  await press("Enter");
  await sample
    .locator('nav [aria-current="page"]')
    .filter({ hasText: "Stations" })
    .waitFor();
  await page.getByRole("tab", { name: "West" }).click();
  assert.match(await page.getByRole("tabpanel").innerText(), /Lantern Bay/);
  await action("Tooltip").hover();
  await page.locator(".m-tooltip").filter({ hasText: "23 samples" }).waitFor();
  await page.mouse.move(1, 1);
  await page.locator(".m-tooltip").waitFor({ state: "hidden" });
  for (const name of ["Small popover", "Large popup", "Inspector sidebar"]) {
    await action(name).press("Enter");
    const surface = page.getByRole(
      name === "Inspector sidebar" ? "complementary" : "dialog",
      { name: "May 2026" },
    );
    await surface.waitFor();
    assert.match(await surface.innerText(), /23 samples/);
    assert.equal(await surface.getByRole("slider").count(), 0);
    if (name !== "Inspector sidebar")
      assert.ok((await surface.boundingBox()).height < 400);
    await press("Escape");
    await surface.waitFor({ state: "hidden" });
    await page.waitForFunction(
      (el) => el === document.activeElement,
      await action(name).elementHandle(),
    );
  }
  await button("Small popover");
  // A prior preview may still be animating out. Follow this exact popup through dismissal.
  const preview = await page.locator(".m-preview[data-open]").elementHandle();
  await page.locator(".m-preview[data-open]").getByRole("button", { name: "Open in inspector" }).press("Enter");
  await preview.waitForElementState("hidden");
  const pinned = page.getByRole("complementary", { name: "May 2026" });
  await pinned.waitFor();
  assert.match(await pinned.innerText(), /23 samples/);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await press("Escape");
  await pinned.waitFor({ state: "hidden" });
  assert.ok(await action("Small popover").evaluate(el => el === document.activeElement));
  await button("Example");
  await page
    .getByRole("heading", { level: 1, name: "Moonlight Pier" })
    .waitFor();
  await shot("example");
  await button("Monthly returns");
  await page.locator("#returns:focus").waitFor();
  assert.equal(
    await page
      .locator("#returns")
      .evaluate((el) => getComputedStyle(el).outlineStyle),
    "none",
  );
  await button("Survey summary");
  await page.locator("#summary:focus").waitFor();
  await page.keyboard.type("?");
  await page
    .getByRole("complementary", { name: "Help · Moonlight Pier" })
    .waitFor();
  await press("Escape");
  await button("Search");
  await search.fill("monthly samples");
  await press("Enter");
  await page.locator("#samples:focus").waitFor();

  await button("Catalogue");
  await page.getByRole("navigation", { name: "Components" }).waitFor();
  // Reading positions belong to the destination, including after Settings.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1040, height: 560 });
  await button("Example");
  const survey = page.locator("main.m-workspace-main");
  await survey.evaluate((el) => (el.scrollTop = 168));
  await page.waitForFunction(
    () => document.querySelector(".m-workspace-main").scrollTop === 168,
  );
  await page.getByRole("tab", {name:"Data quality"}).click();
  await page.getByRole("tabpanel").getByText("October 2026").waitFor();
  await page.getByRole("tab", {name:"Summary"}).click();
  await survey.evaluate((el) => (el.scrollTop = 168));
  await button("Settings");
  await settings.waitFor();
  assert.ok(await survey.isVisible());
  assert.ok(await settings.evaluate(el => el.matches(":modal")));
  await press("Alt+ArrowRight");
  assert.ok(await settings.evaluate(el => !el.matches(":modal")));
  await press("Alt+Home");
  assert.ok(await settings.evaluate(el => el.matches(":modal")));
  await press("Escape");
  await settings.waitFor({state:"hidden"});
  assert.equal(await survey.evaluate((el) => el.scrollTop), 168);
  await button("Catalogue");
  await button("Example");
  assert.equal(await survey.evaluate((el) => el.scrollTop), 168);
  await button("Example");
  assert.equal(await survey.evaluate((el) => el.scrollTop), 0);
  await button("Monthly returns");
  const scroll = page.locator("#returns .m-scroll");
  assert.ok(
    await scroll.evaluate((el) => {
      el.scrollTop = 120;
      return (
        el.scrollTop > 0 &&
        Math.abs(
          el.querySelector("thead th").getBoundingClientRect().top -
            el.getBoundingClientRect().top,
        ) < 3
      );
    }),
  );
  await press("Control+k");
  await search.fill("density");
  await press("Shift+m");
  assert.ok(await action("Hide figures").isVisible());
  await search.fill("density");
  await page.getByRole("option", { name: /Workspace/ }).click();
  const workspace = page.locator("#component-Workspace");
  await workspace.getByText("21 samples", { exact: true }).waitFor();
  await button("Large popup");
  const record = page.getByRole("dialog", { name: /May 2026/ });
  await record.waitFor();
  await press("Shift+m");
  await record.waitFor({ state: "hidden" });
  await workspace.getByText("Masked", { exact: true }).waitFor();
  assert.doesNotMatch(await page.locator("main.m-catalogue").innerText(), /23 samples|21 samples/);
  await button("Example");
  await page.locator("#survey-panel").getByText("Masked", { exact: true }).first().waitFor();
  await button("Back to Layout and navigation");
  await button("Show figures");
  await workspace.getByText("21 samples", { exact: true }).waitFor();
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  console.log(
    "Offline catalogue search, inputs, motion, data, evidence and navigation passed.",
  );
} finally {
  await browser.close();
}
