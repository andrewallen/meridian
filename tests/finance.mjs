import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
import { openBrowser } from "./browser.mjs";

// The funding page and chart engine cover reconciled figures, pointer and
// keyboard reading, drilling, cross-filtering, masking, themes and narrow width.
const url = new URL("../dist/compat/apps/studio/dist/index.html#finance", import.meta.url).href;
const browser = await openBrowser();
const amount = (text) => Number(text.replace("−", "-").replace(/[£,+]/g, ""));

async function open(options) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }, offline: true, reducedMotion: "reduce", ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto(url);
  const finance = page.locator("main#finance");
  await finance.locator(".m-echart svg").nth(5).waitFor();
  const kind = (name) => finance.locator(`.m-echart[data-kind=${name}]`);
  const plot = (name) => kind(name).getByRole("slider").first();
  const read = (name) => plot(name).getAttribute("aria-valuetext");
  const section = (name) => finance.locator("section:not(:has(section))").filter({ has: page.locator(`.m-echart[data-kind=${name}]`) });
  const table = async (name) => {
    await section(name).getByRole("button", { name: "View data" }).click();
    const rows = await kind(name).locator("tbody tr").evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent)));
    await section(name).getByRole("button", { name: "View chart" }).click();
    await kind(name).locator("svg").first().waitFor();
    return rows;
  };
  return { page, finance, kind, plot, read, section, table, errors };
}
const drawn = async (scope, first) => {
  const labels = () => scope.locator("svg text").evaluateAll((els) => els.map((el) => el.textContent));
  const end = Date.now() + 3000;
  while (!(await labels()).includes(first) && Date.now() < end) await new Promise((done) => setTimeout(done, 40));
  // Outlast any animation, which once erased the blocks as it finished.
  await new Promise((done) => setTimeout(done, 700));
  assert.ok((await labels()).includes(first), first + " stays drawn: " + (await labels()).join(", "));
};
const tip = (scope) => scope.locator(".m-echart-reading:visible");

async function reconciled() {
  const { page, table, errors } = await open();
  const history = await table("history"), movement = await table("movement"),
    flow = await table("flow"), parts = await table("composition"),
    calendar = await table("calendar"), projection = await table("projection");
  const wealth = amount(history.at(-1).at(-1));
  assert.equal(history.length, 40);
  for (const row of history)
    assert.equal(row.slice(1, -1).reduce((sum, v) => sum + amount(v), 0), amount(row.at(-1)), row[0]);
  assert.equal(amount(movement[0][1]), amount(history.at(-5).at(-1)));
  assert.equal(movement.slice(0, -1).reduce((sum, r) => sum + amount(r[1]), 0), wealth);
  assert.equal(amount(movement.at(-1)[1]), wealth);
  assert.equal(parts.reduce((sum, r) => sum + amount(r[1]), 0), wealth);
  const into = flow.filter((r) => r[1] === "Annual funding"), out = flow.filter((r) => r[0] === "Annual funding");
  const total = (rows) => rows.reduce((sum, r) => sum + amount(r[2]), 0);
  assert.equal(total(into), total(out));
  const everyday = out.filter((r) => ["Field consumables", "Boat & travel", "External assays", "Site maintenance"].includes(r[1]));
  // A missing day is named, never counted as zero.
  assert.equal(calendar.length, 365);
  assert.deepEqual(calendar.filter((r) => r[1] === "No record").map((r) => r[0]), ["12 Oct 2026", "13 Oct 2026", "14 Oct 2026"]);
  assert.ok(calendar.some((r) => r[1] === "£0.00"));
  const pence = calendar.filter((r) => r[1] !== "No record").reduce((sum, r) => sum + Math.round(amount(r[1]) * 100), 0);
  assert.equal(pence, total(everyday) * 100);
  assert.equal(amount(projection.filter((r) => r[1] !== "—").at(-1)[1]), wealth);
  for (const r of projection.filter((row) => row[1] === "—"))
    assert.ok(amount(r[2]) <= amount(r[3]) && amount(r[3]) <= amount(r[4]));
  assert.deepEqual(errors, []);
  await page.close();
}

async function explored() {
  const { page, finance, kind, plot, read, errors } = await open();
  // Pointer reading, one at a time across charts.
  const history = plot("history");
  await history.scrollIntoViewIfNeeded();
  let box = await history.boundingBox();
  await page.mouse.move(box.x + box.width * 0.6, box.y + 120);
  await tip(finance).waitFor();
  assert.match(await tip(finance).innerText(), /Total[\s\S]*£/);
  // Zoom by dragging the handle. The first date on the axis changes.
  const historyAxis = kind("history").locator("svg");
  const waitForZoom = async previous => {
    // ECharts updates SVG on a later animation frame. Check the actual axis
    // labels, so a pointer or tooltip change alone cannot satisfy this test.
    await page.waitForFunction(({ svg, labels }) => svg.textContent !== labels,
      { svg: await historyAxis.elementHandle(), labels: previous });
  };
  const before = await historyAxis.textContent();
  await page.mouse.move(box.x + 12, box.y + box.height - 18);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 18, { steps: 6 });
  await page.mouse.up();
  await waitForZoom(before);

  // The keyboard can leave the zoomed window and take it along, and zoom too.
  await history.focus();
  await page.waitForTimeout(100);
  await page.keyboard.press("Home");
  assert.match(await read("history"), /^31 Mar 2017/);
  await tip(finance).waitFor();
  const wide = await historyAxis.textContent();
  await page.keyboard.press("+");
  await waitForZoom(wide);
  await page.keyboard.press("Escape");

  // Every kind reads by keyboard, shows the same reading and lets go.
  for (const name of ["history", "movement", "flow", "calendar", "composition", "projection"]) {
    const chart = plot(name);
    await page.mouse.move(2, 2);
    await chart.scrollIntoViewIfNeeded();
    await chart.focus();
    // Scrolling closes a reading, so let the page settle first.
    await page.waitForTimeout(100);
    await page.keyboard.press("Home");
    const first = await read(name);
    await page.keyboard.press("ArrowRight");
    assert.notEqual(await read(name), first, name);
    await tip(finance).waitFor();
    assert.equal(await tip(finance).count(), 1, name);
    const title = await tip(finance).locator("strong").innerText();
    assert.ok((await read(name)).startsWith(title), name + ": " + title + " / " + (await read(name)));
    await page.keyboard.press("End");
    assert.equal(await chart.getAttribute("aria-valuenow"), await chart.getAttribute("aria-valuemax"));
    await page.keyboard.press("Escape");
    await tip(finance).waitFor({ state: "hidden" });
  }
  // Arrow keys follow the calendar: a week across, a day down.
  await plot("calendar").focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  assert.match(await read("calendar"), /^8 Jan 2026/);
  await page.keyboard.press("ArrowDown");
  assert.match(await read("calendar"), /^9 Jan 2026/);

  // The drawing must match the reading, so check the labels it shows.
  const blocks = (first) => drawn(kind("composition"), first);
  await blocks("Endowment");
  // Open a block by keyboard, then by pointer, and return by key and trail.
  const parts = plot("composition"), trail = kind("composition").getByRole("navigation");
  await parts.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  assert.match(await trail.innerText(), /All[\s\S]*Endowment/);
  assert.match(await read("composition"), /^Core endowment, Amount £128,000/);
  await blocks("Core endowment");
  assert.ok(await parts.evaluate((el) => el === document.activeElement));
  await page.keyboard.press("Enter");
  assert.match(await read("composition"), /^Global index/);
  await blocks("Global index");
  await page.keyboard.press("Backspace");
  assert.match(await read("composition"), /^Core endowment/);
  await trail.getByRole("button", { name: "All" }).click();
  await kind("composition").locator("svg text").filter({ hasText: "Equipment fund" }).click();
  assert.match(await read("composition"), /^Water analysers/);
  await blocks("Water analysers");

  // Choosing a flow filters the calendar. Income has no days to show.
  const flow = plot("flow");
  await flow.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  assert.equal(await plot("calendar").getAttribute("aria-label"), "Field operations spending by day");
  while (!(await read("flow")).startsWith("Field consumables")) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  assert.equal(await plot("calendar").getAttribute("aria-label"), "Field consumables by day");
  await finance.getByRole("button", { name: "Show all field operations" }).click();
  assert.equal(await plot("calendar").getAttribute("aria-label"), "Field operations spending by day");

  // The scenario moves the answer.
  const saving = finance.getByRole("slider", { name: "Monthly reserve transfer in pounds" });
  const status = finance.locator('p[role="status"]');
  const answer = await status.innerText();
  await saving.focus();
  await page.keyboard.press("End");
  assert.notEqual(await status.innerText(), answer);
  await page.keyboard.press("Home");
  assert.match(await status.innerText(), /£1m/);

  // Inspect a reconciled fund ledger row.
  await finance.getByRole("button", { name: "Endowment", exact: true }).click();
  await page.getByRole("dialog", { name: "Endowment" }).waitFor();
  await page.keyboard.press("Escape");

  // Left sidebar "On this page" jumps cleanly to funding sections and marks the active section.
  assert.equal(await page.locator(".m-nav-index button").count(), 6);
  await page.locator(".m-nav-index").getByRole("button", { name: "Stewardship outlook", exact: true }).click();
  await page.locator('.m-nav-index button[aria-current="location"]').filter({ hasText: "Stewardship outlook" }).waitFor();

  // Return to the survey and back without losing either page.
  const go = (name) => page.locator(".sidebar").getByRole("button", { name, exact: true }).click();
  await go("Coastal survey");
  await page.locator("main.m-workspace-main #analysis").waitFor();
  assert.ok(await finance.isHidden());
  await go("Observatory funding");
  await finance.locator(".m-echart svg").first().waitFor();
  assert.equal(new URL(page.url()).hash, "#finance");
  assert.match(await status.innerText(), /£1m/);
  assert.deepEqual(errors, []);
  await page.close();
}

async function masked(width, colorScheme) {
  const { page, finance, errors } = await open({ viewport: { width, height: 844 }, colorScheme });
  const axe = async (label) => {
    const { violations } = await new AxeBuilder({ page }).include("main#finance").analyze();
    assert.deepEqual(violations.map((v) => [v.id, v.nodes.map((n) => n.target.join())]), [], label);
  };
  assert.equal(await finance.evaluate((el) => el.scrollWidth - el.clientWidth), 0, "No sideways page scroll at " + width);
  await axe(width + " " + colorScheme);
  // Every block keeps its amount and the projection is labelled by year.
  const text = (name) => finance.locator(`.m-echart[data-kind=${name}] svg text`).evaluateAll((els) => els.map((el) => el.textContent));
  for (const amount of ["£214k", "£148k", "£61k", "£27k"])
    assert.ok((await text("composition")).includes(amount), amount + " at " + width);
  assert.ok(!(await text("projection")).some((label) => /^[A-Z][a-z]{2}$/.test(label)), "No month labels at " + width);
  const chart = finance.locator(".m-echart[data-kind=history]").getByRole("slider");
  await chart.focus();
  await page.keyboard.press("ArrowRight");
  await tip(finance).waitFor();
  await page.keyboard.press("Shift+M");
  await page.getByRole("button", { name: "Show figures", exact: true }).waitFor();
  // Nothing drawn from the figures remains, in text, labels or geometry.
  assert.equal(await finance.locator(".m-echart :is(svg, table, [role=slider], ol, ul, .m-echart-tip, .m-echart-note)").count(), 0);
  assert.equal(await finance.locator(".m-echart-hidden").count(), 6);
  const html = await finance.innerHTML();
  assert.doesNotMatch(html, /£|\d,\d{3}|Acquired pier freehold|Field consumables \d/);
  await axe(width + " masked " + colorScheme);
  await page.getByRole("button", { name: "Show figures", exact: true }).click();
  await finance.locator(".m-echart svg").nth(5).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
}

async function themed() {
  const { page, finance, errors } = await open({ colorScheme: "light", reducedMotion: "no-preference" });
  const ink = () => finance.locator(".m-echart[data-kind=composition] svg text").first().getAttribute("fill");
  await page.waitForTimeout(700);
  const light = await ink();
  await page.getByRole("button", { name: /dark/i }).first().click();
  await page.waitForTimeout(700);
  assert.notEqual(await ink(), light, "Open charts follow a theme change");
  // With motion on, open a block, and change course before it finishes.
  const parts = finance.locator(".m-echart[data-kind=composition]"), slider = parts.getByRole("slider");
  await slider.focus();
  await page.waitForTimeout(100);
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await drawn(parts, "Core endowment");
  await page.keyboard.press("Backspace");
  await drawn(parts, "Endowment");
  for (const key of ["Home", "Enter", "Backspace", "Home", "Enter"]) await page.keyboard.press(key);
  await drawn(parts, "Core endowment");
  // Redraw while a block is open.
  await page.getByRole("button", { name: /light/i }).first().click();
  await drawn(parts, "Core endowment");
  await page.setViewportSize({ width: 390, height: 844 });
  // The sidebar becomes a drawer in a separate layout pass. A stale drill
  // animation used to revert the chart to the temporary, much narrower plot.
  await page.waitForFunction(el => {
    const svg = el.querySelector("svg");
    return svg && el.clientWidth > 300 && el.clientWidth < 390 && svg.clientWidth === el.clientWidth;
  }, await slider.elementHandle());
  await drawn(parts, "Core endowment");
  const labels = await slider.locator("svg text").allTextContents();
  for (const text of ["Research fellowship", "£128k", "£86k"])
    assert.ok(labels.includes(text), text + " after the sidebar becomes a drawer: " + labels.join(", "));
  await page.setViewportSize({ width: 320, height: 740 });
  await drawn(parts, "Core endowment");
  await slider.press("Backspace");
  await drawn(parts, "Endowment");
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  const runs = await Promise.allSettled([reconciled(), explored(), masked(1440, "dark"), masked(390, "light"), masked(320, "dark"), themed()]);
  const failed = runs.filter((run) => run.status === "rejected").map((run) => run.reason);
  if (failed.length) throw new AggregateError(failed, failed.map((e) => e.stack).join("\n\n"));
  console.log("Observatory funding reconciles. Chart reading, drill, filters, zoom, masking, theme and resize passed.");
} finally {
  await browser.close();
}
