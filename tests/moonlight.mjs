import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

// Keep the catalogue and the working example in step. Entries map to the
// section in which to exercise them, including features behind local controls.
const coverage = {
  ".frame": [
    "Colour",
    "Typography",
    "Spacing and surfaces",
    "Icons and motion",
    "Workspace",
    "Privacy state",
    "Sidebar and toolbar",
  ],
  "#survey-panel": ["Metric", "Tabs", "Progress"],
  "#samples": ["Line and area chart", "Linked views", "Panel", "Overlays"],
  "#analysis": ["Bar chart", "Allocation bar", "Range bar", "Pagination"],
  "#processing": ["Waterfall chart","Sankey diagram","Scatter plot","Target bar"],
  "#returns": ["Status", "Select"],
  "#register": ["Table"],
  "#stations": [
    "Matrix",
    "List",
    "Key-value list",
    "Protected value",
    "Relationship diagram",
    "Breadcrumbs",
    "Search",
    "Content state",
    "Link and action menu",
    "Disclosure",
    "Analytical interactions",
    "Additional ECharts",
    "Document",
  ],
  "#history": ["Timeline"],
  "#configuration": [
    "Button",
    "Segmented control",
    "Text field",
    "Checkbox, switch and radio",
    "Slider",
    "Message",
    "Notification",
    "Tooltip and popover",
  ],
};
// Entries demonstrated on the Observatory funding chapter. tests/finance.mjs visits it.
const household = ["Explorable chart"];
const browser = await openBrowser();
try {
  for (const width of [1440, 390, 761, 320]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height: 850 },
      colorScheme: width < 600 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(3500);
    const button = (name, scope = page) =>
      scope.getByRole("button", { name, exact: true });
    const escape = () => page.keyboard.press("Escape");
    const survey = page.locator("main#coastal-survey");
    await page.goto(
      new URL("../dist/compat/apps/studio/dist/index.html#example", import.meta.url).href,
    );
    await survey.waitFor();
    const icons = survey.locator("button:is(.icon, .m-icon-only, .action-trigger):visible");
    assert.ok(await icons.count());
    assert.deepEqual(await icons.evaluateAll(buttons => buttons.filter(button => {
      const style = getComputedStyle(button);
      return style.borderTopWidth !== "0px" || style.borderRadius !== "8px" ||
        style.boxShadow !== "none" || button.offsetWidth !== button.offsetHeight;
    }).map(button => button.ariaLabel)), []);
    if (width === 1440) {
      const settings = button("Line and area settings", survey);
      const background = () => settings.evaluate(el => getComputedStyle(el).backgroundColor);
      await settings.hover();
      const hover = await background();
      assert.notEqual(hover, "rgba(0, 0, 0, 0)");
      await page.locator('[data-slot="tooltip-content"]').filter({ hasText: "Line and area settings" }).waitFor();
      assert.equal(await background(), hover);
      await page.mouse.move(0, 0);
      await survey.evaluate(el => el.scrollTop = 0);
    }
    // Offscreen navigation labels must never make the outer window scroll.
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), page.viewportSize().height);
    if (width === 1440) {
      // Example matches Catalogue's exact sidebar model: headline pages on top,
      // and "On this page" sections in exact reading order underneath.
      assert.deepEqual(
        await page.locator(".m-nav-scroll nav.sidebar .nav-btn").allTextContents(),
        ["Coastal survey", "Observatory funding", "Station returns"],
      );
      assert.deepEqual(
        await page.locator(".m-nav-index button").allTextContents(),
        [
          "Survey summary",
          "Monthly samples",
          "Sample analysis",
          "Laboratory review",
          "Monthly returns",
          "Sample register",
          "Monitoring stations",
          "Fieldwork",
          "Survey configuration",
        ],
      );
      for (const section of Object.keys(coverage))
        await page.locator(section).first().waitFor();
      await survey.locator(".m-reveal").first().waitFor();
      await survey.getByRole("radio").first().waitFor();
      await button("Line and area settings").hover();
      await page
        .locator(".m-tooltip")
        .filter({ hasText: "Line and area settings" })
        .waitFor();
    }
    assert.equal(await survey.locator("div[data-section]").count(), 8);
    assert.match(await page.locator("#survey-panel").innerText(), /233/);
    if (width === 1440) {
      for (const name of [
        "Hide figures",
        "How it’s calculated",
        "Inspect October",
        "How calibration works",
      ]) {
        const icon = button(name);
        assert.equal(await icon.innerText(), "");
        await icon.hover();
        await page
          .locator(".m-tooltip[data-open]")
          .filter({ hasText: name })
          .waitFor();
        await page.mouse.move(1, 1);
      }
      const popup = page.locator('[data-slot="popover-content"][data-open]');
      for (const item of [
        page.locator("#samples .plot input").first(),
        page.locator('[data-bar="a-5"]'),
        button("October return overdue"),
        page.locator("#stations .m-group-row-main").first(),
        button("Line and area settings"),
        button("Table options", page.locator("#register")),
        button("How calibration works"),
      ]) {
        for (const moved of [false, true]) {
          await item.evaluate((el) => el.scrollIntoView({ block: "center" }));
          await item.click();
          await popup.waitFor();
          await survey.evaluate((el) => (el.scrollTop += 20));
          await page.waitForTimeout(90);
          assert.ok(await popup.isVisible(), item.toString());
          if (moved)
            await popup.locator("[data-move-overlay]").press("Alt+ArrowRight");
          const box = await popup.boundingBox();
          await survey.evaluate(
            (el) =>
              (el.scrollTop =
                el.scrollTop > el.clientHeight ? 0 : el.scrollHeight),
          );
          if (moved) {
            await page.waitForTimeout(100);
            assert.deepEqual(await popup.boundingBox(), box, item.toString());
            await escape();
          }
          await popup.waitFor({ state: "hidden" });
        }
      }
    }
    const register = page.locator("#register");
    assert.match(await register.innerText(), /233 records/);
    if (width === 1440) {
      for (const id of ["#samples", "#analysis"]) {
        const scope = page.locator(id);
        for (const label of ["View data", "View chart"]) {
          const toggle = button(label, scope);
          assert.equal(await toggle.innerText(), "");
          await toggle.hover();
          await page
            .locator(".m-tooltip[data-open]")
            .filter({ hasText: label })
            .waitFor();
          await toggle.press("Enter");
          await page.mouse.move(1, 1);
        }
      }
      // Table preferences remain reachable with every optional feature off.
      const options = button("Table options", register);
      await options.press("Enter");
      const tools = page.getByRole("dialog", { name: "Table options" });
      for (const name of ["Search", "Sort"]) {
        await tools.getByRole("checkbox", { name, exact: true }).click();
      }
      await tools
        .getByRole("switch", { name: "Column controls and grouping" })
        .click();
      await escape();
      assert.equal(await register.getByRole("searchbox").count(), 0);
      assert.equal(await register.locator("th button").count(), 0);
      await options.click();
      await tools.waitFor();
      await escape();
      await button("Reset table", register).click();
      await register.getByRole("searchbox").waitFor();
      assert.ok(await register.locator("th button").count());
      const returns = page.locator("#returns");
      await returns.getByRole("combobox", { name: "Quarter" }).click();
      await page.getByRole("option", { name: "Q1" }).click();
      assert.match(await returns.innerText(), /3 of 12 records/);
      await returns.getByRole("combobox", { name: "Status" }).click();
      await page.getByRole("option", { name: "Missing" }).click();
      assert.match(await returns.innerText(), /0 of 12 records/);
      assert.equal(await returns.getByRole("combobox", { name: "Page size" }).count(), 0);
      await button("Clear filters", returns).click();
      assert.equal(await returns.locator("tbody tr").count(), 12);
      assert.ok(await button("Reset table", returns).isDisabled());
      await returns.getByRole("combobox", { name: "Quarter" }).click();
      await page.getByRole("option", { name: "Q1" }).click();
      await button("Month", returns).click();
      await returns.getByRole("searchbox").fill("Jan");
      assert.equal(await returns.locator("tbody tr").count(), 1);
      await button("Reset table", returns).click();
      assert.equal(await returns.getByRole("searchbox").inputValue(), "");
      assert.equal(await returns.locator("tbody tr").count(), 12);
      assert.equal(await returns.locator('[aria-sort="ascending"]').count(), 0);
      const scroll = register.locator(".m-scroll");
      const sample = button("MP-01-05", register);
      const popup = page.getByRole("dialog", { name: "MP-01-05" });
      await scroll.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await sample.click();
      await popup.waitFor();
      await scroll.evaluate((el) => (el.scrollTop = 60));
      await page.waitForTimeout(100);
      assert.ok(await popup.isVisible());
      // Scroll the anchor beneath the sticky table heading.
      await scroll.evaluate((el) => (el.scrollTop = 300));
      await popup.waitFor({ state: "hidden" });
      assert.equal(await scroll.evaluate((el) => el.scrollTop), 300);
      await scroll.evaluate((el) => (el.scrollTop = 0));
      await sample.click();
      await popup.waitFor();
      await popup.locator("[data-move-overlay]").press("Alt+ArrowRight");
      const position = await popup.boundingBox();
      await scroll.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await page.waitForTimeout(100);
      assert.deepEqual(await popup.boundingBox(), position);
      await escape();
      await popup.waitFor({ state: "hidden" });
      await scroll.evaluate((el) => (el.scrollTop = 0));
      await sample.click();
      await popup.waitFor();
      await survey.evaluate((el) => (el.scrollTop = 0));
      await popup.waitFor({ state: "hidden" });
      assert.equal(await survey.evaluate((el) => el.scrollTop), 0);
    }
    await button("Next page", register).click();
    assert.match(await register.locator("tbody").innerText(), /MP-02-08/);
    await button("Line and area settings").click();
    const style = page.getByRole("combobox", { name: "Chart style" });
    const reference = page.getByRole("switch", { name: "Reference line" });
    await reference.click();
    assert.equal(await reference.getAttribute("aria-checked"), "false");
    for (const label of ["Line", "Interactive", "Compact", "Area"]) {
      await style.selectOption({ label });
      assert.equal(
        await page.locator("#samples .plot").count(),
        label === "Compact" ? 0 : 1,
      );
    }
    await escape();
    const analysis = page.locator("#analysis");
    await button("Difference from target", analysis).click();
    assert.match(await analysis.innerText(), /shortfall/);
    await button("View data", analysis).click();
    await analysis.getByRole("table").waitFor();
    await button("View chart", analysis).click();
    await button("Actual samples", analysis).click();
    const tip = analysis.locator(".m-chart-tip");
    for (const [key, value] of [
      ["a-0", "2026 · 18"],
      ["b-0", "2025 · 15"],
      ["b-10", "2025 · 23"],
    ]) {
      await analysis.locator('[data-bar="' + key + '"]').hover();
      await tip.filter({ hasText: value }).waitFor();
    }
    const november = analysis.locator('[data-bar="b-10"]');
    await november.click();
    const preview = page.getByRole("dialog", { name: "November 2025" });
    await preview.waitFor();
    if (width > 520) {
      // A stale SVG node reports a zero rect even with the right record open.
      await preview.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      const box = await preview.boundingBox();
      const bar = await november.boundingBox();
      const centre = bar.x + bar.width / 2;
      assert.ok(
        box.x <= centre && centre <= box.x + box.width,
        "The selected bar should lie within the preview’s horizontal span",
      );
      const gap = Math.min(
        Math.abs(box.y + box.height - bar.y),
        Math.abs(bar.y + bar.height - box.y),
      );
      assert.ok(
        gap < 20,
        "Preview should open immediately above or below the bar",
      );
    }
    await escape();
    await page
      .getByRole("dialog", { name: "November 2025" })
      .waitFor({ state: "hidden" });
    await page.mouse.move(1, 1);
    const slider = analysis.getByRole("slider");
    await slider.press("Home");
    await slider.press("ArrowUp");
    await slider.press("Enter");
    await page.getByRole("dialog", { name: "January 2026" }).waitFor();
    await escape();
    await button("Bar chart settings").click();
    await page.getByRole("switch", { name: "2025" }).click();
    await analysis.locator('[data-bar="b-0"]').waitFor({ state: "hidden" });
    await escape();
    assert.doesNotMatch(await slider.getAttribute("aria-valuetext"), /2025/);
    await button("View data", analysis).click();
    assert.deepEqual(await analysis.locator("thead th").allInnerTexts(), ["Period", "2026"]);
    await button("View chart", analysis).click();
    const zero = analysis.locator('[data-bar="a-3"]');
    // The guide and zero baseline cross the hit area. Exercise a real click.
    const guides = analysis.locator('.m-engine > [aria-hidden], .m-engine line');
    assert.ok(await guides.count() > 0);
    assert.ok(await guides.evaluateAll(parts =>
      parts.every(part => getComputedStyle(part).pointerEvents === "none")
    ));
    await zero.click();
    const april = page.getByRole("dialog", { name: "April 2026" });
    await april.waitFor();
    assert.match(await april.innerText(), /0 samples/);
    await escape();
    if (width === 1440) {
      await button("View data", page.locator("#samples")).click();
      await register.getByRole("searchbox").fill("MP-01-05");
      await button("Hide figures").click();
      assert.equal(await survey.locator("#register table:visible, #analysis .m-bars:visible").count(), 0);
      // Preserve the chosen view without exposing labels, table length or geometry.
      await survey.getByText("Trend hidden while masking is on.").waitFor();
      assert.equal(await survey.locator("#samples :is(table, .m-engine, .plot)").count(), 0);
      assert.doesNotMatch(await survey.locator("#samples .trend").innerHTML(), /Jan|Feb|2026|\d+ samples/);
      await button("Show figures").click();
      await page.locator("#samples table").waitFor();
      assert.equal(await register.getByRole("searchbox").inputValue(), "MP-01-05");
      assert.doesNotMatch(await slider.getAttribute("aria-valuetext"), /2025/);
      await button("Reset table", register).click();
      await button("View chart", page.locator("#samples")).click();
    }
    await analysis.getByText("Material shares", { exact: true }).click();
    await analysis.locator(".alloc-seg").first().click();
    await page.getByRole("dialog", { name: "Water" }).waitFor();
    await escape();
    await analysis.getByText("Explore alternative data conditions").click();
    await analysis.getByText("April", { exact: true }).click();
    assert.match(await analysis.innerText(), /zero/);
    await analysis.getByText("Correction", { exact: true }).click();
    assert.match(await analysis.innerText(), /Negative/);
    await analysis.getByText("Collection window", { exact: true }).click();
    await analysis.getByRole("img").first().waitFor();
    await button("Next month", analysis).press("Enter");
    assert.match(await analysis.innerText(), /February 2026/);
    await button("October return overdue").click();
    await page
      .getByRole("dialog", { name: "October return overdue" })
      .waitFor();
    await escape();
    const stations = page.locator("#stations");
    const rows = await stations.locator(".m-group-row").evaluateAll((items) =>
      items.map((row) => {
        const bounds = row.getBoundingClientRect();
        const title = row
          .querySelector(".m-group-row-title")
          .getBoundingClientRect();
        const sub = row
          .querySelector(".m-group-row-sub")
          .getBoundingClientRect();
        const icon = row
          .querySelector(":scope > svg:last-child")
          .getBoundingClientRect();
        return [
          title.top - bounds.top,
          bounds.bottom - sub.bottom,
          (title.top + sub.bottom - icon.top - icon.bottom) / 2,
        ];
      }),
    );
    assert.equal(rows.length, 3);
    for (const [above, below, offset] of rows) {
      assert.ok(
        below >= 9 && Math.abs(above - below) <= 1 && Math.abs(offset) <= 1,
        "Station names and subtitles should be centred beside the chevron",
      );
    }
    await stations.getByText("Simulate station register availability").click();
    await stations.getByText("Error", { exact: true }).click();
    await button("Retry", stations).click();
    await stations.getByRole("button", { name: /Protocol notes and revision diff/ }).click();
    assert.match(await stations.locator(".m-diff-head").innerText(), /May 2026 → June 2026/);
    const mpCsv = stations.getByRole("link", { name: /Download MP protocol CSV/ });
    assert.match(await mpCsv.getAttribute("href") ?? "", /^blob:/);
    assert.equal(await mpCsv.getAttribute("download"), "mp-protocol.csv");
    await stations.getByRole("button", { name: "Changes only", exact: true }).click();
    assert.match(await stations.locator(".m-diff").innerText(), /\+Target samples: 20 per month/);
    await stations.getByRole("button", { name: "Unified", exact: true }).click();
    await stations.getByRole("button", { name: "station register", exact: true }).click();
    const stationDialog = page.getByRole("dialog", { name: "Station register" });
    await stationDialog.waitFor();
    await escape();
    await stationDialog.waitFor({ state: "hidden" });
    await stations.getByRole("searchbox").fill("Lantern");
    await stations.getByText("LB", { exact: true }).last().waitFor();
    const summary = stations.getByRole("region", {
      name: "Lantern Bay station details",
    });
    assert.equal(await stations.locator('.m-group-row-main[aria-current="true"] .m-group-row-title').innerText(), "Lantern Bay");
    const bookmark = button("Bookmark Lantern Bay", summary);
    await bookmark.click();
    assert.equal(await bookmark.getAttribute("aria-pressed"), "true");
    await button("Actions for Lantern Bay", summary).click();
    await page.getByText("View source", { exact: true }).last().waitFor();
    await escape();
    await stations.getByRole("searchbox").fill("West Beach");
    assert.equal(
      await button("Bookmark West Beach", stations).getAttribute(
        "aria-pressed",
      ),
      "false",
    );
    await stations.getByText("No line differences").waitFor();
    const plan = page.locator("#configuration");
    await plan.getByRole("textbox").fill("North pier");
    await button("Save plan", plan).click();
    await page
      .getByRole("region", { name: "Notifications" })
      .getByText("Survey plan saved")
      .waitFor();
    await page.getByRole("tab", { name: "Data quality" }).click();
    await survey.getByRole("progressbar").waitFor();
    await button("Hide figures").click();
    for (const destination of ["Catalogue", "Example"]) {
      if (await button("Open navigation").isVisible()) await button("Open navigation").click();
      await button(destination).click();
    }
    await button("Show figures").waitFor();
    assert.equal(
      await page
        .getByRole("tab", { name: "Data quality" })
        .getAttribute("aria-selected"),
      "true",
    );
    assert.doesNotMatch(await survey.innerText(), /MP-01-|\d+ samples/);
    assert.equal(
      await survey.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
      false,
    );
    if (width === 1440) {
      // Verify all 48 Catalogue entries appear in their group's "On this page" index
      // and every single card declares its engine/foundation provenance and public API.
      await button("Show figures").click();
      await button("Catalogue").click();
      const entries = [];
      for (const group of [
        "Foundations",
        "Controls",
        "Information",
        "Charts",
        "Feedback",
        "Layout and navigation",
      ]) {
        await page.locator(".m-nav-scroll nav").getByRole("button", { name: group, exact: true }).click();
        const groupEntries = await page.locator(".m-nav-index button").allTextContents();
        assert.ok(groupEntries.length > 0, group + " has On this page entries");
        entries.push(...groupEntries);
        const cards = page.locator("main.m-catalogue .m-specimens > div:visible");
        const count = await cards.count();
        assert.equal(count, groupEntries.length, group + " card count matches On this page");
        for (let i = 0; i < count; i++) {
          const card = cards.nth(i);
          const source = (await card.locator(".m-specimen-source").innerText()).trim();
          const api = (await card.locator(".m-specimen-api").innerText()).trim();
          assert.ok(source.length > 0 && api.length > 0, group + " card " + i + " declares provenance");
          if (group === "Charts") assert.match(source, /Apache ECharts/);
        }
      }
      assert.deepEqual(entries.sort(), [...Object.values(coverage).flat(), ...household].sort());
    }
    assert.deepEqual(errors, []);
    console.log(width, "Moonlight Pier passed");
    await page.close();
  }
} finally {
  await browser.close();
}
