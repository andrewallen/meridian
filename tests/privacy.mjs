import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AxeBuilder } from "@axe-core/playwright";
import { openBrowser } from "./browser.mjs";

// Hidden figures come from the Studio fixtures, so a new reading is covered
// without editing this list.
const source = (file) =>
  readFileSync(new URL("../dist/compat/apps/studio/src/" + file, import.meta.url), "utf8");
const processing = source("processing.tsx");
const catalogue = source("catalogue.tsx");
const literal = (text, pattern) => {
  const match = text.match(pattern);
  assert.ok(match, "Fixture not found: " + pattern);
  return Function("return " + match[1])();
};
const counts = literal(processing, /const counts = (\[[^\]]*\])/);
const turnaround = literal(processing, /const turnaround = (\[[^\]]*\])/);
const prior = literal(source("example.tsx"), /const prior = (\[[^\]]*\])/);
const readings = literal(catalogue, /values: (\[[^\]]*\])/);
const samples = Function(
  "counts",
  processing
    .slice(processing.indexOf("export const samples"), processing.indexOf("const turnaround"))
    .replace("export const samples =", "return"),
)(counts);
const shares = [...catalogue.matchAll(/units\(i\s*\?\s*(\d+)\s*:\s*(\d+)\)/g)].flatMap((m) => [+m[1], +m[2]]);
const sample = [...catalogue.slice(catalogue.indexOf("function PrivacySample"), catalogue.indexOf("function Pages")).matchAll(/value: (\d+)/g)].map((m) => +m[1]);
assert.ok(shares.length && sample.length);
const figures = new Set([...counts, ...prior, ...turnaround, ...readings, ...shares, ...sample].filter((n) => n !== null));
for (const start of [0, 6, 9]) {
  const log = samples.filter((s) => s.month >= start);
  const total = log.length;
  const accepted = log.filter((s) => s.outcome === "Accepted").length;
  const pending = log.filter((s) => s.outcome === "Pending").length;
  const retest = total - accepted - pending;
  const target = (12 - start) * 24;
  const water = log.filter((s) => s.material === "Water").length;
  for (const n of [total, accepted, pending, retest, water, total - water, target, target + 6, total - target,
    total + 24, total + 48, total - pending, total + 10 - pending, total + 10 - pending - retest,
    prior.slice(start).reduce((a, b) => a + b, 0)])
    figures.add(n);
}
// Zero and one also appear in fixed scales and identifiers. The geometry
// checks below cover them.
const hidden = [...figures].map(Math.abs).filter((n) => n > 1);
// Geometry and references are checked separately or carry no content.
const skip = new Set(["d", "x", "y", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height",
  "viewbox", "transform", "style", "class", "points", "stroke-width", "stroke-dasharray", "stroke-opacity",
  "fill-opacity", "opacity", "font-size", "dx", "dy", "tabindex", "id", "aria-controls", "aria-labelledby",
  "aria-describedby", "for", "clip-path", "offset", "stop-opacity", "data-slot"]);

async function leaks(locator, label) {
  const found = await locator.evaluateAll((roots, [hidden, skip]) => {
    const tokens = (text) =>
      (text.replace(/(\d),(?=\d{3})/g, "$1").replace(/[\u202f\u00a0]/g, "").match(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w])/g) ?? [])
        .map((n) => Math.abs(+n));
    const out = [];
    for (const root of roots)
      for (const el of [root, ...root.querySelectorAll("*")]) {
        if (el === root || !el.children.length)
          for (const n of tokens(el.textContent ?? "")) if (hidden.includes(n)) out.push("text " + n + ": " + el.textContent.slice(0, 80));
        for (const { name, value } of el.attributes)
          if (!skip.includes(name.toLowerCase()))
            for (const n of tokens(value)) if (hidden.includes(n)) out.push(name + " " + n + ": " + value.slice(0, 80));
      }
    return out;
  }, [hidden, [...skip]]);
  assert.deepEqual(found, [], label);
}

async function uniform(locator, label) {
  const shapes = await locator.evaluateAll((roots) => {
    const bars = new Set(), links = new Set(), nodes = new Set();
    let marks = 0;
    for (const root of roots) {
      marks += root.querySelectorAll('span.m-flow-mark').length;
      // Measure ECharts' own closed ribbons at the exit of the first curve.
      for (const mark of root.querySelectorAll('[data-chart="sankey"] .m-engine path[fill^="var("]')) {
        const path = mark.getAttribute("d");
        marks++;
        if (path.includes("C")) {
          const n = path.match(/-?\d+(?:\.\d+)?/g).map(Number);
          links.add((n[9] - n[7]).toFixed(2));
        } else nodes.add(mark.getBBox().height.toFixed(2));
      }
    }
    // The engine draws the bars themselves, below the layer that takes the pointer.
    for (const root of roots)
      for (const bar of root.querySelectorAll('[data-chart="waterfall"] .m-engine > [aria-hidden] path[fill^="var("]')) {
        const { y, height } = bar.getBBox();
        bars.add([y.toFixed(1), height.toFixed(1)].join());
      }
    const visible = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]).length;
    return {
      marks,
      bars: bars.size, links: links.size, nodes: nodes.size,
      data: visible("[data-scatter], [data-bar], .m-target-fill, .m-target-mark, .m-target-zone, .tl-bar, .plot, td[style*=background]"),
      segments: roots.flatMap((root) => [...root.querySelectorAll(".alloc-seg")]).map((s) => s.style.width),
    };
  });
  assert.ok(shapes.bars <= 1 && shapes.links <= 1 && shapes.nodes <= 1, label + " " + JSON.stringify(shapes));
  assert.equal(shapes.data, 0, label + " renders value marks");
  assert.ok(shapes.segments.every((w) => w === "100%"), label + " allocation shares");
  return shapes;
}

const charts = ".trend, .m-comparison, .m-flow, .m-explore, .m-allocation, .m-interval, .m-relationships, .m-echart";
const browser = await openBrowser();
try {
  // Current Studio must remove even inactive markup when the mask changes.
  // Observe the first commit, before a background Activity can refresh.
  for (const width of [1440, 320]) {
    const page = await browser.newPage({
      viewport: {width, height: 800}, offline: true, reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
    });
    page.setDefaultTimeout(6000);
    const studio = new URL("../dist/index.html", import.meta.url).href;
    await page.goto(studio + "#charts");
    await page.locator("main.m-catalogue [aria-valuetext]").first().waitFor({ state: "attached" });
    await page.goto(studio + "#northbank/cash");
    await page.getByRole("heading", {name:"Cash forecast", level:1}).waitFor();
    assert.ok(await page.locator("main.m-catalogue [aria-valuetext]").count() > 0);
    const residual = await page.evaluate(() => new Promise(resolve => {
      const toggle = document.querySelector('.m-workspace-actions button[aria-label="Hide figures"]');
      const observer = new MutationObserver(() => {
        if (toggle.getAttribute("aria-pressed") !== "true") return;
        observer.disconnect();
        resolve(document.querySelectorAll("main.m-catalogue .m-specimens, main.m-workspace-main table, main.m-workspace-main [aria-valuetext]").length);
      });
      observer.observe(toggle, {attributes:true});
      toggle.click();
    }));
    assert.equal(residual, 0, "No retained Catalogue examples or Northbank data at mask time");
    await page.goto(studio + "#charts");
    await page.getByRole("heading", {name:"Charts", level:1}).waitFor();
    await leaks(page.locator("main.m-catalogue :is(" + charts + ")"), width + " current masked charts");
    await page.getByRole("button", {name:"Show figures", exact:true}).click();
    await page.locator("main.m-catalogue [aria-valuetext]").first().waitFor({state:"attached"});
    await page.close();
  }

  // The frozen legacy host intentionally keeps inactive examples mounted.
  for (const width of [1440, 320]) {
    const context = await browser.newContext({
      offline: true,
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
    const load = (hash) => page.goto(new URL("../dist/compat/apps/studio/dist/index.html#" + hash, import.meta.url).href);
    const audit = async (label) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(violations.map((v) => [v.id, v.nodes.map((n) => n.target)]), [], label);
    };

    // Studio starts with figures visible. Shift+M toggles masking outside inputs.
    await load("charts");
    const toggle = page.locator('.m-workspace-actions button[aria-pressed]');
    await button("Hide figures").waitFor();
    assert.equal(await toggle.getAttribute("aria-keyshortcuts"), "Shift+M");
    await page.locator("#component-Waterfall-chart [data-chart-tip]").first().waitFor();
    await page.keyboard.press("Shift+M");
    await button("Show figures").waitFor();
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    await page.keyboard.press("Shift+M");
    await button("Hide figures").waitFor();
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await page.keyboard.press("Shift+M");
    await button("Show figures").waitFor();

    // Every catalogue chart renders its concealed form with no hidden figure.
    const specimens = page.locator("main.m-catalogue .m-specimens > div:visible");
    assert.equal(await specimens.count(), 14);
    for (let i = 0; i < 14; i++) {
      const specimen = specimens.nth(i);
      const title = await specimen.locator("h2, h3").first().innerText();
      const parts = specimen.locator(charts);
      assert.ok(await parts.count(), title + " renders a concealed chart");
      await leaks(parts, width + " " + title);
      await uniform(parts, width + " " + title);
    }
    const flow = await uniform(page.locator("#component-Sankey-diagram .m-flow"), "Sankey");
    assert.ok(flow.marks > 5 && flow.links === 1 && flow.nodes === 1, "Sankey links and nodes share one size");
    const steps = await uniform(page.locator("#component-Waterfall-chart .m-flow"), "Waterfall");
    assert.ok(steps.marks >= 5 && steps.bars === 1, "Waterfall bars share one height");
    // An unknown adjustment looks the same as a known one.
    const waterfall = page.locator("#component-Waterfall-chart");
    await button("Explore reconciliation scenarios", waterfall).click();
    for (const scenario of ["Missing adjustment", "Late delivery"]) {
      await waterfall.getByRole("radio", { name: scenario, exact: true }).click();
      await leaks(waterfall.locator(charts), scenario);
      assert.equal((await uniform(waterfall.locator(".m-flow"), scenario)).bars, 1, scenario);
      assert.doesNotMatch(await waterfall.innerText(), /Unknown|Selected ·/);
    }
    // Concealed marks are readable but not selectable.
    const flowMark = page.locator("#component-Sankey-diagram .m-flow-mark").first();
    assert.equal(await flowMark.getAttribute("role"), "img");
    assert.match(await flowMark.getAttribute("aria-label"), /Hidden/);
    await audit(width + " masked charts");

    // Masked search offers what revealed search offers, with no hidden figure.
    const searchView = async () => {
      await page.keyboard.press("Control+k");
      const field = page.getByRole("combobox", { name: "Search" });
      const dialog = page.locator("dialog.cmd-backdrop");
      const seen = [];
      for (const query of ["", "sample", "chart", "xyz123"]) {
        await field.fill(query);
        seen.push(await dialog.ariaSnapshot());
        await leaks(dialog, width + " search " + query);
      }
      await page.keyboard.press("Escape");
      await field.waitFor({ state: "hidden" });
      return seen;
    };
    const maskedSearch = await searchView();

    // Revealing restores the figures and the earlier display choices.
    await button("Show figures").click();
    await page.locator("#component-Waterfall-chart [data-chart-tip]").first().waitFor();
    assert.deepEqual(maskedSearch, await searchView());

    // The Example view hides the same figures through the same state.
    await load("example");
    await page.locator("#samples .plot").waitFor();
    const views = ["Year-on-year comparison", "Monthly materials", "Material shares", "Collection window"];
    for (const view of views) {
      if (width === 320 && view !== views[0]) break;
      await page.locator("#analysis").getByText(view, { exact: true }).click();
      await page.keyboard.press("Shift+M");
      await button("Show figures").waitFor();
      const parts = page.locator(
        "#samples .trend, #analysis :is(.m-comparison, .m-allocation, .m-interval), #processing :is(.m-flow, .m-explore), #stations :is(.m-flow, .m-echart)",
      );
      assert.ok((await parts.count()) >= 4);
      // React schedules the frozen host's hidden Activity trees separately.
      // First check the visible surface, then require stale readers to be
      // removed and check *every* chart, including the retained inactive DOM.
      await leaks(parts.filter({visible:true}), width + " visible Example · " + view);
      await parts.locator("[aria-valuetext]").first().waitFor({state:"detached"});
      await leaks(parts, width + " Example · " + view);
      await uniform(parts, width + " Example · " + view);
      assert.equal(await page.locator("#register table").count(), 0);
      assert.doesNotMatch(await page.locator("main.m-workspace-main").innerText(), /\d+ samples|MP-\d\d-/);
      if (view === views[0]) await audit(width + " masked example");
      await button("Show figures").click();
      await page.locator("#samples .plot").waitFor();
    }

    if (width === 1440) {
      // Shift+M does nothing in a text field.
      await load("charts");
      await page.getByRole("button", { name: "Controls" }).first().click();
      const field = page.getByRole("searchbox", { name: "Sample search" });
      await field.fill("");
      await field.press("Shift+M");
      assert.equal(await field.inputValue(), "M");
      await button("Hide figures").waitFor();

      // Changing the masked state in either direction closes record previews,
      // dialogues and inspector content.
      await load("overlays");
      const overlays = page.locator("#component-Overlays");
      await button("Small popover", overlays).click();
      const preview = page.getByRole("dialog", { name: "May 2026" });
      await preview.waitFor();
      await page.keyboard.press("Shift+M");
      await preview.waitFor({ state: "hidden" });
      // Revealing closes the inspector as well.
      await button("Inspector sidebar", overlays).click();
      const inspector = page.locator("aside.m-workspace-inspector");
      const heading = inspector.getByRole("heading", { name: "May 2026" });
      await heading.waitFor();
      assert.equal(await inspector.getAttribute("data-open"), "true");
      await button("Show figures").click();
      await heading.waitFor({ state: "detached" });
      assert.equal(await inspector.getAttribute("data-open"), "false");
      await button("Inspector sidebar", overlays).click();
      await heading.waitFor();
      await page.keyboard.press("Shift+M");
      await heading.waitFor({ state: "detached" });
      assert.equal(await inspector.getAttribute("data-open"), "false");
      await button("Show figures").click();
      await button("Large popup", overlays).click();
      await preview.waitFor();
      await page.keyboard.press("Shift+M");
      await preview.waitFor({ state: "hidden" });
      await button("Show figures").click();

      // A local state starts masked on every load, and an enclosing mask
      // still conceals it after a local reveal.
      const local = page.locator("#component-Privacy-state");
      await local.getByText("Hidden", { exact: true }).first().waitFor();
      await button("Show sample figures", local).click();
      await local.getByText("14 units", { exact: true }).waitFor();
      await page.keyboard.press("Shift+M");
      await local.getByText("Hidden", { exact: true }).first().waitFor();
      assert.doesNotMatch(await local.innerText(), /14 units/);
      await button("Show figures").click();
      await local.getByText("14 units", { exact: true }).waitFor();
      await page.reload();
      await local.getByText("Hidden", { exact: true }).first().waitFor();
      await button("Show sample figures", local).waitFor();
      await button("Hide figures").waitFor();

      // Shared PrivacyScope automatically conceals DocumentView, DiffView and ExternalLink.
      await load("timeline");
      const docEntry = page.locator("#component-Document");
      await docEntry.getByText("Verify tide gauge calibration").waitFor();
      await page.keyboard.press("Shift+M");
      await button("Show figures").waitFor();
      assert.doesNotMatch(await docEntry.innerText(), /Verify tide gauge calibration|Target samples: 20/);
      assert.equal(await docEntry.locator(".m-diff-line").count(), 0);
      await button("Show figures").click();
      await docEntry.getByText("Verify tide gauge calibration").waitFor();

      await load("example");
      const stations = page.locator("#stations");
      await stations.getByRole("button", { name: /Protocol notes and revision diff/ }).click();
      await stations.getByRole("link", { name: /Download MP protocol CSV/ }).waitFor();
      await page.keyboard.press("Shift+M");
      await button("Show figures").waitFor();
      assert.doesNotMatch(await stations.innerText(), /Target samples: 20 per month/);
      assert.equal(await stations.locator('a[href^="blob:"]').count(), 0);
      await button("Show figures").click();
      await stations.getByRole("link", { name: /Download MP protocol CSV/ }).waitFor();
    }
    assert.deepEqual(errors, []);
    await context.close();
  }

  // Idle re-masking runs on Playwright's clock instead of real minutes.
  const context = await browser.newContext({ offline: true, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await page.goto(new URL("../dist/compat/apps/studio/dist/index.html#charts", import.meta.url).href);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const minutes = (n) => page.clock.runFor(n * 60_000);
  await button("Hide figures").waitFor();
  // Off by default: nothing happens without the setting.
  await minutes(20);
  await button("Hide figures").waitFor();
  await button("Settings").click();
  const settings = page.getByRole("dialog", { name: "Settings" });
  const idle = settings.getByRole("group", { name: "Hide figures when idle" });
  assert.equal(await idle.getByRole("button", { pressed: true }).innerText(), "Off");
  await idle.getByRole("button", { name: "5 minutes", exact: true }).click();
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "hidden" });
  await minutes(4);
  await page.mouse.move(400, 300);
  await page.mouse.move(420, 320);
  await minutes(4);
  await button("Hide figures").waitFor();
  await page.keyboard.press("ArrowDown");
  await minutes(4.9);
  await button("Hide figures").waitFor();
  await minutes(0.2);
  await button("Show figures").waitFor();
  // Activity while masked does nothing. The visible control reveals.
  await page.mouse.move(300, 300);
  await minutes(6);
  await button("Show figures").click();
  await button("Hide figures").waitFor();
  // Time in a hidden tab counts as idle, even when its timers are throttled.
  const now = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(now + 6 * 60_000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await button("Show figures").waitFor();
  // Appearance defaults leave idle privacy untouched. Its own reset turns it off.
  await button("Show figures").click();
  await button("Settings").click();
  await settings.getByRole("button", { name: "Dark", exact: true }).click();
  await settings.getByRole("button", { name: "Restore defaults" }).click();
  assert.equal(await idle.getByRole("button", { pressed: true }).innerText(), "5 minutes");
  await settings.getByRole("button", { name: "Reset idle time" }).click();
  assert.equal(await idle.getByRole("button", { pressed: true }).innerText(), "Off");
  await page.keyboard.press("Escape");
  await minutes(30);
  await button("Hide figures").waitFor();
  assert.deepEqual(errors, []);
  await context.close();
  console.log("Privacy masking passed: shared state, concealed charts, shortcut, dismissal and idle re-masking.");
} finally {
  await browser.close();
}
