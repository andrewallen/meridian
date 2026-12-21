import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";

// Chart readings must not make the scroll-edge observer rescan the frame, and
// a column-resize drag saves its width once while still restoring it on reload.
const scan =
  ".m-nav-scroll,main,.m-inspector-body,.m-help-body,.m-about,.m-navigation-drawer .sidebar,dialog.side>article,.m-popover-content,.m-scroll";
const b = await openBrowser();
try {
  const page = async (width, height = 900) => {
    const p = await b.newPage({
      offline: true,
      reducedMotion: "reduce",
      viewport: { width, height },
    });
    p.setDefaultTimeout(4000);
    const problems = [];
    p.on("pageerror", (e) => problems.push(e.message));
    p.on("request", (r) => {
      if (!r.url().startsWith("file:")) problems.push(r.url().split(":")[0]);
    });
    await p.addInitScript((selector) => {
      const find = Element.prototype.querySelectorAll;
      const save = Storage.prototype.setItem;
      globalThis.__scans = 0;
      globalThis.__writes = [];
      Element.prototype.querySelectorAll = function (s) {
        if (s === selector) globalThis.__scans++;
        return find.call(this, s);
      };
      Storage.prototype.setItem = function (k, v) {
        globalThis.__writes.push(k);
        return save.call(this, k, v);
      };
    }, scan);
    return { p, problems };
  };
  const settle = (p) =>
    p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
  const scans = (p) => p.evaluate(() => globalThis.__scans);

  {
    const { p, problems } = await page(1440);
    await p.goto(new URL("../dist/index.html#charts", import.meta.url).href);
    await p.locator("#component-Line-and-area-chart .trend").waitFor();
    for (const selector of [
      "#component-Line-and-area-chart .plot",
      "#component-Bar-chart .m-bars",
      "#component-Scatter-plot .m-scatter-plot",
    ]) {
      const plot = p.locator(selector).first();
      await plot.scrollIntoViewIfNeeded();
      await settle(p);
      await p.waitForTimeout(200);
      const before = await scans(p);
      const box = await plot.boundingBox();
      const y = box.y + box.height / 2;
      await p.mouse.move(box.x + 2, y);
      await p.mouse.move(box.x + box.width - 2, y, { steps: 40 });
      await settle(p);
      assert.equal(await scans(p), before, selector + " rescanned the frame");
    }
    assert.deepEqual(problems, []);
    await p.close();
  }

  {
    // Opening a scrolling surface still finds it and applies the edge fade.
    const { p, problems } = await page(390, 560);
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    await settle(p);
    const before = await scans(p);
    await p.getByRole("button", { name: "Help", exact: true }).last().click();
    const help = p.locator(".m-help-body");
    await help.waitFor();
    await settle(p);
    assert((await scans(p)) > before);
    assert.equal(
      await help.evaluate(
        (el) => el.hasAttribute("data-fading") === (el.scrollHeight - el.clientHeight > 1),
      ),
      true,
    );
    assert.deepEqual(problems, []);
    await p.close();
  }

  {
    const { p, problems } = await page(1440);
    const open = async () => {
      await p.getByRole("button", { name: "Information", exact: true }).last().click();
      await p.getByRole("switch", { name: "Column controls and grouping" }).click();
      return p
        .locator(".m-analysis")
        .getByRole("separator", { name: "Resize Readings" });
    };
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    let divider = await open();
    await divider.scrollIntoViewIfNeeded();
    const initial = Number(await divider.getAttribute("aria-valuenow"));
    await p.evaluate(() => (globalThis.__writes = []));
    const box = await divider.boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + 90, y, { steps: 30 });
    await p.mouse.up();
    await settle(p);
    const resized = Number(await divider.getAttribute("aria-valuenow"));
    assert(resized > initial + 40);
    assert.deepEqual(await p.evaluate(() => globalThis.__writes), [
      "meridian-studio-queue",
    ]);
    await p.reload();
    divider = await open();
    assert.equal(Number(await divider.getAttribute("aria-valuenow")), resized);
    assert.deepEqual(problems, []);
    await p.close();
  }
} finally {
  await b.close();
}
console.log("Performance checks passed.");
