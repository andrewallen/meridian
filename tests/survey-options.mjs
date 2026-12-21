import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const browser = await openBrowser();
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 840 },
      offline: true,
      reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(
      new URL("../dist/index.html#example", import.meta.url).href,
    );
    const button = (scope, name) =>
      scope.getByRole("button", { name, exact: true });
    const click = (scope, text) =>
      scope.getByText(text, { exact: true }).click();
    const plan = page.locator("#configuration");
    const station = page.locator("#stations");
    const analysis = page.locator("#analysis");
    const quality = page.locator("#survey-panel");
    await page.getByRole("tab", { name: /Data quality/ }).click();
    await click(quality, "Explore metric states");
    await click(quality.locator('[aria-label="Review scenario"]'), "Missing");
    await click(analysis, "Collection window");
    await click(analysis, "Collection milestones");
    await analysis.locator('[data-point="true"]:visible').first().waitFor();
    await analysis
      .getByRole("switch", { name: "Show first and last month controls" })
      .click();
    await button(analysis, "Last").click();
    await analysis
      .getByText(/December 2026 ·/)
      .first()
      .waitFor();
    await click(station, "Simulate station register availability");
    await click(station, "Restricted");
    await station.getByText(/Station access is restricted/).waitFor();
    await click(station, "Ready");
    await station
      .getByRole("switch", { name: "Include visiting stations" })
      .click();
    assert.equal(await station.locator(".m-group-row").count(), 8);
    await click(page.locator("#history"), "2027");
    await page
      .getByText("No dated events available.", { exact: true })
      .waitFor();
    await click(plan, "Prepare a handover");
    const reminders = plan.getByRole("switch", {
      name: "Remind the field lead",
    });
    assert(await reminders.isDisabled());
    await click(plan, "East team");
    assert(await reminders.isEnabled());
    await plan.getByRole("checkbox", { name: "All equipment packed" }).click();
    await plan.getByText("No records available.", { exact: true }).waitFor();
    const note = plan.getByLabel("Handover note");
    assert.equal(await note.evaluate((el) => el.tagName), "TEXTAREA");
    await note.fill("Test draft");
    await button(plan, "Remove draft").click();
    await button(plan, "Undo removal").click();
    assert.equal(await note.inputValue(), "Test draft");
    assert(
      await page
        .locator("main.m-survey")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    assert.deepEqual(errors, []);
    console.log("Survey options verified at", width);
    await page.close();
  }
} finally {
  await browser.close();
}
