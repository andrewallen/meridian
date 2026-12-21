import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const browser = await openBrowser();
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height: 860 },
      reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const load = (hash) =>
      page.goto(new URL("../dist/index.html#" + hash, import.meta.url).href);
    const control = (role, name) => page.getByRole(role, { name, exact: true });
    const select = async (label, value) => {
      await control("combobox", label).click();
      await control("option", value).click();
    };
    const toggle = async (name) => {
      const checkbox = control("checkbox", name);
      await checkbox.click();
      assert(await checkbox.isChecked());
    };
    await load("workspace");
    await toggle("Group destinations");
    await toggle("Show first and last page");
    await control("button", "Last").waitFor();
    await select("Panel layout", "Four columns");
    await select("Panel surface", "Ruled");
    const panels = page.locator(".m-panel-samples");
    await panels.locator(".grid-4 > .m-sec-ruled").nth(3).waitFor();
    assert(await panels.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await page.keyboard.press("Shift+m");
    await panels.getByText("Masked", { exact: true }).waitFor();
    await page.keyboard.press("Shift+m");
    await page.reload();
    await control("button", "Explore workspace help").click();
    await page.keyboard.press("Escape");
    await load("charts");
    await select("Window type", "Point event");
    await page.getByText(/Inspection at 45%/).waitFor();
    await select("Window type", "Clipped");
    await page.getByText(/clipped at 100%/).waitFor();
    await select("Movement data", "No readings");
    await toggle("Include partner sites");
    await page.getByText("East · Station S01 · Under review", {exact:true}).waitFor();
    assert.deepEqual(errors, []);
    console.log("Workspace and chart options passed", width);
    await page.close();
  }
} finally {
  await browser.close();
}
