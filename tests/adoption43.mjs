// Run the independent Notebook through its installed public package and CSS.
import assert from "node:assert/strict";

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const heading = (scope, name) => scope.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("notebook.pins")));
const defaults = ["overview", "saved", "sample"];
const concealed = async page => {
  await button(page, "Show figures").waitFor();
  assert.doesNotMatch(await page.locator("body").innerHTML(), /Brook|West coverage|Clay Bank|Check sensor|replacement logger/);
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /Brook|West coverage|Clay Bank|Check sensor|2026-03-0/);
};

// Also run on unchanged host source to prove that the divider is inherited.
export async function notebookDock(page) {
  const main = page.getByRole("main");
  const query = main.getByRole("searchbox", { name: "Filter Returns" });
  await query.fill("Brook");
  await button(main, "Brook").press("Enter");
  await button(page, "Open in inspector").click();
  const dock = page.getByRole("complementary", { name: "Brook" });
  await dock.getByText("Jamie Chen", { exact: true }).waitFor();
  const divider = page.getByRole("separator", { name: "Inspector width" });
  await divider.press("ArrowLeft");
  assert.equal(await divider.getAttribute("aria-valuenow"), "370");
  await button(dock, "Resize inspector").click();
  const slider = page.getByRole("slider", { name: "Inspector width" });
  await slider.waitFor();
  assert.equal(await slider.getAttribute("aria-valuenow"), "370");
  await page.keyboard.press("Escape");
  await divider.dblclick();
  assert.equal(await divider.getAttribute("aria-valuenow"), "360");
  assert.equal(await query.inputValue(), "Brook");
  await page.keyboard.press("Shift+m");
  await concealed(page);
  assert.equal(await dock.count(), 0);
}

async function reorderDesktop(page, pins) {
  const main = page.getByRole("main");
  const pin = label => pins.getByRole("button", { name: new RegExp("^" + label) });
  const moveUp = async label => {
    const grip = button(pins, "Reorder " + label);
    await grip.press("Space");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await page.waitForFunction(el => el === document.activeElement, await grip.elementHandle());
  };
  await moveUp("Brook site");
  assert.deepEqual(await saved(page), ["overview", "sample", "saved"]);
  assert.equal(await button(page, "Undo pin order").count(), 0);
  assert.equal(await button(page, "Edit pins").count(), 0);
  await page.reload();
  await concealed(page);
  await button(page, "Show figures").click();
  await pin("Brook site").waitFor();
  assert.deepEqual(await pins.locator("[data-pin]").evaluateAll(items =>
    items.map(el => el.textContent.trim().split(" ")[0])), ["Overview", "Brook", "West"]);

  // A shortcut must target the same visit as its row, without replacing
  // another site's draft, filter, selection or document history.
  const query = main.getByRole("searchbox", { name: "Filter Returns" });
  await query.fill("Clay Bank");
  await button(main, "Clay Bank").press("Enter");
  await button(page, "View site").click();
  const note = main.getByRole("textbox", { name: "Session note" });
  await note.fill("Check sensor");
  await pin("Brook site").click();
  await heading(main, "Brook");
  assert.equal(await pin("Brook site").getAttribute("aria-current"), "location");
  assert.equal(await note.inputValue(), "Escalated on 27 March");
  await button(page, "Back to Site record").click();
  await heading(main, "Clay Bank");
  assert.equal(await note.inputValue(), "Check sensor");
  assert.equal(await pins.locator('[data-pin][aria-current="location"]').count(), 0);
  await button(page, "Back to Returns").click();
  assert.equal(await query.inputValue(), "Clay Bank");
  await pin("West coverage").click();
  await button(main, "Inspect West returns").waitFor();
  assert.equal(await pin("West coverage").getAttribute("aria-current"), "location");
  await main.getByRole("combobox", { name: "Review area" }).click();
  await page.getByRole("option", { name: "North", exact: true }).click();
  assert.equal(await pins.locator('[data-pin][aria-current="location"]').count(), 0);
  await pin("West coverage").click();
  await button(main, "Inspect West returns").waitFor();
  await button(page, "Back to Returns").click();
  await notebookDock(page);

  // Simulate a saved list containing a stale entry and a duplicate. While
  // masked, only the two public entries can move. Private slots stay put.
  await page.evaluate(() => localStorage.setItem("notebook.pins",
    JSON.stringify(["overview", "sample", "analysis", "saved", "analysis", "retired"])));
  await page.reload();
  await concealed(page);
  await moveUp("Regional review");
  assert.deepEqual(await saved(page), ["analysis", "sample", "overview", "saved"]);
  await button(page, "Show figures").click();
  await main.getByRole("combobox", { name: "Reporting period" }).click();
  await page.getByRole("option", { name: "February 2026" }).click();
  await main.getByText("240 of 240 received").waitFor();
  assert.doesNotMatch(await page.locator("body").innerHTML(), /Brook site/);
  await button(page, "About Notebook").click();
  await button(page, "Reset example pins").click();
  assert.deepEqual(await saved(page), defaults);
  await page.reload();
  await button(page, "Show figures").click();
  for (const label of ["Brook site", "West coverage", "Overview"])
    await button(pins, "Unpin " + label).click();
  assert.deepEqual(await saved(page), []);
  await page.reload();
  await button(page, "Show figures").click();
  await button(page, "Pin Overview").waitFor();
  assert.equal(await pins.count(), 0);
  await button(page, "Pin Overview").click();
  assert.deepEqual(await saved(page), ["overview"]);
  assert.equal(await button(pins, "Reorder Overview").count(), 0);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "notebook.pins") throw new DOMException("Storage unavailable", "QuotaExceededError");
      write.call(this, key, value);
    };
  });
  await button(page, "Pin Follow-up note").click();
  await page.getByText("Pin changes will last for this session only.", { exact: true }).first().waitFor();
  await moveUp("Follow-up note");
  assert.match(await pins.locator("[data-pin]").first().innerText(), /^Follow-up note/);
  assert.deepEqual(await saved(page), ["overview"]);
}

async function reorderTouch(page, pins) {
  await button(page, "Open navigation").tap();
  assert.equal(await button(page, "Edit pins").count(), 0);
  const grip = button(pins, "Reorder Brook site");
  for (const key of ["Escape", "Space"]) {
    await grip.press("Space");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press(key);
    if (key === "Escape") assert.equal(await saved(page), null);
  }
  assert.equal(await button(page, "Undo pin order").count(), 0);
  assert.deepEqual(await saved(page), ["overview", "sample", "saved"]);
  await page.reload();
  await button(page, "Show figures").tap();
  await button(page, "Open navigation").tap();
  await pins.getByRole("button", { name: /^West coverage/ }).tap();
  await button(page.getByRole("main"), "Inspect West returns").waitFor();
  await button(page, "Open navigation").tap();
  await pins.getByRole("button", { name: /^Brook site/ }).tap();
  await heading(page.getByRole("main"), "Brook");
  await button(page, "Back to Regional review").tap();
  await button(page.getByRole("main"), "Inspect West returns").waitFor();
  await button(page, "Hide figures").tap();
  await concealed(page);
}

export async function notebookPins(browser, url) {
  for (const [width, height, colorScheme] of [[1440, 820, "light"], [390, 844, "dark"]]) {
    const touch = width === 390;
    const page = await browser.newPage({
      viewport: { width, height }, colorScheme, hasTouch: touch, isMobile: touch,
      offline: browser.browserType().name() !== "webkit", reducedMotion: "reduce",
    });
    try {
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("request", r => { if (!r.url().startsWith("file:")) errors.push(r.url()); });
      await page.route(/^https?:/, route => route.abort());
      await page.goto(url);
      await concealed(page);
      await button(page, "Show figures").click();
      const pins = page.getByRole("group", { name: "Pinned", exact: true });
      if (touch) await reorderTouch(page, pins);
      else await reorderDesktop(page, pins);
      assert.deepEqual(errors, []);
      console.log("Notebook shortcuts, reorder, disclosure and return passed", width, colorScheme);
    } finally {
      await page.close();
    }
  }
}
