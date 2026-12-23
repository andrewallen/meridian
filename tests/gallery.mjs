import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const panels = [
  "Controls",
  "Information",
  "Charts",
  "Feedback",
  "Layout and navigation",
  "Foundations",
];
const button = (scope, name) =>
  scope.getByRole("button", { name, exact: true });
const choose = (scope, name, label) =>
  scope.getByRole("combobox", { name, exact: true }).selectOption({ label });

// Compare rendered labels, since padding on a nested action can shift the text
// even when the column's header and body cells have identical bounds.
async function checkColumnEdges(table) {
  const errors = await table.evaluate(grid => {
    function edge(cell, right) {
      const range = document.createRange();
      const text = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode();
      range.selectNodeContents(text);
      const bounds = cell.querySelector(".status")?.getBoundingClientRect() ?? range.getBoundingClientRect();
      return right ? bounds.right : bounds.left;
    }
    const offsets = [];
    for (const head of grid.tHead.rows[0].cells) {
      const right = getComputedStyle(head).textAlign === "right";
      const start = edge(head, right);
      for (const row of grid.tBodies[0].rows) {
        const delta = edge(row.cells[head.cellIndex], right) - start;
        if (Math.abs(delta) > 1) offsets.push([head.innerText, row.rowIndex, delta]);
      }
    }
    return offsets;
  });
  assert.deepEqual(errors, []);
}

// Check text as rendered, including inherited styles and SVG annotations.
async function checkType(page, state) {
  const exceptions = await page.getByRole("main").evaluate(root => {
    const issues = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const el = node.parentElement;
      if (!node.textContent.trim() || el.closest(".sr-only, [hidden], [inert], style")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      const {fontSize, fontWeight} = getComputedStyle(el);
      if (![12,13,14,16,18,22,26,28].includes(parseFloat(fontSize)) ||
          !["400","500","600"].includes(fontWeight))
        issues.push([node.textContent.slice(0,30), fontSize, fontWeight]);
    }
    return issues;
  });
  assert.deepEqual(exceptions, [], state + " typography");
}

async function reflow(page, state) {
  const overflow = await page.evaluate(async () => {
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const layout = document.querySelectorAll(
      "html, body, .m-workspace-header, .m-workspace-content, .frame, main, .m-specimens, .m-catalogue, .m-specimens .m-panel",
    );
    return [...layout]
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => [
        el.className || el.tagName,
        el.scrollWidth,
        el.clientWidth,
      ]);
  });
  assert.deepEqual(overflow, [], state);
}

async function navigate(page, name) {
  if (page.viewportSize().width <= 760)
    await button(page, "Open navigation").click();
  await button(page, name).click();
}
async function checkComponents(page) {
  await navigate(page, "Controls");
  const cadence = page.locator('main .m-toggle-choice[aria-label="Sample cadence"]');
  const segments = cadence.locator("button");
  const sizes = () => segments.evaluateAll(items => items.map(el => [el.offsetWidth, el.offsetHeight]));
  const initialSegments = await sizes();
  assert.equal(initialSegments.length, 3);
  assert.equal(await cadence.locator('[aria-pressed=true]').innerText(), "Monthly");
  await button(cadence, "Weekly").press("Space");
  assert.equal(await cadence.locator('[aria-pressed=true]').innerText(), "Weekly");
  assert.deepEqual(await sizes(), initialSegments, "Segment sizes should remain stable");
  assert.ok(await button(cadence, "Weekly").evaluate(el => el.matches(":focus-visible") &&
    getComputedStyle(el).outlineWidth === "2px" && getComputedStyle(el).borderTopWidth === "0px"));
  await button(cadence, "Monthly").click();
  const notes = page.getByText("Include station notes", { exact: true });
  const footer = page.locator("#component-Button .m-action-footer").first();
  const primary = footer.getByRole("button", { name: "Save", exact: true });
  const discard = footer.getByRole("button", { name: "Discard changes" });
  assert.ok(await primary.isDisabled());
  await notes.click();
  assert.ok(await discard.isEnabled());
  await discard.click();
  assert.ok(await primary.isDisabled());
  await notes.click();
  const geometry = () => footer.locator("button").evaluateAll(buttons =>
    buttons.map(b => [b.dataset.emphasis, b.offsetWidth, b.offsetHeight, getComputedStyle(b).borderRadius]));
  const normal = await geometry();
  assert.deepEqual(normal.map(([emphasis]) => emphasis), ["text", "secondary", "primary"]);
  assert.ok(normal.every(([, , h, r]) => h >= 36 && r === "6px"), JSON.stringify(normal));
  await primary.hover();
  const ratio = await primary.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const luminance = (color) => {
      const [r, g, b] = color
        .match(/^rgb\((\d+), (\d+), (\d+)\)$/)
        .slice(1)
        .map((c) => {
          const v = Number(c) / 255;
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(el);
    const a = luminance(style.color),
      b = luminance(style.backgroundColor);
    return el.matches(":hover")
      ? (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      : 0;
  });
  assert.ok(ratio >= 4.5, "Primary hover contrast " + ratio);
  assert.deepEqual(await geometry(), normal);
  await primary.press("Enter");
  await footer.getByText("Saved", { exact: true }).waitFor();
  assert.deepEqual(await geometry(), normal);
  await footer.getByRole("button", { name: "Restore defaults" }).click();
  assert.ok(await discard.isEnabled());

  await navigate(page, "Information");
  const station = page.locator(".kv-row").filter({ hasText: "Moonlight Pier" }).first();
  const centres = await station.locator("dt, button").evaluateAll(nodes =>
    nodes.map(node => {
      const range = document.createRange();
      range.selectNodeContents(node.firstChild);
      const r = range.getBoundingClientRect();
      return r.top + r.height / 2;
    }));
  assert.ok(Math.abs(centres[0] - centres[1]) <= 1, JSON.stringify(centres));
  const quick = page.getByRole("table", { name: "Review records" });
  const filter = page.getByLabel("Filter Review records", { exact: true });
  const option = (name) => page.getByRole("checkbox", { name, exact: true });
  await filter.fill("baseline");
  assert.equal(await quick.locator("tbody tr").count(), 1);
  await option("Search").click();
  assert.equal(await quick.locator("tbody tr").count(), 3);
  await option("Search").click();
  await filter.fill("");
  const dimensions = () => quick.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [el.tHead.getBoundingClientRect().height, rect.height,
      el.closest(".m-analysis").querySelector("select").getBoundingClientRect().top - rect.top];
  });
  await checkColumnEdges(quick);
  const sortedSize = await dimensions();
  await option("Sort").click();
  assert.deepEqual(await dimensions(), sortedSize);
  assert.equal(await quick.locator("th button").count(), 0);
  await checkColumnEdges(quick);
  await option("Sort").click();
  assert.equal(await quick.locator("th button").count(), 3);
  assert.deepEqual(await dimensions(), sortedSize);
  const tools = page.getByRole("switch", { name: "Column controls and grouping" });
  const pageSize = page.getByRole("combobox", { name: "Page size" });
  await pageSize.selectOption("10");
  await filter.fill("baseline");
  const offset = () => filter.evaluate(el => el.getBoundingClientRect().top -
    el.closest(".m-analysis-search").getBoundingClientRect().top);
  const top = await offset();
  for (const enabled of [true, false, true]) {
    await tools.click();
    assert.equal(await pageSize.inputValue(), "10");
    assert.equal(await filter.inputValue(), "baseline");
    assert.equal(await offset(), top);
    assert.equal(await button(page, "Columns & grouping").count(), Number(enabled));
  }
  await filter.fill("");
  const table = page.getByRole("table", { name: "Review records" });
  const separator = table.getByRole("separator", { name: "Resize Readings" });
  const size = async () =>
    Number(await separator.getAttribute("aria-valuenow"));
  const initial = await size();
  const heading = table.getByRole("columnheader", { name: "Readings" });
  const width = () =>
    heading.evaluate((el) => el.getBoundingClientRect().width);
  const original = await width();
  await button(page, "Columns & grouping").click();
  await choose(page, "Column width", "Readings");
  for (const [name, delta] of [
    ["Wider", 10],
    ["Narrower", 0],
    ["Narrower", -10],
    ["Reset width", 0],
  ]) {
    await button(page, name).click();
    assert.equal(await size(), initial + delta);
    assert.equal(
      await page.getByRole("dialog").locator("output").innerText(),
      initial + delta + "px",
    );
    assert.equal(Math.sign((await width()) - original), Math.sign(delta));
  }
  await choose(page, "Group by", "Site");
  await page.keyboard.press("Escape");
  assert.match(await table.innerText(), /Σ 3 readings/);
  assert.match(await table.innerText(), /Incomplete/);

  return ratio;
}

async function checkExample(page) {
  const heading = page.getByRole("heading", {
    level: 1,
    name: "Moonlight Pier",
  });
  await heading.waitFor();
  await page.goto(new URL("../dist/compat/apps/studio/dist/index.html#example", import.meta.url).href);
  await page.reload();
  await heading.waitFor();
  assert.equal(await page.locator("main.m-catalogue").count(), 0);
  await checkType(page, "Moonlight Pier");
  const inspect = async (trigger, name, detail) => {
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name });
    await dialog.waitFor();
    assert.match(await dialog.innerText(), detail);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(
      (el) => el === document.activeElement,
      await trigger.elementHandle(),
    );
  };
  await inspect(
    button(page, "Inspect October"),
    "October 2026",
    /No observation/,
  );
  const trend = page.locator("#samples");
  const plot = trend.getByRole("slider", { name: "Inspect observation" });
  assert.equal(await button(page, "Inspect observation").count(), 0);
  assert.equal(await button(page, "Inspect evidence").count(), 0);
  await plot.scrollIntoViewIfNeeded();
  const box = await plot.boundingBox();
  await page.mouse.move(box.x + box.width * 4 / 11, box.y + box.height / 2);
  await page.mouse.down();
  assert.equal(await trend.locator(".plot").evaluate(el => getComputedStyle(el).outlineStyle), "none");
  await page.mouse.up();
  const chartMay = page.getByRole("dialog", { name: "May 2026" });
  await chartMay.waitFor();
  assert.match(await chartMay.innerText(), /23 samples/);
  if (page.viewportSize().width > 760) {
    // Switch points while the preview is open, including the missing month.
    for (const [month, index] of [["March", 2], ["October", 9], ["May", 4]]) {
      const x = box.width * index / 11;
      await plot.click({ position: { x, y: box.height / 2 } });
      const next = page.getByRole("dialog", { name: month + " 2026" });
      await next.waitFor();
      await page.waitForFunction(({ el, target }) => {
        const rect = el.getBoundingClientRect();
        return rect.left <= target && rect.right >= target && rect.top > 10;
      }, { el: await next.elementHandle(), target: box.x + x });
    }
    const marker = await trend.locator('.m-engine path[fill="var(--series-1)"][stroke="var(--paper)"]').boundingBox();
    const handle = chartMay.locator("[data-move-overlay]");
    await handle.hover();
    const initial = await chartMay.boundingBox();
    assert.ok(Math.abs(initial.x + initial.width / 2 - marker.x - marker.width / 2) < 3);
    await page.mouse.down();
    await page.mouse.move(initial.x + initial.width / 2 + 60, initial.y + 50, { steps: 5 });
    await page.mouse.up();
    assert.ok((await chartMay.boundingBox()).x > initial.x + 35);
    const moved = await chartMay.boundingBox();
    const survey = page.locator("main.m-workspace-main");
    const before = await survey.evaluate(el => el.scrollTop);
    await page.mouse.wheel(0, 100);
    await page.waitForFunction(({ el, before }) => el.scrollTop > before,
      { el: await survey.elementHandle(), before });
    assert.ok(Math.abs((await chartMay.boundingBox()).y - moved.y) < 2);
    await survey.evaluate((el, top) => { el.scrollTop = top; }, before);
    await page.keyboard.press("Alt+Home");
    assert.ok(Math.abs((await chartMay.boundingBox()).x - initial.x) < 2);
  }
  await page.keyboard.press("Escape");
  await chartMay.waitFor({ state: "hidden" });
  await page.waitForFunction((el) => el === document.activeElement, await plot.elementHandle());
  await plot.press("ArrowLeft");
  assert.equal(await trend.locator(".plot").evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  {
    await plot.press("Enter");
    const april = page.getByRole("dialog", { name: "April 2026" });
    await april.waitFor();
    assert.match(await april.innerText(), /0 samples/);
    await page.keyboard.press("Escape");
    await april.waitFor({ state: "hidden" });
  }
  await button(trend, "View data").click();
  await checkColumnEdges(trend.locator("table"));
  const rows = trend.locator("tbody tr");
  assert.equal(await rows.count(), 12);
  assert.match(
    await rows.filter({ hasText: "Apr" }).innerText(),
    /\b0 samples/,
  );
  assert.match(await rows.filter({ hasText: "Oct" }).innerText(), /Missing/);
  const select = async (name, option) => {
    await page.getByRole("combobox", { name, exact: true }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  };
  await select("Period", "Last six months");
  await button(trend, "View data").click();
  assert.equal(await rows.count(), 6);
  await select("Period", "Full year");
  await trend.locator(".plot").waitFor();
  const register = page.getByRole("table", { name: "Monthly returns" });
  await checkColumnEdges(register);
  await checkColumnEdges(page.locator("#register table"));
  const may = button(register, "May 2026");
  await may.click();
  const preview = page.locator(".m-preview");
  if (page.viewportSize().width > 520) {
    await preview.waitFor();
    assert.match(await preview.innerText(), /23 samples/);
    const actions = preview.locator(".m-overlay-actions");
    assert.deepEqual(await actions.locator("button").evaluateAll(
      nodes => nodes.map(node => node.getAttribute("aria-label"))),
      ["View details", "Open in inspector", "Close"]);
    assert.equal(await preview.getByText("View details", {exact:true}).count(), 0);
    const expand = button(actions, "View details");
    await expand.hover();
    await page.locator(".m-tooltip").filter({hasText:"View details"}).waitFor();
    await expand.click();
  }
  const evidence = page.locator("dialog.m-dialog[open]");
  await evidence.waitFor();
  assert.match(await evidence.innerText(), /23 samples/);
  assert.equal(await evidence.locator(".resizer").count(), 0);
  assert.ok((await evidence.boundingBox()).height < 400);
  assert.equal(await evidence.locator("footer").count(), 0);
  if (page.viewportSize().width > 760) {
    const header = evidence.locator("header");
    const inspectButton = button(header, "Open in inspector");
    // Measure both buttons in the same animation frame during entrance.
    const [left, right] = await header.locator(".m-overlay-actions button").evaluateAll(
      buttons => buttons.map(button => button.getBoundingClientRect().toJSON()),
    );
    assert.ok(left.x + left.width <= right.x && Math.abs(left.y - right.y) < 1);
    await inspectButton.click();
    await page.getByRole("complementary", { name: "May 2026" }).waitFor();
    const expandRecord = button(page.locator(".m-inspector-heading"), "View details");
    await expandRecord.press("Enter");
    await evidence.waitFor();
    assert.match(await evidence.innerText(), /23 samples/);
    await page.getByRole("complementary", { name: "May 2026" }).waitFor({ state: "hidden" });
    await button(evidence, "Open in inspector").click();
    await page.getByRole("complementary", { name: "May 2026" }).waitFor();
    const june = button(register, "June 2026");
    await june.click();
    await page.getByRole("complementary", { name: "June 2026" }).waitFor();
    await page.keyboard.press("Escape");
    await page
      .getByRole("complementary", { name: "June 2026" })
      .waitFor({ state: "hidden" });
    await page.waitForFunction(
      (el) => el === document.activeElement,
      await june.elementHandle(),
    );
  } else {
    await page.keyboard.press("Escape");
    await evidence.waitFor({ state: "hidden" });
  }
  await button(register, "Month").click();
  assert.match(
    await register.locator("tbody tr").first().innerText(),
    /January/,
  );
  await button(register, "Month").click();
  assert.match(
    await register.locator("tbody tr").first().innerText(),
    /December/,
  );
  if (page.viewportSize().width > 760) {
    await may.click();
    await button(preview, "Open in inspector").click();
    await page.getByRole("complementary", { name: "May 2026" }).waitFor();
  }
  await select("Quarter", "Q4");
  await page.getByRole("complementary", { name: "May 2026" }).waitFor({state:"hidden"});
  assert.doesNotMatch(await page.locator("#returns").innerText(), /May 2026/);
  assert.equal(await button(page, "Inspect evidence").count(), 0);
  assert.equal(await register.locator("tbody tr").count(), 3);
  await select("Status", "Missing");
  assert.equal(await register.locator("tbody tr").count(), 1);
  await select("Status", "All statuses");
  await select("Quarter", "All quarters");
  const query = page.getByLabel("Filter Monthly returns", { exact: true });
  await query.fill("April");

  assert.equal(await register.locator("tbody tr").count(), 1);
  await inspect(
    register.getByRole("button", { name: /April/ }),
    "April 2026",
    /0 samples/,
  );
  assert.equal(await query.inputValue(), "April");
  await button(page, "Hide figures").click();
  assert.equal(await page.locator(".plot").count(), 0);
  assert.match(await register.innerText(), /Masked/);
  await inspect(button(register, "April 2026"), "April 2026", /Masked/);
  assert.doesNotMatch(await page.locator("main").innerText(), /\d+ samples/);
  await button(page, "Show figures").click();
  await trend.locator(".plot").waitFor();
  await navigate(page, "Catalogue");
  await page.locator("main.m-catalogue").waitFor();
}

async function checkSpacing(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 }, offline: true, hasTouch: width < 600,
    reducedMotion: "reduce", colorScheme: width === 390 ? "dark" : "light",
  });
  try {
    await page.goto(new URL("../dist/compat/apps/studio/dist/index.html#example", import.meta.url).href);
    await page.locator("#survey-panel .hc-val").first().waitFor();
    const tops = () => page.locator("#survey-panel .hc-val").evaluateAll(nodes =>
      nodes.map(el => el.getBoundingClientRect().top));
    if (width >= 1024) {
      if (width === 1440) {
        await button(page, "Help").last().click();
        await page.waitForFunction(() => {
          const badge = document.querySelector("#survey-panel .hc-delta");
          return badge && badge.getBoundingClientRect().top >=
            badge.previousElementSibling.getBoundingClientRect().bottom;
        }, null, { timeout: 3000 });
      }
      const y = await tops();
      assert.equal(y.length, 3);
      assert.ok(Math.max(...y) - Math.min(...y) <= 1, JSON.stringify(y));
      if (width === 1440) await page.keyboard.press("Escape");
    }
    const heights = await page.locator("#analysis .m-toggle-choice").first()
      .locator("button").evaluateAll(items => items.map(el => el.offsetHeight));
    assert.equal(new Set(heights).size, 1, JSON.stringify(heights));
    const form = page.locator("#configuration");
    const gaps = await form.locator(".m-form-group").evaluateAll(groups =>
      groups.map(group => Math.round(group.getBoundingClientRect().top -
        group.previousElementSibling.getBoundingClientRect().bottom)));
    assert.deepEqual(gaps, [16, 20, 20]);
    const starts = await form.locator(".m-form-row > :last-child")
      .evaluateAll(items => items.map(el => el.getBoundingClientRect().left));
    assert.equal(new Set(starts).size, 1);
    const pin = page.locator("#stations .m-reveal").first();
    const bounds = () => pin.evaluate(el => [...el.children].map(child =>
      [child.offsetLeft, child.offsetWidth, child.offsetHeight]));
    const initial = await bounds();
    await pin.locator("button").click();
    await button(pin, "Hide").waitFor();
    assert.deepEqual(await bounds(), initial);
  } finally {
    await page.close();
  }
}

const browser = await openBrowser();
try {
  for (const width of [320, 390, 761, 1024, 1440]) await checkSpacing(browser, width);
  for (const width of [320, 390, 1440]) {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({
        offline: true,
        viewport: { width, height: 900 },
        colorScheme,
      });
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (!r.url().startsWith("file:")) errors.push(r.url());
      });
      await page.goto(new URL("../dist/compat/apps/studio/dist/index.html", import.meta.url).href);
      assert.equal(
        await page.locator(".frame").first().getAttribute("data-dark"),
        String(colorScheme === "dark"),
      );
      if (width <= 760) {
        await button(page, "Open navigation").press("Enter");
        await page.getByRole("dialog", { name: "Meridian Studio" }).waitFor();
        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () =>
            document.activeElement.getAttribute("aria-label") ===
            "Open navigation",
        );
      }
      for (const panel of panels) {
        await navigate(page, panel);
        await page
          .getByRole("heading", { name: panel, exact: true, level: 1 })
          .waitFor();
        if (panel === "Feedback") {
          const alert = page.locator(".m-feedback-alert");
          const centres = await alert.evaluate((el) =>
            [
              el,
              el.querySelector("svg"),
              el.querySelector("div"),
              el.querySelector("button"),
            ].map((n) => {
              const r = n.getBoundingClientRect();
              return r.top + r.height / 2;
            }),
          );
          assert.ok(
            Math.max(...centres) - Math.min(...centres) <= 1,
            JSON.stringify(centres),
          );
          await button(page, "Retry").click();
          await page.getByText("12 readings loaded").waitFor();
        }
        await checkType(page, panel);
        if (panel === "Foundations") {
          const roles = await page.locator(".m-type-specimen dd").evaluateAll(nodes =>
            nodes.map(node => {
              const style = getComputedStyle(node);
              return [parseFloat(style.fontSize), Math.round(parseFloat(style.lineHeight)), Number(style.fontWeight)];
            }));
          assert.deepEqual(roles, [
            [28,36,600], [26,32,600], [22,28,600], [18,24,600], [16,24,600],
            [16,24,400], [14,20,500], [13,18,400], [12,16,500],
          ]);
        }
        await reflow(page, panel + " " + width + " " + colorScheme);
      }
      const ratio = await checkComponents(page);
      await navigate(page, "Example");
      await reflow(page, "Example " + width + " " + colorScheme);
      await checkExample(page);
      await page.close();
      assert.deepEqual(errors, []);
      console.log(
        "Catalogue and example",
        width,
        colorScheme,
        "passed offline, primary hover",
        ratio.toFixed(2) + ":1",
      );
    }
  }
} finally {
  await browser.close();
}
