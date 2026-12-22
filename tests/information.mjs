import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";
const b = await openBrowser();
try {
  for (const [width, scheme] of [
    [1440, "light"],
    [390, "dark"],
    [320, "dark"],
    [1280, "light"],
  ]) {
    const p = await b.newPage({
      offline: true,
      colorScheme: scheme,
      viewport: { width, height: 900 },
    });
    p.setDefaultTimeout(3800);
    const problems = [];
    p.on("pageerror", (e) => problems.push(e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith("file:")) problems.push(r.url().split(":")[0]);
    });
    const button = (name, scope = p) =>
      scope.getByRole("button", { name, exact: true }).last();
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    const condition = p.getByRole("combobox", { name: "Review condition" });
    await condition.click();
    const verified = p.getByRole("option", { name: "Verified" });
    await verified.waitFor();
    assert.equal(await p.locator('[role="option"] .m-menu-swatch').count(), 3);
    await verified.click();
    assert.equal(
      await condition.locator(".m-menu-swatch").getAttribute("data-tone"),
      "ok",
    );
    await p.getByText("8 records", { exact: true }).waitFor();
    const tables = async (initialVisit = true) => {
      if (width <= 760) await button("Open navigation").click();
      await button("Information").click();
      if (initialVisit) await p
        .getByRole("switch", { name: "Column controls and grouping" })
        .click();
    };
    await tables();
    const record = p.getByRole("button", {
      name: /annual evidence and reconciliation review/,
    });
    assert(
      await record.evaluate(
        (el, wide) => wide
          ? el.scrollWidth <= el.clientWidth + 1
          : el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).textOverflow === "ellipsis",
        width >= 1280,
      ),
    );
    await record.press("Enter");
    await p.getByRole("dialog", { name: await record.innerText() }).waitFor();
    await p.keyboard.press("Escape");
    await p.getByRole("dialog").waitFor({ state: "hidden" });
    const advanced = p
      .locator(".m-analysis")
      .filter({ has: p.getByRole("table", { name: "Review records" }) });
    const sort = button("Readings", advanced);
    await sort.click();
    assert.equal(
      await advanced.locator("tbody td:last-child").first().innerText(),
      "0",
    );
    await sort.click();
    const missing = advanced.locator("tbody td:last-child").last();
    assert.equal(await missing.locator('[aria-hidden="true"]').innerText(), "—");
    assert.match(await missing.ariaSnapshot(), /Not recorded/);
    await button("Site", advanced).click({ modifiers: ["Shift"] });
    assert.equal(await advanced.locator("th[aria-sort]").count(), 2);
    const columns = button("Columns & grouping", advanced);
    await columns.click();
    await p.getByLabel("Group by").selectOption("Site");
    await p.keyboard.press("Escape");
    assert.match(await advanced.innerText(), /Incomplete/);
    await button("East (2)", advanced).click();
    assert.equal(await advanced.locator("tbody tr").count(), 4);
    await columns.click();
    await p.getByLabel("Group by").selectOption("");
    await p.getByLabel("Pin column").selectOption("Readings");
    await p.getByRole("checkbox", { name: "Site" }).uncheck();
    await p.keyboard.press("Escape");
    const divider = advanced.getByRole("separator", {
      name: "Resize Readings",
    });
    const initial = Number(await divider.getAttribute("aria-valuenow"));
    await divider.press("ArrowRight");
    await advanced.getByLabel("Filter Review records").fill("annual");
    await advanced
      .getByRole("button", {
        name: /annual evidence and reconciliation review/,
      })
      .press("Enter");
    const inspector = p.getByRole("dialog", {
      name: /annual evidence and reconciliation review/,
    });
    await inspector.waitFor();
    await p.keyboard.press("Escape");
    await inspector.waitFor({ state: "hidden" });
    assert.equal(
      await advanced.getByLabel("Filter Review records").inputValue(),
      "annual",
    );
    const saved = await p.evaluate(() =>
      localStorage.getItem("meridian-studio-queue"),
    );
    assert.ok(saved);
    assert.doesNotMatch(saved, /annual/);
    if (width <= 760) await button("Open navigation").click();
    await button("Charts").click();
    await advanced.waitFor({ state: "hidden" });
    await tables(false);
    assert.equal(
      await advanced.locator("th").first().getAttribute("aria-label"),
      "Readings",
    );
    assert.equal(
      Number(await divider.getAttribute("aria-valuenow")),
      initial + 10,
    );
    assert.equal(await advanced.locator("th").count(), 2);
    // Pinned column header and body cells stay in matching order.
    assert.match(await advanced.locator("tbody td").nth(0).innerText(), /^\d+$|^—$/);
    assert.match(await advanced.locator("tbody td").nth(1).innerText(), /annual/i);
    // Unpinning restores original column order in both headers and body cells.
    await columns.click();
    await p.getByLabel("Pin column").selectOption("");
    await p.getByRole("checkbox", { name: "Site" }).check();
    await p.keyboard.press("Escape");
    assert.deepEqual(
      await advanced.locator("th").evaluateAll((ths) => ths.map((th) => th.getAttribute("aria-label"))),
      ["Record", "Site", "Readings"],
    );
    assert.match(await advanced.locator("tbody td").nth(0).innerText(), /annual/i);
    assert.match(await advanced.locator("tbody td").nth(1).innerText(), /East|West/);
    assert.match(await advanced.locator("tbody td").nth(2).innerText(), /^\d+$|^—$/);
    assert.equal(
      await advanced.getByLabel("Filter Review records").inputValue(),
      "annual",
    );
    await button("Reset table", advanced).click();
    assert.equal(await advanced.locator("th").count(), 3);
    assert.equal(await advanced.getByLabel("Filter Review records").inputValue(), "");
    assert.ok(await button("Reset table", advanced).isDisabled());
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(problems, []);
    console.log(
      scheme,
      width,
      "controls, evidence, keyboard, sorting, grouping and column preferences passed",
    );
    await p.close();
  }
} finally {
  await b.close();
}
