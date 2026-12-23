import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
const browser = await openBrowser();
// Scrolling dismisses a reading, so centre the target and let layout settle before reading.
const rest = async (page, target) => {
  await target.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForTimeout(150);
};
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height: 900 },
      colorScheme: width === 320 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const go = (hash) =>
      page.goto(new URL("../dist/compat/apps/studio/dist/index.html#" + hash, import.meta.url).href);
    await go("charts");
    const button = (scope, name) =>
      scope.getByRole("button", { name, exact: true });
    const escape = () => page.keyboard.press("Escape");
    const component = (name) => page.locator("#component-" + name);
    const pop = page.locator(".m-preview[data-open],dialog.m-dialog[open]");
    // Every catalogue chart entry renders via Apache ECharts.
    const chartEntries = page.locator("main.m-catalogue .m-specimens > div:visible");
    assert.equal(await chartEntries.count(), 14);
    for (let i = 0; i < 14; i++) {
      const entry = chartEntries.nth(i);
      assert.equal(await entry.locator(".m-engine > svg").count(), 0, "No extra SVG drawing layer");
      const title = await entry.locator("h2, h3").first().innerText();
      // Relationship diagram switches to a button list on narrow viewports.
      if (width === 320 && title === "Relationship diagram") continue;
      await entry.locator(".m-engine > [aria-hidden] svg, .m-echart svg").first().waitFor();
    }
    const target = component("Target-bar");
    const track = await target.locator(".m-target-track").boundingBox();
    const fill = await target.locator(".m-engine path[fill='var(--series-1)']").boundingBox();
    assert.ok(Math.abs(fill.width - (track.width - 18) * 233 / 320) < 2, "Actual fills its share of the target scale");
    assert.ok(await target.locator(".m-engine svg").evaluate(el => el.getBoundingClientRect().width === el.width.baseVal.value),
      "Button icon rules must not shrink the target chart");
    // Exercise the analytical interactions catalogue and EChart additions.
    const interactions = component("Analytical-interactions");
    for (const mode of ["Trace", "Explain", "Explore", "Investigate", "Compare"]) {
      await button(interactions, mode).click();
      await interactions.locator(".m-echart svg").first().waitFor();
    }
    if (width === 320) {
      // Radar axis labels must fit inside the narrow plot without clipping.
      const clipped = await interactions.locator(".m-echart-plot").first().evaluate((host) => {
        const bounds = host.getBoundingClientRect();
        return [...host.querySelectorAll("svg text")]
          .map((el) => ({ text: el.textContent, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.left < bounds.left - 2 || rect.right > bounds.right + 2)
          .map(({ text }) => text);
      });
      assert.deepEqual(clipped, [], "Radar labels clipped at 320px");
    }
    const additions = component("Additional-ECharts");
    await button(additions, "Turnaround boxplot").click();
    await additions.locator(".m-echart svg").first().waitFor();
    await button(additions, "View data").click();
    assert.match(await additions.getByRole("table", { name: "Quarterly turnaround distribution" }).innerText(), /Median/);
    await button(additions, "View chart").click();
    await additions.locator(".m-echart svg").first().waitFor();
    await button(additions, "Station network").click();
    await additions.locator(".m-echart svg").first().waitFor();
    if (width === 320) {
      const clippedGraph = await additions.locator(".m-echart-plot").first().evaluate((host) => {
        const bounds = host.getBoundingClientRect();
        return [...host.querySelectorAll("svg text")]
          .map((el) => ({ text: el.textContent, rect: el.getBoundingClientRect() }))
          .filter(({ rect }) => rect.left < bounds.left - 2 || rect.right > bounds.right + 2)
          .map(({ text }) => text);
      });
      assert.deepEqual(clippedGraph, [], "Station network labels clipped at 320px");
    }
    const networkSlider = additions.getByRole("slider").first();
    await rest(page, networkSlider);
    await networkSlider.press("Enter");
    await pop.waitFor();
    assert.match(await pop.innerText(), /Coastal transfer network/);
    await escape();
    await pop.waitFor({ state: "hidden" });
    await additions.getByRole("combobox", { name: "Availability" }).click();
    await page.getByRole("option", { name: "Addition via EChart" }).click();
    await additions
      .getByRole("table", { name: "Apache ECharts reference" })
      .getByRole("button", { name: "Radar profile", exact: true })
      .click();
    await pop.waitFor();
    assert.match(await pop.innerText(), /option\.html#series-radar/);
    await escape();
    await pop.waitFor({ state: "hidden" });
    await additions.getByRole("combobox", { name: "Availability" }).click();
    await page.getByRole("option", { name: "All types" }).click();
    if (width === 1440) {
      // Trace interaction link lands directly on Laboratory review · Flow.
      await button(interactions, "Trace").click();
      await button(interactions, "See in Moonlight Pier · Laboratory review · Flow").click();
      await page.locator("#processing [data-chart='sankey'] svg").first().waitFor();
      await go("charts");
      await page.locator("#component-Analytical-interactions").waitFor();
    }
    for (const name of ["Line-and-area-chart", "Bar-chart", "Scatter-plot"]) {
      const panel = component(name);
      const slider = panel.getByRole("slider").last();
      await rest(page, slider);
      const heading = panel.locator(".m-chart-slot").locator("..");
      const before = await heading.innerText();
      await panel.locator(".m-key-hint").waitFor({state:"hidden"});
      await slider.press("ArrowLeft");
      await panel.locator(".m-key-hint").waitFor();
      await panel.locator(".m-chart-tip:visible").waitFor();
      assert.equal(await heading.innerText(), before);
      await escape();
      await panel.locator(".m-chart-tip:visible").waitFor({state:"hidden"});
    }
    const sankeyNode = '.m-flow-mark:visible .m-engine path[d*="A"][fill^="var("]';
    const sankeyLink = '.m-flow-mark:visible .m-engine path[d*="C"][fill^="var("]';
    const hover = async (host, selector, expected) => {
      const mark = host.locator(selector).first();
      await mark.evaluate((e) =>
        e.scrollIntoView({ block: "center", inline: "center" }),
      );
      await mark.hover();
      const tip = page.locator(".m-chart-tip:visible, .m-echart-tip:visible");
      await tip.waitFor();
      assert.match(await tip.innerText(), expected, selector);
      assert(
        await tip.evaluate((e) => {
          const r = e.getBoundingClientRect();
          return (
            getComputedStyle(e).backgroundColor === "rgb(17, 17, 17)" &&
            r.left >= 0 &&
            r.right <= innerWidth &&
            r.top >= 0 &&
            r.bottom <= innerHeight
          );
        }),
        selector,
      );
      await escape();
      await tip.waitFor({ state: "hidden" });
      await page.mouse.move(10, 10);
      await mark.hover();
      await tip.waitFor();
      await page.mouse.move(10, 10);
      await tip.waitFor({ state: "hidden" });
    };
    for (const [key, selector, expected] of [
      ["Line-and-area-chart", ".plot input", /·/],
      ["Bar-chart", '[data-bar="a-5"]', /Water/],
      ["Waterfall-chart", ".m-flow-mark", /Received · 233 samples/],
      ["Sankey-diagram", sankeyNode, /Water · 153 samples/],
      [
        "Sankey-diagram",
        sankeyLink,
        /Water → Coastal lab · 153 samples/,
      ],
      ["Target-bar", ".m-target-fill", /233 · Target 288/],
      ["Target-bar", ".m-target-mark", /Target · 288/],
      ["Target-bar", ".m-target-projection", /Forecast · 257/],
      ["Scatter-plot", "[data-scatter]", /Days to log/],
      ["Matrix", ".m-matrix-hit", /Moonlight Pier · Q1/],
      ["Allocation-bar", ".alloc-seg", /East · 3 units/],
      ["Range-bar", ".tl-bar", /Monitoring window · 20% – 75%/],
      [
        "Relationship-diagram",
        width === 320 ? ".m-relationship-list button" : ".onto-node",
        /East · Measured/,
      ],
    ])
      await hover(component(key), selector, expected);
    async function pointerCheck(panel, selector) {
      const shape = panel.locator(selector).first();
      await shape.evaluate((e) =>
        e.scrollIntoView({ block: "center", inline: "center" }),
      );
      await shape.hover();
      await page.mouse.down();
      const outline = await shape.evaluate(
        (e) => getComputedStyle(e.closest(".m-flow-mark,button")).outlineStyle,
      );
      await page.mouse.up();
      assert.equal(outline, "none", selector);
      if (selector.includes("flow-mark")) {
        await pop.waitFor();
        await escape();
        await pop.waitFor({ state: "hidden" });
      }
    }
    if (width === 1440) {
      await pointerCheck(component("Waterfall-chart"), ".m-flow-mark");
      await pointerCheck(component("Sankey-diagram"), sankeyNode);
      await pointerCheck(component("Sankey-diagram"), sankeyLink);
      await pointerCheck(component("Relationship-diagram"), ".onto-node");
    } else {
      for (const name of ["Waterfall-chart", "Sankey-diagram", "Matrix"]) {
        const scroll = component(name).locator(".m-flow-scroll").first();
        await scroll.evaluate((e) => (e.scrollLeft = 0));
        await component(name).locator("[data-more-right]").waitFor();
        await scroll.evaluate((e) => (e.scrollLeft = e.scrollWidth));
        await component(name)
          .locator("[data-more-left]:not([data-more-right])")
          .waitFor();
        await scroll.evaluate((e) => (e.scrollLeft = 0));
      }
    }
    for (const [key, mark, settings, word] of [
      ["Waterfall-chart", ".m-flow-mark", "Waterfall settings", "Accepted"],
      ["Sankey-diagram", ".m-flow-mark", "Sankey settings", "Sediment"],
      ["Target-bar", ".m-target-control", "Target bar settings", "Forecast"],
      [
        "Scatter-plot",
        "[data-scatter]",
        "Scatter plot settings",
        "Sediment samples",
      ],
      ["Matrix", ".m-matrix-hit", null, "Complete"],
    ]) {
      const panel = component(key);
      await panel.scrollIntoViewIfNeeded();
      if (process.env.SHOTS)
        await panel.screenshot({ path: key + width + ".png" });
      const item = panel.locator(mark).first();
      await item.scrollIntoViewIfNeeded();
      if (key === "Scatter-plot") await item.click();
      else await item.press("Enter");
      await pop.waitFor();
      assert.match(await pop.innerText(), /Moonlight Pier/);
      await escape();
      await pop.waitFor({ state: "hidden" });
      if (mark === ".m-flow-mark") {
        await panel.locator(".m-flow-mark:focus-visible").waitFor();
        assert(
          await item.evaluate(
            (e) =>
              document.activeElement === e &&
              getComputedStyle(e).outlineStyle === "solid",
          ),
        );
        if (key === "Sankey-diagram") {
          for (const key of ["Home", "ArrowRight", "End"]) {
            await item.press(key);
            const tip = panel.getByRole("tooltip");
            await tip.waitFor();
            assert.equal(await tip.innerText(), await item.getAttribute("aria-valuetext"));
            const box = await tip.boundingBox();
            assert.ok(box.x >= 0 && box.x + box.width <= width, "Flow reading fits the viewport");
          }
          await item.press("Enter");
          await pop.waitFor();
          await escape();
          await pop.waitFor({state:"hidden"});
          assert.ok(await item.evaluate(el => document.activeElement === el));
        } else {
          await page.keyboard.press("Tab");
          await page.locator(".m-floating-reading").waitFor();
          await escape();
          await page.locator(".m-floating-reading").waitFor({state:"hidden"});
          assert(
            await panel
              .locator(mark)
              .nth(1)
              .evaluate((e) => document.activeElement === e),
          );
        }
      }
      if (settings) {
        await button(panel, settings).click();
        const toggle = page.getByRole("switch").last();
        await toggle.click();
        assert.equal(await toggle.isChecked(), false);
        await button(page, "Restore defaults").click();
        assert.equal(await toggle.isChecked(), true);
        await escape();
      }
      if (settings || key === "Matrix") {
        await button(panel, "View data").click();
        assert.match(
          await panel.getByRole("table").innerText(),
          new RegExp(word, "i"),
        );
        await button(panel, "View chart").click();
      }
      assert(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        key,
      );
      console.log(width, key, "passed");
    }
    const chart = component("Bar-chart");
    for (const mode of ["stacked", "percentage", "grouped"]) {
      await button(chart, "Bar chart settings").click();
      await page.getByLabel("Arrangement").selectOption(mode);
      await escape();
      await button(chart, "View data").click();
      const table = await chart.getByRole("table").innerText();
      assert.match(table, /Water/);
      assert.match(table, /Sediment/);
      assert.equal(table.includes("%"), mode === "percentage");
      await button(chart, "View chart").click();
    }
    await page.goto("about:blank");
    await go("example");
    const lab = page.locator("#processing");
    const analysisTabs = page.locator("#analysis .m-chart-heading .m-toggle-choice");
    if (width === 320) {
      for (const panel of [page.locator("#analysis"), lab]) {
        const centres = await panel.evaluate(el =>
          ["h2", ".m-chart-slot"].map(selector => {
            const box = el.querySelector(selector).getBoundingClientRect();
            return box.top + box.height / 2;
          }));
        assert.ok(Math.abs(centres[0] - centres[1]) < 1);
      }
      const bottom = () => analysisTabs.evaluate(el =>
        el.getBoundingClientRect().bottom - el.closest("#analysis").getBoundingClientRect().top);
      const initial = await bottom();
      for (const label of ["Monthly materials", "Material shares", "Collection window", "Year-on-year comparison"]) {
        await button(analysisTabs, label).click();
        assert.equal(await bottom(), initial, label);
      }
    } else {
      // Linked views echo a reading. Only one chart is ever read directly.
      const direct = ".m-chart-tip:not([data-linked-reading])";
      await page.locator("#samples .m-engine > [aria-hidden] svg").first().waitFor();
      const slider = page.locator("#samples").getByRole("slider");
      await rest(page, slider);
      await slider.press("ArrowLeft");
      await page.locator("#samples " + direct).waitFor();
      const bar = page.locator("#analysis [data-bar]").first();
      await bar.hover();
      await page.locator("#analysis " + direct).waitFor();
      assert.equal(await page.locator(direct + ":visible").count(), 1);
      await page.mouse.move(10, 10);
      await rest(page, slider);
      await slider.press("ArrowRight");
      await page.locator("#samples " + direct).waitFor();
      await page.locator("main.m-workspace-main").evaluate(el => el.scrollTop += 80);
      await page.locator("#samples " + direct).waitFor({state:"hidden"});
    }
    await hover(lab, ".m-target-fill:visible", /233 · Target 288/);
    const views = page.locator("#analysis");
    await views.getByText("Collection window", { exact: true }).click();
    await hover(views, ".tl-bar", /January 2026 · Collection days 6–20/);
    if (width === 1440) {
      await lab.getByText("Reconciliation", { exact: true }).click();
      await pointerCheck(lab, ".m-flow-mark:visible");
      await button(lab, "Waterfall settings").click();
      await page.getByRole("switch", { name: "Target line" }).click();
      await escape();
      await lab.getByText("Flow", { exact: true }).click();
      assert.equal(await lab.locator(".m-chart-slot .m-chart-actions:visible").count(), 1);
      await pointerCheck(lab, sankeyLink);
      await lab.getByText("Reconciliation", { exact: true }).click();
      await button(lab, "Waterfall settings").click();
      assert.equal(
        await page.getByRole("switch", { name: "Target line" }).isChecked(),
        false,
      );
      await escape();
    }
    for (const name of [
      "Reconciliation",
      "Flow",
      "Turnaround",
      "Performance",
    ]) {
      await lab.getByText(name, { exact: true }).first().click();
      assert(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      if (name === "Reconciliation")
        assert.match(
          await lab.innerText(),
          /199 accepted, 4 awaiting retest and 30 pending/,
        );
      if (name === "Flow") assert.match(await lab.innerText(), /233 samples/);
    }
    await page
      .locator("#analysis")
      .getByText("Monthly materials", { exact: true })
      .click();
    const analysis = page.locator("#analysis");
    await button(analysis, "Bar chart settings").click();
    await page.getByLabel("Arrangement").selectOption("percentage");
    await escape();
    await analysis.getByText("Material shares", { exact: true }).click();
    assert.match(await analysis.innerText(), /65.7%/);
    await analysis.getByText("Monthly materials", { exact: true }).click();
    await button(analysis, "Bar chart settings").click();
    assert.equal(
      await page.getByLabel("Arrangement").inputValue(),
      "percentage",
    );
    await escape();
    await button(analysis, "View data").click();
    assert.match(await page.locator("#analysis table").innerText(), /Water/);
    for (const [period, count, quarters] of [
      ["Last six months", 132, 2],
      ["Last three months", 57, 1],
    ]) {
      await page.getByRole("combobox", { name: "Period", exact: true }).click();
      await page.getByRole("option", { name: period, exact: true }).click();
      assert.match(
        await lab.innerText(),
        new RegExp(count + " samples received"),
      );
      assert.equal(
        await page
          .locator("#stations .m-matrix-cell")
          .count(),
        quarters * 3,
      );
      await lab.getByText("Flow", { exact: true }).first().click();
      assert.match(await lab.innerText(), new RegExp(count + " samples"));
    }
    await button(page, "Hide figures").click();
    // Masked charts switch to their concealed form instead of leaving the page.
    await page.locator("#processing .m-flow-note:visible").first().waitFor();
    assert.doesNotMatch(
      (await page.locator("#processing, #stations, #analysis").allInnerTexts()).join(" "),
      /\b57\b|\d+ samples/,
    );
    assert.equal(
      await page
        .locator("#processing [data-chart-tip],#stations .m-matrix-cell,#analysis table:visible,#analysis [data-bar]")
        .count(),
      0,
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
