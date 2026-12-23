import { openBrowser } from "./browser.mjs";
import { createRequire } from "node:module";
import fs from "node:fs";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const browser = await openBrowser(),
  report = {};
try {
  for (const scheme of ["light", "dark"]) {
    const name = "Studio " + scheme;
    const path = "dist/index.html";
    const page = await browser.newPage({
      offline: true,
      colorScheme: scheme,
      viewport: { width: 1440, height: 900 },
    });
    const results = [];
    for (let i = 0; i < 5; i++) {
      await page.goto("file://" + process.cwd() + "/" + path);
      await page.locator("main").first().waitFor();
      results.push(
        Math.round(
          await page.evaluate(
            () =>
              new Promise((done) =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => done(performance.now())),
                ),
              ),
          ),
        ),
      );
    }
    // Studio's policy refuses injected script tags, so evaluate axe directly.
    await page.evaluate(
      fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"),
    );
    async function scan(selector) {
      // Check settled pixels rather than the transparent first frame of entry.
      await page
        .locator(selector)
        .first()
        .evaluate(async (root) => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          await Promise.allSettled(
            root
              .getAnimations({ subtree: true })
              .filter((a) => a.effect?.getComputedTiming().endTime < 1500)
              .map((a) => a.finished),
          );
        });
      return page.evaluate(
        async (s) =>
          (await axe.run(document.querySelector(s))).violations.map((x) => [
            x.id,
            x.nodes.length,
            x.nodes.slice(0, 3).map((n) => n.html.slice(0, 135)),
          ]),
        selector,
      );
    }
    report[name] = {
      bytes: fs.statSync(path).size,
      ms: results,
      issues: await scan("html"),
    };
    for (const title of ["Settings", "About Meridian Studio", "Build an app"]) {
      await page.getByRole("button", { name: title, exact: true }).click();
      const target = "dialog[open]";
      await page.locator(target).waitFor();
      report[name][title] = await scan(target);
      await page.keyboard.press("Escape");
    }
    // Scan the open command search with matches and with its empty state.
    await page.getByRole("button", { name: "Search", exact: true }).last().click();
    const search = page.getByRole("combobox", { name: "Search" });
    for (const [title, query] of [["Search", "chart"], ["Search empty", "xyz123"]]) {
      await search.fill(query);
      await page.locator("dialog.cmd-backdrop " + (query === "chart" ? "[role=option]" : ".cmd-empty")).first().waitFor();
      report[name][title] = await scan("dialog[open]");
    }
    await page.keyboard.press("Escape");
    await search.waitFor({ state: "hidden" });
    console.log(name, JSON.stringify(report[name]));
    {
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).last().click();
      for (const panel of [
        "Controls",
        "Information",
        "Charts",
        "Feedback",
        "Layout and navigation",
        "Foundations",

      ]) {
        await click(panel);
        report[name][panel] = await scan("main.m-catalogue");
      }
      for (const target of ["today","schedule","bookings","change","statement","cash","report","dependencies","agreement"]) {
        await page.goto("file://" + process.cwd() + "/" + path + "#northbank/" + target);
        await page.getByRole("main").getByRole("heading",{level:1}).waitFor();
        report[name][target] = await scan("html");
        console.log(name, target, report[name][target]);
      }
      await page.setViewportSize({width:390,height:664});
      for (const [id,label] of [["schedule","Schedule"],["equipment","Equipment"]]) {
        await page.goto("file://" + process.cwd() + "/" + path + "#northbank/" + id);
        await click("Open navigation");
        await page.getByRole("button",{name:new RegExp("^Manage pins for "+label)}).click();
        await page.getByRole("menu").waitFor();
        report[name][id+" drawer menu"] = await scan(".m-navigation-drawer dialog[open]");
        await page.keyboard.press("Escape");
        await page.getByRole("menu").waitFor({state:"hidden"});
        await page.keyboard.press("Escape");
        await page.locator("dialog[open]").waitFor({state:"hidden"});
      }
    }
    await page.close();
  }
  fs.writeFileSync("dist/Studio-audit.json", JSON.stringify(report, null, 2));
  for (const result of Object.values(report))
    for (const [name, issues] of Object.entries(result))
      if (Array.isArray(issues) && name !== "ms")
        assert.deepEqual(issues, [], name);
} finally {
  await browser.close();
}
