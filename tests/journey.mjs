// The same everyday task in Studio and an installed consumer, with no network.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { openBrowser } from "./browser.mjs";

const button = (root, name) => root.getByRole("button", { name, exact: true });
const sizes = [[1366, 768, "light"], [720, 900, "dark"], [390, 844, "light"], [320, 740, "dark"], [320, 664, "light"]];

export async function workingJourney(browser, url, studio) {
  const register = studio ? "Station returns" : "Returns";
  const record = studio ? "Station record" : "Site record";
  const documentName = studio ? "Field note" : "Follow-up note";
  const link = studio ? "linked station record" : "site record";
  const open = studio ? "View station" : "View site";
  for (const [width, height, colorScheme] of sizes) {
    const context = await browser.newContext({
      viewport: { width, height }, colorScheme, hasTouch: width <= 390,
      reducedMotion: "reduce", offline: true,
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("request", request => {
        if (!request.url().startsWith("file:")) errors.push(request.url());
      });
      const main = page.getByRole("main");
      const act = name => button(main, name);
      const heading = name => main.getByRole("heading", { level: 1, name, exact: true }).waitFor();
      const back = name => button(page, "Back to " + name).click();
      const fit = async () => {
        const box = await main.evaluate(el => [el.clientWidth, el.scrollWidth, document.documentElement.scrollWidth]);
        assert.ok(box[0] >= box[1] - 1 && box[2] <= page.viewportSize().width, "Overflow " + box);
      };
      const focused = async locator => {
        await locator.waitFor();
        await page.waitForFunction(el => el === document.activeElement, await locator.elementHandle());
      };
      if (studio && width === 1366) {
        await page.goto(url.split("#")[0] + "#start");
        const start = page.getByRole("dialog", {name:"Build an app with Meridian"});
        await start.waitFor();
        const links = await start.getByRole("link").evaluateAll(nodes => nodes.map(link => link.href));
        assert.equal(links.length, 2);
        for (const address of links)
          assert.match(address, /^https:\/\/github\.com\/andrewallen\/meridian\/(releases\/tag|blob)\/meridian-v/);
        await button(start, "Open Station returns").click();
        await start.waitFor({state:"hidden"});
      } else {
        await page.goto(url);
      }
      await heading(register);
      if (!studio) {
        assert.doesNotMatch(await main.innerHTML(), /Brook|Vale|data-register/);
        await button(page, "Show figures").click();
      }
      await main.getByText(studio ? "23 of 32 received" : "214 of 240 received", { exact: true }).waitFor();
      const list = main.locator("[data-register]");
      await main.locator('[data-register="' + (width === 1366 ? "table" : width === 720 ? "split" : "list") + '"]').waitFor();
      assert.equal(await list.locator("[data-record-preview]").count(), 10);
      if (width === 1366) {
        const rows = await list.locator("tbody tr").evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
        assert.ok(rows.length === 10 && rows.every(r => r.height >= 40 && r.bottom <= height), JSON.stringify(rows.at(-1)));
      }
      await fit();
      await act("Review overdue").click();
      await main.getByText(studio ? "4 of 32 records" : "8 of 240 records", { exact: true }).waitFor();
      const query = list.locator('input[type="search"]');
      await query.fill("Brook");
      const row = act("Brook");
      await row.press("Enter");
      const preview = width === 1366 ? page.getByRole("dialog", {name:"Brook"}) : list.locator(".m-inline-record");
      await button(preview, open).waitFor();
      await page.keyboard.press("Escape");
      await preview.waitFor({ state:"hidden" });
      await focused(row);
      await row.press("Enter");
      await button(preview, open).press("Enter");
      await heading("Brook");
      await fit();
      if (studio) {
        const field = main.getByRole("textbox", { name: "Message for the next shift" });
        await field.fill("A".repeat(301));
        assert.ok(await act("Save changes").isDisabled());
        await field.fill("Check the replacement logger");
        await act("Simulate failure").click();
        assert.equal(await act("Retry").count(), 0);
        await act("Save changes").click();
        await main.getByText("Saving unavailable").waitFor();
        assert.equal(await field.inputValue(), "Check the replacement logger");
        await act("Retry").click();
        assert.ok(await act("Save changes").isDisabled());
        await field.fill("Pending revision");
      }
      await act(documentName).press("Enter");
      await heading("Brook " + documentName.toLowerCase());
      await fit();
      const part = studio ? "6.2 Logger faults" : "Next steps";
      const narrow = await act("Document contents").isVisible();
      if (narrow) await act("Document contents").click();
      const controls = narrow ? page.getByRole("dialog", { name: "Document contents" }) : main;
      await controls.getByLabel("Find in document").fill(studio ? "faults" : "Next steps");
      await button(controls, part).click();
      await focused(main.locator('[data-part="' + (studio ? "faults" : "next") + '"]'));
      if (studio) {
        assert.match(await main.innerText(), /Check the replacement logger/);
        assert.doesNotMatch(await main.innerText(), /Pending revision/);
      }
      const top = await main.evaluate(el => el.scrollTop);
      await act(link).press("Enter");
      await heading("Brook");
      await back(documentName);
      await focused(act(link));
      const restored = await main.evaluate(el => el.scrollTop);
      assert.ok(Math.abs(restored - top) < 2, `Restore reading position at ${width}×${height}: expected ${top}, got ${restored}`);
      if (!narrow) {
        assert.equal(await main.getByLabel("Find in document").inputValue(), studio ? "faults" : "Next steps");
        assert.equal(await act(part).getAttribute("aria-current"), "location");
      }
      if (width === 1366) await page.setViewportSize({width:390, height:844});
      await back(record);
      await focused(act(documentName));
      if (studio) {
        const field = main.getByRole("textbox", { name: "Message for the next shift" });
        assert.equal(await field.inputValue(), "Pending revision");
        await act("Discard changes").click();
        assert.equal(await field.inputValue(), "Check the replacement logger");
      }
      await back(register);
      if (width === 1366) await main.locator('[data-register="list"]').waitFor();
      await focused(row);
      assert.ok(await row.evaluate(el => el.closest('[aria-current="true"]') !== null));
      assert.equal(await query.inputValue(), "Brook");
      await fit();
      await row.press("Enter");
      await page.keyboard.press("Shift+M");
      await main.getByText("Figures are hidden", { exact:true }).waitFor();
      assert.doesNotMatch(await main.innerHTML(), /Brook|Vale|data-register|replacement logger/);
      assert.equal(await page.locator(".m-inline-record, .m-preview[data-open], .m-reader:visible").count(), 0);
      assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /Brook|replacement logger/);
      assert.deepEqual(errors, []);
      console.log(register, "→ Brook → note → linked record → filtered result → mask", width, colorScheme);
    } finally {
      await context.close();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const browser = await openBrowser();
  try {
    const file = process.argv[2];
    await workingJourney(browser, file ? pathToFileURL(resolve(file)).href :
      new URL("../dist/compat/apps/studio/dist/index.html#station-returns", import.meta.url).href, !file);
  } finally {
    await browser.close();
  }
}
