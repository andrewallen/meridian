import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

// A record grows from what opened it and folds back, without holding up the page.
const browser = await openBrowser();
const errors = [];
const url = new URL("../dist/index.html#example", import.meta.url).href;
async function open(options = {}, hold = true) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }, offline: true, reducedMotion: "no-preference", ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => errors.push(error.message));
  // Hold the dialogue's motion so each state can be read without racing it.
  if (hold) await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const motion = animate.apply(this, args);
      if (this.matches("dialog")) motion.pause();
      return motion;
    };
  });
  await page.goto(url);
  const row = page.locator("#returns tbody tr").filter({ hasText: "June 2026" });
  await row.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  return { page, row, button: row.getByRole("button").first(), dialog: page.locator("dialog.m-dialog") };
}
const motions = (dialog) => dialog.evaluate((el) => el.getAnimations().length);
const finish = (dialog) => dialog.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
const at = (dialog, time) => dialog.evaluate((el, time) => el.getAnimations().forEach((a) => { a.currentTime = time; }), time);
const title = (surface) => surface.locator("h2").first().boundingBox();
async function expand({ page, button, dialog }) {
  await button.click();
  // An earlier preview may still be closing, so ask for the open one.
  const preview = page.locator(".m-preview[data-open]");
  await preview.waitFor();
  await page.waitForTimeout(350);
  const before = await title(preview);
  await preview.getByRole("button", { name: "View details", exact: true }).click();
  await dialog.waitFor();
  return before;
}
const near = (a, b, label, by = 2) => assert.ok(Math.abs(a - b) <= by, `${label}: ${a} vs ${b}`);

try {
  const main = await open();
  const { page, button, dialog } = main;
  const before = await expand(main);
  // The first frame keeps the title where the preview showed it.
  const start = await title(dialog);
  near(start.x, before.x, "title x");
  near(start.y + start.height / 2, before.y + before.height / 2, "title y");
  await page.locator(".m-preview").waitFor({ state: "hidden" });

  // Closing part-way turns round from the current position.
  await at(dialog, 60);
  const midway = await title(dialog);
  await dialog.getByRole("button", { name: "Close", exact: true }).dispatchEvent("click");
  const turned = await title(dialog);
  near(turned.x, midway.x, "interrupted x");
  near(turned.y, midway.y, "interrupted y");
  // Text keeps its final width while the surface shrinks round it.
  await at(dialog, 100);
  await page.waitForTimeout(50);
  const folding = await title(dialog);
  near(folding.width, start.width, "title width");
  near(folding.height, start.height, "title height");

  // The page takes focus and input at once. A new record replaces the old one
  // and is not closed by it.
  assert.equal(await button.evaluate((el) => el === document.activeElement), true);
  assert.equal(await dialog.evaluate((el) => el.inert && !el.matches(":modal")), true);
  await page.locator("#returns tbody tr").filter({ hasText: "April 2026" }).getByRole("button").first().click();
  await dialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  assert.match(await page.locator(".m-preview").innerText(), /April 2026/);
  await page.keyboard.press("Escape");

  // Hiding figures never waits for motion.
  await expand(main);
  await finish(dialog);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  assert.equal(await motions(dialog), 1);
  await page.keyboard.press("Shift+M");
  await page.getByRole("button", { name: "Show figures", exact: true }).waitFor();
  assert.equal(await dialog.count(), 0, "masking removes a folding record");
  await page.keyboard.press("Shift+M");

  // With its origin scrolled away, a record still closes.
  await expand(main);
  await finish(dialog);
  await page.locator("main.m-workspace-main").evaluate((el) => { el.scrollTop = 0; });
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await dialog.waitFor({ state: "detached" });

  // The dock carries the record across, starting where the preview showed it.
  const dock = page.locator(".m-workspace-inspector");
  const freeze = (time) => dock.evaluate((el, time) => {
    for (const a of document.getAnimations())
      if (el.contains(a.effect.target)) { a.pause(); a.currentTime = time; }
  }, time);
  const land = () => dock.evaluate((el) => {
    for (const a of document.getAnimations()) if (el.contains(a.effect.target)) a.finish();
  });
  const dockRow = page.locator("#returns tbody tr").filter({ hasText: "June 2026" });
  await dockRow.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await button.click();
  await page.waitForTimeout(350);
  const shown = await title(page.locator(".m-preview"));
  const leaving = page.locator(".m-preview").getByRole("button", { name: "Open in inspector", exact: true });
  await leaving.evaluate((el) => el.click());
  await freeze(0);
  const arriving = await title(dock);
  near(arriving.x, shown.x, "dock title x");
  near(arriving.y + arriving.height / 2, shown.y + shown.height / 2, "dock title y");
  assert.equal(await dock.evaluate((el) => getComputedStyle(el).visibility), "visible", "no blank first frame");
  await land();
  await page.waitForTimeout(100);
  assert.equal(await dock.getAttribute("data-receiving"), null);
  const settled = await dock.boundingBox();
  near(settled.x + settled.width, 1440, "dock edge");
  // It grows back out of the dock, which empties without showing page help.
  const docked = await title(dock);
  await page.locator(".m-workspace-actions").getByRole("button", { name: "View details", exact: true }).click();
  await dialog.waitFor();
  const returning = await title(dialog);
  near(returning.x, docked.x, "return title x");
  assert.equal((await dock.innerText()).trim(), "");
  await finish(dialog);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await finish(dialog);
  await dialog.waitFor({ state: "detached" });
  // Help is still there when asked for.
  await page.getByRole("button", { name: "Expand right sidebar", exact: true }).click();
  await dock.getByText("Why use this page", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Collapse right sidebar", exact: true }).click();

  // A chart mark works the same way.
  await page.locator("#samples").scrollIntoViewIfNeeded();
  await page.locator("#analysis [data-bar]").first().click();
  await page.locator(".m-preview").waitFor();
  await page.waitForTimeout(350);
  await page.locator(".m-preview").getByRole("button", { name: "View details", exact: true }).click();
  await dialog.waitFor();
  assert.equal(await motions(dialog), 1);
  await finish(dialog);
  await page.keyboard.press("Escape");
  await finish(dialog);
  await dialog.waitFor({ state: "detached" });

  // Keyboard actions are immediate, and focus returns.
  const keys = await open();
  await keys.button.focus();
  await keys.page.keyboard.press("Enter");
  await keys.page.locator(".m-preview").waitFor();
  await keys.page.keyboard.press("Tab");
  await keys.page.locator(".m-preview").getByRole("button", { name: "View details", exact: true }).focus();
  await keys.page.keyboard.press("Enter");
  await keys.dialog.waitFor();
  assert.equal(await motions(keys.dialog), 0, "keyboard opens at once");
  await keys.page.keyboard.press("Escape");
  await keys.dialog.waitFor({ state: "detached" });
  assert.equal(await keys.button.evaluate((el) => el === document.activeElement), true);

  // Reduced motion removes the effect.
  const still = await open({ reducedMotion: "reduce" });
  await expand(still);
  assert.equal(await motions(still.dialog), 0);
  await still.dialog.getByRole("button", { name: "Close", exact: true }).click();
  await still.dialog.waitFor({ state: "detached" });

  // On a phone the record opens straight from its row, without overflow.
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const label = await phone.button.boundingBox();
  await phone.button.tap();
  await phone.dialog.waitFor();
  const small = await title(phone.dialog);
  near(small.x, label.x, "phone title x");
  near(small.y + small.height / 2, label.y + label.height / 2, "phone title y");
  assert.equal(await phone.page.evaluate(() => document.documentElement.scrollWidth), 390);
  await finish(phone.dialog);
  await phone.dialog.getByRole("button", { name: "Close", exact: true }).tap();
  await finish(phone.dialog);
  await phone.dialog.waitFor({ state: "detached" });

  // Left to run, the whole round trip settles by itself.
  const live = await open({}, false);
  await expand(live);
  await live.page.waitForTimeout(400);
  assert.equal(await motions(live.dialog), 0);
  await live.dialog.getByRole("button", { name: "Close", exact: true }).click();
  await live.dialog.waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log("Unfolding record checks passed.");
} finally {
  await browser.close();
}
