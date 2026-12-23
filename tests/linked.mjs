// One month marked across the line, the bars and both tables.
import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const browser = await openBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, offline: true, reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(new URL("../dist/compat/apps/studio/dist/index.html#example", import.meta.url).href);
  const line = page.locator("#samples"), bars = page.locator("#analysis"),
    returns = page.locator("#returns"), register = page.locator("#register");
  const marks = async () => ({
    line: await line.locator(".m-trend path[stroke='var(--accent)']").count(),
    bars: await bars.locator(".m-bars:visible path[stroke='var(--accent)']").count(),
    returns: await returns.locator("tr[data-linked]").allInnerTexts(),
  });
  const none = { line: 0, bars: 0, returns: [] };
  const reading = (scope) => scope.locator("[data-linked-reading]:visible");
  // React pauses hidden analysis views, so only visible marks count.
  const cleared = () => page.waitForFunction(() =>
    ![...document.querySelectorAll("tr[data-linked], .m-trend path[stroke='var(--accent)'], .m-bars path[stroke='var(--accent)']")].some((el) => el.checkVisibility()));
  const rest = async () => {
    await page.mouse.move(2, 400);
    await cleared();
  };
  assert.deepEqual(await marks(), none);

  // Line to bars and tables. October has no return, which is not zero.
  const track = line.getByRole("slider", { name: "Inspect observation" });
  const at = async (month) => {
    await track.scrollIntoViewIfNeeded();
    const box = await track.boundingBox();
    await page.mouse.move(box.x + (box.width * month) / 11, box.y + box.height / 2);
  };
  await at(9);
  await reading(bars).waitFor();
  assert.match(await reading(bars).innerText(), /Oct · 2026 Missing · 2025 8/);
  let now = await marks();
  assert.equal(now.line, 0, "a view does not mark its own reading twice");
  assert.equal(now.bars, 1);
  assert.equal(now.returns.length, 1);
  assert.match(now.returns[0], /October 2026/);
  await at(3);
  await page.waitForFunction(() => /Apr/.test(document.querySelector("#analysis [data-linked-reading]")?.textContent));
  assert.match(await reading(bars).innerText(), /2026 0 ·/);
  await at(1);
  await register.locator("tr[data-linked]").first().waitFor();
  assert.equal(await register.locator("tr[data-linked]").count(), 7,
    "the first register page holds seven February samples");
  await rest();

  // Bars to line.
  await bars.locator('[data-bar="a-4"]').hover();
  await reading(line).waitFor();
  assert.match(await reading(line).innerText(), /May · 23 samples/);
  await rest();

  // Rows link by record, so sorting does not move the mark.
  await returns.getByRole("button", { name: "Count", exact: true }).click();
  await returns.locator("tbody tr").filter({ hasText: "June 2026" }).hover();
  await reading(line).waitFor();
  assert.match(await reading(line).innerText(), /Jun · 21 samples/);
  await rest();

  // Keyboard reading links and clears in the same way.
  // Scrolling dismisses a reading, so let the chart come to rest first.
  await track.focus();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForTimeout(100);
  await page.keyboard.press("Home");
  await reading(bars).waitFor();
  assert.match(await reading(bars).innerText(), /^Jan/);
  await page.keyboard.press("Escape");
  await reading(bars).waitFor({ state: "hidden" });
  await track.evaluate((el) => el.blur());

  // An open record keeps its month marked, without a second reading.
  await returns.getByRole("button", { name: "March 2026", exact: true }).click();
  await page.getByRole("button", { name: "Open in inspector" }).click();
  await page.mouse.move(2, 400);
  await page.waitForFunction(() => document.querySelector("#samples .m-trend path[stroke='var(--accent)']"));
  now = await marks();
  assert.equal(now.bars, 1);
  assert.match(now.returns.join(), /March 2026/);
  assert.equal(await page.locator("[data-linked-reading]:visible").count(), 0);

  // A shorter period keeps keys, not positions.
  await page.getByRole("combobox", { name: "Period" }).click();
  await page.getByRole("option", { name: "Last three months" }).click();
  await cleared();
  await bars.locator('[data-bar="a-2"]').hover();
  await reading(line).waitFor();
  assert.match(await reading(line).innerText(), /Dec · 30 samples/);
  await rest();

  // Masked charts neither send nor show a link.
  await page.getByRole("button", { name: "Hide figures" }).first().click();
  await returns.locator("tbody tr").first().hover();
  await returns.locator("tr[data-linked]").waitFor();
  assert.equal(await page.locator(".m-trend path[stroke='var(--accent)'], .m-bars path[stroke='var(--accent)'], [data-linked-reading]").filter({ visible: true }).count(), 0);

  // The catalogue entry shows all three views without scrolling.
  const entry = async (view) => {
    await view.goto(new URL("../dist/compat/apps/studio/dist/index.html", import.meta.url).href);
    await view.getByRole("button", { name: "Search", exact: true }).first().click();
    await view.locator("dialog input").fill("linked views");
    await view.keyboard.press("Enter");
    const found = view.locator('[id="component-Linked-views"]');
    await found.waitFor();
    return found;
  };
  const wide = await browser.newPage({
    viewport: { width: 1440, height: 900 }, offline: true, reducedMotion: "reduce",
  });
  wide.setDefaultTimeout(5000);
  wide.on("pageerror", (error) => errors.push(error.message));
  const all = await entry(wide);
  await all.locator('[data-bar="b-4"]').hover();
  assert.match(await reading(all).innerText(), /May · 24/);
  const row = all.locator("tr[data-linked]");
  assert.match(await row.innerText(), /May 2026/);
  for (const part of [row, all.locator(".m-trend path[stroke='var(--accent)']"), all.locator('[data-bar="b-4"]')]) {
    const box = await part.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 900, "every linked mark is on screen");
  }

  // With figures hidden, the entry shows no count and its charts drop out.
  await wide.getByRole("button", { name: "Hide figures" }).first().click();
  await all.locator("tbody tr").filter({ hasText: "May 2026" }).hover();
  await all.locator("tr[data-linked]").waitFor();
  assert.doesNotMatch((await all.innerText()).replaceAll("2026", ""), /\d/);
  assert.equal(await all.locator(".m-trend path[stroke='var(--accent)'], .m-bars path[stroke='var(--accent)'], [data-linked-reading]").count(), 0);

  // Touch has no hover: the last record is held until the next tap.
  const phone = await (await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, offline: true, reducedMotion: "reduce",
  })).newPage();
  phone.setDefaultTimeout(5000);
  phone.on("pageerror", (error) => errors.push(error.message));
  const small = await entry(phone);
  await small.locator('[data-bar="a-4"]').tap();
  await phone.getByRole("button", { name: "Close", exact: true }).tap();
  await reading(small).nth(1).waitFor();
  assert.deepEqual(await reading(small).allInnerTexts(), ["May · 24", "May · Water 15 · Sediment 9"]);
  await phone.locator("main.m-catalogue").evaluate((el) => { el.scrollTop += 60; });
  await phone.waitForTimeout(150);
  assert.equal(await reading(small).count(), 2, "scrolling keeps the held record");
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390);
  await small.getByRole("heading", { name: "Linked views" }).tap();
  await reading(small).first().waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  console.log("Linked view checks passed.");
} finally {
  await browser.close();
}
