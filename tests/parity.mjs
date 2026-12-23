// Compare computed properties of the same public composition, including the
// Brook fixture. An application never loads the Studio catalogue stylesheet.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { openBrowser } from "./browser.mjs";

const studio = new URL("../dist/compat/apps/studio/dist/index.html#station-returns", import.meta.url).href;

async function register(page, url, key, density) {
  await page.addInitScript(({ key, density }) => {
    localStorage.setItem("meridian:v4:local:" + key, JSON.stringify({ density }));
  }, { key, density });
  await page.goto(url);
  const button = name => page.getByRole("button", { name, exact: true }).first();
  if (key === "notebook") await button("Show figures").click();
  const brook = page.getByRole("main").getByRole("button", { name: "Brook", exact: true });
  await brook.waitFor();
  await page.locator(".frame." + density).first().waitFor();
  return page.getByRole("main").evaluate(async root => {
    await document.fonts.ready;
    const properties = [
      "backgroundColor", "borderBottomColor", "borderBottomWidth", "borderRadius",
      "color", "fontFamily", "fontSize", "fontWeight", "lineHeight",
      "minHeight", "paddingBlockStart", "paddingInlineStart", "rowGap", "columnGap",
    ];
    function read(el) {
      if (!el) throw Error("A required specimen is missing");
      const style = getComputedStyle(el);
      const result = Object.fromEntries(properties.map(key => [key, style[key]]));
      result.height = el.getBoundingClientRect().height;
      return result;
    }
    return {
      navigation: read(document.querySelector(".m-nav-dock")),
      title: read(root.querySelector("h1")),
      action: read(root.querySelector(".m-page-heading [data-emphasis=primary]")),
      progress: read(root.querySelector(".m-position")),
      search: read(root.querySelector('input[type="search"]')),
      heading: read(root.querySelector("thead th")),
      row: read(root.querySelector("tbody tr")),
      name: read(root.querySelector("[data-record-preview]")),
      status: read(root.querySelector("tbody .status")),
    };
  });
}

export async function checkParity(browser, consumer) {
  for (const colorScheme of ["light", "dark"]) {
    for (const [density, control, row] of [
      ["Compact", 30, 32], ["Balanced", 36, 40], ["Comfortable", 42, 48],
    ]) {
      const context = await browser.newContext({
        viewport: { width: 1366, height: 768 }, colorScheme, offline: true, reducedMotion: "reduce",
      });
      try {
        const a = await register(await context.newPage(), studio, "meridian-studio", density);
        const b = await register(await context.newPage(), consumer, "notebook", density);
        assert.deepEqual(a, b, "Studio and the extracted app differ in " + colorScheme + " " + density);
        assert.equal(a.title.fontSize, "28px");
        assert.equal(a.action.height, control);
        assert.ok(a.row.height >= row && a.row.height <= row + 1, density + " row height " + a.row.height);
        console.log("Matching register presentation", colorScheme, density, a.row.height);
      } finally {
        await context.close();
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const browser = await openBrowser();
  try {
    await checkParity(browser, pathToFileURL(resolve(process.argv[2])).href);
  } finally {
    await browser.close();
  }
}
