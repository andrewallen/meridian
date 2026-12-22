import { openBrowser } from "./browser.mjs";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const manifest = (dir) => JSON.parse(readFileSync(dir + "/package.json"));
const meridian = manifest("packages/design-system").version;
// The shared package names no project; each consumer supplies its own links.
const src = "packages/design-system/src/";
for (const file of readdirSync(src, { recursive: true }))
  if (!/^ui[\\/]/.test(file) && /\.(tsx?|css)$/.test(file))
    assert.doesNotMatch(readFileSync(src + file, "utf8"), /github\.com/, file);
const browser = await openBrowser();
try {
  for (const [dir, name, environment] of [
    ["apps/studio", "Meridian Studio", "Design reference"],
  ]) {
    const widths = [320, 390, 760, 761, 1280];
    for (const width of widths) {
      const page = await browser.newPage({
        offline: true,
        viewport: { width, height: 720 },
        colorScheme: "light",
      });
      page.setDefaultTimeout(3000);
      await page.goto(
        new URL("../" + dir + "/dist/index.html", import.meta.url).href,
      );
      const bar = page.locator(".m-workspace-header");
      await bar.waitFor();
      if (width <= 760) await bar.getByRole("button", { name: "Open navigation" }).click();
      else if (width < 860) await page.getByRole("button", { name: "Pinned" }).click();
      assert.deepEqual(
        await page
          .getByRole("navigation", { name: "Studio" })
          .getByRole("button")
          .allTextContents(),
        ["Catalogue", "Example"],
      );
      assert(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth));
      if (width > 760 && width < 860) {
        await page.keyboard.press("Escape");
        await page.locator(".m-rail-flyout").waitFor({ state: "hidden" });
      }
      const footer = page.locator(".m-nav-footer");
      assert.deepEqual(
        await footer
          .locator("button")
          .evaluateAll((nodes) => nodes.map((el) => el.ariaLabel)),
        ["Settings", "About " + name],
      );
      await footer.getByRole("button", { name: "About " + name }).click();
      await page.getByRole("dialog", { name: "About " + name }).waitFor();
      const info = page.getByRole("region", { name: "Version information" });
      await info.waitFor();
      await info.evaluate(async (el) => {
        await Promise.all(
          el
            .closest("dialog, .m-workspace-inspector")
            .getAnimations()
            .map((animation) => animation.finished),
        );
      });
      assert.deepEqual(await info.locator("dd").allTextContents(), [
        manifest(dir).version,
        meridian,
        environment,
      ]);
      assert.ok(
        await info.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().right <= innerWidth + 1,
        ),
      );
      const project = "https://github.com/andrewallen/meridian";
      assert.equal(
        await info.getByRole("heading", { level: 3 }).innerText(),
        "Meridian design system",
      );
      assert.match(await info.innerText(), /GitHub project · Opens in a new tab\./);
      assert.equal(
        await info.locator("code").innerText(),
        "meridian-v" + meridian,
      );
      const links = info.getByRole("link");
      assert.deepEqual(
        await links.evaluateAll((nodes) => nodes.map((a) => a.href)),
        [
          project,
          project + "/tags",
          project + "/blob/main/DESIGN.md",
          project + "/blob/main/CHANGELOG.md",
        ],
      );
      assert.ok(
        await links.evaluateAll((nodes) =>
          nodes.every(
            (a) =>
              a.target === "_blank" &&
              a.relList.contains("noopener") &&
              a.relList.contains("noreferrer") &&
              a.referrerPolicy === "no-referrer",
          ),
        ),
      );
      await links.last().focus();
      await page.keyboard.press("Escape");
      await info.waitFor({ state: "hidden" });
      await page.close();
    }
    console.log("About verified", name, widths.join(", "), "pixels");
  }
  for (const width of [320, 844]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 480 : 320 },
      offline: true,
      hasTouch: true,
      reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
    });
    page.setDefaultTimeout(4000);
    const session = await page.context().newCDPSession(page);
    for (const name of ["About Meridian Studio", "Settings"]) {
      await page.goto(
        new URL("../dist/Meridian-Studio.html", import.meta.url).href,
      );
      if (width === 320)
        await page.getByRole("button", { name: "Open navigation" }).click();
      await page
        .locator(".m-nav-footer")
        .getByRole("button", { name, exact: true })
        .click();
      const dialog = page.getByRole("dialog", { name, exact: true });
      await dialog.waitFor();
      // Settings keeps both the scope of Restore defaults and Done visible.
      // A short landscape viewport scrolls the whole dialog below its heading.
      const body = name === "Settings" && width === 320 ? dialog.locator(".m-settings-body") : dialog;
      const box = await body.boundingBox();
      assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      const close = dialog.getByRole("button", { name: "Close", exact: true });
      const start = await close.boundingBox();
      const x = Math.round(box.x + 30),
        y = Math.round(box.y + box.height - 34);
      assert(
        await body.evaluate(
          (el) =>
            el.scrollHeight > el.clientHeight &&
            el.scrollWidth <= el.clientWidth + 1,
        ),
      );
      if (width === 320) {
        for (const offset of [0, 25, 65, 110]) {
          await session.send("Input.dispatchTouchEvent", {
            type: offset ? "touchMove" : "touchStart",
            touchPoints: [{ x, y: y - offset }],
          });
        }
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else {
        await page.mouse.move(x, y);
        await page.mouse.wheel(0, 400);
      }
      await page.waitForFunction(
        el => el.scrollTop > 0, await body.elementHandle(),
      );
      await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
      assert(Math.abs((await close.boundingBox()).y - start.y) < 2);
      assert(
        await body.evaluate(
          (el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 1,
        ),
      );
      await close.click();
      await dialog.waitFor({ state: "hidden" });
      console.log(name, width, "scroll and pinned Close passed");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
