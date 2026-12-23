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
      new URL("../dist/compat/apps/studio/dist/index.html#example", import.meta.url).href,
    );
    const button = (scope, name) =>
      scope.getByRole("button", { name, exact: true });
    const click = (scope, text) =>
      scope.getByText(text, { exact: true }).click();
    // A ghost button must never show the browser's own button fill.
    const unstyled = await page.evaluate(() => {
      const probe = document.createElement("button");
      probe.style.background = "revert";
      document.querySelector(".frame").append(probe);
      const native = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const ghosts = [...document.querySelectorAll('button[data-variant="ghost"]')];
      return {
        native,
        total: ghosts.length,
        names: ghosts
          .filter((el) => getComputedStyle(el).backgroundColor === native)
          .map((el) => el.getAttribute("aria-label") || el.textContent),
      };
    });
    assert.notEqual(unstyled.native, "rgba(0, 0, 0, 0)");
    assert(unstyled.total > 0);
    assert.deepEqual(unstyled.names, []);
    // The sidebar marks the section a jump lands on, not the one before it.
    if (width === 1440)
      for (const name of [
        "Monthly samples",
        "Sample analysis",
        "Laboratory review",
        "Monthly returns",
        "Sample register",
        "Monitoring stations",
        "Fieldwork",
        "Survey configuration",
        "Survey summary",
      ]) {
        const item = page.locator(".m-nav-index").getByRole("button", { name, exact: true });
        await item.click();
        // Let the scroll handler run before reading the result.
        await page.waitForTimeout(150);
        assert.equal(await item.getAttribute("aria-current"), "location", name);
      }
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
        .locator("main.m-workspace-main")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    // Partner equipment checks are a different register from the coastal samples.
    await button(page.locator("#coastal-survey"), "Station returns").click();
    const returns = page.getByRole("main");
    const scenario = async name => {
      const options = button(returns, "Try other data states");
      if (await options.getAttribute("aria-expanded") !== "true") await options.click();
      await button(returns.getByRole("group", { name: "Equipment return scenario" }), name).click();
    };
    const choose = async (name, value) => {
      await page.getByRole("combobox", { name, exact: true }).click();
      await page.getByRole("option", { name: value, exact: true }).click();
    };
    await returns.getByText("23 of 32 received", { exact: true }).waitFor();
    if (width === 320) await button(returns, "Filters").click();
    await choose("Region", "North");
    await choose("Status", "Overdue");
    if (width === 320) await page.keyboard.press("Escape");
    await returns.getByText("1 of 32 records", { exact: true }).waitFor();
    await button(returns, "Brook").press("Enter");
    await page.getByText(/A replacement logger is due/).waitFor();
    await button(width === 320 ? returns.locator(".m-inline-record") : page.getByRole("dialog"), "Field note").click();
    await returns.getByRole("heading", { name: "Brook field note" }).waitFor();
    await button(page, "Back to Station returns").click();
    await returns.getByText("1 of 32 records", { exact: true }).waitFor();
    assert(await button(returns, "Brook").evaluate(el =>
      el === document.activeElement && !!el.closest('[aria-current="true"]')));
    await button(returns, "Reset table").click();
    await scenario("One station");
    assert.equal(await returns.locator("[data-record-preview]").count(), 1);
    assert.equal(await button(returns, "Next page").count(), 0);
    await scenario("Partial");
    await returns.getByText(/West is unavailable/).waitFor();
    assert.equal(await returns.getByRole("progressbar").count(), 0);
    assert.doesNotMatch(await returns.innerText(), /West Beach/);
    await button(returns, "Retry").click();
    await returns.getByText("23 of 32 received", { exact: true }).waitFor();
    for (const [name, message] of [
      ["Restricted", "Access restricted"],
      ["Loading", "Loading equipment returns…"],
      ["Error", "Equipment returns could not load."],
    ]) {
      await scenario(name);
      await returns.getByText(message, { exact: true }).waitFor();
      assert.equal(await returns.locator("[data-register]").count(), 0);
      assert.doesNotMatch(await returns.innerHTML(), /Brook|Jamie Chen|replacement logger/);
    }
    await button(returns, "Retry").click();
    await choose("Reporting period", "April 2026");
    await returns.getByText(/No returns scheduled/).waitFor();
    assert.equal(await button(returns, "Clear filters").count(), 0);
    await choose("Reporting period", "February 2026");
    await returns.getByText("32 of 32 received", { exact: true }).waitFor();
    assert.equal(await button(returns, "Review overdue").count(), 0);
    await button(returns, "Brook").press("Enter");
    await page.keyboard.press("Shift+M");
    await returns.getByText("Figures are hidden", { exact: true }).waitFor();
    assert.doesNotMatch(await returns.innerHTML(), /Brook|Jamie Chen|data-register/);
    assert.deepEqual(errors, []);
    console.log("Survey options verified at", width);
    await page.close();
  }
} finally {
  await browser.close();
}
